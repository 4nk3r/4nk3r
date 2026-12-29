// Даты хранятся строками YYYY-MM-DD в местном времени, чтобы тренировка в 23:30 не уезжала на другой день.
export const pad = (n) => String(n).padStart(2, '0');

export function isoDate(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function dayNumber(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
}

export function fromDayNumber(n) {
  return new Date(n * 86400000).toISOString().slice(0, 10);
}

export const addDays = (iso, n) => fromDayNumber(dayNumber(iso) + n);

/** Понедельник недели, в которую входит дата. */
export function weekStart(iso) {
  const n = dayNumber(iso);
  return fromDayNumber(n - ((n + 3) % 7)); // 1970-01-01 был четвергом
}

export function isValidIso(iso) {
  return typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(iso) && fromDayNumber(dayNumber(iso)) === iso;
}

export function round(n, digits = 0) {
  const k = 10 ** digits;
  return Math.round((n + Number.EPSILON) * k) / k;
}

export const roundTo = (n, step) => round(Math.round(n / step) * step, 3);

export const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

/** Понимает 82.5, 82,5, 1.234,5, 1,234.5 и «82,5 kg». Возвращает null, если числа нет. */
export function parseNumber(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v !== 'string') return null;
  const m = v.replace(/[\s\u00a0\u202f]/g, '').match(/-?\d[\d.,]*/);
  if (!m) return null;
  let s = m[0].replace(/[.,]$/, '');
  const dot = s.lastIndexOf('.');
  const comma = s.lastIndexOf(',');
  if (dot >= 0 && comma >= 0) {
    s = comma > dot ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (comma >= 0) {
    s = s.replace(',', '.');
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function uid() {
  return globalThis.crypto.randomUUID();
}

export function formatDate(iso, withYear = false) {
  const [y, m, d] = iso.split('-');
  return withYear ? `${d}.${m}.${y}` : `${d}.${m}`;
}

export function formatNumber(n, digits = 0) {
  return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: digits }).format(n);
}

/** plural(3, 'день', 'дня', 'дней') */
export function plural(n, one, few, many) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b === 1) return one;
  if (b > 1 && b < 5) return few;
  return many;
}
