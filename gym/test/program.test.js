import test from 'node:test';
import assert from 'node:assert/strict';
import { allowedExercises, nextTarget, validateProgram } from '../js/core/program.js';
import { sets, workout } from './helpers.js';

const profile = { level: 'intermediate', daysPerWeek: 2, minutes: 60, equipment: ['machine', 'cable'], limits: [], excluded: [] };
const ex = (exerciseId, o = {}) => ({ exerciseId, sets: 3, repsMin: 8, repsMax: 12, restSec: 90, ...o });
const good = () => ({
  days: [
    { name: 'A', exercises: [ex('leg-press'), ex('chest-press'), ex('seated-row'), ex('leg-curl')] },
    { name: 'B', exercises: [ex('leg-extension'), ex('pec-deck'), ex('lat-pulldown'), ex('leg-curl')] },
  ],
});

test('корректная программа проходит', () => {
  assert.deepEqual(validateProgram(good(), profile), { errors: [], warnings: [] });
});

test('ограничения и оборудование фильтруют каталог', () => {
  const ids = (p) => allowedExercises({ ...profile, ...p }).map((e) => e.id);
  assert.ok(!ids({}).includes('squat'));
  assert.ok(!ids({ limits: ['knee'] }).includes('leg-press'));
  assert.ok(!ids({ excluded: ['leg-curl'] }).includes('leg-curl'));
  assert.ok(ids({ equipment: [] }).includes('push-up'));
});

const bad = (name, mutate, re, p = {}) => test(`отклоняется: ${name}`, () => {
  const g = good();
  mutate(g);
  const { errors } = validateProgram(g, { ...profile, ...p });
  assert.ok(errors.some((e) => re.test(e)), JSON.stringify(errors));
});
bad('неизвестное упражнение', (g) => { g.days[0].exercises[0].exerciseId = 'moon-press'; }, /неизвестное/);
bad('запрещённое упражнение', () => {}, /не входит/, { limits: ['knee'] });
bad('неверное число дней', (g) => { g.days.pop(); }, /Дней в программе/);
bad('дробные подходы', (g) => { g.days[0].exercises[0].sets = 2.5; }, /подходов должно/);
bad('повтор упражнения', (g) => { g.days[0].exercises.push(ex('leg-press')); }, /повторяется/);
bad('перевёрнутый диапазон', (g) => { g.days[0].exercises[0].repsMax = 5; }, /диапазон/);
bad('низкие повторения для новичка', (g) => { g.days[0].exercises[0].repsMin = 3; }, /диапазон/, { level: 'beginner' });
bad('слишком долго', () => {}, /при лимите/, { minutes: 20 });
bad('чрезмерный недельный объём', (g) => {
  for (const d of g.days) d.exercises = ['chest-press', 'pec-deck', 'cable-fly'].map((id) => ex(id, { sets: 5 }));
}, /Грудь: 30/);
test('пустой ответ отклоняется', () => {
  assert.equal(validateProgram({}, profile).errors.length, 1);
  assert.equal(validateProgram(null, profile).errors.length, 1);
});

const item = ex('leg-press', { repsMin: 8, repsMax: 12 });
const hist = (...days) => days.map((s, i) => workout(`2026-12-0${i + 1}`, { 'leg-press': s }));

test('прогрессия', () => {
  assert.equal(nextTarget(item, []).weight, null);
  assert.equal(nextTarget(item, hist(sets([100, 12], [100, 12], [100, 12]))).weight, 105);
  assert.equal(nextTarget(item, hist(sets([200, 12], [200, 12]))).weight, 210);
  assert.equal(nextTarget(item, hist(sets([100, 12], [100, 9]))).weight, 100);
  assert.equal(nextTarget(item, hist(sets([100, 7]))).weight, 100);
  assert.equal(nextTarget(item, hist(sets([100, 7]), sets([100, 6]))).weight, 90);
});

test('пересчёт при смене диапазона повторений снижает вес', () => {
  const w = nextTarget(item, hist(sets([150, 3]))).weight;
  assert.ok(w < 125 && w >= 110, String(w));
});

test('разминочные подходы не мешают прогрессии', () => {
  assert.equal(nextTarget(item, hist(sets([50, 10], [100, 12], [100, 12]))).weight, 105);
});
