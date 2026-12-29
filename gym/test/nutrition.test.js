import test from 'node:test';
import assert from 'node:assert/strict';
import { averageIntake, bmr, cleanItem, dayTotals, isInconsistent, nutritionTargets, rescale } from '../js/core/nutrition.js';

const base = { sex: 'm', weight: 80, height: 180, age: 30, activity: 'low', goal: 'maintain' };

test('основной обмен', () => {
  assert.equal(bmr(base), 1780);
  assert.equal(bmr({ ...base, sex: 'f' }), 1614);
});

test('цели', () => {
  const t = nutritionTargets(base);
  assert.equal(t.kcal, 2490);
  assert.equal(t.protein, 128);
  assert.ok(Math.abs(t.protein * 4 + t.carbs * 4 + t.fat * 9 - t.kcal) < 10);
  assert.equal(nutritionTargets({ ...base, goal: 'cut' }).kcal, 2120);
  assert.equal(nutritionTargets({ ...base, height: undefined }), null);
});

test('дефицит отключается при недостаточном весе и до 18 лет', () => {
  const thin = { ...base, weight: 55, goal: 'cut' };
  assert.equal(nutritionTargets(thin).kcal, nutritionTargets({ ...thin, goal: 'maintain' }).kcal);
  assert.equal(nutritionTargets(thin).notes.length, 1);
  assert.equal(nutritionTargets({ ...base, age: 16, goal: 'cut' }).notes.length, 1);
});

test('ручная цель ниже основного обмена даёт предупреждение', () => {
  const t = nutritionTargets({ ...base, kcalOverride: 1200 });
  assert.equal(t.kcal, 1200);
  assert.equal(t.notes.length, 1);
});

const meal = (date, kcal) => ({ date, items: [{ kcal, protein: 10, fat: 5, carbs: 20 }] });

test('итоги дня и среднее без пустых и незаконченных дней', () => {
  const meals = [meal('2026-12-28', 500), meal('2026-12-28', 700), meal('2026-12-26', 2000), meal('2026-12-29', 100)];
  assert.equal(dayTotals(meals, '2026-12-28').kcal, 1200);
  const a = averageIntake(meals, '2026-12-29');
  assert.equal(a.kcal, 1600);
  assert.equal(a.days, 2);
  assert.equal(averageIntake([], '2026-12-29'), null);
});

test('очистка и пересчёт порции', () => {
  assert.deepEqual(cleanItem({ name: ' Рис ', grams: 100, kcal: -5, protein: 'x', carbs: 28 }),
    { name: 'Рис', grams: 100, kcal: 0, protein: 0, fat: 0, carbs: 28 });
  assert.equal(rescale({ name: 'Рис', grams: 100, kcal: 130, protein: 2.7, fat: 0.3, carbs: 28 }, 250).kcal, 325);
  assert.equal(isInconsistent({ kcal: 600, protein: 10, fat: 5, carbs: 20 }), true);
  assert.equal(isInconsistent({ kcal: 165, protein: 10, fat: 5, carbs: 20 }), false);
});
