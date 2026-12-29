import { activeProgram, remove, save, setValue, state, today } from '../store.js';
import { button, dialog, field, h, notice, numberInput, section, toast } from './dom.js';
import { EXERCISES, EQUIPMENT, getExercise, GROUPS, resolveExercise } from '../core/exercises.js';
import { exerciseHistory, usedExercises, workoutSets, workoutVolume } from '../core/stats.js';
import { nextTarget } from '../core/program.js';
import { formatDate, formatNumber, pad, parseNumber, plural, uid } from '../core/util.js';

const ui = { limit: 15 };
let rest = null;

export const SOURCES = { manual: 'запись', csv: 'CSV', json: 'JSON', health: 'Apple Health', screenshot: 'снимок экрана' };
const saveDraft = () => setValue('draft', state.draft).catch(() => toast('Черновик не сохранён: нет места или доступа к хранилищу.'));

export function gymView(refresh) {
  if (state.draft) return editor(refresh);
  const program = activeProgram();
  const next = program ? nextDay(program) : 0;
  return h('div', {}, h('h1', {}, 'Тренировка'),
    program
      ? section(program.name,
        h('p', { class: 'hint' }, 'Следующий день по порядку выделен.'),
        h('div', { class: 'stack' }, program.days.map((d, i) => button(d.name, () => start(refresh, program, i), i === next ? 'primary' : ''))))
      : notice('info', h('p', {}, 'Активной программы нет.'), h('a', { class: 'btn', href: '#plan' }, 'Создать программу')),
    button('Тренировка без программы', () => start(refresh)),
    historySection(refresh));
}

function nextDay(program) {
  const last = state.workouts.filter((w) => w.programId === program.id).sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`))[0];
  return last ? (last.dayIndex + 1) % program.days.length : 0;
}

function start(refresh, program, dayIndex) {
  const now = new Date();
  const day = program?.days[dayIndex];
  state.draft = {
    id: uid(), date: today(), time: `${pad(now.getHours())}:${pad(now.getMinutes())}`, startedAt: now.getTime(),
    source: 'manual', type: 'strength', title: day?.name ?? '', programId: program?.id, dayIndex: program ? dayIndex : undefined, note: '',
    entries: (day?.exercises ?? []).map((e) => {
      const target = nextTarget(e, state.workouts);
      return {
        exerciseId: e.exerciseId, name: getExercise(e.exerciseId, e.name).name, restSec: e.restSec,
        plan: `${e.sets} × ${e.repsMin}–${e.repsMax}${getExercise(e.exerciseId).timed ? ' с' : ''}`, hint: [target.reason, e.note].filter(Boolean).join(' '),
        sets: Array.from({ length: e.sets }, () => ({ weight: target.weight ?? '', reps: e.repsMin, done: false })),
      };
    }),
  };
  saveDraft();
  refresh();
  scrollTo(0, 0);
}

function edit(refresh, w) {
  state.draft = { ...structuredClone(w), editing: true, entries: structuredClone(w.entries).map((e) => ({ ...e, sets: e.sets.map((s) => ({ ...s, done: true })) })) };
  saveDraft();
  refresh();
  scrollTo(0, 0);
}

function editor(refresh) {
  const d = state.draft;
  const change = () => { saveDraft(); refresh(); };
  return h('div', {},
    h('h1', {}, d.editing ? 'Правка тренировки' : d.title || 'Тренировка'),
    h('div', { class: 'inline' },
      field('Дата', h('input', { type: 'date', value: d.date, max: today(), onchange: (e) => { if (e.target.value) { d.date = e.target.value; saveDraft(); } } })),
      field('Название', h('input', { type: 'text', value: d.title, maxlength: 120, oninput: (e) => { d.title = e.target.value; saveDraft(); } }))),
    d.entries.map((entry, i) => entryCard(entry, i, change)),
    button('Добавить упражнение', () => pickExercise((ex) => {
      const last = exerciseHistory(state.workouts, ex.exerciseId).at(-1)?.sets.at(-1);
      d.entries.push({ ...ex, restSec: 90, sets: [{ weight: last?.weight ?? '', reps: last?.reps ?? '', done: Boolean(d.editing) }] });
      change();
    })),
    field('Заметка', h('textarea', { rows: 2, maxlength: 2000, value: d.note ?? '', oninput: (e) => { d.note = e.target.value; saveDraft(); } })),
    h('div', { class: 'actions' },
      button(d.editing ? 'Сохранить' : 'Завершить', () => finish(refresh), 'primary'),
      button(d.editing ? 'Отменить правку' : 'Удалить черновик', async () => {
        if (!d.editing && d.entries.some((e) => e.sets.some((s) => s.done)) && !confirm('Удалить черновик с выполненными подходами?')) return;
        stopRest();
        await setValue('draft', null);
        refresh();
      }, 'quiet')));
}

function entryCard(entry, index, change) {
  const d = state.draft;
  const ex = getExercise(entry.exerciseId, entry.name);
  const last = exerciseHistory(state.workouts.filter((w) => w.id !== d.id), entry.exerciseId).at(-1);
  return h('section', { class: 'card' },
    h('div', { class: 'card-head' }, h('div', {}, h('h2', {}, ex.name), ex.de && h('span', { class: 'hint' }, ex.de)),
      button('Убрать', () => {
        if (!d.editing && entry.sets.some((s) => s.done) && !confirm(`Убрать «${ex.name}» с выполненными подходами?`)) return;
        d.entries.splice(index, 1); change();
      }, 'quiet')),
    entry.plan && h('p', {}, `План: ${entry.plan}. `, h('span', { class: 'hint' }, entry.hint)),
    last && h('p', { class: 'hint' }, `Прошлый раз, ${formatDate(last.date)}: ${last.sets.map((s) => `${formatNumber(s.weight, 2)}×${s.reps}`).join(', ')}`),
    h('div', { class: 'sets' },
      h('div', { class: 'set set-head' }, h('span', {}, '№'), h('span', {}, 'Вес, кг'), h('span', {}, ex.timed ? 'Секунды' : 'Повторения'), h('span', {}, 'Готово')),
      entry.sets.map((s, i) => h('div', { class: `set ${s.done ? 'done' : ''}` },
        h('span', { class: 'num' }, i + 1),
        numberInput(s.weight, (v) => { s.weight = v; saveDraft(); }, { 'aria-label': `Вес, подход ${i + 1}` }),
        numberInput(s.reps, (v) => { s.reps = v; saveDraft(); }, { 'aria-label': `Повторения, подход ${i + 1}`, inputmode: 'numeric' }),
        h('input', {
          type: 'checkbox', checked: s.done, 'aria-label': `Подход ${i + 1} выполнен`,
          onchange: (e) => {
            if (e.target.checked && !(parseNumber(s.reps) > 0)) { e.target.checked = false; toast('Укажите повторения.'); return; }
            s.done = e.target.checked;
            e.target.closest('.set').classList.toggle('done', s.done);
            saveDraft();
            if (s.done && !d.editing) startRest(entry.restSec ?? 90);
          },
        })))),
    h('div', { class: 'actions' },
      button('Добавить подход', () => {
        const prev = entry.sets.at(-1);
        entry.sets.push({ weight: prev?.weight ?? '', reps: prev?.reps ?? '', done: Boolean(d.editing) });
        change();
      }),
      entry.sets.length > 1 && button('Удалить последний', () => { entry.sets.pop(); change(); }, 'quiet')));
}

async function finish(refresh) {
  const d = state.draft;
  const entries = d.entries.map((e) => ({
    exerciseId: e.exerciseId, name: e.name,
    sets: e.sets.filter((s) => s.done).map((s) => ({ weight: Math.max(0, parseNumber(s.weight) ?? 0), reps: Math.round(parseNumber(s.reps) ?? 0) })).filter((s) => s.reps > 0),
  })).filter((e) => e.sets.length);
  const open = d.entries.reduce((n, e) => n + e.sets.filter((s) => !s.done).length, 0);
  if (!entries.length && !(d.editing && !d.entries.length)) { toast('Нет выполненных подходов.'); return; }
  if (open && !confirm(`${open} ${plural(open, 'подход не отмечен', 'подхода не отмечены', 'подходов не отмечены')} и не ${open === 1 ? 'сохранится' : 'сохранятся'}. Завершить?`)) return;
  const { editing, startedAt, ...rec } = d;
  if (startedAt && !editing && d.date === today()) rec.minutes = Math.max(1, Math.min(300, Math.round((Date.now() - startedAt) / 60000)));
  stopRest();
  await save('workouts', { ...rec, entries });
  await setValue('draft', null);
  toast('Тренировка сохранена.');
  refresh();
  scrollTo(0, 0);
}

function pickExercise(onpick) {
  dialog('Упражнение', (close) => {
    let query = '';
    const used = new Map(usedExercises(state.workouts).map((e, i) => [e.exerciseId, i]));
    const custom = usedExercises(state.workouts).filter((e) => e.exerciseId.startsWith('x:')).map((e) => ({ ...getExercise(e.exerciseId, e.name), equipment: '' }));
    const all = [...custom, ...EXERCISES].sort((a, b) => (used.get(a.id) ?? 999) - (used.get(b.id) ?? 999));
    const list = h('div', { class: 'picker' });
    const pick = (ex) => { close(); onpick(ex); };
    const draw = () => {
      const q = query.trim().toLowerCase();
      const found = all.filter((e) => !q || [e.name, e.de, GROUPS[e.group], ...e.aliases].join(' ').toLowerCase().includes(q));
      list.replaceChildren(...found.map((e) => h('button', { type: 'button', class: 'pick', onclick: () => pick({ exerciseId: e.id, name: e.name }) },
        h('strong', {}, e.name), h('span', { class: 'hint' }, [e.de, GROUPS[e.group], EQUIPMENT[e.equipment]].filter(Boolean).join(', ')))));
      if (q && !found.length) list.append(button(`Добавить своё: ${query.trim()}`, () => pick(resolveExercise(query)), 'primary'));
    };
    draw();
    return h('div', {}, field('Поиск на русском, немецком или английском', h('input', { type: 'search', oninput: (e) => { query = e.target.value; draw(); } })), list);
  });
}

function historySection(refresh) {
  const all = [...state.workouts].sort((a, b) => `${b.date}${b.time ?? ''}`.localeCompare(`${a.date}${a.time ?? ''}`));
  if (!all.length) return null;
  const TYPE = { visit: 'Посещение зала', cardio: 'Кардио', strength: 'Тренировка', other: 'Активность' };
  return section('История',
    h('ul', { class: 'list' }, all.slice(0, ui.limit).map((w) => h('li', {}, h('details', {},
      h('summary', {}, h('span', {}, `${formatDate(w.date, true)} `, h('strong', {}, w.title || TYPE[w.type])),
        h('span', { class: 'hint' }, [
          w.entries.length && `${workoutSets(w)} ${plural(workoutSets(w), 'подход', 'подхода', 'подходов')}`,
          workoutVolume(w) > 0 && `${formatNumber(workoutVolume(w))} кг`, w.minutes && `${w.minutes} мин`, w.kcal && `${w.kcal} ккал`, SOURCES[w.source],
        ].filter(Boolean).join(', '))),
      w.entries.map((e) => h('p', {}, `${getExercise(e.exerciseId, e.name).name}: `, h('span', { class: 'num' }, e.sets.map((s) => `${formatNumber(s.weight, 2)}×${s.reps}`).join(', ')))),
      w.note && h('p', { class: 'hint' }, w.note),
      h('div', { class: 'actions' }, button('Изменить', () => edit(refresh, w)),
        button('Удалить', async () => { if (confirm(`Удалить тренировку от ${formatDate(w.date, true)}?`)) { await remove('workouts', w.id); refresh(); } }, 'quiet')))))),
    all.length > ui.limit && button('Показать ещё', () => { ui.limit += 30; refresh(); }));
}

// Таймер отдыха считает от времени окончания, поэтому не сбивается при блокировке экрана.
function startRest(seconds) {
  stopRest();
  const until = Date.now() + seconds * 1000;
  const label = h('span', { class: 'num' });
  const bar = h('div', { class: 'rest', role: 'timer' }, label, button('Пропустить', stopRest, 'quiet'));
  const tick = () => {
    const left = Math.ceil((until - Date.now()) / 1000);
    if (left > 0) { label.textContent = `Отдых ${Math.floor(left / 60)}:${pad(left % 60)}`; return; }
    clearInterval(rest.timer);
    label.textContent = 'Отдых окончен';
    navigator.vibrate?.(300);
  };
  document.body.append(bar);
  rest = { bar, timer: setInterval(tick, 500) };
  tick();
}

function stopRest() {
  if (!rest) return;
  clearInterval(rest.timer);
  rest.bar.remove();
  rest = null;
}
