import { ask, activeProgram, factsInput, fullProfile, latestWeight, remove, save, setValue, state, today } from '../store.js';
import { button, field, h, notice, numberInput, section, select, toast } from './dom.js';
import { barChart, lineChart, rowBars } from './charts.js';
import { addDays, dayNumber, formatDate, formatNumber, parseNumber, plural, round, weekStart } from '../core/util.js';
import { exerciseHistory, exerciseTrend, muscleSets, usedExercises, weeklySummary } from '../core/stats.js';
import { dayTotals, nutritionTargets } from '../core/nutrition.js';
import { buildFacts } from '../core/facts.js';
import { analysisRequest, FINDING_KINDS, readAnalysis } from '../ai/tasks.js';
import { GROUPS } from '../core/exercises.js';

const ui = { metric: 'sessions', exercise: '', busy: false, error: '' };
const TREND = { up: 'Рост', flat: 'Без изменений', down: 'Спад' };

export function homeView(refresh) {
  const now = today();
  const weeks = weeklySummary(state.workouts, 12, now);
  const week = weeks.at(-1);
  const program = activeProgram();
  const weight = latestWeight();
  const target = nutritionTargets(fullProfile());
  const kcal = dayTotals(state.meals, now).kcal;

  const tile = (label, value, note) => h('div', { class: 'tile' }, h('span', { class: 'tile-label' }, label), h('strong', {}, value), h('span', { class: 'hint' }, note));
  const parts = [
    h('h1', {}, 'Обзор'),
    h('div', { class: 'tiles' },
      tile('Тренировки', program ? `${week.sessions} из ${program.days.length}` : String(week.sessions), 'на этой неделе'),
      tile('Объём', `${formatNumber(week.volume)} кг`, 'на этой неделе'),
      tile('Питание', `${formatNumber(kcal)} ккал`, target ? `цель ${formatNumber(target.kcal)}` : 'цель не задана'),
      tile('Вес тела', weight ? `${formatNumber(weight.kg, 1)} кг` : 'Нет данных', weight ? formatDate(weight.date, true) : 'добавьте ниже')),
  ];
  if (!state.workouts.length) {
    parts.push(notice('info', h('p', {}, 'Тренировок пока нет. Загрузите историю или запишите первую тренировку.'),
      h('div', { class: 'actions' }, h('a', { class: 'btn primary', href: '#more' }, 'Импорт данных'), h('a', { class: 'btn', href: '#gym' }, 'Начать тренировку'))));
  } else {
    parts.push(analysisSection(refresh, now), activitySection(refresh, weeks), exerciseSection(refresh, now), muscleSection(now));
  }
  parts.push(weightSection(refresh, now));
  return h('div', {}, parts);
}

function analysisSection(refresh, now) {
  const facts = buildFacts(factsInput(), now);
  const a = state.analysis;
  const run = async () => {
    ui.busy = true; ui.error = ''; refresh();
    try {
      const { data, model } = await ask(analysisRequest({ facts, profile: fullProfile() }));
      const result = readAnalysis(data, facts);
      if (!result.findings.length) throw new Error('ИИ не дал выводов, подтверждённых вашими данными. Повторите запрос.');
      await setValue('analysis', { ...result, date: now, model });
    } catch (e) {
      ui.error = e.message;
    }
    ui.busy = false; refresh();
  };
  const age = a ? dayNumber(now) - dayNumber(a.date) : null;
  return section('Разбор',
    a && h('div', {},
      h('p', { class: 'hint' }, `${formatDate(a.date, true)}${age >= 7 ? `, ${age} ${plural(age, 'день', 'дня', 'дней')} назад: данные могли измениться` : ''}`),
      h('p', {}, a.summary),
      h('ol', { class: 'findings' }, a.findings.map((f) => h('li', {},
        h('span', { class: `tag ${f.kind}` }, FINDING_KINDS[f.kind] ?? ''),
        h('strong', {}, f.title), h('p', {}, f.action),
        h('ul', { class: 'evidence' }, f.evidence.map((t) => h('li', {}, t))))))),
    ui.error && notice('error', ui.error),
    facts.length < 2
      ? h('p', { class: 'hint' }, 'Для разбора нужна хотя бы одна полная неделя тренировок или записи о питании и весе.')
      : [button(ui.busy ? 'Анализ выполняется' : a ? 'Обновить разбор' : 'Сделать разбор', run, 'primary', { disabled: ui.busy }),
        h('details', {}, h('summary', {}, 'Какие данные получит Gemini'), h('ul', { class: 'evidence' }, facts.map((f) => h('li', {}, f.text))),
          h('p', { class: 'hint' }, 'Кроме этого отправляются цель и опыт. Имя, возраст, рост и ограничения по здоровью не отправляются.'))]);
}

const METRICS = { sessions: ['Тренировки по неделям', 'трен.'], volume: ['Объём по неделям', 'кг'], sets: ['Подходы по неделям', 'подх.'] };

function activitySection(refresh, weeks) {
  const [title, unit] = METRICS[ui.metric];
  return section('Активность',
    h('div', { class: 'segmented', role: 'group', 'aria-label': 'Показатель' }, Object.entries({ sessions: 'Тренировки', volume: 'Объём', sets: 'Подходы' })
      .map(([k, label]) => button(label, () => { ui.metric = k; refresh(); }, '', { 'aria-pressed': String(ui.metric === k) }))),
    barChart({ title, unit, items: weeks.map((w) => ({ tick: formatDate(w.start), label: `${formatDate(w.start)}–${formatDate(w.end, true)}`, value: w[ui.metric] })) }));
}

function exerciseSection(refresh, now) {
  const used = usedExercises(state.workouts);
  if (!used.length) return null;
  if (!used.some((e) => e.exerciseId === ui.exercise)) ui.exercise = used[0].exerciseId;
  const history = exerciseHistory(state.workouts, ui.exercise);
  const maxes = history.filter((x) => x.e1rm !== null);
  const loaded = maxes.length > 0;
  const items = (loaded ? maxes : history).map((x) => ({
    date: x.date, value: loaded ? x.e1rm : x.topReps, note: x.sets.map((s) => (s.weight ? `${formatNumber(s.weight, 2)}×${s.reps}` : s.reps)).join(', '),
  }));
  const t = exerciseTrend(state.workouts, ui.exercise, now);
  return section('Прогресс в упражнении',
    field('Упражнение', select(Object.fromEntries(used.map((e) => [e.exerciseId, `${e.name} (${e.count})`])), ui.exercise, (v) => { ui.exercise = v; refresh(); })),
    lineChart({ title: loaded ? 'Расчётный максимум на одно повторение' : 'Лучший подход', unit: loaded ? 'кг' : 'повт.', items }),
    h('p', { class: 'hint' }, t.status === 'insufficient'
      ? 'Тренд появится после трёх занятий за период от двух недель.'
      : `${TREND[t.status]} за последние 6 недель: ${t.pct > 0 ? '+' : ''}${formatNumber(t.pct, 1)} %.`));
}

function muscleSection(now) {
  const from = addDays(weekStart(now), -28);
  const sets = muscleSets(state.workouts, from, addDays(weekStart(now), -1));
  const items = Object.entries(sets).filter(([g, n]) => g !== 'other' || n).map(([g, n]) => ({ label: GROUPS[g], value: round(n / 4, 1) }));
  if (!items.some((i) => i.value)) return null;
  return section('Подходы на группу мышц',
    h('p', { class: 'hint' }, 'В среднем за неделю, последние 4 полные недели. Вспомогательная работа считается за половину подхода.'),
    rowBars({ items: items.sort((a, b) => b.value - a.value) }));
}

function weightSection(refresh, now) {
  let kg = '';
  let date = now;
  const items = [...state.weights].sort((a, b) => a.date.localeCompare(b.date)).map((w) => ({ date: w.date, value: w.kg }));
  const last = latestWeight();
  const add = async () => {
    const n = parseNumber(kg);
    if (!(n >= 25 && n <= 350)) { toast('Укажите вес от 25 до 350 кг.'); return; }
    if (!date || date > now) { toast('Дата не может быть в будущем.'); return; }
    await save('weights', { id: date, date, kg: round(n, 1), source: 'manual' });
    refresh();
  };
  return section('Вес тела',
    items.length > 1 && lineChart({ title: 'Вес тела', unit: 'кг', items }),
    h('div', { class: 'inline' },
      field('Вес, кг', numberInput('', (v) => { kg = v; })),
      field('Дата', h('input', { type: 'date', value: now, max: now, onchange: (e) => { date = e.target.value; } })),
      button('Записать', add)),
    last && button(`Удалить запись от ${formatDate(last.date)}`, async () => { await remove('weights', last.id); refresh(); }, 'quiet'));
}
