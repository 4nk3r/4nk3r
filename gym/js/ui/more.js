import { ask, eraseEverything, fullProfile, latestWeight, saveAll, saveWeight, setValue, state, today } from '../store.js';
import { button, field, h, notice, numberInput, readImage, section, select, shareFile, toast } from './dom.js';
import { SOURCES } from './gym.js';
import { scanImport } from './scan.js';
import { hasBody } from '../core/body.js';
import { DEFAULT_MODEL, listModels } from '../ai/gemini.js';
import { readScreenshots, screenshotRequest } from '../ai/tasks.js';
import { dedupe, importCsv, importJson } from '../core/importers.js';
import { importHealthStream, importHealthZip } from '../core/health.js';
import { makeBackup, readBackup } from '../core/backup.js';
import { ACTIVITY, GOALS, nutritionTargets } from '../core/nutrition.js';
import { workoutSets } from '../core/stats.js';
import { formatDate, formatNumber, parseNumber, plural, round } from '../core/util.js';

const ui = { busy: '', error: '', preview: null, skip: new Set(), models: null, keyStatus: '' };

export function moreView(refresh) {
  return h('div', {}, h('h1', {}, 'Данные и настройки'), importSection(refresh), profileSection(refresh), aiSection(refresh), backupSection(refresh), aboutSection());
}

// Импорт

async function readFile(file, progress) {
  const name = file.name.toLowerCase();
  if (name.endsWith('.zip')) return importHealthZip(file, progress);
  if (name.endsWith('.xml')) return importHealthStream(file.stream(), progress);
  if (name.endsWith('.json')) {
    const data = JSON.parse(await file.text());
    if (data?.app === 'gym') throw new Error('Это резервная копия. Восстановите её в разделе «Резервная копия».');
    return importJson(data, name);
  }
  if (/\.(csv|tsv|txt)$/.test(name)) return importCsv(await file.text(), name);
  throw new Error(`Формат файла ${file.name} не поддерживается. Подходят ZIP, XML, CSV и JSON.`);
}

function importSection(refresh) {
  if (ui.preview) return previewSection(refresh);
  const run = async (label, job) => {
    ui.busy = label; ui.error = ''; refresh();
    try {
      const found = dedupe(await job(), state);
      ui.preview = found;
      ui.skip = new Set();
    } catch (e) {
      ui.error = e instanceof SyntaxError ? 'Файл JSON повреждён.' : e.message;
    }
    ui.busy = ''; refresh();
  };
  const fromFile = (file) => run('Чтение файла', () => readFile(file, (n) => {
    const el = document.getElementById('import-progress');
    if (el) el.textContent = `Прочитано ${formatNumber(n / 1048576)} МБ`;
  }));
  const fromImages = (files) => run('Распознавание снимков', async () => {
    const images = await Promise.all(files.map((f) => readImage(f, 1800)));
    return readScreenshots((await ask(screenshotRequest({ images, today: today() }))).data, today());
  });
  const picker = (label, accept, multiple, onfiles) => h('label', { class: `btn ${ui.busy ? 'disabled' : ''}` }, label,
    h('input', { type: 'file', accept, multiple, disabled: Boolean(ui.busy), class: 'visually-hidden', onchange: (e) => { if (e.target.files.length) onfiles([...e.target.files]); } }));
  return section('Импорт статистики',
    h('p', {}, 'У XTRAFIT нет открытого API, поэтому данные загружаются одним из способов ниже. Повторная загрузка не создаёт дубликатов.'),
    h('dl', { class: 'ways' },
      h('dt', {}, 'Тренировки из приложения XTRAFIT'),
      h('dd', {}, h('p', { class: 'hint' }, 'До 6 снимков экрана за раз. Распознаёт Gemini. Перед отправкой обрежьте имя и номер договора.'),
        picker('Выбрать снимки тренировок', 'image/*', true, (f) => { if (f.length > 6) toast('Обработаны первые 6 снимков.'); fromImages(f.slice(0, 6)); })),
      h('dt', {}, 'Скан тела XTRA SCAN (InBody)'),
      h('dd', {}, scanImport(refresh)),
      h('dt', {}, 'Файл'),
      h('dd', {}, h('p', { class: 'hint' }, 'Apple Health: приложение «Здоровье», профиль, «Экспортировать медданные»; если InBody передаёт туда данные, загрузятся также вес, доля жира и безжировая масса. Также CSV или JSON, включая выгрузку InBody и ответ XTRAFIT на запрос данных. Файл обрабатывается на устройстве.'),
        picker('Выбрать файл', '.zip,.xml,.csv,.tsv,.txt,.json', false, ([f]) => fromFile(f)))),
    ui.busy && notice('info', `${ui.busy}. `, h('span', { id: 'import-progress' })),
    ui.error && notice('error', ui.error),
    requestLetter());
}

function requestLetter() {
  const letter = 'Betreff: Auskunft und Datenübertragbarkeit nach Art. 15 und Art. 20 DSGVO\n\n'
    + 'Sehr geehrte Damen und Herren,\n\n'
    + 'hiermit verlange ich Auskunft über die zu meiner Person verarbeiteten Daten gemäß Art. 15 DSGVO einschließlich einer Kopie dieser Daten.\n\n'
    + 'Zusätzlich verlange ich gemäß Art. 20 DSGVO die Herausgabe der von mir bereitgestellten Daten in einem strukturierten, gängigen und maschinenlesbaren Format (CSV oder JSON). '
    + 'Dies betrifft insbesondere Check-ins, Trainingspläne, Ergebnisse der Körperanalyse (XTRA SCAN / InBody) sowie Trainings- und Gerätedaten (Datum, Übung, Gewicht, Wiederholungen), auch soweit sie bei Auftragsverarbeitern wie der EGYM SE gespeichert sind.\n\n'
    + 'Bitte antworten Sie innerhalb der Frist des Art. 12 Abs. 3 DSGVO von einem Monat.\n\n'
    + 'Mitgliedsnummer: [bitte ergänzen]\nName, Geburtsdatum: [bitte ergänzen]\n\nMit freundlichen Grüßen';
  return h('details', {}, h('summary', {}, 'Письмо в XTRAFIT с запросом данных'),
    h('p', { class: 'hint' }, 'Адрес: datenschutz@xtrafit.de. Срок ответа один месяц, в сложных случаях возможно продление ещё на два месяца (ст. 12 абз. 3 DSGVO). Дополните поля в скобках.'),
    h('pre', { class: 'letter', lang: 'de' }, letter),
    button('Скопировать', async () => { try { await navigator.clipboard.writeText(letter); toast('Текст скопирован.'); } catch { toast('Копирование недоступно, выделите текст вручную.'); } }));
}

function previewSection(refresh) {
  const p = ui.preview;
  const close = () => { ui.preview = null; refresh(); };
  const chosen = () => p.workouts.filter((w) => !ui.skip.has(w.id));
  const custom = [...new Set(p.workouts.flatMap((w) => w.entries.filter((e) => e.exerciseId.startsWith('x:')).map((e) => e.name)))];
  const store = async () => {
    const n = chosen().length;
    await saveAll({ workouts: chosen(), weights: p.weights });
    toast(`Загружено тренировок: ${n}, взвешиваний: ${p.weights.length}.`);
    close();
  };
  const shown = p.workouts.slice(0, 100);
  const empty = !p.workouts.length && !p.weights.length;
  return section('Проверка перед загрузкой',
    h('p', {}, `Новых тренировок: ${p.workouts.length}. Взвешиваний: ${p.weights.length}, из них со сканом тела: ${p.weights.filter(hasBody).length}. Уже есть и пропущено: ${p.duplicates}.`),
    p.warnings.map((w) => notice('info', w)),
    custom.length > 0 && notice('info', `Не найдены в каталоге и будут добавлены как свои упражнения: ${custom.slice(0, 20).join(', ')}${custom.length > 20 ? ` и ещё ${custom.length - 20}` : ''}.`),
    h('ul', { class: 'list' }, shown.map((w) => h('li', {}, h('label', { class: 'check top' },
      h('input', { type: 'checkbox', checked: !ui.skip.has(w.id), onchange: (e) => { if (e.target.checked) ui.skip.delete(w.id); else ui.skip.add(w.id); } }),
      h('span', {}, h('strong', {}, `${formatDate(w.date, true)} ${w.title}`), h('br'),
        h('span', { class: 'hint' }, w.entries.length
          ? w.entries.map((e) => `${e.name}: ${e.sets.map((s) => `${formatNumber(s.weight, 2)}×${s.reps}`).join(', ')}`).join('; ')
          : [w.type === 'visit' ? 'посещение' : SOURCES[w.source], w.minutes && `${w.minutes} мин`, w.kcal && `${w.kcal} ккал`].filter(Boolean).join(', '))))))),
    p.workouts.length > shown.length && h('p', { class: 'hint' }, `Показаны последние ${shown.length}, загружены будут все.`),
    h('div', { class: 'actions' }, !empty && button('Загрузить', store, 'primary'), button(empty ? 'Закрыть' : 'Отмена', close, 'quiet')));
}

// Профиль

function profileSection(refresh) {
  const p = state.profile;
  const set = (patch) => { setValue('profile', { ...state.profile, ...patch }); target.replaceChildren(...describe()); };
  const inRange = (v, lo, hi) => { const n = parseNumber(v); return n >= lo && n <= hi ? n : undefined; };
  const describe = () => {
    const t = nutritionTargets(fullProfile());
    return t
      ? [h('p', {}, `Цель: ${formatNumber(t.kcal)} ккал, белок ${t.protein} г, жиры ${t.fat} г, углеводы ${t.carbs} г. Основной обмен: ${formatNumber(t.bmr)} ккал${t.fromScan ? ', рассчитан по безжировой массе из скана тела' : ''}.`), ...t.notes.map((n) => notice('info', n))]
      : [h('p', { class: 'hint' }, 'Для расчёта нужны пол, возраст, рост и вес.')];
  };
  const target = h('div', {}, describe());
  const weight = latestWeight();
  return section('Профиль и цели питания',
    h('div', { class: 'inline' },
      field('Пол для расчёта', select({ '': 'Не указан', m: 'Мужской', f: 'Женский' }, p.sex, (sex) => set({ sex }))),
      field('Возраст', numberInput(p.age, (v) => set({ age: inRange(v, 12, 100) }), { inputmode: 'numeric' }))),
    h('div', { class: 'inline' },
      field('Рост, см', numberInput(p.height, (v) => set({ height: inRange(v, 100, 230) }), { inputmode: 'numeric' })),
      field('Вес, кг', numberInput(weight?.kg, () => {}, {
        onchange: async (e) => {
          const n = inRange(e.target.value, 25, 350);
          if (!n) { toast('Укажите вес от 25 до 350 кг.'); return; }
          await saveWeight(today(), round(n, 1));
          target.replaceChildren(...describe());
        },
      }))),
    field('Активность вне зала', select(Object.fromEntries(Object.entries(ACTIVITY).map(([k, v]) => [k, v.label])), p.activity, (activity) => set({ activity }))),
    field('Цель', select(GOALS, p.goal, (goal) => set({ goal }))),
    field('Своя цель, ккал', numberInput(p.kcalOverride, (v) => set({ kcalOverride: inRange(v, 800, 8000) }), { inputmode: 'numeric' }), 'Пусто: расчёт по скану тела не старше 180 дней, без него по формуле Миффлина и Сан-Жеора.'),
    target);
}

// ИИ

function aiSection(refresh) {
  let key = '';
  const check = async (value) => {
    ui.keyStatus = 'Проверка ключа'; refresh();
    try {
      ui.models = await listModels(value);
      ui.keyStatus = `Ключ работает. Доступно моделей: ${ui.models.length}.`;
      if (value !== state.apiKey) await setValue('apiKey', value);
    } catch (e) {
      ui.keyStatus = e.message;
    }
    refresh();
  };
  const model = state.settings.model ?? DEFAULT_MODEL;
  const models = [...new Set([DEFAULT_MODEL, model, ...(ui.models ?? [])])];
  return section('Gemini',
    h('p', {}, state.apiKey ? `Ключ сохранён на этом устройстве, окончание: ${state.apiKey.slice(-4)}.` : 'Ключ не задан. Без него работают дневники, импорт файлов и статистика.'),
    h('form', { onsubmit: (e) => { e.preventDefault(); if (key.trim()) check(key.trim()); } },
      field(state.apiKey ? 'Заменить ключ' : 'Ключ API', h('input', { type: 'password', autocomplete: 'off', oninput: (e) => { key = e.target.value; } }), 'Создаётся в Google AI Studio. Не сохраняется в репозитории и резервной копии.'),
      h('div', { class: 'actions' }, h('button', { class: 'btn primary', type: 'submit' }, 'Проверить и сохранить'),
        state.apiKey && button('Проверить текущий', () => check(state.apiKey)),
        state.apiKey && button('Удалить ключ', async () => { await setValue('apiKey', ''); ui.keyStatus = ''; ui.models = null; refresh(); }, 'quiet'))),
    ui.keyStatus && notice('info', ui.keyStatus),
    field('Модель', select(Object.fromEntries(models.map((m) => [m, m])), model, (v) => setValue('settings', { ...state.settings, model: v })), 'Полный список появляется после проверки ключа. При исчерпании лимита используется запасная модель.'));
}

// Резервная копия

function backupSection(refresh) {
  const restore = async (file) => {
    try {
      const b = readBackup(JSON.parse(await file.text()));
      const n = b.workouts.length;
      if (!confirm(`Восстановить копию: ${n} ${plural(n, 'тренировка', 'тренировки', 'тренировок')}, ${b.meals.length} записей о питании? Совпадающие записи и профиль будут заменены.`)) return;
      await saveAll({ workouts: b.workouts, meals: b.meals, weights: b.weights, programs: b.programs });
      if (b.profile) await setValue('profile', { ...state.profile, ...b.profile });
      if (b.settings) await setValue('settings', b.settings);
      if (b.analysis) await setValue('analysis', b.analysis);
      toast(b.skipped ? `Восстановлено. Повреждённых записей пропущено: ${b.skipped}.` : 'Копия восстановлена.');
      refresh();
    } catch (e) {
      toast(e instanceof SyntaxError ? 'Файл повреждён.' : e.message);
    }
  };
  const last = state.settings.lastBackup;
  return section('Резервная копия',
    h('p', {}, 'Данные хранятся только в этом браузере. При его очистке или потере телефона восстановить их можно только из копии.'),
    h('p', { class: 'hint' }, last ? `Последняя копия: ${formatDate(last, true)}.` : 'Копий ещё не было.'),
    h('div', { class: 'actions' },
      button('Сохранить копию', async () => {
        if (await shareFile(`gym-${today()}.json`, JSON.stringify(makeBackup(state)))) { await setValue('settings', { ...state.settings, lastBackup: today() }); refresh(); }
      }, 'primary'),
      h('label', { class: 'btn' }, 'Восстановить', h('input', { type: 'file', accept: '.json,application/json', class: 'visually-hidden', onchange: (e) => { if (e.target.files[0]) restore(e.target.files[0]); e.target.value = ''; } })),
      button('Удалить все данные', async () => {
        const sets = state.workouts.reduce((s, w) => s + workoutSets(w), 0);
        if (!confirm(`Удалить все данные без возможности восстановления? Тренировок: ${state.workouts.length}, подходов: ${sets}, записей о питании: ${state.meals.length}.`)) return;
        await eraseEverything();
        ui.keyStatus = ''; ui.models = null;
        toast('Все данные удалены.');
        refresh();
      }, 'danger')));
}

const aboutSection = () => section('Границы применения',
  h('ul', { class: 'evidence' },
    h('li', {}, 'Приложение предназначено для личного учёта тренировок и питания. Оно не ставит диагнозов и не заменяет врача или тренера.'),
    h('li', {}, 'Калории, расчётный максимум и рекомендуемые веса являются оценками.'),
    h('li', {}, 'В Gemini отправляются только: описание и фото еды, выбранные снимки экрана и скана тела, факты для разбора и условия программы. Google обрабатывает их по условиям Gemini API; использование API разрешено с 18 лет.'),
    h('li', {}, 'Приложение не связано с XTRAFIT, EGYM и Google.')));
