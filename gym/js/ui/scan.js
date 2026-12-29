import { ask, remove, save, state, today } from '../store.js';
import { button, dialog, field, h, notice, numberInput, readImage, section, toast } from './dom.js';
import { lineChart } from './charts.js';
import { readScans, scanRequest } from '../ai/tasks.js';
import { BODY_FIELDS, bodyWarnings, cleanBody, completeBody, scansOf } from '../core/body.js';
import { formatDate, formatNumber, parseNumber, round } from '../core/util.js';

const ui = { busy: false, error: '', metric: 'kg' };
const MAIN = Object.keys(BODY_FIELDS).filter((k) => BODY_FIELDS[k].main);
const REST = Object.keys(BODY_FIELDS).filter((k) => !BODY_FIELDS[k].main);
const unitLabel = (d) => (d.unit ? `${d.label}, ${d.unit}` : d.label);

/** Блок импорта в разделе «Данные». */
export function scanImport(refresh) {
  const recognise = async (files) => {
    ui.busy = true; ui.error = ''; refresh();
    let found;
    try {
      const images = await Promise.all(files.slice(0, 6).map((f) => readImage(f, 1800)));
      found = readScans((await ask(scanRequest({ images, today: today() }))).data, today());
      if (!found.scans.length) throw new Error('Показатели скана не найдены. Снимите экран с результатами целиком или внесите значения вручную.');
    } catch (e) {
      ui.error = e.message;
    }
    ui.busy = false; refresh();
    if (!ui.error) scanDialog(refresh, found.scans, found.note);
  };
  return [
    h('p', { class: 'hint' }, 'Снимок из приложения InBody или XTRAFIT либо фото экрана весов. Распознаёт Gemini, значения вы проверяете до сохранения. Обрежьте имя и номер участника.'),
    h('div', { class: 'actions' },
      h('label', { class: `btn ${ui.busy ? 'disabled' : ''}` }, ui.busy ? 'Распознавание' : 'Выбрать снимок скана',
        h('input', { type: 'file', accept: 'image/*', multiple: true, disabled: ui.busy, class: 'visually-hidden', id: 'scan-file', onchange: (e) => { if (e.target.files.length) recognise([...e.target.files]); } })),
      button('Внести скан вручную', () => scanDialog(refresh, [{ date: today(), kg: null, body: {} }]))),
    ui.error && notice('error', ui.error),
  ];
}

export function scanDialog(refresh, scans, note) {
  // Правки хранятся как текст, чтобы «18,» не превращалось в число во время набора.
  const drafts = scans.map((s) => ({ date: s.date, undated: s.undated, kg: s.kg ?? '', body: { ...s.body } }));
  dialog('Скан тела', (close) => {
    const list = h('div', {});
    const card = (d, i) => {
      const warnings = h('div', { class: 'hint warn-list' });
      const check = () => {
        const problems = bodyWarnings(parseNumber(d.kg), cleanBody(d.body));
        warnings.replaceChildren(...problems.map((p) => h('p', { class: 'hint warn' }, p)));
      };
      const cell = (k) => field(unitLabel(BODY_FIELDS[k]), numberInput(d.body[k], (v) => { d.body[k] = v; check(); }), BODY_FIELDS[k].de);
      check();
      return h('div', { class: 'card' },
        h('div', { class: 'inline' },
          field('Дата скана', h('input', { type: 'date', value: d.date, max: today(), onchange: (e) => { d.date = e.target.value; } }), d.undated ? 'Дата на снимке не найдена, проверьте' : null),
          field('Вес, кг', numberInput(d.kg, (v) => { d.kg = v; check(); }), 'Gewicht')),
        h('div', { class: 'grid2' }, MAIN.map(cell)),
        h('details', { open: drafts.length === 1 && REST.some((k) => d.body[k] !== undefined) }, h('summary', {}, 'Остальные показатели'), h('div', { class: 'grid2' }, REST.map(cell))),
        warnings,
        drafts.length > 1 && button('Не сохранять этот скан', () => { drafts.splice(i, 1); draw(); }, 'quiet'));
    };
    const draw = () => list.replaceChildren(...drafts.map(card));
    draw();
    const store = async () => {
      const records = [];
      for (const d of drafts) {
        const kg = parseNumber(d.kg);
        if (!(kg >= 25 && kg <= 350)) { toast('Укажите вес от 25 до 350 кг.'); return; }
        if (!d.date || d.date > today()) { toast('Укажите дату скана не позже сегодняшней.'); return; }
        const typed = Object.keys(d.body).filter((k) => String(d.body[k] ?? '').trim());
        const body = cleanBody(d.body);
        const wrong = typed.find((k) => body[k] === undefined);
        if (wrong) { const b = BODY_FIELDS[wrong]; toast(`${b.label}: допустимо от ${formatNumber(b.min, 1)} до ${formatNumber(b.max, 1)}.`); return; }
        if (!typed.length) { toast('Заполните хотя бы один показатель, кроме веса.'); return; }
        if (records.some((r) => r.date === d.date)) { toast(`Два скана за ${formatDate(d.date, true)}. Измените дату или уберите лишний.`); return; }
        records.push({ id: d.date, date: d.date, kg: round(kg, 1), source: 'scan', body: completeBody(kg, body) });
      }
      const replaced = records.filter((r) => scansOf(state.weights).some((s) => s.date === r.date) && !scans.some((s) => s.editing && s.date === r.date));
      if (replaced.length && !confirm(`Скан за ${replaced.map((r) => formatDate(r.date, true)).join(', ')} уже есть. Заменить?`)) return;
      for (const r of records) await save('weights', r);
      for (const s of scans) if (s.editing && !records.some((r) => r.date === s.date)) await remove('weights', s.date);
      close();
      toast('Скан сохранён.');
      refresh();
    };
    return h('div', {},
      note && notice('info', `Не прочитано: ${note}`),
      h('p', { class: 'hint' }, 'Сверьте значения с отчётом. Пустые поля допустимы, недостающие жировая и безжировая масса рассчитываются из веса.'),
      list, h('div', { class: 'actions' }, button('Сохранить', store, 'primary')));
  });
}

/** Графики веса и состава тела и список сканов на экране «Обзор». */
export function bodySection(refresh, weightForm) {
  const all = [...state.weights].sort((a, b) => a.date.localeCompare(b.date));
  const scans = scansOf(state.weights);
  const metrics = { kg: { title: 'Вес тела', short: 'Вес', unit: 'кг' }, muscle: { title: 'Скелетные мышцы', short: 'Мышцы', unit: 'кг' }, fatPct: { title: 'Доля жира', short: 'Жир', unit: '%' } };
  if (!scans.length) ui.metric = 'kg';
  const m = metrics[ui.metric];
  const items = all.map((w) => ({ date: w.date, value: ui.metric === 'kg' ? w.kg : w.body?.[ui.metric] })).filter((i) => i.value !== undefined);
  return section('Вес и состав тела',
    scans.length > 0 && h('div', { class: 'segmented', role: 'group', 'aria-label': 'Показатель тела' }, Object.entries(metrics)
      .map(([k, x]) => button(x.short, () => { ui.metric = k; refresh(); }, '', { 'aria-pressed': String(ui.metric === k) }))),
    items.length > 1 ? lineChart({ title: m.title, unit: m.unit, items })
      : scans.length > 0 && h('p', { class: 'hint' }, items.length ? `${m.title}: ${formatNumber(items[0].value, 1)} ${m.unit}. График появится после второго измерения.` : 'Этого показателя в сканах нет.'),
    weightForm,
    scans.length ? scanList(refresh, scans) : h('p', { class: 'hint' }, 'Результат XTRA SCAN можно загрузить в разделе «Данные».'));
}

function scanList(refresh, scans) {
  const value = (w, k) => `${formatNumber(w.body[k], BODY_FIELDS[k].digits)}${BODY_FIELDS[k].unit ? ` ${BODY_FIELDS[k].unit}` : ''}`;
  return h('div', {}, h('h3', {}, `Сканы тела: ${scans.length}`),
    h('ul', { class: 'list' }, [...scans].reverse().map((w, i, list) => {
      const prev = list[i + 1];
      const change = (k) => {
        if (prev?.body[k] === undefined) return '';
        const d = round(w.body[k] - prev.body[k], BODY_FIELDS[k].digits);
        return d ? `${d > 0 ? '+' : '−'}${formatNumber(Math.abs(d), BODY_FIELDS[k].digits)}` : '0';
      };
      const shown = Object.keys(BODY_FIELDS).filter((k) => w.body[k] !== undefined);
      return h('li', {}, h('details', {},
        h('summary', {}, h('strong', {}, formatDate(w.date, true)),
          h('span', { class: 'hint' }, [`${formatNumber(w.kg, 1)} кг`, w.body.muscle !== undefined && `мышцы ${value(w, 'muscle')}`, w.body.fatPct !== undefined && `жир ${value(w, 'fatPct')}`].filter(Boolean).join(', '))),
        prev && h('p', { class: 'hint' }, `Изменение относительно скана от ${formatDate(prev.date, true)}.`),
        h('table', { class: 'scan-table' },
          h('thead', {}, h('tr', {}, h('th', {}, 'Показатель'), h('th', { class: 'num' }, 'Значение'), prev && h('th', { class: 'num' }, 'Изменение'))),
          h('tbody', {}, shown.map((k) => h('tr', {}, h('td', {}, BODY_FIELDS[k].label, h('span', { class: 'hint' }, ` ${BODY_FIELDS[k].de}`)), h('td', { class: 'num' }, value(w, k)), prev && h('td', { class: 'num' }, change(k)))))),
        h('div', { class: 'actions' }, button('Изменить', () => scanDialog(refresh, [{ ...w, editing: true }])),
          button('Удалить', async () => { if (confirm(`Удалить скан и вес за ${formatDate(w.date, true)}?`)) { await remove('weights', w.id); refresh(); } }, 'quiet'))));
    })),
    h('p', { class: 'hint' }, 'Результат зависит от еды, воды и нагрузки перед измерением. Сравнивайте сканы, сделанные в одинаковых условиях. Значения не являются диагнозом.'));
}
