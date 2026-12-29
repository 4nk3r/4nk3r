import { addDays, dayNumber, formatNumber as num, plural, round, weekStart } from './util.js';
import { GROUPS } from './exercises.js';
import { exerciseTrend, muscleSets, trend, usedExercises, weeklySummary } from './stats.js';
import { scansOf } from './body.js';
import { averageIntake, nutritionTargets } from './nutrition.js';

const STATUS = { up: 'рост', flat: 'без изменений', down: 'спад' };
const signed = (n, d = 1) => `${n > 0 ? '+' : ''}${num(n, d)}`;

/** Проверяемые факты. ИИ получает только их и ссылается на номера; сами цифры выводит приложение. */
export function buildFacts({ workouts, meals, weights, profile, program }, today) {
  const facts = [];
  const add = (topic, text) => facts.push({ id: `F${facts.length + 1}`, topic, text });

  const active = workouts.filter((w) => w.date <= today);
  const first = active.reduce((min, w) => (w.date < min ? w.date : min), today);
  const currentWeek = weekStart(today);
  // Неполная текущая неделя занизила бы средние значения.
  const fullWeeks = Math.min(4, Math.floor((dayNumber(currentWeek) - dayNumber(weekStart(first))) / 7));
  if (fullWeeks > 0) {
    const lastDay = addDays(currentWeek, -1);
    const recent = weeklySummary(active, fullWeeks, lastDay);
    const avg = recent.reduce((s, w) => s + w.sessions, 0) / fullWeeks;
    const plan = program ? `, в программе ${program.days.length}` : '';
    add('frequency', `Тренировок в неделю: ${num(avg, 1)} в среднем за ${fullWeeks} ${plural(fullWeeks, 'полную неделю', 'полные недели', 'полных недель')}${plan}.`);

    const volume = recent.reduce((s, w) => s + w.volume, 0);
    if (fullWeeks === 4 && volume) {
      const before = weeklySummary(active, 4, addDays(lastDay, -28));
      const prev = before.reduce((s, w) => s + w.volume, 0);
      if (prev && before.every((w) => w.start >= weekStart(first))) {
        add('volume', `Объём за 4 недели: ${num(volume)} кг против ${num(prev)} кг за предыдущие 4 (${signed(round((volume / prev - 1) * 100), 0)} %).`);
      }
    }
    const sets = muscleSets(active, addDays(currentWeek, -7 * fullWeeks), lastDay);
    if (Object.values(sets).some(Boolean)) {
      const line = Object.entries(sets).filter(([g]) => g !== 'other').map(([g, n]) => `${GROUPS[g].toLowerCase()} ${num(n / fullWeeks, 1)}`);
      add('muscles', `Рабочих подходов в неделю по группам: ${line.join(', ')}.`);
    }
  }

  for (const e of usedExercises(active).slice(0, 8)) {
    const t = exerciseTrend(active, e.exerciseId, today);
    if (t.status === 'insufficient') continue;
    add('exercise', `${e.name}: расчётный максимум ${num(t.from.value, 1)} → ${num(t.to.value, 1)} кг за ${t.span} ${plural(t.span, 'день', 'дня', 'дней')}, ${STATUS[t.status]} по тренду (${signed(t.pct)} %), занятий: ${t.points}.`);
  }

  const body = trend([...weights].sort((a, b) => a.date.localeCompare(b.date)).map((w) => ({ date: w.date, value: w.kg })), today);
  if (body.status !== 'insufficient') {
    add('weight', `Вес тела: ${num(body.from.value, 1)} → ${num(body.to.value, 1)} кг за ${body.span} ${plural(body.span, 'день', 'дня', 'дней')}, по тренду ${signed(body.perWeek, 2)} кг в неделю.`);
  }

  // Висцеральный жир, вода и фазовый угол остаются на устройстве: их толкование ближе к медицинскому.
  const scans = scansOf(weights).filter((s) => s.date <= today);
  const last = scans.at(-1);
  if (last) {
    const before = scans.filter((s) => dayNumber(last.date) - dayNumber(s.date) >= 14).at(-1);
    const show = [['muscle', 'скелетные мышцы', 'кг'], ['fatMass', 'жир', 'кг'], ['fatPct', 'доля жира', '%']]
      .filter(([k]) => last.body[k] !== undefined)
      .map(([k, label, unit]) => `${label} ${before?.body[k] !== undefined ? `${num(before.body[k], 1)} → ` : ''}${num(last.body[k], 1)} ${unit}`);
    const age = dayNumber(today) - dayNumber(last.date);
    const gap = before ? dayNumber(last.date) - dayNumber(before.date) : 0;
    if (show.length) add('body', `Скан тела${before ? `, изменение за ${gap} ${plural(gap, 'день', 'дня', 'дней')}` : ''} (последний ${age} ${plural(age, 'день', 'дня', 'дней')} назад): ${show.join(', ')}.`);
  }

  const intake = averageIntake(meals, today, 14);
  if (intake) {
    const target = nutritionTargets(profile);
    const vs = (k, unit) => `${num(intake[k])} ${unit}${target ? ` при цели ${num(target[k])}` : ''}`;
    add('nutrition', `Питание в среднем по записям (${intake.days} из ${intake.period} дней): ${vs('kcal', 'ккал')}, белок ${vs('protein', 'г')}, жиры ${vs('fat', 'г')}, углеводы ${vs('carbs', 'г')}.`);
  }
  return facts;
}
