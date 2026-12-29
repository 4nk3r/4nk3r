import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, parseNumber, plural, weekStart } from '../js/core/util.js';
import { EXERCISES, GROUPS, EQUIPMENT, LIMITS, resolveExercise } from '../js/core/exercises.js';
import { countSessions, e1rm, exerciseHistory, exerciseTrend, muscleSets, weeklySummary } from '../js/core/stats.js';
import { sets, workout } from './helpers.js';

test('числа в немецкой и английской записи', () => {
  assert.equal(parseNumber('82,5'), 82.5);
  assert.equal(parseNumber('82.5 kg'), 82.5);
  assert.equal(parseNumber('1.234,5'), 1234.5);
  assert.equal(parseNumber('1,234.5'), 1234.5);
  assert.equal(parseNumber(''), null);
  assert.equal(parseNumber('-'), null);
});

test('неделя начинается с понедельника, в том числе на стыке лет', () => {
  assert.equal(weekStart('2026-12-29'), '2026-12-28');
  assert.equal(weekStart('2027-01-03'), '2026-12-28');
  assert.equal(weekStart('2026-12-28'), '2026-12-28');
  assert.equal(addDays('2026-02-28', 1), '2026-03-01');
});

test('склонение', () => {
  assert.deepEqual([1, 2, 5, 11, 21, 112].map((n) => plural(n, 'a', 'b', 'c')), ['a', 'b', 'c', 'c', 'a', 'c']);
});

test('каталог согласован', () => {
  assert.equal(new Set(EXERCISES.map((e) => e.id)).size, EXERCISES.length);
  for (const e of EXERCISES) {
    assert.ok(e.group in GROUPS && e.equipment in EQUIPMENT, e.id);
    assert.ok(e.secondary.every((g) => g in GROUPS), e.id);
    assert.ok(e.stress.every((s) => s in LIMITS), e.id);
    assert.ok(Number.isFinite(e.step), e.id);
  }
});

test('названия на трёх языках сводятся к одному упражнению', () => {
  for (const n of ['Beinpresse', 'EGYM Beinpresse', 'leg press (machine)', 'Жим ногами', 'leg-press']) {
    assert.equal(resolveExercise(n).exerciseId, 'leg-press', n);
  }
  assert.deepEqual(resolveExercise(' Моё упражнение '), { exerciseId: 'x:мое упражнение', name: 'Моё упражнение' });
});

test('e1RM', () => {
  assert.equal(e1rm(100, 1), 100);
  assert.equal(Math.round(e1rm(100, 10)), 133);
  assert.equal(e1rm(100, 20), null);
  assert.equal(e1rm(0, 5), null);
});

test('одна тренировка из трёх источников считается один раз', () => {
  const d = '2026-12-01';
  const logged = workout(d, { squat: sets([100, 5]) });
  const health = workout(d, {}, { source: 'health' });
  const visit = workout(d, {}, { type: 'visit' });
  const run = workout(d, {}, { type: 'cardio' });
  assert.equal(countSessions([logged, health, visit]), 1);
  assert.equal(countSessions([logged, health, visit, run]), 2);
  assert.equal(countSessions([visit]), 1);
  assert.equal(countSessions([]), 0);
});

test('недельные итоги включают пустые недели', () => {
  const w = [workout('2026-12-14', { squat: sets([100, 5], [100, 5]) }), workout('2026-12-29', { squat: sets([50, 10]) })];
  const r = weeklySummary(w, 3, '2026-12-29');
  assert.deepEqual(r.map((x) => [x.start, x.sessions, x.volume, x.sets]), [
    ['2026-12-14', 1, 1000, 2], ['2026-12-21', 0, 0, 0], ['2026-12-28', 1, 500, 1]]);
});

test('история объединяет записи одного дня', () => {
  const w = [workout('2026-12-02', { squat: sets([100, 5]) }), workout('2026-12-02', { squat: sets([110, 3]) }), workout('2026-12-01', { squat: sets([90, 5]) })];
  const h = exerciseHistory(w, 'squat');
  assert.deepEqual(h.map((x) => [x.date, x.topWeight, x.sets.length]), [['2026-12-01', 90, 1], ['2026-12-02', 110, 2]]);
});

test('тренд: рост, застой, спад, мало данных', () => {
  const series = (ws) => ws.map((kg, i) => workout(addDays('2026-12-01', i * 7), { squat: sets([kg, 5]) }));
  const t = (ws) => exerciseTrend(series(ws), 'squat', '2026-12-29');
  assert.equal(t([100, 102.5, 105, 107.5]).status, 'up');
  assert.equal(t([100, 100, 100, 100]).status, 'flat');
  assert.equal(t([100, 97.5, 95, 92.5]).status, 'down');
  assert.equal(t([100, 110]).status, 'insufficient');
  assert.equal(t([100, 102.5, 105, 107.5]).pct, 7.5);
});

test('подходы по мышцам: вспомогательные считаются за половину', () => {
  const m = muscleSets([workout('2026-12-29', { 'bench-press': sets([80, 8], [80, 8]) })], '2026-12-28', '2027-01-03');
  assert.equal(m.chest, 2);
  assert.equal(m.triceps, 1);
  assert.equal(m.back, 0);
});
