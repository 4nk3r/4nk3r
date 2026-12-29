import { round, uid } from './util.js';
import { emptyResult } from './importers.js';
import { cleanBody, completeBody } from './body.js';
import { listZip, openZipEntry } from './zip.js';

const ACTIVITY = {
  TraditionalStrengthTraining: ['strength', 'Силовая тренировка'],
  FunctionalStrengthTraining: ['strength', 'Функциональная силовая тренировка'],
  CoreTraining: ['strength', 'Тренировка корпуса'],
  Running: ['cardio', 'Бег'],
  Cycling: ['cardio', 'Велосипед'],
  Swimming: ['cardio', 'Плавание'],
  Elliptical: ['cardio', 'Эллипс'],
  Rowing: ['cardio', 'Гребля'],
  StairClimbing: ['cardio', 'Степпер'],
  HighIntensityIntervalTraining: ['cardio', 'Интервальная тренировка'],
  Walking: ['other', 'Ходьба'],
  Hiking: ['other', 'Поход'],
};

const TAG = /<(Workout|WorkoutStatistics|\/Workout|Record)(?=[\s>])((?:[^"'>]|"[^"]*"|'[^']*')*)>/g;
const attr = (s, name) => s.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

/** Потоковый разбор export.xml: в памяти держится только необработанный хвост. */
export class HealthScanner {
  constructor() {
    this.buffer = '';
    this.current = null;
    this.workouts = [];
    this.weights = new Map();
    this.scans = new Map();
  }

  push(chunk) {
    this.buffer += chunk;
    let end = 0;
    TAG.lastIndex = 0;
    for (let m; (m = TAG.exec(this.buffer));) {
      end = TAG.lastIndex;
      this.tag(m[1], m[2]);
    }
    const tail = this.buffer.lastIndexOf('<');
    this.buffer = this.buffer.slice(tail >= end ? tail : end);
  }

  tag(name, a) {
    if (name === 'Record') {
      const kind = a.match(/"HKQuantityTypeIdentifier(BodyMass|BodyFatPercentage|LeanBodyMass)"/)?.[1];
      if (!kind) return;
      const date = attr(a, 'startDate')?.slice(0, 10);
      if (kind !== 'BodyMass') {
        // Apple хранит долю жира как 0.182, а не 18.2.
        const v = kind === 'BodyFatPercentage' ? { fatPct: Number(attr(a, 'value')) * 100 } : { ffm: Number(attr(a, 'value')) * (attr(a, 'unit') === 'lb' ? 0.45359237 : 1) };
        if (date) this.scans.set(date, { ...this.scans.get(date), ...v });
        return;
      }
      const value = Number(attr(a, 'value')) * (attr(a, 'unit') === 'lb' ? 0.45359237 : 1);
      if (date && value > 0) this.weights.set(date, { id: date, date, kg: round(value, 1), source: 'health' });
    } else if (name === 'Workout') {
      const start = attr(a, 'startDate');
      if (!start) return;
      const kind = (attr(a, 'workoutActivityType') ?? '').replace('HKWorkoutActivityType', '');
      const [type, title] = ACTIVITY[kind] ?? ['other', kind || 'Активность'];
      const duration = Number(attr(a, 'duration')) || 0;
      const unit = attr(a, 'durationUnit') ?? 'min';
      this.current = {
        id: uid(), date: start.slice(0, 10), time: start.slice(11, 16), source: 'health', type, title, entries: [],
        minutes: Math.round(unit === 's' ? duration / 60 : unit === 'hr' ? duration * 60 : duration) || null,
        kcal: toKcal(attr(a, 'totalEnergyBurned'), attr(a, 'totalEnergyBurnedUnit')),
        app: attr(a, 'sourceName') ?? '',
      };
      this.workouts.push(this.current);
      if (a.endsWith('/')) this.current = null;
    } else if (name === '/Workout') {
      this.current = null;
    } else if (this.current && attr(a, 'type') === 'HKQuantityTypeIdentifierActiveEnergyBurned') {
      this.current.kcal = toKcal(attr(a, 'sum'), attr(a, 'unit')) ?? this.current.kcal;
    }
  }

  finish() {
    return { ...emptyResult(), workouts: this.workouts, weights: [...this.weights.values()].map((w) => {
      const body = completeBody(w.kg, cleanBody(this.scans.get(w.date)));
      return Object.keys(body).length ? { ...w, body } : w;
    }) };
  }
}

function toKcal(v, unit = 'kcal') {
  const n = Number(v);
  return n > 0 ? Math.round(/kj/i.test(unit) ? n / 4.184 : n) : null;
}

export async function importHealthStream(stream, onProgress = () => {}) {
  const scanner = new HealthScanner();
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let read = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    read += value.byteLength;
    scanner.push(decoder.decode(value, { stream: true }));
    onProgress(read);
  }
  scanner.push(decoder.decode());
  return scanner.finish();
}

/** Имя export.xml зависит от языка iPhone, поэтому берётся самый большой XML, кроме clinical-файла *_cda.xml. */
export async function importHealthZip(blob, onProgress) {
  const xml = (await listZip(blob))
    .filter((e) => /\.xml$/i.test(e.name) && !/cda\.xml$/i.test(e.name))
    .sort((a, b) => b.size - a.size)[0];
  if (!xml) throw new Error('В архиве нет файла выгрузки Apple Health.');
  return importHealthStream(await openZipEntry(blob, xml), onProgress);
}
