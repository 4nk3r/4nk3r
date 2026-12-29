const isNumber = (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0;

/** Проверка структуры данных, пришедших извне, чтобы повреждённая копия не ломала экраны. */
export const validBasics = {
  entries: (entries) => Array.isArray(entries) && entries.every((e) =>
    typeof e?.exerciseId === 'string' && Array.isArray(e.sets) && e.sets.every((s) => isNumber(s?.weight) && isNumber(s?.reps))),
  days: (days) => Array.isArray(days) && days.length > 0 && days.every((d) =>
    typeof d?.name === 'string' && Array.isArray(d.exercises) && d.exercises.every((e) =>
      typeof e?.exerciseId === 'string' && [e.sets, e.repsMin, e.repsMax, e.restSec].every(isNumber))),
};
