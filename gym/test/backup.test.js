import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBackup, readBackup } from '../js/core/backup.js';
import { sets, workout } from './helpers.js';

const state = {
  workouts: [workout('2026-12-01', { squat: sets([100, 5]) })],
  meals: [{ id: 'm', date: '2026-12-01', items: [{ name: 'Рис', grams: 100, kcal: 130, protein: 3, fat: 0, carbs: 28 }] }],
  weights: [{ id: '2026-12-01', date: '2026-12-01', kg: 80 }],
  programs: [], profile: { age: 30 }, settings: { model: 'x' }, analysis: null, apiKey: 'secret-key',
};

test('копия восстанавливается и не содержит ключ', () => {
  const json = JSON.stringify(makeBackup(state));
  assert.ok(!json.includes('secret-key'));
  const r = readBackup(JSON.parse(json));
  assert.deepEqual(r.workouts, state.workouts);
  assert.deepEqual(r.meals, state.meals);
  assert.equal(r.skipped, 0);
});

test('чужие и повреждённые данные', () => {
  assert.throws(() => readBackup({}), /не резервная/);
  assert.throws(() => readBackup({ app: 'gym', version: 99 }), /новой версией/);
  const r = readBackup({ app: 'gym', version: 1, workouts: [{ id: 'a', date: '2026-13-01', entries: [] }, { id: 'b', date: '2026-12-01' }, null], weights: 'x' });
  assert.equal(r.workouts.length, 0);
  assert.equal(r.skipped, 3);
});
