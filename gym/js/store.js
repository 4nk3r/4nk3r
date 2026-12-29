import { generateJson } from './ai/gemini.js';
import { scansOf } from './core/body.js';
import { dayNumber, isoDate } from './core/util.js';

const LISTS = ['workouts', 'meals', 'weights', 'programs'];
const KV = ['profile', 'settings', 'analysis', 'draft', 'apiKey'];

const defaults = () => ({
  workouts: [], meals: [], weights: [], programs: [],
  profile: { goal: 'gain', level: 'beginner', activity: 'low', daysPerWeek: 3, minutes: 60, equipment: ['machine', 'cable', 'dumbbell', 'barbell', 'smith'], limits: [], excluded: [] },
  settings: {}, analysis: null, draft: null, apiKey: '',
});

/** Всё состояние в памяти; IndexedDB служит постоянным хранилищем. */
export const state = defaults();
let db;

const done = (req) => new Promise((resolve, reject) => {
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});

const committed = (tx) => new Promise((resolve, reject) => {
  tx.oncomplete = resolve;
  tx.onerror = () => reject(tx.error);
  tx.onabort = () => reject(tx.error);
});

export async function openStore() {
  const req = indexedDB.open('gym', 1);
  req.onupgradeneeded = () => {
    for (const s of LISTS) req.result.createObjectStore(s, { keyPath: 'id' });
    req.result.createObjectStore('kv');
  };
  db = await done(req);
  db.onversionchange = () => db.close();
  const tx = db.transaction([...LISTS, 'kv']);
  const reads = [
    ...LISTS.map(async (s) => { state[s] = await done(tx.objectStore(s).getAll()); }),
    ...KV.map(async (k) => {
      const v = await done(tx.objectStore('kv').get(k));
      if (v !== undefined) state[k] = k === 'profile' ? { ...state.profile, ...v } : v;
    }),
  ];
  await Promise.all(reads);
}

export async function saveAll(changes) {
  const lists = Object.keys(changes).filter((s) => changes[s].length);
  if (!lists.length) return;
  const tx = db.transaction(lists, 'readwrite');
  for (const s of lists) for (const item of changes[s]) tx.objectStore(s).put(item);
  await committed(tx);
  for (const s of lists) {
    const map = new Map(state[s].map((x) => [x.id, x]));
    for (const item of changes[s]) map.set(item.id, item);
    state[s] = [...map.values()];
  }
}

export const save = (list, item) => saveAll({ [list]: [item] });

export async function remove(list, id) {
  const tx = db.transaction(list, 'readwrite');
  tx.objectStore(list).delete(id);
  await committed(tx);
  state[list] = state[list].filter((x) => x.id !== id);
}

export async function setValue(key, value) {
  state[key] = value;
  const tx = db.transaction('kv', 'readwrite');
  if (value === null || value === '') tx.objectStore('kv').delete(key);
  else tx.objectStore('kv').put(value, key);
  await committed(tx);
}

export async function eraseEverything() {
  const tx = db.transaction([...LISTS, 'kv'], 'readwrite');
  for (const s of [...LISTS, 'kv']) tx.objectStore(s).clear();
  await committed(tx);
  Object.assign(state, defaults());
}

// Производные значения

export const today = () => isoDate();

export const latestWeight = () => state.weights.reduce((a, b) => (!a || b.date > a.date ? b : a), null);

const SCAN_VALID_DAYS = 180;

/** Профиль с последним весом и безжировой массой из скана не старше полугода. */
export function fullProfile() {
  const scan = scansOf(state.weights).filter((s) => s.body.ffm && dayNumber(today()) - dayNumber(s.date) <= SCAN_VALID_DAYS).at(-1);
  return { ...state.profile, weight: latestWeight()?.kg, ffm: scan?.body.ffm };
}

/** Меняет вес за день, сохраняя показатели скана за тот же день. */
export const saveWeight = (date, kg) => save('weights', { source: 'manual', ...state.weights.find((w) => w.date === date), id: date, date, kg });

export const activeProgram = () => state.programs.reduce((a, b) => (!a || b.createdAt > a.createdAt ? b : a), null);

export const factsInput = () => ({ ...state, profile: fullProfile(), program: activeProgram() });

export const ask = (request) => generateJson({ key: state.apiKey, model: state.settings.model || undefined, ...request });
