import { isValidIso, pad, parseNumber, round, uid } from './util.js';
import { resolveExercise } from './exercises.js';
import { bodyColumn, cleanBody, completeBody, mergeWeight } from './body.js';

/** Все источники возвращают { workouts, weights, warnings }. Новый источник, например EGYM, добавляется так же. */
export const emptyResult = () => ({ workouts: [], weights: [], warnings: [] });

const MONTHS = {
  jan: 1, januar: 1, january: 1, feb: 2, februar: 2, february: 2, mar: 3, 'mär': 3, mrz: 3, 'märz': 3, march: 3,
  apr: 4, april: 4, may: 5, mai: 5, jun: 6, juni: 6, june: 6, jul: 7, juli: 7, july: 7, aug: 8, august: 8,
  sep: 9, sept: 9, september: 9, oct: 10, okt: 10, october: 10, oktober: 10, nov: 11, november: 11,
  dec: 12, dez: 12, december: 12, dezember: 12,
};

/** Возвращает { date, time } или null. Неоднозначное 03/04/2026 читается как 3 апреля (день первым). */
export function parseDate(value) {
  if (typeof value === 'number' && value >= 19900101000000) return parseDate(String(value));
  if (typeof value === 'number') {
    const ms = value > 1e11 ? value : value > 1e9 ? value * 1000 : NaN;
    return Number.isNaN(ms) ? null : fromDate(new Date(ms));
  }
  if (typeof value !== 'string') return null;
  const s = value.trim();
  let y; let m; let d; let r;
  if ((r = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/))) {
    if (/T.*(Z|[+-]\d{2}:?\d{2})$/.test(s)) {
      const parsed = new Date(s);
      if (!Number.isNaN(parsed.getTime())) return fromDate(parsed);
    }
    [, y, m, d] = r.map(Number);
  } else if ((r = s.match(/^(\d{4})(\d{2})(\d{2})(?:(\d{2})(\d{2})(?:\d{2})?)?$/))) { // InBody: 20261229183000
    const date = `${r[1]}-${r[2]}-${r[3]}`;
    return isValidIso(date) && Number(r[1]) >= 1990 ? { date, time: r[4] ? `${r[4]}:${r[5]}` : '' } : null;
  } else if ((r = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})(?!\d)/))) {
    [, d, m, y] = r.map(Number);
  } else if ((r = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4}|\d{2})(?!\d)/))) {
    [, d, m, y] = r.map(Number);
    if (m > 12 && d <= 12) [d, m] = [m, d];
  } else if ((r = s.match(/(\d{1,2})\.?\s+([\p{L}]+)\.?,?\s+(\d{4})/u))) {
    [d, m, y] = [Number(r[1]), MONTHS[r[2].toLowerCase()], Number(r[3])];
  } else if ((r = s.match(/([\p{L}]+)\.?\s+(\d{1,2}),?\s+(\d{4})/u))) {
    [d, m, y] = [Number(r[2]), MONTHS[r[1].toLowerCase()], Number(r[3])];
  } else return null;
  if (y < 100) y += 2000;
  const date = `${y}-${pad(m || 0)}-${pad(d)}`;
  if (!isValidIso(date) || y < 1990 || y > 2100) return null;
  return { date, time: parseTime(s) };
}

function parseTime(s) {
  const t = s.match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*([ap]m)?/i);
  if (!t) return '';
  let h = Number(t[1]);
  if (/pm/i.test(t[3] ?? '') && h < 12) h += 12;
  if (/am/i.test(t[3] ?? '') && h === 12) h = 0;
  return `${pad(h)}:${t[2]}`;
}

const fromDate = (d) => ({
  date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
  time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
});

export function parseCsv(text) {
  const src = text.replace(/^\uFEFF/, '');
  const firstLine = src.slice(0, src.search(/[\r\n]|$/));
  const delimiter = [';', '\t', ','].reduce((best, c) => (firstLine.split(c).length > firstLine.split(best).length ? c : best), ';');
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const endRow = () => {
    row.push(cell);
    if (row.some((c) => c.trim())) rows.push(row);
    row = [];
    cell = '';
  };
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (src[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
    } else if (c === '"' && !cell.trim()) { quoted = true; cell = ''; } else if (c === delimiter) { row.push(cell); cell = ''; } else if (c === '\n') endRow();
    else if (c !== '\r') cell += c;
  }
  endRow();
  return rows;
}

const FIELDS = {
  date: ['date', 'datum', 'дата', 'start time', 'starttime', 'start', 'started at', 'startdate', 'start date', 'workout date', 'trainingsdatum', 'tag', 'day', 'timestamp', 'created at', 'createdat', 'zeitpunkt', 'datum uhrzeit'],
  time: ['time', 'uhrzeit', 'zeit', 'время'],
  title: ['title', 'workout name', 'workout', 'training', 'trainingsname', 'тренировка', 'aktivität', 'activity', 'activity type', 'type', 'typ', 'art'],
  exercise: ['exercise', 'exercise name', 'exercise title', 'exercisename', 'übung', 'uebung', 'übungsname', 'gerät', 'geraet', 'machine', 'machine name', 'device', 'упражнение', 'тренажер', 'тренажёр'],
  weightLb: ['weight lbs', 'weight lb'],
  weight: ['weight', 'weight kg', 'gewicht', 'gewicht kg', 'last', 'load', 'kg', 'вес', 'вес кг'],
  unit: ['weight unit', 'unit', 'einheit'],
  reps: ['reps', 'repetitions', 'wiederholungen', 'wdh', 'wdhl', 'повторения', 'повторы'],
  setCount: ['sets', 'sätze', 'saetze', 'anzahl sätze', 'подходы'],
  minutes: ['duration min', 'dauer min', 'minutes', 'minuten', 'длительность мин', 'duration minutes', 'dauer', 'duration'],
  seconds: ['duration seconds', 'seconds', 'sekunden'],
  kcal: ['kcal', 'calories', 'kalorien', 'energie kcal', 'ккал', 'calories burned'],
  bodyWeight: ['body weight', 'bodyweight', 'körpergewicht', 'koerpergewicht', 'вес тела', 'body mass'],
  visit: ['check in', 'checkin', 'check in time', 'checkin time', 'eintritt', 'besuch', 'besuchsdatum', 'zutritt', 'visit', 'посещение'],
};

const normKey = (k) => String(k).replace(/([a-zа-я])([A-ZА-Я])/g, '$1 $2').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const FIELD_BY_KEY = new Map(Object.entries(FIELDS).flatMap(([f, names]) => names.map((n) => [normKey(n), f])));
const VISIT_HINT = /check.?in|besuch|visit|eintritt|zutritt|посещ/i;
const CARDIO = /lauf|run|cycl|rad|bike|ergomet|swim|schwimm|cardio|ausdauer|ellip|cross.?train|stepper|spinning|бег|велос|плав|кардио|эллип/i;

function rowsToResult(rows, source, visitHint) {
  const result = emptyResult();
  const workouts = new Map();
  const weights = new Map();
  let noDate = 0;
  let unknown = 0;
  for (const r of rows) {
    const when = parseDate(r.date ?? r.visit);
    if (!when) { noDate++; continue; }
    const time = when.time || parseTime(String(r.time ?? ''));
    const hasExercise = typeof r.exercise === 'string' && r.exercise.trim();
    const body = parseNumber(r.bodyWeight) ?? (!hasExercise && r.reps === undefined && r.kcal === undefined ? weightKg(r) : null);
    const kg = body ?? scanWeight(r.body);
    if (kg >= 25 && kg <= 350) {
      const scan = completeBody(kg, cleanBody(r.body));
      weights.set(when.date, { id: when.date, date: when.date, kg: round(kg, 1), source, ...(Object.keys(scan).length && { body: scan }) });
    }

    const minutes = r.seconds !== undefined ? round((parseNumber(r.seconds) ?? 0) / 60) : parseMinutes(r.minutes);
    const kcal = parseNumber(r.kcal);
    if (!hasExercise && !minutes && !kcal && !(visitHint || r.visit)) {
      if (!kg) unknown++;
      continue;
    }
    const title = typeof r.title === 'string' ? r.title.trim().slice(0, 120) : '';
    const key = hasExercise ? `${when.date}|${time}|${title}` : `${when.date}|${time}`;
    let w = workouts.get(key);
    if (!w) {
      const type = hasExercise ? 'strength' : CARDIO.test(title) ? 'cardio' : minutes || kcal ? 'strength' : 'visit';
      w = { id: uid(), date: when.date, time, source, type, title, entries: [], minutes: hasExercise ? null : minutes || null, kcal: hasExercise ? null : kcal || null };
      workouts.set(key, w);
    }
    if (!hasExercise) continue;
    const reps = parseNumber(r.reps);
    if (!(reps > 0)) continue; // строки отдыха, кардио без повторений
    const ex = resolveExercise(r.exercise);
    let entry = w.entries.find((e) => e.exerciseId === ex.exerciseId);
    if (!entry) w.entries.push(entry = { ...ex, sets: [] });
    const n = Math.min(20, Math.max(1, Math.round(parseNumber(r.setCount) ?? 1)));
    const set = { weight: Math.max(0, round(weightKg(r) ?? 0, 2)), reps: Math.round(reps) };
    for (let i = 0; i < n; i++) entry.sets.push({ ...set });
  }
  result.workouts = [...workouts.values()].filter((w) => w.entries.length || w.type !== 'strength' || w.minutes || w.kcal);
  result.weights = [...weights.values()];
  if (noDate) result.warnings.push(`Строк без распознанной даты: ${noDate}.`);
  if (unknown) result.warnings.push(`Строк без данных о тренировках: ${unknown}.`);
  return result;
}

/** Вес не указан, но известны обе его части. */
const scanWeight = (b) => (parseNumber(b?.ffm) && parseNumber(b?.fatMass) ? parseNumber(b.ffm) + parseNumber(b.fatMass) : null);

const setBody = (row, { field, factor }, value) => {
  const n = parseNumber(value);
  if (n !== null) row.body = { ...row.body, [field]: n * factor };
};

function weightKg(r) {
  const lb = parseNumber(r.weightLb);
  if (lb !== null) return lb * 0.45359237;
  const w = parseNumber(r.weight);
  if (w === null) return null;
  return /lb|pound/i.test(`${r.unit ?? ''}${typeof r.weight === 'string' ? r.weight : ''}`) ? w * 0.45359237 : w;
}

/** «45», «45 min», «1h 5m», «01:05:00», «45:30» -> минуты. */
function parseMinutes(v) {
  if (typeof v !== 'string') return parseNumber(v);
  const clock = v.match(/^(\d+):(\d{2})(?::(\d{2}))?$/);
  if (clock) return clock[3] ? Number(clock[1]) * 60 + Number(clock[2]) : Number(clock[1]);
  const h = v.match(/(\d+)\s*h/i);
  const m = v.match(/(\d+)\s*m/i);
  if (h || m) return Number(h?.[1] ?? 0) * 60 + Number(m?.[1] ?? 0);
  return parseNumber(v);
}

export function importCsv(text, fileName = '') {
  const table = parseCsv(text);
  if (table.length < 2) return { ...emptyResult(), warnings: ['В таблице нет строк с данными.'] };
  const header = table[0].map((h) => FIELD_BY_KEY.get(normKey(h)));
  const scan = table[0].map((h, i) => (header[i] ? null : bodyColumn(h)));
  if (!header.includes('date') && !header.includes('visit')) {
    return { ...emptyResult(), warnings: [`Столбец с датой не найден. Заголовки файла: ${table[0].join(', ').slice(0, 200)}`] };
  }
  const rows = table.slice(1).map((cells) => {
    const r = {};
    header.forEach((f, i) => { if (f && r[f] === undefined && cells[i]?.trim()) r[f] = cells[i].trim(); });
    scan.forEach((c, i) => { if (c && cells[i]) setBody(r, c, cells[i]); });
    return r;
  });
  return rowsToResult(rows, 'csv', VISIT_HINT.test(fileName));
}

/** Структура выгрузки заранее неизвестна: вложенные объекты разворачиваются в строки, поля ищутся по названиям. */
export function importJson(data, fileName = '') {
  const plain = [];
  const visits = [];
  const walk = (node, ctx, path) => {
    if (Array.isArray(node)) { node.forEach((n) => walk(n, ctx, path)); return; }
    if (!node || typeof node !== 'object') return;
    const own = { ...ctx };
    const children = [];
    for (const [k, v] of Object.entries(node)) {
      if (v && typeof v === 'object') { children.push([k, v]); continue; }
      let field = FIELD_BY_KEY.get(normKey(k));
      if (normKey(k) === 'name') field = /exerc|übung|uebung|machine|gerät|упраж/i.test(path.at(-1) ?? '') ? 'exercise' : 'title';
      if (field && v !== null && v !== '') own[field] = v;
      const column = field ? null : bodyColumn(k.replace(/([a-z])([A-Z])/g, '$1 $2'));
      if (column) setBody(own, column, v);
    }
    const nested = children.filter(([, v]) => (Array.isArray(v) ? v.some((x) => x && typeof x === 'object') : true));
    if (nested.length) nested.forEach(([k, v]) => walk(v, own, [...path, k]));
    else (VISIT_HINT.test([fileName, ...path].join('/')) ? visits : plain).push(own);
  };
  walk(data, {}, []);
  const a = rowsToResult(plain, 'json', false);
  const b = rowsToResult(visits, 'json', true);
  return { workouts: [...a.workouts, ...b.workouts], weights: [...a.weights, ...b.weights], warnings: [...a.warnings, ...b.warnings] };
}

export function workoutSignature(w) {
  if (!w.entries.length) return [w.date, w.type, w.time ?? '', w.minutes ? Math.round(w.minutes) : ''].join('|');
  const e = w.entries.map((x) => `${x.exerciseId}:${x.sets.map((s) => `${s.weight}x${s.reps}`).join(',')}`).sort();
  return [w.date, ...e].join('|');
}

/** Убирает уже имеющиеся тренировки и взвешивания, а также повторы внутри самого файла. */
export function dedupe(result, existing) {
  const seen = new Set(existing.workouts.map(workoutSignature));
  const workouts = result.workouts.filter((w) => {
    const s = workoutSignature(w);
    return seen.has(s) ? false : seen.add(s);
  });
  const byDate = new Map(existing.weights.map((w) => [w.date, w]));
  const changed = new Map();
  for (const w of result.weights) {
    const merged = mergeWeight(byDate.get(w.date), w);
    if (merged) { byDate.set(w.date, merged); changed.set(w.date, merged); }
  }
  const weights = [...changed.values()];
  return {
    workouts: workouts.sort((a, b) => b.date.localeCompare(a.date)),
    weights,
    warnings: result.warnings,
    duplicates: result.workouts.length - workouts.length + result.weights.length - weights.length,
  };
}
