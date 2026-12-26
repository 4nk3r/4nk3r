const test = require('node:test'), assert = require('node:assert'), J = require('node:path').join(__dirname, '../js/');
for (const f of ['circuit', 'vehicles', 'f/liste', 'flotte', 'car', 'faults', 'ev', 'karriere', 'spr']) require(J + f + '.js');
globalThis.KFZ.KAR.HEUTE.iso = () => '2026-09-01'; const K = globalThis.KFZ, A = K.KAR, neu = (o = {}) => { const k = new K.Kar(K.Kar.fresh('', 3)); Object.assign(k.s, { eur: 1e6, emp: false }, o); return k; }, monat = (k, n = 1) => { const m0 = k.s.hist.length + n; for (let i = 0; i < 400 && k.s.hist.length < m0; i++) { k.endDay(); k.s.ev = null; } };
test('Am Anfang gibt es nur die Garage: keine Karosseriehalle, keine Spritzpistole, keine Kabine', () => {
  const k = neu(); assert.deepStrictEqual(Object.keys(k.im), ['r1']); assert.ok(!k.halleK); for (const g of ['pistole', 'kabine', 'schweiss', 'komp', 'lift']) assert.ok(k.can(g), g); for (const g of ['beul', 'hebel', 'schleif', 'schutz', 'polier', 'spotter']) assert.strictEqual(k.can(g), null, g); assert.deepStrictEqual(k.raumkosten().map((x) => x[1]), [290]);
});
test('Karosseriehalle mieten, ausrüsten, kündigen', () => {
  const k = neu({ rank: 6, q: ['rolle'] }); void k.im; k.s.q.push('karo'); assert.ok(!k.karoOk, 'Kundenaufträge brauchen die Halle'); const e = k.s.eur; assert.strictEqual(k.beziehe('kh'), null); assert.strictEqual(k.s.eur, e - A.KH.eur); assert.ok(k.karoOk); assert.strictEqual(k.s.site, 0); for (const g of ['pistole', 'kabine', 'schweiss', 'komp']) assert.strictEqual(k.can(g), null, g); assert.ok(k.can('lift')); k.buy('kabine'); assert.ok(k.wegCan('kh')); k.sell('kabine'); k.s.kb = []; const f = k.s.eur; assert.strictEqual(k.weg('kh'), null); assert.strictEqual(k.s.eur, f + A.KH.rent * 2, 'Kaution abzüglich einer Miete'); assert.ok(!k.halleK);
});
test('Mieten in beliebiger Reihenfolge, zurück nur, wenn alles hineinpasst', () => {
  const k = neu({ rank: 6, q: ['rolle'] }); assert.strictEqual(k.beziehe('r3'), null); assert.strictEqual(k.site.id, 'r3'); assert.deepStrictEqual(Object.keys(k.im), ['r3']); k.buy('lift'); assert.ok(k.raumCan('r1')); assert.strictEqual(k.raumCan('r2'), null); k.sell('lift'); assert.strictEqual(k.raumCan('r1'), null); assert.ok(k.raumCan('r5'), 'Rang fehlt'); const e = k.s.eur; k.beziehe('r2'); assert.strictEqual(k.s.eur, e + (5250 - 1750) - 2500);
});
test('Miete wird bis 36 Monate angerechnet, Kauf bar und mit Darlehen', () => {
  const k = neu({ rank: 4 }); k.beziehe('r2'); monat(k, 6); const o = k.im.r2; assert.ok(o.ang > 780 * 0.2 * 4.5 && o.ang <= 780 * 0.2 * 6 + 1, o.ang); const p = k.kaufplan('r2'); assert.strictEqual(p.nk, 8400); assert.strictEqual(p.bar, 105000 - p.ang - p.kt + p.nk); assert.ok(Math.abs(p.ek - (21000 - p.ang - p.kt + 8400)) <= 1); assert.strictEqual(p.sum, 84000);
  o.mon = 36; const a = o.ang; monat(k, 1); assert.strictEqual(o.ang, a); assert.strictEqual(k.erwirb('r2', true), null); assert.strictEqual(k.im.r2.st, 'eig'); assert.ok(k.erwirb('r2'), 'nicht zweimal'); const R = k.raumkosten(); assert.ok(R.reduce((x, y) => x + y[1], 0) < 780, 'Rate und Betriebskosten unter der Miete'); for (let i = 0; i < 239; i++) k.raummonat(1); assert.ok(k.im.r2.rest > 0); k.raummonat(1); k.raummonat(1); assert.ok(!k.im.r2.rest, 'nach 20 Jahren getilgt');
  const n = neu({ rank: 1 }); assert.ok(n.kaufCan('r1', true), 'ohne Abschluss kein Darlehen'); assert.strictEqual(n.kaufCan('r1'), null);
});
test('Eigentum bleibt beim Umzug, wird vermietet, verkauft und schützt vor der Pleite', () => {
  const k = neu({ rank: 6, q: ['rolle'] }); assert.strictEqual(k.erwirb('r1'), null); k.beziehe('r2'); assert.strictEqual(k.im.r1.st, 'verm'); assert.ok(k.raumkosten().some((x) => x[1] < 0)); assert.strictEqual(k.raumCan('r1'), null); k.erwirb('r2', true); const e = k.s.eur; assert.strictEqual(k.weg('r1'), null); assert.strictEqual(k.s.eur, e + Math.round(39000 * 0.97)); assert.ok(k.wegCan('r2'), 'laufende Werkstatt');
  k.s.eur = -9000; k.month(); assert.strictEqual(k.s.site, 1, 'keine Pleite'); assert.strictEqual(k.im.r2.st, 'miet'); assert.ok(k.s.eur > 0); k.s.eur = -9000; k.month(); assert.strictEqual(k.s.site, 0); assert.deepStrictEqual(Object.keys(k.im), ['r1']);
});
test('Alte Spielstände: Service-Zentrum gehört dem Betrieb, Karosserie bleibt möglich', () => {
  const k = neu({ rank: 7, site: 4, q: ['rolle', 'karo'], own: { dmm: [{}], kabine: [{}] } }); assert.strictEqual(k.im.r5.st, 'eig'); assert.ok(k.im.r5.rest > 5e5); assert.ok(k.karoOk); assert.strictEqual(k.miete('kh'), 0); const m = new K.Kar(JSON.parse(JSON.stringify(k.s))); assert.deepStrictEqual(m.im, k.im);
});
test('Texte und Preise je Objekt', () => { for (const q of Object.values(A.OBJ)) { assert.ok(q.n.de && q.n.ru && q.d.de && q.d.ru); const j = q.preis / (q.rent * 12 * 0.8); assert.ok(j > 11 && j < 16, `${q.id} ${j}`); } });
