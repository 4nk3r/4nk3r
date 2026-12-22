const test = require('node:test'), assert = require('node:assert');
for (const f of ['circuit', 'car', 'faults', 'ev', 'signals']) require('../js/' + f + '.js');
const { Car, Net, FAULTS, JOBS, COMPONENTS, DTC, Ev, repair, swap } = globalThis.KFZ;
const run = (c, s, dt = 0.05) => { for (let i = 0; i < s / dt; i++) c.step(dt); return c; };
const start = (c) => { c.key = 2; run(c, 2.5); c.key = 1; return run(c, 1); };
const near = (a, b, tol, m) => assert.ok(Math.abs(a - b) <= tol, `${m || ''} ist ${a}, soll ${b} ± ${tol}`);
const between = (a, lo, hi, m) => assert.ok(a >= lo && a <= hi, `${m || ''} ist ${a}, soll ${lo}..${hi}`);
const dU = (c, a, b) => c.net.v(a) - c.net.v(b);
const ohm = (c, a, b) => { const n = c.solve((N) => N.I(b, a, 1e-3)); return (n.v(a) - n.v(b)) / 1e-3; };
const trim = (c) => (c.stft + c.lt[c.cell]) * 100;

test('Netzwerk: Spannungsteiler', () => { const n = new Net('0').V('a', '0', 12, 1e-3).R('a', 'b', 1000).R('b', '0', 1000).solve(); near(n.v('b'), 6, 1e-3); });

test('gesundes Fahrzeug: Start, Leerlauf, Laden, keine Fehlercodes', () => {
  const c = new Car([], { Tc: 88 }); near(dU(c, 'BAT+', 'BAT-'), 12.65, 0.15, 'Ruhespannung');
  c.key = 2; run(c, 0.8); between(dU(c, 'BAT+', 'BAT-'), 10.5, 11.9, 'U Start'); between(c.net.crankA, 120, 200, 'I Start'); between(c.rpm, 170, 260, 'n Start');
  run(c, 1.5); c.key = 1; run(c, 60); assert.ok(c.running); near(c.rpm, 780, 40); between(c.uBat, 13.8, 14.6, 'Ladespannung');
  between(c.mafMeas, 1.8, 3.5, 'MAF'); near(trim(c), 0, 4, 'Trim'); between(c.inj, 1.5, 4, 'ti'); assert.equal(c.dtc.size, 0, [...c.dtc.keys()].join());
  c.dyno = true; c.pedal = 0.9; run(c, 30); assert.equal(c.dtc.size, 0, [...c.dtc.keys()].join()); between(c.map, 155, 172); between(c.torque, 160, 210);
});
test('Starten: Masseband gegen alte Batterie unterscheidbar', () => {
  const a = new Car(['engStrap']); a.key = 2; run(a, 0.8); const b = new Car(['batOld']); b.key = 2; run(b, 0.8);
  assert.ok(dU(a, 'BAT+', 'BAT-') > 10.8); assert.ok(dU(a, 'ENG', 'BAT-') > 2); assert.ok(a.rpm < 160);
  assert.ok(dU(b, 'BAT+', 'BAT-') < 9.6); assert.ok(dU(b, 'ENG', 'BAT-') < 0.3);
});
test('Ruhestrom', () => {
  for (const [f, lo, hi] of [[[], 0.01, 0.03], [['radioAwake'], 0.35, 0.5], [['gloveLamp'], 0.35, 0.5], [['doorAwake'], 0.55, 0.75]]) {
    const c = new Car(f); c.locked = true; run(c, 10, 1); assert.ok(-c.net.i('bat') > 1, 'wach'); run(c, 400, 1); between(-c.net.i('bat'), lo, hi, f + '');
  }
  const c = new Car(['radioAwake']); c.locked = true; run(c, 400, 1); between(dU(c, 'F2:a', 'F2:b') * 1000, 1, 2, 'mV F2');
});
test('Multimeter in Reihe (A) bei abgeklemmter Batterie', () => {
  const c = new Car(['doorAwake']); c.locked = true; c.batDisc = true; c.meters[0] = (N) => N.R('CHASSIS', 'BAT-', 0.02, 'dmm'); run(c, 1); for (const f in c.offT) c.offT[f] = 1e4; run(c, 1); between(c.net.i('dmm'), 0.55, 0.75);
});
test('Laden', () => {
  const g = (f) => { const c = start(new Car(f, { Tc: 80 })); c.lights = c.rearWin = c.blower = true; run(c, 10); return c; };
  between(g([]).uBat, 13.2, 14.6, 'gesund mit Last'); assert.ok(g(['genReg']).uBat < 12.2);
  const k = g(['genCable']); assert.ok(dU(k, 'GEN:B', 'ENG') - k.uBat > 1.5); assert.ok(g(['genDiode']).uBat < 12.9);
});
test('Licht: Spannungsfall Masse oder Plus', () => {
  const g = (f) => { const c = new Car(f); c.key = 1; c.lights = true; return run(c, 1); };
  const h = g([]); between(dU(h, 'LPR:1h', 'LPR:2h'), 11.5, 12.7); between(h.net.i('LPR'), 3.8, 4.6);
  const a = g(['lightGnd']); assert.ok(dU(a, 'LPR:2h', 'BAT-') > 3); assert.ok(dU(a, 'BAT+', 'LPR:1h') < 0.5);
  const b = g(['lightFeed']); assert.ok(dU(b, 'F13:b', 'LPR:1h') > 3); assert.ok(dU(b, 'LPR:2h', 'BAT-') < 0.3);
});
test('Startet nicht', () => {
  for (const f of ['ckpOpen', 'ckpWire', 'pumpDead', 'pumpRelay']) { const c = new Car([f]); c.key = 2; run(c, 4); assert.ok(!c.running, f); assert.ok(c.dtc.size > 0, f); }
  const c = new Car(['ckpOpen']); c.unplugged.add('CKP'); assert.ok(ohm(c, 'CKP:1c', 'CKP:2c') > 1e6);
  const w = new Car(['ckpWire']); w.unplugged.add('CKP'); near(ohm(w, 'CKP:1c', 'CKP:2c'), 880, 1); assert.ok(ohm(w, 'ECU:ckp1', 'CKP:1h') > 1e6);
});
test('Aussetzer: Quertausch wandert mit Spule/Ventil, nicht mit Ventilschaden', () => {
  const m = (f, tr) => { const c = start(new Car([f], { Tc: 88 })); run(c, 60); assert.ok(c.dtc.has('P0300'), f); const a = c.mf.indexOf(Math.max(...c.mf)); swap(c, tr); run(c, 2); return [a, c.mf.indexOf(Math.max(...c.mf))]; };
  assert.deepEqual(m('coil', 'C3'), [2, 3]); assert.deepEqual(m('inj', 'INJ2'), [1, 2]); assert.deepEqual(m('valve', 'C4'), [3, 3]);
});
test('Magerlauf: drei Ursachen, drei Trimmbilder', () => {
  const g = (f) => { const c = start(new Car([f], { Tc: 88 })); run(c, 120); const idle = trim(c); assert.ok(f === 'fuelLow' || c.dtc.has('P0171'), f + ' idle ' + idle); c.dyno = true; c.pedal = 0.45; run(c, 150); return [idle, trim(c), c]; };
  const v = g('vac'), m = g('maf'), p = g('fuelLow');
  assert.ok(v[0] > 20 && v[1] < 8, 'vac ' + v.slice(0, 2)); assert.ok(m[0] > 20 && m[1] > 20, 'maf ' + m.slice(0, 2)); assert.ok(p[1] - p[0] > 8 && p[1] > 20, 'fuel ' + p.slice(0, 2)); assert.ok(p[2].pRail < 2.9 && p[2].dtc.has('P0171'));
});
test('Ladedruck', () => {
  const g = (f) => { const c = start(new Car([f], { Tc: 88 })); c.dyno = true; c.pedal = 0.8; run(c, 40); assert.ok(c.dtc.has('P0299'), f); return c; };
  const a = g('boostHose'), b = g('wastegate'); assert.ok(a.lam < 0.97 || trim(a) < -8, `lam ${a.lam} trim ${trim(a)}`); near(trim(b), 0, 4);
});
test('Kühlung', () => {
  const g = (f) => run(start(new Car(f)), 1500, 0.5);
  const h = g([]), o = g(['thermo']); between(h.Tc, 84, 103, 'gesund'); between(o.Tc, 45, 78, 'Thermostat offen'); assert.ok(o.dtc.has('P0128')); assert.ok(!h.dtc.has('P0128'));
  const s = g(['cts']); assert.ok(s.Tc > 84 && s.ctsRead() < 55); 
  near(Car.NTC(80), 330, 40, 'NTC 80 °C');
});
test('Abgas', () => {
  const g = (f) => { const c = start(new Car(f, { Tc: 88 })); c.pedal = 0.29; run(c, 90); return c.gas(); };
  const h = g([]); assert.ok(h.co < 0.1 && h.hc < 50); between(h.lam, 0.98, 1.02, 'λ'); between(h.co2, 14, 16);
  const k = g(['cat']); assert.ok(k.co > 0.3 && k.hc > 80); between(k.lam, 0.97, 1.03);
  const x = g(['exLeak']); assert.ok(x.co < 0.1 && x.lam > 1.03 && x.o2 > 1);
});
test('CAN', () => {
  const g = (f) => { const c = new Car(f); c.batDisc = true; return ohm(c, 'OBD:6', 'OBD:14'); };
  near(g([]), 60.6, 1); near(g(['canOpen']), 121, 1.5); assert.ok(g(['canHL']) < 2); near(g(['canGnd']), 60.6, 1);
  const c = new Car(['canGnd']); c.batDisc = true; assert.ok(ohm(c, 'OBD:14', 'OBD:4') < 2);
});
test('Bremse', () => {
  const z = (c, F) => c.brakes(F, 0).reduce((a, b) => a + b) * 1000 / (Car.MASS * 9.81) * 100, un = (a, b) => Math.abs(a - b) / Math.max(a, b) * 100;
  const h = new Car(), k = new Car(['caliper']), d = new Car(['discs']); assert.ok(z(h, 230) > 58, z(h, 230)); 
  const b = k.brakes(200, 0); assert.ok(un(b[2], b[3]) > 25); assert.ok(k.brakes(0, 0)[3] > 0.3); const e = h.brakes(200, 0); assert.ok(un(e[2], e[3]) < 10); assert.ok(z(d, 230) < z(h, 230) * 0.85);
  const p = h.brakes(0, 1); assert.ok((p[2] + p[3]) * 1000 / (Car.MASS * 9.81) > 0.16);
});
test('ABS', () => { const c = new Car(['absSensor']); c.key = 1; run(c, 2); assert.ok(dU(c, 'WHL:2h', 'BAT-') < 0.1); near(dU(c, 'WHR:2h', 'BAT-'), 0.8, 0.15); assert.ok(c.dtc.has('C0045')); });
test('Hochvolt', () => {
  const e = new Ev('hvComp'); assert.ok(e.iso() < Ev.limit(396)); e.off.add('ekv'); assert.ok(e.iso() > 1e6);
  e.plugOut = true; for (let i = 0; i < 100; i++) e.step(1); assert.ok(e.dc < 60 && e.dc > 5);
});
test('jede Störung ist behebbar, danach ohne neue Fehlercodes', () => {
  for (const j of JOBS) for (const f of j.faults) {
    if (j.hv) continue; const c = new Car([f], { Tc: 88 }); let [p, a] = FAULTS[f].fix.split(':');
    if (p === 'coil') { p = 'C3'; a = 'replace'; } if (p === 'inj') { p = 'INJ2'; a = 'replace'; }
    assert.ok(COMPONENTS[p].a.some((x) => x[0] === a), f); assert.equal(repair(c, p, a), f); c.clearDtc(); c.soc = 0.9; start(c); run(c, 20); assert.equal(c.dtc.size, 0, f + ':' + [...c.dtc.keys()]);
  }
});
module.exports = { run, start };
