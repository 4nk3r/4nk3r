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
  const z = (c, F) => c.brakes(F, 0).reduce((a, b) => a + b) * 1000 / (1395 * 9.81) * 100, un = (a, b) => Math.abs(a - b) / Math.max(a, b) * 100;
  const h = new Car(), k = new Car(['caliper']), d = new Car(['discs']); assert.ok(z(h, 230) > 58, z(h, 230)); 
  const b = k.brakes(200, 0); assert.ok(un(b[2], b[3]) > 25); assert.ok(k.brakes(0, 0)[3] > 0.3); const e = h.brakes(200, 0); assert.ok(un(e[2], e[3]) < 10); assert.ok(z(d, 230) < z(h, 230) * 0.85);
  const p = h.brakes(0, 1); assert.ok((p[2] + p[3]) * 1000 / (1395 * 9.81) > 0.16);
});
test('ABS', () => { const c = new Car(['absSensor']); c.key = 1; run(c, 2); assert.ok(dU(c, 'WHL:2h', 'BAT-') < 0.1); near(dU(c, 'WHR:2h', 'BAT-'), 0.8, 0.15); assert.ok(c.dtc.has('C0045')); });
test('Hochvolt', () => {
  const e = new Ev('hvComp'); assert.ok(e.iso() < Ev.limit(396)); e.off.add('ekv'); assert.ok(e.iso() > 1e6);
  e.plugOut = true; for (let i = 0; i < 100; i++) e.step(1); assert.ok(e.dc < 60 && e.dc > 5);
});
const all = Object.keys(VEHICLES);
test('alle Fahrzeuge gesund: Start, Leerlauf, Last, keine Fehlercodes', () => {
  for (const v of all) {
    const V = VEHICLES[v], c = new Car([], { v, Tc: 88 }); c.key = 2; run(c, 0.7); between(c.rpm, 150, 290, v + ' Startdrehzahl'); assert.ok(dU(c, 'BAT+', 'BAT-') > 9.6, v + ' U Start'); assert.ok(dU(c, 'BAT+', 'ST:30') < 0.5 && dU(c, 'ENG', 'BAT-') < 0.5, v);
    run(c, 1.8); c.key = 1; run(c, 40); assert.ok(c.running, v + ' läuft'); near(c.rpm, V.idle, 60, v + ' Leerlauf'); between(c.uBat, 13.6, 14.7, v + ' Laden'); near(c.pRail, V.pLow, V.pLow * 0.06, v + ' Niederdruck');
    c.dyno = true; c.pedal = 0.8; run(c, 40); assert.ok(c.running && c.torque > V.nm * 0.6 && c.torque < V.nm * 1.05, `${v} Moment ${c.torque}`); if (V.hp) near(c.pHp, c.hpSet, c.hpSet * 0.08, v + ' Rail'); if (V.fuel === 'diesel') between(c.lam, 1.15, 2, v + ' λ');
    assert.equal(c.dtc.size, 0, v + ' ' + [...c.dtc.keys()]);
  }
});
test('Abgas je Bauart', () => {
  const g = (v, f, ped = 0) => { const c = start(new Car(f, { v, Tc: 88 })); c.pedal = ped; run(c, 60); return c.gas(); };
  between(g('golf2', []).co, 1, 3.4, 'Vergaser CO'); assert.ok(g('golf2', ['coHigh']).co > 3.8); assert.ok(g('golf2', ['choke']).co > 6);
  for (const v of ['w124', 'golf3', 'e46', 'a4', 'focus', 'golf8']) { const x = g(v, [], 0.29); assert.ok(x.co < 0.2 && Math.abs(x.lam - 1) < 0.03, `${v} ${x.co} ${x.lam}`); }
  assert.ok(g('octavia', []).pn < 250000 && g('octavia', ['dpfCrack']).pn > 250000); assert.ok(g('w124', ['ovp']).lam > 1.05);
});
test('Vergaser: Systeme getrennt erkennbar', () => {
  const a = new Car(['idleValve'], { v: 'golf2', Tc: 88 }); a.pedal = 0.2; start(a); assert.ok(a.running); a.pedal = 0; run(a, 1); assert.ok(!a.running, 'stirbt im Leerlauf ab');
  const b = start(new Car(['mainJet'], { v: 'golf2', Tc: 88 })); run(b, 5); assert.ok(b.lam < 1.02); b.dyno = true; b.pedal = 0.6; run(b, 10); assert.ok(b.lam > 1.2);
});
test('Zündung mit Verteiler: Signale', () => {
  const c = start(new Car(['plugWire'], { v: 'golf2', Tc: 88 })); const pk = (k) => { let m = 0; for (let i = 0; i < 40000; i++) m = Math.max(m, sig.secKv(c, k, c.t + i * 5e-6)); return m; }; assert.ok(pk(2) > pk(1) * 1.6, `${pk(2)} ${pk(1)}`); between(pk(1), 9, 16);
  let mx = 0; for (let i = 0; i < 8000; i++) mx = Math.max(mx, sig.distI(c, c.t + i * 1e-5)); between(mx, 5, 8, 'Primärstrom');
  const o = new Car(['coilOpen'], { v: 'golf3' }); o.unplugged.add('COIL'); assert.ok(ohm(o, 'COIL:15c', 'COIL:1c') > 1e5); const h = new Car([], { v: 'golf3' }); h.unplugged.add('COIL'); near(ohm(h, 'COIL:15c', 'COIL:1c'), 0.65, 0.01);
});
test('Direkteinspritzung und Diesel', () => {
  const p = start(new Car(['hpp'], { v: 'golf8', Tc: 88 })); p.dyno = true; p.pedal = 0.8; run(p, 20); assert.ok(p.dtc.has('P0087') && p.pHp < p.hpSet * 0.7 && p.pRail > 4);
  const k = start(new Car(['carbon'], { v: 'golf8', Tc: 5 })); run(k, 60); assert.ok(k.dtc.has('P0300')); const w = start(new Car(['carbon'], { v: 'golf8', Tc: 88 })); run(w, 60); assert.equal(w.dtc.size, 0);
  const d = new Car(['injLeak'], { v: 'octavia', Tc: 20 }); d.key = 2; run(d, 4); assert.ok(!d.running && d.pHp < 200 && d.pRail > 4); assert.ok(d.leakoff(2) > 3 * d.leakoff(1));
  const cold = (f) => { const c = new Car(f, { v: 'octavia', Tc: 2 }); c.key = 1; run(c, 6); c.key = 2; let t = 0; while (!c.running && t < 8) { c.step(0.05); t += 0.05; } return [t, c]; }; assert.ok(cold(['glow'])[0] > cold([])[0] + 1); assert.ok([...cold(['glow'])[1].dtc.keys()].includes('P0671'));
  const g = new Car([], { v: 'octavia', Tc: 2 }); g.key = 1; run(g, 2); between(g.net.i('F18'), 40, 60, 'Glühstrom');
  const e = start(new Car(['egr'], { v: 'octavia', Tc: 88 })), n = start(new Car([], { v: 'octavia', Tc: 88 })); for (const c of [e, n]) { c.dyno = true; c.pedal = 0.8; run(c, 20); } assert.ok(e.mafMeas < n.mafMeas * 0.65 && e.torque < n.torque * 0.75 && Math.abs(e.map - n.map) < 5);
  const f = start(new Car(['dpfFull'], { v: 'octavia', Tc: 88 })); run(f, 5); const h = start(new Car([], { v: 'octavia', Tc: 88 })); run(h, 5); assert.ok(f.dtc.has('P2463') && f.dpDpf > 3 * h.dpDpf);
});
test('Oszilloskop: jeder Messpunkt und jede Zange liefert endliche Werte', () => {
  for (const v of all) { const c = start(new Car([], { v, Tc: 88 })); for (const n of c.net.map.keys()) for (let i = 0; i < 20; i++) assert.ok(Number.isFinite(nodeU(c, n, c.t + i * 7e-4)), v + n); for (const q of clamps(c.V)) for (let i = 0; i < 20; i++) assert.ok(Number.isFinite(q.f(c, c.t + i * 7e-4)), v + q.id); }
});
