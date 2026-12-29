import { parseNumber, round } from './util.js';

const f = (label, de, unit, min, max, digits, aliases, main = false) => ({ label, de, unit, min, max, digits, aliases, main });

/** Показатели скана InBody (XTRA SCAN). Границы отсекают ошибки распознавания, это не нормы здоровья. */
export const BODY_FIELDS = {
  muscle: f('Скелетные мышцы', 'Skelettmuskelmasse', 'кг', 5, 80, 1, ['skeletal muscle mass', 'smm', 'skeletal muscle', 'skelettmuskel'], true),
  fatPct: f('Доля жира', 'Körperfettanteil', '%', 2, 70, 1, ['percent body fat', 'pbf', 'body fat percentage', 'body fat', 'prozentualer körperfettanteil', 'prozentuales körperfett', 'körperfett', 'kfa'], true),
  fatMass: f('Жировая масса', 'Körperfettmasse', 'кг', 0.5, 200, 1, ['body fat mass', 'bfm', 'fettmasse'], true),
  visceralLevel: f('Висцеральный жир, уровень', 'Viszerales Fett (Level)', '', 1, 30, 0, ['visceral fat level', 'visceral fat', 'viszerales fett', 'viszeralfett', 'viszerales fett level', 'viszeralfett level'], true),
  ffm: f('Безжировая масса', 'Fettfreie Masse', 'кг', 15, 150, 1, ['fat free mass', 'ffm', 'lean body mass', 'magermasse']),
  bmr: f('Основной обмен', 'Grundumsatz', 'ккал', 600, 4000, 0, ['basal metabolic rate', 'bmr', 'grundumsatzrate']),
  water: f('Вода', 'Gesamtkörperwasser', 'л', 10, 110, 1, ['total body water', 'tbw', 'körperwasser']),
  protein: f('Протеин', 'Protein', 'кг', 2, 35, 1, ['proteine', 'proteins']),
  minerals: f('Минералы', 'Mineralien', 'кг', 0.5, 12, 2, ['mineral', 'minerals', 'mineralstoffe']),
  visceralArea: f('Площадь висцерального жира', 'Viszerale Fettfläche', 'см²', 5, 400, 1, ['visceral fat area', 'vfa', 'viszeraler fettbereich']),
  score: f('Оценка InBody', 'InBody-Punkte', '', 1, 110, 0, ['inbody score', 'inbody punktzahl', 'inbody']),
  ecw: f('Доля внеклеточной воды', 'ECW-Verhältnis', '', 0.3, 0.5, 3, ['ecw ratio', 'ecw tbw', 'ecw verhältnis']),
  phase: f('Фазовый угол', 'Phasenwinkel', '°', 2, 12, 1, ['whole body phase angle', 'phase angle']),
  armR: f('Мышцы, правая рука', 'Rechter Arm', 'кг', 0.5, 12, 2, ['right arm lean mass']),
  armL: f('Мышцы, левая рука', 'Linker Arm', 'кг', 0.5, 12, 2, ['left arm lean mass']),
  trunk: f('Мышцы, корпус', 'Rumpf', 'кг', 8, 70, 1, ['trunk lean mass']),
  legR: f('Мышцы, правая нога', 'Rechtes Bein', 'кг', 2, 30, 2, ['right leg lean mass']),
  legL: f('Мышцы, левая нога', 'Linkes Bein', 'кг', 2, 30, 2, ['left leg lean mass']),
};

const MASS = new Set(Object.keys(BODY_FIELDS).filter((k) => BODY_FIELDS[k].unit === 'кг'));
const LB = 0.45359237;
const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const BY_NAME = new Map(Object.entries(BODY_FIELDS).flatMap(([k, d]) => [d.de, d.label, ...d.aliases].map((n) => [norm(n), k])));

/** Заголовок таблицы вида «Skeletal Muscle Mass(kg)» -> { field, factor } или null. */
export function bodyColumn(header) {
  const name = norm(String(header));
  const bare = name.replace(/ (kg|lbs?|kcal|l|level|cm2|cm²)$/, '');
  const field = BY_NAME.get(name) ?? BY_NAME.get(bare);
  return field ? { field, factor: MASS.has(field) && / lbs?$/.test(name) ? LB : 1 } : null;
}

/** Оставляет только известные показатели в допустимых границах. */
export function cleanBody(raw) {
  const out = {};
  for (const [k, d] of Object.entries(BODY_FIELDS)) {
    const n = parseNumber(raw?.[k]);
    if (n !== null && n >= d.min && n <= d.max) out[k] = round(n, d.digits);
  }
  return out;
}

/** Довычисляет недостающие жировую и безжировую массу. Измеренные значения не меняет. */
export function completeBody(kg, body) {
  const b = { ...body };
  if (b.fatMass === undefined && b.fatPct !== undefined) b.fatMass = round((kg * b.fatPct) / 100, 1);
  if (b.fatMass === undefined && b.ffm !== undefined && b.ffm < kg) b.fatMass = round(kg - b.ffm, 1);
  if (b.fatPct === undefined && b.fatMass !== undefined) b.fatPct = round((b.fatMass / kg) * 100, 1);
  if (b.ffm === undefined && b.fatMass !== undefined) b.ffm = round(kg - b.fatMass, 1);
  return b;
}

/** Противоречия между показателями: чаще всего это ошибка распознавания. */
export function bodyWarnings(kg, b) {
  const out = [];
  if (!(kg > 0)) return out;
  if (b.fatMass !== undefined && b.fatPct !== undefined && Math.abs((kg * b.fatPct) / 100 - b.fatMass) > 0.7) out.push('Доля жира не соответствует жировой массе и весу.');
  if (b.fatMass !== undefined && b.ffm !== undefined && Math.abs(b.fatMass + b.ffm - kg) > 0.7) out.push('Жировая и безжировая масса в сумме не дают вес.');
  if (b.muscle !== undefined && b.muscle >= (b.ffm ?? kg)) out.push('Масса скелетных мышц не может превышать безжировую массу.');
  return out;
}

export const hasBody = (w) => Object.keys(w?.body ?? {}).length > 0;

export const scansOf = (weights) => weights.filter(hasBody).sort((a, b) => a.date.localeCompare(b.date));

/** Объединяет запись из файла с существующей за тот же день. Возвращает null, если нового нет. */
export function mergeWeight(old, incoming) {
  if (!old) return incoming;
  if (!Object.keys(incoming.body ?? {}).some((k) => old.body?.[k] === undefined)) return null;
  return { ...old, kg: hasBody(old) ? old.kg : incoming.kg, source: hasBody(old) ? old.source : incoming.source, body: { ...incoming.body, ...old.body } };
}
