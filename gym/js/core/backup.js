import { isValidIso } from './util.js';
import { cleanItem } from './nutrition.js';
import { cleanBody } from './body.js';
import { validBasics } from './shape.js';

export const BACKUP_VERSION = 1;

/** Ключ Gemini в копию не входит намеренно. */
export function makeBackup(state, now = new Date()) {
  const { workouts, meals, weights, programs, profile, settings, analysis } = state;
  return { app: 'gym', version: BACKUP_VERSION, exportedAt: now.toISOString(), workouts, meals, weights, programs, profile, settings, analysis };
}

export function readBackup(data) {
  if (data?.app !== 'gym') throw new Error('Это не резервная копия данного приложения.');
  if (!(data.version <= BACKUP_VERSION)) throw new Error('Копия создана более новой версией приложения.');
  const list = (v) => (Array.isArray(v) ? v : []);
  const record = (x) => x && typeof x.id === 'string' && isValidIso(x.date);
  const object = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
  const source = { workouts: list(data.workouts), meals: list(data.meals), weights: list(data.weights), programs: list(data.programs) };
  const out = {
    workouts: source.workouts.filter((w) => record(w) && validBasics.entries(w.entries)),
    meals: source.meals.filter((m) => record(m) && Array.isArray(m.items)).map((m) => ({ ...m, items: m.items.map(cleanItem) })),
    weights: source.weights.filter((w) => record(w) && w.kg > 0).map((w) => (w.body ? { ...w, body: cleanBody(w.body) } : w)),
    programs: source.programs.filter((p) => typeof p?.id === 'string' && validBasics.days(p.days)),
    profile: object(data.profile),
    settings: object(data.settings),
    analysis: object(data.analysis) && Array.isArray(data.analysis.findings) ? data.analysis : null,
  };
  out.skipped = Object.keys(source).reduce((n, k) => n + source[k].length - out[k].length, 0);
  return out;
}
