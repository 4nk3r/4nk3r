import { h } from './dom.js';
import { dayNumber, formatDate, formatNumber } from '../core/util.js';

const W = 340;
const H = 170;
const PAD = { top: 18, right: 14, bottom: 24, left: 40 };

function ticks(min, max, count = 4) {
  const raw = (max - min) / count || 1;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((s) => s >= raw);
  const out = [];
  for (let t = Math.floor(min / step) * step; ; t += step) {
    out.push(Number(t.toFixed(6)));
    if (t >= max) return out;
  }
}

const compact = (n) => (n >= 10000 ? `${formatNumber(n / 1000, 1)}к` : formatNumber(n, 1));

function frame({ title, unit, yTicks, y, marks, points, table, tooltip }) {
  const tip = h('div', { class: 'tip', hidden: true });
  const cross = h('line', { class: 'cross', y1: PAD.top, y2: H - PAD.bottom, visibility: 'hidden' });
  const show = (p) => {
    tip.replaceChildren(h('strong', {}, tooltip(p).value), h('span', {}, tooltip(p).label));
    tip.hidden = false;
    tip.style.left = `${Math.min(78, Math.max(22, (p.x / W) * 100))}%`;
    cross.setAttribute('x1', p.x);
    cross.setAttribute('x2', p.x);
    cross.setAttribute('visibility', 'visible');
  };
  const hide = () => { tip.hidden = true; cross.setAttribute('visibility', 'hidden'); };
  let index = points.length - 1;
  const svg = h('svg', {
    viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', tabindex: '0', 'aria-label': `${title}. Значения в таблице под графиком.`,
    onpointermove: (e) => {
      const box = svg.getBoundingClientRect();
      const x = ((e.clientX - box.left) / box.width) * W;
      index = points.reduce((best, p, i) => (Math.abs(p.x - x) < Math.abs(points[best].x - x) ? i : best), 0);
      show(points[index]);
    },
    onpointerleave: hide, onblur: hide,
    onfocus: () => show(points[index]),
    onkeydown: (e) => {
      const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!d) return;
      e.preventDefault();
      index = Math.min(points.length - 1, Math.max(0, index + d));
      show(points[index]);
    },
  },
  yTicks.map((t) => [
    h('line', { class: 'grid', x1: PAD.left, x2: W - PAD.right, y1: y(t), y2: y(t) }),
    h('text', { class: 'tick', x: PAD.left - 6, y: y(t) + 3.5, 'text-anchor': 'end' }, compact(t)),
  ]), cross, marks);
  return h('figure', { class: 'figure' },
    h('figcaption', {}, title, unit && h('span', {}, `, ${unit}`)),
    h('div', { class: 'plot' }, svg, tip),
    h('details', { class: 'table-view' }, h('summary', {}, 'Таблица'),
      h('table', {}, h('tbody', {}, table.map(([a, b]) => h('tr', {}, h('td', {}, a), h('td', { class: 'num' }, b)))))));
}

/** items: [{ label, tick, value }] */
export function barChart({ title, unit, items }) {
  const yTicks = ticks(0, Math.max(1, ...items.map((i) => i.value)), 3);
  const top = yTicks.at(-1);
  const y = (v) => H - PAD.bottom - (v / top) * (H - PAD.top - PAD.bottom);
  const slot = (W - PAD.left - PAD.right) / items.length;
  const width = Math.min(24, slot - 2);
  const points = items.map((i, n) => ({ ...i, x: PAD.left + slot * (n + 0.5) }));
  const every = Math.ceil(items.length / 6);
  return frame({
    title, unit, yTicks, y, points,
    marks: [
      points.map((p) => {
        const height = y(0) - y(p.value);
        if (height <= 0) return null;
        const r = Math.min(4, height, width / 2);
        const x = p.x - width / 2;
        return h('path', { class: 'bar', d: `M${x},${y(0)}V${y(p.value) + r}q0,${-r} ${r},${-r}h${width - 2 * r}q${r},0 ${r},${r}V${y(0)}Z` });
      }),
      h('line', { class: 'axis', x1: PAD.left, x2: W - PAD.right, y1: y(0), y2: y(0) }),
      points.map((p, n) => ((items.length - 1 - n) % every === 0 ? h('text', { class: 'tick', x: p.x, y: H - 8, 'text-anchor': 'middle' }, p.tick) : null)),
    ],
    tooltip: (p) => ({ value: `${formatNumber(p.value, 1)} ${unit}`, label: p.label }),
    table: [...items].reverse().map((i) => [i.label, `${formatNumber(i.value, 1)} ${unit}`]),
  });
}

/** items: [{ date, value, note? }], по возрастанию даты */
export function lineChart({ title, unit, items }) {
  const values = items.map((i) => i.value);
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const margin = Math.max((hi - lo) * 0.15, hi * 0.01, 0.5);
  const yTicks = ticks(Math.max(0, lo - margin), hi + margin, 3);
  const [bottom, top] = [yTicks[0], yTicks.at(-1)];
  const y = (v) => H - PAD.bottom - ((v - bottom) / (top - bottom)) * (H - PAD.top - PAD.bottom);
  const d0 = dayNumber(items[0].date);
  const span = dayNumber(items.at(-1).date) - d0 || 1;
  const x = (iso) => PAD.left + 6 + ((dayNumber(iso) - d0) / span) * (W - PAD.left - PAD.right - 12);
  const points = items.map((i) => ({ ...i, x: x(i.date), y: y(i.value) }));
  const last = points.at(-1);
  return frame({
    title, unit, yTicks, y, points,
    marks: [
      h('path', { class: 'line', d: points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('') }),
      points.length <= 20 ? points.map((p) => h('circle', { class: 'dot', cx: p.x, cy: p.y, r: 4 })) : h('circle', { class: 'dot', cx: last.x, cy: last.y, r: 4 }),
      h('text', { class: 'end-label', x: Math.min(last.x, W - PAD.right), y: points.length > 1 && points.at(-2).y < last.y ? last.y + 17 : last.y - 9, 'text-anchor': 'end' }, formatNumber(last.value, 1)),
      h('text', { class: 'tick', x: PAD.left, y: H - 8 }, formatDate(items[0].date)),
      items.length > 1 && h('text', { class: 'tick', x: W - PAD.right, y: H - 8, 'text-anchor': 'end' }, formatDate(last.date)),
    ],
    tooltip: (p) => ({ value: `${formatNumber(p.value, 1)} ${unit}`, label: [formatDate(p.date, true), p.note].filter(Boolean).join(', ') }),
    table: [...items].reverse().map((i) => [formatDate(i.date, true) + (i.note ? `, ${i.note}` : ''), `${formatNumber(i.value, 1)} ${unit}`]),
  });
}

/** Горизонтальные полосы: items: [{ label, value }] */
export function rowBars({ items, unit, max }) {
  const top = Math.max(max ?? 0, 1, ...items.map((i) => i.value));
  return h('dl', { class: 'rows' }, items.map((i) => h('div', { class: 'row-bar' },
    h('dt', {}, i.label),
    h('dd', {}, h('span', { class: 'track' }, h('span', { class: 'fill', style: { width: `${(i.value / top) * 100}%` } })),
      h('span', { class: 'num' }, `${formatNumber(i.value, 1)}${unit ? ` ${unit}` : ''}`)))));
}

export function meter(label, value, target, unit) {
  const over = target > 0 && value > target * 1.1;
  const text = target ? `${formatNumber(value)} из ${formatNumber(target)} ${unit}` : `${formatNumber(value)} ${unit}`;
  return h('div', { class: `meter ${over ? 'over' : ''}` },
    h('div', { class: 'meter-head' }, h('span', {}, label), h('span', { class: 'num' }, text, over && ' (выше цели)')),
    target > 0 && h('span', { class: 'track' }, h('span', { class: 'fill', style: { width: `${Math.min(100, (value / target) * 100)}%` } })));
}
