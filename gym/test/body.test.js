import test from 'node:test';
import assert from 'node:assert/strict';
import { bodyColumn, bodyWarnings, BODY_FIELDS, cleanBody, completeBody, mergeWeight } from '../js/core/body.js';
import { dedupe, importCsv, importJson, parseDate } from '../js/core/importers.js';
import { HealthScanner } from '../js/core/health.js';
import { nutritionTargets } from '../js/core/nutrition.js';
import { buildFacts } from '../js/core/facts.js';
import { readBackup } from '../js/core/backup.js';
import { readScans, scanRequest } from '../js/ai/tasks.js';

const none = { workouts: [], weights: [] };

test('подписи колонок на немецком и английском', () => {
  const field = (s) => bodyColumn(s)?.field;
  assert.equal(field('Skeletal Muscle Mass(kg)'), 'muscle');
  assert.equal(field('Skelettmuskelmasse (kg)'), 'muscle');
  assert.equal(field('Percent Body Fat(%)'), 'fatPct');
  assert.equal(field('Body Fat Mass(lb)'), 'fatMass');
  assert.equal(field('Visceral Fat Level(Level)'), 'visceralLevel');
  assert.equal(field('Visceral Fat Area(cm²)'), 'visceralArea');
  assert.equal(field('Basal Metabolic Rate(kcal)'), 'bmr');
  assert.equal(field('Whole Body Phase Angle(°)'), 'phase');
  assert.equal(bodyColumn('BMI(kg/m²)'), null);
  assert.ok(Math.abs(bodyColumn('Body Fat Mass(lb)').factor - 0.4536) < 0.001);
  const names = Object.values(BODY_FIELDS).flatMap((d) => [d.de, ...d.aliases].map((n) => n.toLowerCase()));
  assert.equal(new Set(names).size, names.length);
});

const CSV = 'date,Measurement device.,Weight(kg),Skeletal Muscle Mass(kg),Body Fat Mass(kg),BMI(kg/m²),Percent Body Fat(%),Basal Metabolic Rate(kcal),Visceral Fat Level(Level),Protein(kg)\n'
  + '20261201183000,InBody270,82.5,37.1,15.2,25.5,18.4,1824,6,-\n20260601090000,InBody270,84.0,35.9,18.9,26.0,22.5,1776,8,13.0\n';

test('CSV из InBody: сканы без ложных тренировок, повтор ничего не добавляет', () => {
  assert.deepEqual(parseDate('20261201183000'), { date: '2026-12-01', time: '18:30' });
  assert.equal(parseDate(20261201183000).date, '2026-12-01');
  const r = dedupe(importCsv(CSV, 'InBody-20261229.csv'), none);
  assert.equal(r.workouts.length, 0);
  assert.deepEqual(r.weights[0], { id: '2026-12-01', date: '2026-12-01', kg: 82.5, source: 'csv', body: { muscle: 37.1, fatPct: 18.4, fatMass: 15.2, visceralLevel: 6, bmr: 1824, ffm: 67.3 } });
  assert.equal(dedupe(importCsv(CSV), r).weights.length, 0);
});

test('CSV в фунтах', () => {
  const w = importCsv('date,Weight(lb),Skeletal Muscle Mass(lb)\n20261201183000,181.9,81.8').weights[0];
  assert.equal(w.kg, 82.5);
  assert.equal(w.body.muscle, 37.1);
});

test('JSON со сканом', () => {
  const r = importJson({ bodyScans: [{ date: '2026-12-01', weight: 82.5, skeletalMuscleMass: 37.1, bodyFatPercentage: 18.4 }] });
  assert.equal(r.workouts.length, 0);
  assert.equal(r.weights[0].body.muscle, 37.1);
  assert.equal(r.weights[0].body.fatMass, 15.2);
});

test('скан дополняет запись веса за тот же день и не теряет существующее', () => {
  const scan = { date: 'd', kg: 82.5, source: 'csv', body: { muscle: 37 } };
  assert.deepEqual(mergeWeight({ date: 'd', kg: 83, source: 'manual' }, scan), { date: 'd', kg: 82.5, source: 'csv', body: { muscle: 37 } });
  assert.equal(mergeWeight({ date: 'd', kg: 83, body: { muscle: 36 } }, scan), null);
  assert.equal(mergeWeight({ date: 'd', kg: 83, body: { muscle: 36 } }, { date: 'd', kg: 83 }), null);
});

test('Apple Health: доля жира и безжировая масса', () => {
  const s = new HealthScanner();
  const rec = (t, u, v, d = '2026-12-01') => `<Record type="HKQuantityTypeIdentifier${t}" sourceName="InBody" unit="${u}" startDate="${d} 18:30:00 +0100" value="${v}"/>`;
  s.push(rec('BodyFatPercentage', '%', '0.184') + rec('BodyMass', 'kg', '82.5') + rec('LeanBodyMass', 'kg', '67.3') + rec('BodyMass', 'kg', '82', '2026-12-05') + rec('BodyFatPercentage', '%', '0.2', '2026-12-09'));
  const { weights } = s.finish();
  assert.equal(weights.length, 2);
  assert.deepEqual(weights[0].body, { fatPct: 18.4, ffm: 67.3, fatMass: 15.2 });
  assert.equal(weights[1].body, undefined);
});

test('очистка, довычисление и противоречия', () => {
  assert.deepEqual(cleanBody({ muscle: '37,1', fatPct: 184, score: null, junk: 5 }), { muscle: 37.1 });
  assert.deepEqual(completeBody(80, { fatPct: 20 }), { fatPct: 20, fatMass: 16, ffm: 64 });
  assert.deepEqual(completeBody(80, { ffm: 64 }), { ffm: 64, fatMass: 16, fatPct: 20 });
  assert.deepEqual(bodyWarnings(82.5, { muscle: 37.1, fatPct: 18.4, fatMass: 15.2, ffm: 67.3 }), []);
  assert.equal(bodyWarnings(82.5, { fatPct: 28.4, fatMass: 15.2 }).length, 1);
  assert.equal(bodyWarnings(82.5, { muscle: 71, ffm: 67.3 }).length, 1);
});

test('ответ ИИ по скану', () => {
  const r = readScans({ scans: [{ date: '2026-12-01', kg: 82.5, muscle: 37.1, fatPct: 18.4, bmr: 99999 }, { date: '', kg: 80, fatPct: 20 }, { date: '2026-11-01', kg: 80 }], unreadable: '' }, '2026-12-29');
  assert.equal(r.scans.length, 2);
  assert.equal(r.scans[0].body.bmr, undefined);
  assert.equal(r.scans[0].undated, false);
  assert.deepEqual([r.scans[1].date, r.scans[1].undated], ['2026-12-29', true]);
  assert.deepEqual(readScans(null, '2026-12-29').scans, []);
  const q = scanRequest({ images: [], today: '2026-12-29' });
  assert.deepEqual(q.schema.properties.scans.items.required, ['date', 'kg']);
  assert.match(q.parts.at(-1).text, /Skelettmuskelmasse/);
});

test('основной обмен по безжировой массе', () => {
  const p = { sex: 'm', weight: 82.5, height: 180, age: 30 };
  assert.equal(nutritionTargets({ ...p, ffm: 67.3 }).bmr, 1824);
  assert.equal(nutritionTargets(p).fromScan, false);
});

test('факты: сравнение сканов без медицинских показателей', () => {
  const weights = importCsv(CSV).weights;
  const facts = buildFacts({ workouts: [], meals: [], weights, profile: {} }, '2026-12-29');
  const body = facts.find((f) => f.topic === 'body').text;
  assert.match(body, /за 183 дня \(последний 28 дней назад\): скелетные мышцы 35,9 → 37,1 кг, жир 18,9 → 15,2 кг, доля жира 22,5 → 18,4 %/);
  assert.ok(!/висцерал|обмен/i.test(body));
});

test('резервная копия сохраняет скан', () => {
  const weights = importCsv(CSV).weights;
  assert.deepEqual(readBackup({ app: 'gym', version: 1, weights }).weights, weights);
});
