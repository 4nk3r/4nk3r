const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), J = path.join(__dirname, '../js/');
globalThis.KFZ = globalThis.KFZ || {}; for (const f of ['circuit', 'vehicles', 'f/liste', 'flotte', 'car', 'faults', 'signals', 'nachweis']) require(J + f + '.js'); const K = globalThis.KFZ, N = K.Nachweis;
const lauf = (c, s) => { for (let i = 0; i < s / 0.05; i++) c.step(0.05); };
/** Fahrzeug in einen Prüfzustand bringen: aus, Zündung, Starten, Leerlauf, Last */
function zustand(f, v, z) {
  const c = new K.Car(f, { v, Tc: 85 }); c.lights = z === 'licht'; if (z === 'aus' || z === 'ruhe') { c.locked = z === 'ruhe'; lauf(c, z === 'ruhe' ? 180 : 1); return c; } if (z === 'zuend' || z === 'licht') { c.key = 1; lauf(c, 1); return c; } if (z === 'kalt') { const k = new K.Car(f, { v, Tc: -5 }); k.key = 1; lauf(k, 1); return k; }
  c.key = 2; if (z === 'start') { lauf(c, 0.4); return c; } for (let i = 0; i < 160 && !c.running; i++) c.step(0.05); c.key = 1; lauf(c, 15); if (z === 'last') { c.dyno = true; c.pedal = 0.6; lauf(c, 40); } return c;
}
const ZU = ['aus', 'zuend', 'licht', 'start', 'lauf', 'ruhe', 'kalt', 'last'], ab = (id) => id.split(':')[0];
/** alle sinnvollen Messpunktpaare: gegen Masse, gegen Plus, Pin gegen Pin, über Sicherungen */
function paare(c) { const n = [...c.net.map.keys(), 'BAT-'], P = []; for (const a of n) for (const b of ['BAT-', 'ENG', 'BAT+', 'CHASSIS']) if (a !== b) P.push([a, b]); for (const a of n) for (const b of n) if (a < b && ab(a) === ab(b)) P.push([a, b]); return P; }
const FEHLER = (v) => Object.keys(K.FAULTS).filter((f) => !K.FAULTS[f].hv && (!K.FAULTS[f].req || K.FAULTS[f].req(K.VEHICLES[v])));

test('Motormasseband: 0,0 Ω beweist nichts, der Spannungsfall beim Starten schon', () => {
  for (const v of Object.keys(K.VEHICLES)) { const a = zustand(['engStrap'], v, 'aus'), s = zustand(['engStrap'], v, 'start'); assert.strictEqual(N.dmm(a, 'ohm', 'ENG', 'BAT-'), false, v); assert.strictEqual(N.dmm(a, 'vdc', 'ENG', 'BAT-'), false, v); assert.strictEqual(N.dmm(a, 'vdc', 'BAT+', 'BAT-'), false, v); assert.strictEqual(N.dmm(s, 'vdc', 'BAT+', 'BAT-'), false, v + ' Batteriespannung'); assert.ok(N.dmm(s, 'vdc', 'ENG', 'BAT-'), v); assert.ok(N.dmm(s, 'vdc', 'BAT-', 'ENG'), v); }
  assert.ok(K.starkstrom('ENG', 'BAT-') && !K.starkstrom('CTS:1c', 'CTS:2c'));
});
test('Fahrzeug ohne Fehler: keine Messung gilt als Nachweis, der Zustand bleibt unverändert', () => {
  for (const v of ['golf2', 'e46', 'octavia']) for (const z of ['aus', 'zuend', 'start', 'lauf']) { const c = zustand([], v, z), P = c.P, n = c.net; for (const [a, b] of paare(c).slice(0, 160)) for (const m of ['vdc', 'ohm']) assert.strictEqual(N.dmm(c, m, a, b), false, [v, z, m, a, b].join(' ')); assert.ok(c.P === P && c.net === n); }
});
/** Oszilloskop: Zustand, Messstelle, Bildbreite in s */
const CKP = ['start', ['ECU:ckp1'], 0.05], CAN = ['zuend', ['OBD:6', 'CAN:H'], 1e-4], ABS = ['zuend', ['WHL:1h', 'WHL:2h'], 0.5];
const SCOPE = { engStrap: ['start', ['ENG'], 0.5], genReg: ['lauf', ['BAT+'], 0.05], genDiode: ['lauf', ['BAT+'], 0.05], ckpOpen: CKP, ckpWire: CKP, coil: ['lauf', ['C3'], 0.005], valve: ['start', ['bat'], 1], rings: ['start', ['bat'], 1], cat: ['lauf', ['O2B:3h'], 5], canOpen: CAN, canGnd: CAN, canHL: CAN, absSensor: ABS, absRing: ABS, plugWire: ['lauf', ['KV2'], 0.005], hallDead: ['start', ['DIST:2h'], 0.1], coilOpen: ['start', ['COIL:1h'], 0.02] };
/** erste Messung, die den Fehler mit dem Prüfmittel zeigt, oder '' */
function zeige(f, v, t, Z) {
  if (t === 'scope') { const [z, P, win] = SCOPE[f], c = Z[z] = Z[z] || zustand([f], v, z); if (f.startsWith('abs')) c.wheel = 30; for (const p of P) { const q = K.clamps(c.V).find((x) => x.id === p); if (N.kurve(c, q ? (s) => q.f(c, s) : (s) => K.nodeU(c, p, s) - K.nodeU(c, 'BAT-', s), win)) return [z, p, win].join(' '); } return ''; }
  for (const z of ZU) { const c = Z[z] = Z[z] || zustand([f], v, z), P = paare(c);
    if (t === 'dmm') { const h = N.gesund(c, (q) => q.net), u = P.find(([a, b]) => N.volt(c.net.v(a) - c.net.v(b), h.v(a) - h.v(b), N.fein(a, b)) || c.running && /MAF:3|ECU:maf/.test(a + b) && N.dmm(c, 'vdc', a, b)); if (u) { assert.ok(N.dmm(c, 'vdc', ...u)); return [z, 'vdc', ...u].join(' '); } for (const m of ['ohm', 'vac']) { if (m === 'vac' && !/^(abs|ckp|hall|can)/.test(f) || m === 'ohm' && z !== 'aus') continue; const q = P.find(([a, b]) => ab(a) === ab(b) && N.dmm(c, m, a, b)); if (q) return [z, m, ...q].join(' '); } }
    else if (t === 'clamp') { const q = ['bat', 'genCable', 'FP', 'F18', 'HX', ...Object.keys(K.Car.FUSES)].find((x) => N.zange(c, x, true)); if (q) return z + ' ' + q; }
  }
  return '';
}
for (const v of Object.keys(K.VEHICLES)) test('Jede Ursache lässt sich mit jedem elektrischen Prüfmittel aus der Liste wirklich zeigen: ' + v, () => {
  const fehlt = []; for (const f of FEHLER(v)) { const Z = {}; for (const t of K.evOf(f, K.VEHICLES[v])) { if (!['dmm', 'scope', 'clamp'].includes(t)) continue; const r = zeige(f, v, t, Z); if (process.env.ZEIGE) console.log(v, f, t, '->', r); if (!r) fehlt.push(`${f} ${t}`); } }
  assert.deepStrictEqual(fehlt, []);
});
test('Oszilloskop: Batteriespannung beim Starten zeigt das Masseband nicht, die Motormasse schon', () => { const c = zustand(['engStrap'], 'e46', 'start'), g = (n) => (t) => K.nodeU(c, n, t) - K.nodeU(c, 'BAT-', t); assert.strictEqual(N.kurve(c, g('BAT+'), 0.5), false); assert.ok(N.kurve(c, g('ENG'), 0.5)); });
test('Nach der Reparatur gibt es keinen Nachweis mehr', () => { const c = zustand(['engStrap'], 'e46', 'start'); assert.ok(N.dmm(c, 'vdc', 'ENG', 'BAT-')); c.fix('engStrap'); lauf(c, 0.2); assert.strictEqual(N.dmm(c, 'vdc', 'ENG', 'BAT-'), false); });
test('Hochvolt: nur ein zu niedriger Isolationswert zählt als Nachweis', () => { const S = { fault: 'hvComp', car: null }, app = { S }; assert.strictEqual(K.beweis(app, 'iso', false), false); assert.strictEqual(K.beweis(app, 'dmm'), false); assert.ok(K.beweis(app, 'iso', true)); assert.ok(S.proof.has('iso')); });
/* Warmlauf: fehlerhaftes und heiles Fahrzeug nebeneinander, gas = Pedalweg */
const warm = (f, v, gas) => { const c = new K.Car(f, { v, Tc: 20 }); c.key = 2; for (let i = 0; i < 200 && !c.running; i++) c.step(0.05); c.key = 1; c.pedal = gas; return c; }, irNachweis = (c, ir) => { K.hookOf = () => 1; K.hooked = () => true; const S = { fault: 'thermo', car: c, ir }; return !!N.PR.ir(c, S, { S }); };
test('Thermostat offen: warmer Kühlerschlauch bei noch kaltem Motor ist der Nachweis', () => {
  for (const v of ['w124', 'golf2', 'focus', 'octavia']) { const c = warm(['thermo'], v, 0.5); assert.strictEqual(irNachweis(c, 'hose'), false, v + ' kalt'); while (c.Tc < 46) c.step(0.05); assert.ok(c.Those > 30, `${v} Schlauch ${c.Those}`); assert.ok(irNachweis(c, 'hose'), v + ' bei 46 °C'); while (c.Tc < 53) c.step(0.05); assert.ok(irNachweis(c, 'hose'), v + ' bei 53 °C'); while (c.Tc < 88) c.step(0.05); assert.strictEqual(irNachweis(c, 'hose'), false, v + ' warm: jetzt wäre der Schlauch auch bei heilem Thermostat heiß'); }
});
test('Thermostat offen: Motortemperatur beweist erst etwas, wenn ein heiler Motor längst warm wäre', () => {
  for (const v of ['golf3', 'focus']) { const c = warm(['thermo'], v, 0), h = warm([], v, 0); while (c.runT < 600) { c.step(0.05); h.step(0.05); } assert.ok(h.Tc < 80); assert.strictEqual(irNachweis(c, 'eng'), false, `${v} 600 s: ${c.Tc} gegen ${h.Tc}`); while (c.runT < 1300) { c.step(0.05); h.step(0.05); } assert.ok(h.Tc > 80, `${v} heil ${h.Tc}`); assert.ok(irNachweis(c, 'eng'), `${v} 1300 s: ${c.Tc}`); assert.ok(N.LIVE.thermo(c)); }
});
test('Kraftstoffpumpe ohne Funktion: 0 bar bei eingeschalteter Zündung zählt', () => { for (const f of ['pumpDead', 'pumpRelay']) { const c = new K.Car([f], { v: 'e46', Tc: 20 }), S = { fault: f, car: c }; let r = false; c.key = 1; for (let i = 0; i < 30; i++) { for (let j = 0; j < 4; j++) c.step(0.05); r = r || !!N.PR.fuel(c, S); } assert.ok(r, f); } });
