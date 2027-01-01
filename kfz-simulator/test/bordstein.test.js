/* Bordstein: Rechnung und gezeichneter Umriss stimmen überein */
const { test } = require('node:test'), assert = require('node:assert'); const K = globalThis.KFZ = globalThis.KFZ || {};
for (const f of ['circuit', 'vehicles', 'f/liste', 'flotte', 'zustand', 'car', 'stadt_plan']) require('../js/' + f + '.js'); const C = K.CITY;
const drin = (P, x, z) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
test('Kein unsichtbarer Bordstein: erhöht ist nur, was innerhalb des gezeichneten Umrisses liegt', () => { let n = 0, innen = 0; for (const b of C.blocks) { const o = C.outline(b, 0); for (let x = b.x0 + 0.1; x < b.x1; x += 0.7) for (const [a, e] of [[b.z0, b.z0 + 28], [b.z1 - 28, b.z1]]) for (let z = a + 0.1; z < e; z += 0.7) { const h = C.boden(x, z)[0], d = drin(o, x, z); if (h > 0.04 && !d) n++; if (h > 0.07 && d) innen++; } } assert.strictEqual(n, 0); assert.ok(innen > 10000); });
test('Abbiegewege bleiben auf der Fahrbahn', () => { for (const c of C.conns) for (let s = 0; s <= c.len; s += 0.3) { const p = C.at(c, s); assert.ok(C.boden(p[0], p[1])[0] < 0.07, `${c.id} ${s}`); } });
test('Bordstein: quer wirkt voll, streifend weniger', () => { const b = C.blocks.find((q) => !q.land && !q.zuf), x = (b.x0 + b.x1) / 2, z = b.z0 + 0.3; assert.ok(C.steil(x, z, 0, 1) > 0.99); assert.ok(C.steil(x, z, 1, 0) < 0.45); });
test('Höfe: Fahnenmasten stehen nicht in Zufahrten, jeder Ort hat eine Zufahrt, Ausstellungswagen stehen erhöht', () => {
  for (const [x, z] of C.masten) for (const q of C.zuf) assert.ok(Math.abs(x - q.x) > q.hb + 0.2 || Math.abs(z - q.z) > 14, `Mast ${x.toFixed(1)}, ${z.toFixed(1)}`);
  for (const p of Object.values(C.places)) { const b = C.blocks.find((q) => p.x > q.x0 && p.x < q.x1 && p.z > q.z0 && p.z < q.z1); assert.ok(b?.zuf?.length, p.id); } assert.equal(C.stell[0].filter((p) => p.hoch).length, 3);
});
test('Festsitzende Wagen verschwinden und erscheinen außer Sicht des Spielers', () => {
  const V = new C.Verkehr(80, 4), P = { x: 300, z: 0, dx: 1, dz: 0, v: 0, L: 4.5 }; V.pl = P; for (const c of V.cars.slice(0, 30)) { V.versetze(c); assert.ok(Math.hypot(c.x - P.x, c.z - P.z) > 370, `${c.x}, ${c.z}`); }
  const c = V.cars.find((q) => Math.hypot(q.x - P.x, q.z - P.z) > 100) , m = []; V.versetze = (q) => m.push(Math.hypot(q.x - P.x, q.z - P.z)); void c; for (let i = 0; i < 2400; i++) V.step(0.05); for (const d of m) assert.ok(d > 200 || d < 9 || m.length < 4, String(d));
});
test('Kein Baum steht in einem Haus', () => { for (const [x, z] of C.trees) { const h = C.B.find((q) => { if (['windrad', 'pavillon', 'tankdach', 'solar', 'stand', 'brunnen'].includes(q.t)) return false; const n = q.f === 'n' || q.f === 's'; return Math.abs(x - q.x) < (n ? q.w : q.d) / 2 && Math.abs(z - q.z) < (n ? q.d : q.w) / 2; }); assert.ok(!h, `${h?.t} ${x.toFixed(1)}, ${z.toFixed(1)}`); } });
