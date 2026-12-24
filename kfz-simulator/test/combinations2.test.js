const test = require('node:test'), assert = require('node:assert');
for (const f of ['circuit', 'vehicles', 'f/liste', 'flotte', 'car', 'faults', 'ev', 'signals']) require('../js/' + f + '.js');
const { Car, Net, FAULTS, JOBS, COMPONENTS, DTC, Ev, VEHICLES, repair, swap, faultsFor, nodeU, clamps, sig } = globalThis.KFZ;
const run = (c, s, dt = 0.05) => { for (let i = 0; i < s / dt; i++) c.step(dt); return c; };
const start = (c) => { c.key = 2; run(c, 2.5); c.key = 1; return run(c, 1); };
const near = (a, b, tol, m) => assert.ok(Math.abs(a - b) <= tol, `${m || ''} ist ${a}, soll ${b} ± ${tol}`);
const between = (a, lo, hi, m) => assert.ok(a >= lo && a <= hi, `${m || ''} ist ${a}, soll ${lo}..${hi}`);
const dU = (c, a, b) => c.net.v(a) - c.net.v(b);
const ohm = (c, a, b) => { const n = c.solve((N) => N.I(b, a, 1e-3)); return (n.v(a) - n.v(b)) / 1e-3; };
const trim = (c) => (c.stft + c.lt[c.cell]) * 100;

const all = Object.keys(VEHICLES);
test('jede Störung auf jedem passenden Fahrzeug behebbar, danach ohne Fehlercodes', () => {
  let n = 0;
  for (const j of JOBS) for (const v of j.hv ? [] : all.filter((_, i) => i % 2 === 1)) for (const f of faultsFor(j, VEHICLES[v])) {
    const c = new Car([f], { v, Tc: 88 }); let [p, a] = FAULTS[f].fix.split(':'); if (p === 'coil') { p = 'C3'; a = 'replace'; } if (p === 'inj') { p = 'INJ2'; a = 'replace'; }
    const C = COMPONENTS[p]; assert.ok(!C.ok || C.ok(VEHICLES[v]), `${v} ${f}: Bauteil ${p} fehlt`); assert.ok(C.a.some((x) => x[0] === a), f); assert.equal(repair(c, p, a), f); c.clearDtc(); c.soc = 0.9; start(c); run(c, 12, 0.1); assert.ok(c.running, `${v} ${f} läuft`); assert.equal(c.dtc.size, 0, `${v} ${f}: ${[...c.dtc.keys()]}`); n++;
  }
  assert.ok(n > 100, 'Kombinationen ' + n);
});
