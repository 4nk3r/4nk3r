import { EXERCISES, getExercise, GROUPS, isCatalogId } from './exercises.js';
import { exerciseHistory } from './stats.js';
import { roundTo } from './util.js';

export const LEVELS = { beginner: 'До 6 месяцев', intermediate: 'От 6 месяцев до 2 лет', advanced: 'Более 2 лет' };
export const WEEKLY_SET_CAP = { beginner: 14, intermediate: 20, advanced: 24 };
export const DAY_SET_CAP = 25;

/** Ограничения применяются на устройстве: ИИ видит только уже разрешённый список. */
export function allowedExercises({ equipment = [], limits = [], excluded = [] }) {
  return EXERCISES.filter((e) =>
    (e.equipment === 'bodyweight' || equipment.includes(e.equipment))
    && !e.stress.some((s) => limits.includes(s))
    && !excluded.includes(e.id));
}

/** Разминка 8 минут, 40 секунд на подход плюс отдых. */
export function estimateMinutes(day) {
  return Math.round(8 + day.exercises.reduce((s, e) => s + (e.sets * (40 + e.restSec)) / 60, 0));
}

export function programMuscleSets(program) {
  const out = Object.fromEntries(Object.keys(GROUPS).map((g) => [g, 0]));
  for (const d of program.days) {
    for (const e of d.exercises) {
      const ex = getExercise(e.exerciseId);
      out[ex.group] += e.sets;
      for (const g of ex.secondary) out[g] += e.sets * 0.5;
    }
  }
  return out;
}

const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;

/** Ошибки блокируют программу, предупреждения только показываются. */
export function validateProgram(program, profile) {
  const errors = [];
  const warnings = [];
  const allowed = new Set(allowedExercises(profile).map((e) => e.id));
  const level = profile.level ?? 'beginner';
  if (!Array.isArray(program?.days) || !program.days.length) return { errors: ['В программе нет тренировочных дней.'], warnings };
  if (program.days.length !== profile.daysPerWeek) {
    errors.push(`Дней в программе: ${program.days.length}, требуется: ${profile.daysPerWeek}.`);
  }
  for (const d of program.days) {
    if (d.exercises.length < 3 || d.exercises.length > 9) errors.push(`«${d.name}»: упражнений ${d.exercises.length}, допустимо от 3 до 9.`);
    const seen = new Set();
    let sets = 0;
    for (const e of d.exercises) {
      const name = isCatalogId(e.exerciseId) ? getExercise(e.exerciseId).name : e.exerciseId;
      if (!isCatalogId(e.exerciseId)) errors.push(`«${d.name}»: неизвестное упражнение ${name}.`);
      else if (!allowed.has(e.exerciseId)) errors.push(`«${d.name}»: упражнение ${name} (${e.exerciseId}) не входит в разрешённый список.`);
      if (seen.has(e.exerciseId)) errors.push(`«${d.name}»: упражнение ${name} повторяется.`);
      seen.add(e.exerciseId);
      if (!int(e.sets, 1, 5)) errors.push(`«${d.name}», ${name}: подходов должно быть от 1 до 5.`);
      const timed = getExercise(e.exerciseId).timed;
      const minReps = timed ? 10 : level === 'beginner' ? 6 : 3;
      if (!int(e.repsMin, minReps, timed ? 120 : 30) || !int(e.repsMax, e.repsMin, timed ? 120 : 30)) {
        errors.push(`«${d.name}», ${name}: диапазон повторений вне допустимого (от ${minReps} до ${timed ? 120 : 30}).`);
      }
      if (!int(e.restSec, 30, 300)) errors.push(`«${d.name}», ${name}: отдых должен быть от 30 до 300 секунд.`);
      sets += e.sets || 0;
    }
    if (sets > DAY_SET_CAP) errors.push(`«${d.name}»: ${sets} подходов, максимум ${DAY_SET_CAP}.`);
    const minutes = estimateMinutes(d);
    if (profile.minutes && minutes > profile.minutes * 1.2) errors.push(`«${d.name}»: около ${minutes} мин при лимите ${profile.minutes} мин.`);
  }
  const weekly = programMuscleSets(program);
  for (const [g, n] of Object.entries(weekly)) {
    if (g !== 'other' && n > WEEKLY_SET_CAP[level]) errors.push(`${GROUPS[g]}: ${n} подходов в неделю, максимум ${WEEKLY_SET_CAP[level]}.`);
  }
  for (const g of ['chest', 'back', 'quads', 'hamstrings']) {
    const available = [...allowed].some((id) => getExercise(id).group === g);
    if (weekly[g] < 4 && available) warnings.push(`${GROUPS[g]}: мало нагрузки (${weekly[g]} подходов в неделю).`);
  }
  return { errors, warnings };
}

/**
 * Двойная прогрессия: сначала повторения до верхней границы, затем вес.
 * Прибавка ограничена 5 % (или одним минимальным шагом), снижение 10 % после двух неудач подряд.
 */
export function nextTarget(item, workouts) {
  const ex = getExercise(item.exerciseId);
  const history = exerciseHistory(workouts, item.exerciseId);
  if (!history.length) return { weight: null, reason: 'Истории нет: подберите вес, с которым остаётся 2–3 повторения в запасе.' };
  if (ex.timed) return { weight: null, reason: 'Ориентируйтесь на время в секундах.' };
  const step = ex.step || 2.5;
  const last = history.at(-1);
  if (!last.topWeight) return { weight: null, reason: `В прошлый раз без веса: до ${last.topReps} повторений.` };

  const working = last.sets.filter((s) => s.weight === last.topWeight);
  const minReps = Math.min(...working.map((s) => s.reps));
  // Прошлый диапазон повторений сильно отличался: пересчёт через оценку максимума с запасом 2 повторения.
  if (last.e1rm && (last.topReps < item.repsMin - 2 || minReps > item.repsMax + 3)) {
    const est = last.e1rm / (1 + (item.repsMax + 2) / 30);
    const weight = Math.max(step, Math.floor(est / step) * step);
    return { weight, reason: `Пересчёт с ${last.topWeight} кг × ${last.topReps} под ${item.repsMin}–${item.repsMax} повторений.` };
  }
  if (minReps >= item.repsMax && working.length >= Math.min(2, item.sets)) {
    const inc = Math.max(step, Math.floor((last.topWeight * 0.05) / step) * step);
    return { weight: roundTo(last.topWeight + inc, 0.25), reason: `Верхняя граница достигнута: +${inc} кг.` };
  }
  const failed = (h) => h && h.topWeight === last.topWeight
    && Math.max(...h.sets.filter((s) => s.weight === h.topWeight).map((s) => s.reps)) < item.repsMin;
  if (failed(last) && failed(history.at(-2))) {
    return { weight: Math.max(step, Math.floor((last.topWeight * 0.9) / step) * step), reason: 'Две неудачи подряд: снижение примерно на 10 %.' };
  }
  return { weight: last.topWeight, reason: 'Вес прежний: доведите все подходы до верхней границы.' };
}
