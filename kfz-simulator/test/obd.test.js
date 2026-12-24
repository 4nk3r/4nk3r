/* Diagnosetablet: Kodierung nach SAE J1979 / ISO 15765-2 / ISO 9141-2 und Fehlercodes je Hersteller */
const test = require('node:test'), assert = require('node:assert');
globalThis.window = globalThis; globalThis.document = { querySelector: () => null, querySelectorAll: () => [] };
for (const f of ['circuit', 'vehicles', 'f/liste', 'flotte', 'car', 'faults', 'signals', 'ui', 'schematic', 'sites', 'bench', 'obd', 'tools', 'guides']) require('../js/' + f + '.js');
const K = globalThis.KFZ, V = K.VEHICLES; K.lang = 'de'; const car = (v, f = [], o = {}) => new K.Car(f, { v, ...o }), hex = (a) => a.map((x) => x.toString(16).padStart(2, '0')).join(' ');
const drive = (c, s, load) => { for (let i = 0; i < s / 0.05; i++) { if (!c.running && c.key < 2 && !i) c.key = 2; c.dyno = !!load; c.pedal = load || 0; c.step(0.05); if (c.running && c.key === 2) c.key = 1; } };

test('Fehlercode in zwei Bytes: P0171, C0037, U0155', () => { assert.equal(hex(K.dtcBytes('P0171')), '01 71'); assert.equal(hex(K.dtcBytes('C0037')), '40 37'); assert.equal(hex(K.dtcBytes('U0155')), 'c1 55'); });
test('Drehzahl, Temperatur und Spannung nach den Formeln der Norm', () => {
  const c = car('astra', [], { Tc: 88 }); c.key = 1; c.step(0.05); c.running = true; c.rpm = 1726; const [q, d] = K.obdQuery(c, 1, 0x0C); assert.equal(hex(q), '01 0c'); assert.equal(hex(d), '41 0c 1a f8'); // 1726 × 4 = 0x1AF8
  assert.equal(K.obdQuery(c, 1, 5)[1][2], Math.round(c.ctsRead() + 40)); const u = K.obdQuery(c, 1, 0x42)[1]; assert.ok(Math.abs((u[2] * 256 + u[3]) / 1000 - c.uBat) < 0.001);
});
test('ISO-TP: FIN als Erstbotschaft, Flusssteuerung und Folgebotschaften; K-Leitung mit Prüfsumme', () => {
  const c = car('octavia'), [q, d] = K.obdQuery(c, 9, 2), F = K.obdFrames(c.V, q, d); assert.equal(d.length, 20); assert.match(F[1][2], /^10 14 49 02 01/); assert.equal(F[2][1], '7E0'); assert.match(F[3][2], /^21 /); assert.match(F[4][2], /^22 /); assert.equal(F.length, 5); assert.ok(F.every((f) => f[2].split(' ').length === 8));
  const e = K.obdFrames(V.e46, [1, 0x0C], [0x41, 0x0C, 0x1A, 0xF8]); assert.equal(e[0][2], '68 6A F1 01 0C D0'); assert.equal(e[1][2], '48 6B 12 41 0C 1A F8 24');
});
test('Übungs-FIN: 17 Zeichen, zulässiger Zeichensatz, laufende Nummer 000000', () => { for (const v of Object.values(V).filter((x) => x.obd === 'obd2')) { const s = String.fromCharCode(...K.obdQuery(car(v.id), 9, 2)[1].slice(3)); assert.match(s, /^[A-HJ-NPR-Z0-9]{11}000000$/, v.id + ' ' + s); } });
test('Schreibweise je Hersteller', () => {
  const f = (k, v, F) => K.dtcFmt(k, V[v], F && car(v, F)); assert.equal(f('P0299', 'a4').no, 'VAG-Nr. 000665'); assert.equal(f('P0236', 'a4').no, 'VAG-Nr. 000566'); assert.equal(f('C0045', 'a4').code, '00290'); assert.equal(f('C0045', 'focus').full, 'C0037:15'); assert.equal(f('C0045', 'astra').full, 'C0045 06'); assert.equal(f('C1112', 'octavia').full, 'C111213'); assert.equal(f('P0335', 'golf3').code, '00515'); assert.equal(f('P0118', 'e46').no, 'BMW-FC 123 (7B hex)'); assert.equal(f('C0045', 'octavia', ['absRing']).sub, '2F');
});
test('Jeder auslösbare Code ist gültig, übersetzt und führt zu vorhandenen Anleitungen', () => {
  for (const k in K.DTC) assert.match(k, /^[PCBU][0-3][0-9A-F]{3}$/, k);
  for (const v of Object.values(V).filter((x) => x.obd !== 'none')) for (const k in K.DTC) { const f = K.dtcFmt(k, v); assert.ok(f.txt && f.code, v.id + k); assert.ok(!/undefined/.test(JSON.stringify(f)), v.id + k); }
});
test('Prüfbereitschaft: nach dem Löschen offen, nach Fahrt mit Last vollständig', () => {
  for (const v of ['astra', 'octavia']) { const c = car(v, [], { Tc: 88 }); drive(c, 5); assert.equal(K.obdStatus(c)[3], 0); c.clearDtc(); assert.equal(K.obdStatus(c)[3], K.obdStatus(c)[2]); assert.ok(K.obdStatus(c)[3]); drive(c, 90); drive(c, 240, 0.5); assert.equal(K.obdStatus(c)[3], 0, v + JSON.stringify(c.rdy)); }
});
test('Dienst 03 meldet Anzahl und Code, Dienst 07 den noch unbestätigten Fehler', () => {
  const c = car('astra', [], { Tc: 88 }); c.key = 1; c.unplugged.add('CTS'); c.step(0.05); c.step(0.05); assert.ok(K.obdPending(c).includes('P0118')); for (let i = 0; i < 60; i++) c.step(0.05); const d = K.obdQuery(c, 3)[1]; assert.equal(hex(d.slice(0, 4)), '43 01 01 18'); assert.equal(K.obdStatus(c)[0], 0x81);
});
test('Unterstützte PIDs: Bitfeld passt zur Liste', () => { const c = car('astra'); c.key = 1; c.step(0.05); const b = K.obdQuery(c, 1, 0)[1].slice(2), on = (p) => b[(p - 1) >> 3] & (0x80 >> ((p - 1) & 7)); assert.ok(on(0x0C) && on(0x05) && on(0x10) && on(0x14)); assert.ok(!on(0x02)); });
