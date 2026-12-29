import { addDays, clamp, round } from './util.js';

export const ACTIVITY = {
  low: { label: 'Сидячая работа', factor: 1.4 },
  medium: { label: 'Часть дня на ногах', factor: 1.6 },
  high: { label: 'Физическая работа', factor: 1.8 },
};

export const GOALS = { cut: 'Снижение веса', maintain: 'Поддержание', gain: 'Набор массы', strength: 'Сила' };

const FACTOR = { cut: 0.85, maintain: 1, gain: 1.1, strength: 1.05 };

export const bmi = (weight, height) => weight / (height / 100) ** 2;

/** Основной обмен по Миффлину и Сан-Жеору. */
export function bmr({ sex, weight, height, age }) {
  return 10 * weight + 6.25 * height - 5 * age + (sex === 'm' ? 5 : -161);
}

/** Возвращает null, если в профиле не хватает данных. */
export function nutritionTargets(profile) {
  const { sex, weight, height, age, activity = 'low', goal = 'maintain' } = profile;
  if (!sex || !(weight > 0) || !(height > 0) || !(age > 0)) return null;
  const notes = [];
  const index = bmi(weight, height);
  let factor = FACTOR[goal] ?? 1;
  if (factor < 1 && index < 18.5) {
    factor = 1;
    notes.push('ИМТ ниже 18,5: дефицит калорий отключён. Обсудите питание с врачом.');
  }
  if (factor < 1 && age < 18) {
    factor = 1;
    notes.push('Возраст до 18 лет: дефицит калорий отключён.');
  }
  // Безжировая масса из скана точнее описывает обмен, чем вес и рост (формула Кэтча и Макардла).
  const base = profile.ffm > 0 ? 370 + 21.6 * profile.ffm : bmr(profile);
  let kcal = base * ACTIVITY[activity].factor * factor;
  const manual = profile.kcalOverride > 0;
  if (manual) kcal = profile.kcalOverride;
  if (kcal < base) {
    notes.push(manual
      ? 'Ваша цель ниже расчётного основного обмена.'
      : 'Цель поднята до расчётного основного обмена.');
    if (!manual) kcal = base;
  }
  kcal = manual ? Math.round(kcal) : Math.round(kcal / 10) * 10;
  // При высоком ИМТ белок считается от веса, соответствующего ИМТ 25, иначе норма завышена.
  const refWeight = index > 30 ? 25 * (height / 100) ** 2 : weight;
  const protein = Math.round(refWeight * (goal === 'cut' ? 1.8 : 1.6));
  const fat = Math.round((kcal * 0.3) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, fat, carbs, bmr: Math.round(base), notes, manual, fromScan: profile.ffm > 0 };
}

const MACROS = ['kcal', 'protein', 'fat', 'carbs'];

export function sumItems(items) {
  const t = { kcal: 0, protein: 0, fat: 0, carbs: 0 };
  for (const i of items) for (const k of MACROS) t[k] += i[k] || 0;
  for (const k of MACROS) t[k] = round(t[k]);
  return t;
}

export const dayTotals = (meals, date) => sumItems(meals.filter((m) => m.date === date).flatMap((m) => m.items));

/** Среднее только по дням с записями: пустой день означает «не записано», а не ноль калорий. */
export function averageIntake(meals, today, days = 7) {
  const from = addDays(today, -days);
  const dates = [...new Set(meals.filter((m) => m.date >= from && m.date < today).map((m) => m.date))];
  if (!dates.length) return null;
  const totals = dates.map((d) => dayTotals(meals, d));
  const avg = Object.fromEntries(MACROS.map((k) => [k, Math.round(totals.reduce((s, t) => s + t[k], 0) / dates.length)]));
  return { ...avg, days: dates.length, period: days };
}

export function cleanItem(raw) {
  const num = (v, max) => round(clamp(Number(v) || 0, 0, max), 1);
  return {
    name: String(raw?.name ?? '').trim().slice(0, 120) || 'Без названия',
    grams: num(raw?.grams, 5000),
    kcal: num(raw?.kcal, 10000),
    protein: num(raw?.protein, 1000),
    fat: num(raw?.fat, 1000),
    carbs: num(raw?.carbs, 1000),
  };
}

/** Калории и БЖУ расходятся более чем на 25 %: запись стоит перепроверить. */
export function isInconsistent(item) {
  const fromMacros = item.protein * 4 + item.carbs * 4 + item.fat * 9;
  const diff = Math.abs(fromMacros - item.kcal);
  return diff > 50 && diff > item.kcal * 0.25;
}

export function rescale(item, grams) {
  if (!(item.grams > 0) || !(grams > 0)) return { ...item, grams: grams || 0 };
  const k = grams / item.grams;
  const out = { ...item, grams };
  for (const m of MACROS) out[m] = round((item[m] || 0) * k, 1);
  return out;
}
