import { addDays, dayNumber, round, weekStart } from './util.js';
import { getExercise, GROUPS } from './exercises.js';

/** Оценка максимума на одно повторение по формуле Эпли. Выше 12 повторений формула ненадёжна. */
export function e1rm(weight, reps) {
  if (!(weight > 0) || !(reps > 0) || reps > 12) return null;
  return reps === 1 ? weight : weight * (1 + reps / 30);
}

export const setVolume = (s) => (s.weight || 0) * (s.reps || 0);

export const workoutVolume = (w) => w.entries.reduce((sum, e) => sum + e.sets.reduce((a, s) => a + setVolume(s), 0), 0);

export const workoutSets = (w) => w.entries.reduce((n, e) => n + e.sets.length, 0);

/**
 * Посещения без двойного счёта: одна и та же силовая тренировка может прийти из Apple Health,
 * из журнала посещений и из ручной записи.
 */
export function countSessions(workouts) {
  const days = new Map();
  for (const w of workouts) {
    if (w.type === 'other' && !w.entries.length) continue; // прогулки и подобное
    const d = days.get(w.date) ?? { logged: 0, bare: 0, visit: 0, cardio: 0 };
    if (w.entries.length) d.logged++;
    else if (w.type === 'cardio') d.cardio++;
    else if (w.type === 'visit') d.visit++;
    else d.bare++;
    days.set(w.date, d);
  }
  let n = 0;
  for (const d of days.values()) {
    const training = Math.max(d.logged, d.bare) + d.cardio;
    n += training || (d.visit ? 1 : 0);
  }
  return n;
}

/** Последние `weeks` недель, включая текущую, от старых к новым. */
export function weeklySummary(workouts, weeks, today) {
  const current = weekStart(today);
  return Array.from({ length: weeks }, (_, i) => {
    const start = addDays(current, -7 * (weeks - 1 - i));
    const end = addDays(start, 6);
    const inWeek = workouts.filter((w) => w.date >= start && w.date <= end);
    return {
      start, end,
      sessions: countSessions(inWeek),
      volume: Math.round(inWeek.reduce((s, w) => s + workoutVolume(w), 0)),
      sets: inWeek.reduce((s, w) => s + workoutSets(w), 0),
    };
  });
}

/** Лучший результат по каждому дню, от старых к новым. */
export function exerciseHistory(workouts, exerciseId) {
  const days = new Map();
  for (const w of workouts) {
    for (const e of w.entries) {
      if (e.exerciseId !== exerciseId || !e.sets.length) continue;
      const d = days.get(w.date) ?? { date: w.date, sets: [] };
      d.sets.push(...e.sets);
      days.set(w.date, d);
    }
  }
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date)).map(({ date, sets }) => {
    const maxes = sets.map((s) => e1rm(s.weight, s.reps)).filter((n) => n !== null);
    return {
      date, sets,
      e1rm: maxes.length ? round(Math.max(...maxes), 1) : null,
      topWeight: Math.max(...sets.map((s) => s.weight || 0)),
      topReps: Math.max(...sets.map((s) => s.reps || 0)),
      volume: Math.round(sets.reduce((a, s) => a + setVolume(s), 0)),
    };
  });
}

/** Линейный тренд за `days` дней. Рост или спад: изменение от 2 % за период. */
export function trend(points, today, days = 42) {
  const from = addDays(today, -days);
  const p = points.filter((x) => x.value !== null && x.date >= from && x.date <= today);
  const span = p.length ? dayNumber(p.at(-1).date) - dayNumber(p[0].date) : 0;
  if (p.length < 3 || span < 14) return { status: 'insufficient', points: p.length };
  const xs = p.map((x) => dayNumber(x.date) - dayNumber(p[0].date));
  const mx = xs.reduce((a, b) => a + b) / p.length;
  const my = p.reduce((a, b) => a + b.value, 0) / p.length;
  const slope = xs.reduce((s, x, i) => s + (x - mx) * (p[i].value - my), 0) / xs.reduce((s, x) => s + (x - mx) ** 2, 0);
  const start = my - slope * mx;
  const pct = start > 0 ? round(((slope * span) / start) * 100, 1) : 0;
  return {
    status: pct >= 2 ? 'up' : pct <= -2 ? 'down' : 'flat',
    pct, points: p.length, span,
    perWeek: round(slope * 7, 2),
    from: p[0], to: p.at(-1),
  };
}

export function exerciseTrend(workouts, exerciseId, today, days) {
  return trend(exerciseHistory(workouts, exerciseId).map((h) => ({ date: h.date, value: h.e1rm })), today, days);
}

/** Рабочие подходы по группам: основная группа 1, вспомогательная 0,5. */
export function muscleSets(workouts, from, to) {
  const out = Object.fromEntries(Object.keys(GROUPS).map((g) => [g, 0]));
  for (const w of workouts) {
    if (w.date < from || w.date > to) continue;
    for (const e of w.entries) {
      const ex = getExercise(e.exerciseId);
      out[ex.group] += e.sets.length;
      for (const g of ex.secondary) out[g] += e.sets.length * 0.5;
    }
  }
  return out;
}

/** Упражнения, отсортированные по числу дней использования. */
export function usedExercises(workouts) {
  const m = new Map();
  for (const w of workouts) {
    for (const e of w.entries) {
      const r = m.get(e.exerciseId) ?? { exerciseId: e.exerciseId, name: getExercise(e.exerciseId, e.name).name, dates: new Set() };
      r.dates.add(w.date);
      m.set(e.exerciseId, r);
    }
  }
  return [...m.values()]
    .map((r) => ({ exerciseId: r.exerciseId, name: r.name, count: r.dates.size, last: [...r.dates].sort().at(-1) }))
    .sort((a, b) => b.count - a.count || b.last.localeCompare(a.last));
}
