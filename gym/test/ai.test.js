import test from 'node:test';
import assert from 'node:assert/strict';
import { buildFacts } from '../js/core/facts.js';
import { addDays } from '../js/core/util.js';
import { generateJson, listModels } from '../js/ai/gemini.js';
import { analysisRequest, createProgram, mealRequest, programRequest, readAnalysis, readMeal, readScreenshots } from '../js/ai/tasks.js';
import { sets, workout } from './helpers.js';

const today = '2026-12-29';
const reply = (value, status = 200) => new Response(JSON.stringify(value), { status });
const answer = (obj, extra = {}) => reply({ candidates: [{ content: { parts: [{ text: 'мысли', thought: true }, { text: JSON.stringify(obj) }] }, finishReason: 'STOP', ...extra }] });
const args = { key: 'secret-key', system: 's', parts: [{ text: 'x' }], schema: { type: 'object' } };

test('ключ передаётся в заголовке, а не в адресе или теле', async () => {
  let call;
  const r = await generateJson({ ...args, fetchImpl: async (url, o) => { call = { url, ...o }; return answer({ a: 1 }); } });
  assert.deepEqual(r.data, { a: 1 });
  assert.equal(call.headers['x-goog-api-key'], 'secret-key');
  assert.ok(!call.url.includes('secret-key') && !call.body.includes('secret-key'));
});

test('при исчерпанном лимите используется запасная модель', async () => {
  const urls = [];
  const r = await generateJson({ ...args, fetchImpl: async (u) => { urls.push(u); return urls.length === 1 ? reply({ error: { message: 'q' } }, 429) : answer({ ok: 1 }); } });
  assert.equal(urls.length, 2);
  assert.equal(r.model, 'gemini-3.6-flash');
});

test('ошибки классифицируются', async () => {
  const code = async (f) => generateJson({ ...args, fetchImpl: f }).then(() => 'ok', (e) => e.code);
  assert.equal(await code(async () => reply({ error: { message: 'm', details: [{ reason: 'API_KEY_INVALID' }] } }, 400)), 'key');
  assert.equal(await code(async () => reply({}, 429)), 'quota');
  assert.equal(await code(async () => new Response('<html>', { status: 503 })), 'busy');
  assert.equal(await code(async () => { throw new TypeError('Failed to fetch'); }), 'network');
  assert.equal(await code(async () => reply({ promptFeedback: { blockReason: 'SAFETY' } })), 'blocked');
  assert.equal(await code(async () => reply({ candidates: [{ content: { parts: [{ text: '{"a":' }] }, finishReason: 'MAX_TOKENS' }] })), 'format');
  assert.equal(await code(async () => reply({})), 'format');
  await assert.rejects(generateJson({ ...args, key: '' }), { code: 'nokey' });
});

test('таймаут', async () => {
  const hang = (_, { signal }) => new Promise((_, rej) => { signal.addEventListener('abort', () => rej(signal.reason)); });
  const keepAlive = setTimeout(() => {}, 1000);
  await assert.rejects(generateJson({ ...args, timeoutMs: 20, fetchImpl: hang }), { code: 'timeout' });
  clearTimeout(keepAlive);
});

test('список моделей', async () => {
  const m = (name, ...supportedGenerationMethods) => ({ name: `models/${name}`, supportedGenerationMethods });
  const r = await listModels('k', async () => reply({ models: [m('gemini-3.8-flash', 'generateContent'), m('gemini-live-1', 'bidi'), m('gemini-x-image', 'generateContent')] }));
  assert.deepEqual(r, ['gemini-3.8-flash']);
});

const profile = { sex: 'm', weight: 80, height: 180, age: 30, goal: 'gain', level: 'intermediate', daysPerWeek: 1, minutes: 60, equipment: ['machine'], limits: ['shoulder'], excluded: [] };

test('ограничения по здоровью и личные данные не уходят в запрос программы', () => {
  const s = JSON.stringify(programRequest({ profile, wishes: '', facts: [] }));
  assert.ok(!/Плечо|shoulder|Ограничени/.test(s));
  assert.ok(!s.includes('chest-press'));
  assert.ok(s.includes('leg-press'));
});

const day = (ids) => ({ name: 'A', exercises: ids.map((exerciseId) => ({ exerciseId, sets: 3, repsMin: 8, repsMax: 12, restSec: 90, note: '' })) });

test('ошибки проверки возвращаются модели, затем принимается исправленный вариант', async () => {
  const prompts = [];
  const answers = [{ name: 'P', days: [day(['chest-press', 'leg-press', 'seated-row'])] }, { name: 'P', weeks: 8, days: [day(['leg-press', 'seated-row', 'leg-curl'])] }];
  const r = await createProgram({ profile, wishes: '', facts: [], generate: async (q) => { prompts.push(q.parts[0].text); return { data: answers[prompts.length - 1], model: 'm' }; } });
  assert.equal(prompts.length, 2);
  assert.match(prompts[1], /не входит в разрешённый/);
  assert.equal(r.program.days[0].exercises[2].name, 'Сгибание ног');
});

test('непроверенная программа не принимается', async () => {
  let n = 0;
  await assert.rejects(createProgram({ profile, wishes: '', facts: [], generate: async () => { n++; return { data: { days: 'мусор' } }; } }),
    (e) => e.problems.length > 0);
  assert.equal(n, 3);
});

test('ответ по еде очищается', () => {
  assert.deepEqual(readMeal(null), { title: 'Приём пищи', items: [], assumptions: '' });
  assert.equal(readMeal({ items: [{ name: 'Рис', grams: 1e9, kcal: '130' }] }).items[0].grams, 5000);
  assert.equal(mealRequest({ images: [{ mimeType: 'image/jpeg', data: 'AA' }] }).parts[0].inlineData.data, 'AA');
});

test('снимки: будущая или пустая дата заменяется и отмечается', () => {
  const ex = [{ name: 'Beinpresse', sets: [{ weight: 100, reps: 10 }, { weight: 1, reps: 0 }] }];
  const r = readScreenshots({ workouts: [{ date: '2026-12-20', exercises: ex }, { date: '', exercises: ex }, { date: '2027-05-01', exercises: ex }, { date: '2026-12-01', exercises: [] }] }, today);
  assert.deepEqual(r.workouts.map((w) => w.date), ['2026-12-20', today, today]);
  assert.equal(r.workouts[0].entries[0].exerciseId, 'leg-press');
  assert.equal(r.workouts[0].entries[0].sets.length, 1);
  assert.match(r.warnings[0], /: 2/);
});

test('факты и разбор', () => {
  const workouts = Array.from({ length: 9 }, (_, i) => workout(addDays('2026-10-27', i * 7), { 'leg-press': sets([100 + i * 5, 10], [100 + i * 5, 10]) }));
  const weights = [0, 10, 20].map((d) => ({ date: addDays('2026-12-01', d), kg: 80 + d / 10 }));
  const meals = [{ date: '2026-12-28', items: [{ kcal: 2500, protein: 100, fat: 80, carbs: 300 }] }];
  const facts = buildFacts({ workouts, weights, meals, profile, program: { days: [1, 2, 3] } }, today);
  assert.deepEqual(facts.map((f) => f.topic), ['frequency', 'volume', 'muscles', 'exercise', 'weight', 'nutrition']);
  assert.match(facts[0].text, /неделю: 1 в среднем за 4 полные недели, в программе 3/);
  assert.match(facts[3].text, /Жим ногами.*рост/);
  assert.deepEqual(buildFacts({ workouts: [], weights: [], meals: [], profile: {} }, today), []);

  assert.ok(analysisRequest({ facts, profile }).parts[0].text.includes('F4: Жим ногами'));
  const a = readAnalysis({ summary: 's', findings: [
    { kind: 'good', title: 'Ноги растут', action: 'Продолжать', factIds: ['F4', 'F99', 'F4'] },
    { kind: 'risk', title: 'Выдумка', action: 'x', factIds: ['F77'] },
    { kind: '???', title: 'Без ссылок', action: 'x' }] }, facts);
  assert.equal(a.findings.length, 1);
  assert.equal(a.dropped, 2);
  assert.deepEqual(a.findings[0].evidence, [facts[3].text]);
});
