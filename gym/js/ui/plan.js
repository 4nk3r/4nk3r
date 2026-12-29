import { activeProgram, ask, factsInput, fullProfile, remove, save, setValue, state, today } from '../store.js';
import { button, field, h, notice, section, select, toast } from './dom.js';
import { createProgram } from '../ai/tasks.js';
import { buildFacts } from '../core/facts.js';
import { allowedExercises, estimateMinutes, LEVELS, nextTarget } from '../core/program.js';
import { EQUIPMENT, EXERCISES, getExercise, LIMITS } from '../core/exercises.js';
import { GOALS } from '../core/nutrition.js';
import { dayNumber, formatDate, formatNumber, isoDate, plural } from '../core/util.js';

const ui = { form: false, wishes: '', busy: 0, error: '', problems: [], preview: null };

export function planView(refresh) {
  const program = activeProgram();
  const showForm = ui.form || !program;
  return h('div', {}, h('h1', {}, 'Программа'),
    ui.preview ? previewSection(refresh)
      : showForm ? formSection(refresh, program)
        : [programSection(program, true), h('div', { class: 'actions' },
          button('Составить новую', () => { ui.form = true; refresh(); }, 'primary'),
          button('Удалить программу', async () => { if (confirm(`Удалить программу «${program.name}»? Записанные тренировки останутся.`)) { await remove('programs', program.id); refresh(); } }, 'quiet'))]);
}

function programSection(program, active) {
  const created = active ? isoDate(new Date(program.createdAt)) : null;
  const week = active ? Math.floor((dayNumber(today()) - dayNumber(created)) / 7) + 1 : 0;
  return section(program.name,
    h('p', { class: 'hint' }, active
      ? week > program.weeks ? `Срок программы (${program.weeks} ${plural(program.weeks, 'неделя', 'недели', 'недель')}) истёк. Составьте новую.` : `Неделя ${week} из ${program.weeks}, начата ${formatDate(created, true)}.`
      : `Длительность: ${program.weeks} ${plural(program.weeks, 'неделя', 'недели', 'недель')}.`),
    h('p', {}, program.rationale),
    program.days.map((d) => h('div', { class: 'card' },
      h('div', { class: 'card-head' }, h('h2', {}, d.name), h('span', { class: 'hint' }, `около ${estimateMinutes(d)} мин`)),
      h('ol', { class: 'plan' }, d.exercises.map((e) => {
        const t = nextTarget(e, state.workouts);
        const ex = getExercise(e.exerciseId, e.name);
        return h('li', {}, h('div', { class: 'plan-row' }, h('strong', {}, ex.name), h('span', { class: 'num' }, `${e.sets} × ${e.repsMin}–${e.repsMax}${ex.timed ? ' с' : ''}${t.weight ? `, ${formatNumber(t.weight, 2)} кг` : ''}`)),
          h('p', { class: 'hint' }, [[ex.de, `отдых ${e.restSec} с`].filter(Boolean).join(', '), e.note].filter(Boolean).join('. ')),
          h('p', { class: 'hint' }, t.reason));
      })))));
}

function previewSection(refresh) {
  const { program, warnings } = ui.preview;
  return [
    notice('info', 'Проверка пройдена: упражнения разрешены, объём и время в пределах правил. Программа ещё не сохранена.'),
    warnings.length > 0 && notice('info', h('ul', {}, warnings.map((w) => h('li', {}, w)))),
    programSection(program, false),
    h('div', { class: 'actions' },
      button('Принять программу', async () => {
        await save('programs', { ...program, createdAt: Date.now() });
        ui.preview = null; ui.form = false;
        toast('Программа сохранена.'); refresh(); scrollTo(0, 0);
      }, 'primary'),
      button('Отклонить', () => { ui.preview = null; ui.form = true; refresh(); }))];
}

const toggle = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

function formSection(refresh, program) {
  const p = state.profile;
  const set = (patch, redraw = false) => { setValue('profile', { ...state.profile, ...patch }); if (redraw) refresh(); };
  const checks = (options, key) => h('div', { class: 'checks' }, Object.entries(options).map(([v, label]) => h('label', { class: 'check' },
    h('input', { type: 'checkbox', checked: p[key].includes(v), onchange: () => set({ [key]: toggle(state.profile[key], v) }, true) }), label)));
  const available = allowedExercises(p).length;
  const generate = async () => {
    const profile = fullProfile();
    ui.busy = 1; ui.error = ''; ui.problems = []; refresh();
    try {
      ui.preview = await createProgram({
        generate: ask, profile, wishes: ui.wishes, facts: buildFacts(factsInput(), today()),
        onAttempt: (n) => { ui.busy = n; refresh(); },
      });
    } catch (e) {
      ui.error = e.message;
      ui.problems = e.problems ?? [];
    }
    ui.busy = 0; refresh();
    if (ui.preview) scrollTo(0, 0);
  };
  return section('Условия',
    field('Цель', select(GOALS, p.goal, (goal) => set({ goal }))),
    field('Опыт', select(LEVELS, p.level, (level) => set({ level }))),
    h('div', { class: 'inline' },
      field('Дней в неделю', select({ 1: '1', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6' }, String(p.daysPerWeek), (v) => set({ daysPerWeek: Number(v) }))),
      field('Время, мин', select({ 30: '30', 45: '45', 60: '60', 75: '75', 90: '90', 120: '120' }, String(p.minutes), (v) => set({ minutes: Number(v) })))),
    h('fieldset', {}, h('legend', {}, 'Доступное оборудование'), checks(Object.fromEntries(Object.entries(EQUIPMENT).filter(([k]) => k !== 'bodyweight')), 'equipment')),
    h('fieldset', {}, h('legend', {}, 'Исключить упражнения с нагрузкой на'), checks(LIMITS, 'limits'),
      h('p', { class: 'hint' }, 'Отбор выполняется на устройстве, список ограничений в Gemini не отправляется. При боли или травме сначала нужен врач.')),
    h('details', {}, h('summary', {}, `Исключить отдельные упражнения (${p.excluded.length})`), checks(Object.fromEntries(EXERCISES.map((e) => [e.id, e.name])), 'excluded')),
    field('Пожелания', h('textarea', { rows: 2, value: ui.wishes, placeholder: 'Акцент на спину, без суперсетов', oninput: (e) => { ui.wishes = e.target.value; } }), 'Этот текст отправляется в Gemini.'),
    h('p', { class: 'hint' }, `Доступно упражнений: ${available}.`),
    ui.error && notice('error', ui.error, ui.problems.length > 0 && h('ul', {}, ui.problems.map((x) => h('li', {}, x)))),
    h('div', { class: 'actions' },
      button(ui.busy ? `Составление, попытка ${ui.busy} из 3` : 'Составить программу', generate, 'primary', { disabled: ui.busy > 0 || available < 5 }),
      program && button('Отмена', () => { ui.form = false; refresh(); }, 'quiet')));
}
