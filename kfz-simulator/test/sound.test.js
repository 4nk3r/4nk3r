const test = require('node:test'), assert = require('node:assert');
for (const f of ['circuit', 'vehicles', 'car', 'faults', 'sound']) require('../js/' + f + '.js');
const { Car, VEHICLES, Synth, soundState } = globalThis.KFZ, fs = 16000;
const rms = (a) => Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length), dB = (a) => 20 * Math.log10(rms(a) + 1e-12);
const rec = (c, s, sec, view = 'm') => { const o = []; for (let i = 0; i < sec / 0.05; i++) { c.step(0.05); o.push(...s.render(fs * 0.05, soundState(c, view))); } return o; };
const engine = (v, f = []) => { const c = new Car(f, { v, Tc: 88 }), s = new Synth(c.V, fs); c.key = 2; const crank = rec(c, s, 0.8); rec(c, s, 2.4); c.key = 1; rec(c, s, 2.5); return { c, s, crank }; };
const amp = (a, f) => { let r = 0, i = 0; a.forEach((x, n) => { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * n / a.length), p = 2 * Math.PI * f * n / fs; r += x * w * Math.cos(p); i += x * w * Math.sin(p); }); return Math.hypot(r, i) / a.length; };
const high = (a) => { let y = 0, x = 0; return a.map((v) => { y = 0.6 * (y + v - x); x = v; return y; }); };
/** Verhältnis der lautesten zur leisesten Zündlücke eines Arbeitsspiels */
const slots = (v, f) => { const { c, s } = engine(v, f), n = c.V.cyl, q = new Array(n).fill(0); for (let i = 0; i < fs * 3; i++) { if (i % 800 === 0) c.step(0.05); const x = s.render(1, soundState(c, 'u'))[0]; q[Math.floor(s.ph * n) % n] += x * x; } return Math.max(...q) / Math.min(...q); };

for (const v of Object.keys(VEHICLES)) test(`${v}: Zündfrequenz führt, kein Übersteuern, Last lauter als Leerlauf`, () => {
  const { c, s } = engine(v); assert.ok(c.running);
  const a = rec(c, s, 2), f = c.rpm / 120 * c.V.cyl; assert.ok(a.every(Number.isFinite));
  let best = [0, 0]; for (let q = 12; q < 60; q += 0.4) { const A = amp(a, q); if (A > best[1]) best = [q, A]; }
  const k = Math.max(1, Math.min(2, Math.round(best[0] / f))); // Grundton oder erste Oberschwingung
  assert.ok(Math.abs(best[0] - k * f) < 2.2, `${best[0]} statt ${f}`);
  c.dyno = true; c.pedal = 0.9; rec(c, s, 3); const b = rec(c, s, 1);
  assert.ok(dB(b) > dB(a) + 4, `${dB(a)} und ${dB(b)}`); assert.ok(Math.max(...b.map(Math.abs)) < 0.89);
});
test('Zündaussetzer: Ein Druckstoß je Arbeitsspiel fehlt', () => {
  const ok = slots('astra', []), bad = slots('astra', ['coil']); assert.ok(bad > ok * 2.5, `gesund ${ok}, Aussetzer ${bad}`);
});
test('Falschluft zischt im Leerlauf, undichter Ladeluftschlauch unter Last', () => {
  const hiss = (v, f, load) => { const { c, s } = engine(v, f); if (load) { c.dyno = true; c.pedal = 0.9; rec(c, s, 4); } return dB(high(rec(c, s, 1))); };
  assert.ok(hiss('golf3', ['vac']) > hiss('golf3', []) + 8); assert.ok(hiss('astra', ['boostHose'], 1) > hiss('astra', [], 1) + 2);
});
test('Zündung ein: Pumpe summt nur, wenn sie läuft', () => {
  const prime = (f, v = 'astra') => { const c = new Car(f, { v, Tc: 20 }), s = new Synth(c.V, fs); c.key = 1; rec(c, s, 0.3); return dB(rec(c, s, 0.8)); };
  assert.ok(prime([]) > -50); assert.ok(prime(['pumpDead']) < -90); assert.ok(prime(['pumpRelay']) < -90); assert.ok(prime([], 'golf2') < -90); // mechanische Pumpe
});
test('Starter ist hörbar, abgestellter Motor wird still', () => {
  const { c, s, crank } = engine('golf2'); assert.ok(dB(crank) > -32); c.key = 0; rec(c, s, 3); assert.ok(dB(rec(c, s, 0.5)) < -70);
});
