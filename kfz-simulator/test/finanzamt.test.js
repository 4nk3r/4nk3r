/* Steuerkonto und Betriebsprüfung */
const { test } = require('node:test'), assert = require('node:assert'); globalThis.KFZ = {};
for (const f of ['circuit', 'vehicles', 'f/liste', 'flotte', 'zustand', 'car', 'faults', 'klagen', 'ev', 'karriere', 'fuhrpark', 'blech', 'leute', 'reden', 'markt', 'geschichte', 'finanzamt', 'service', 'handgriff', 'instand']) require('../js/' + f + '.js');
const K = KFZ, M = K.Amt, neu = (seed = 5, o = {}) => { const k = new K.Kar(K.Kar.fresh('T', seed)); Object.assign(k.s, { eur: 40000, markt: 1, evDay: 9e9, story: 1, zet: [], tel: [] }, o); void k.fa; return k; }, tag = (k, n = 1) => { for (let i = 0; i < n; i++) { k.endDay(); k.s.ev = null; } };
const umzug = (k) => { assert.strictEqual(k.beziehe('r2'), null); return k.fa.plan; }, bisDa = (k) => { while (!k.fa.plan.da) tag(k); };
/** Prüfung durchspielen: gut richtig antworten */
const spiel = (k, gut = true) => { const a = k.faStart(); while (a.i < a.fr.length) { const q = a.fr[a.i], j = q.o.findIndex((x) => !!M.FRAGEN[q.id].a[x][1] === gut); k.faAntwort(j); a.i++; } k.faFest().forEach((q, i) => { a.f[i] = (q.falsch ? 1 : 0) ^ (gut ? 0 : 1); }); return k.faSchluss(); };

test('Tarif 2026 nach § 32a EStG: Grenzen und Stufen', () => {
  assert.deepStrictEqual([12348, 12349, 17799, 69878, 69879].map(M.est), [0, 0, 1034, Math.floor((173.1 * 5.2079 + 2397) * 5.2079 + 1034.87), Math.floor(0.42 * 69879 - 11135.63)]); assert.strictEqual(M.est(300000), Math.floor(0.45 * 300000 - 19470.38)); let v = 0; for (let x = 0; x < 400000; x += 500) { const e = M.est(x); assert.ok(e >= v && e < x * 0.45 + 1); v = e; }
  assert.strictEqual(M.last(5000), 0, 'unter dem Grundfreibetrag'); assert.ok(M.last(5000, 1152 * 12) > 0, 'neben dem Lohn'); assert.ok(M.last(-9000, 30000) === 0); const q = M.last(60000) / 60000; assert.ok(q > 0.15 && q < 0.25, String(q));
});
test('Steuerkonto: entsteht aus dem Gewinn, lässt sich zahlen, Lastschrift, Erstattung nach Verlust', () => {
  const k = neu(); assert.strictEqual(k.fa.offen, 0); k.steuermonat(3000); assert.ok(k.fa.offen > 50, String(k.fa.offen)); const o = k.fa.offen, e = k.s.eur; assert.strictEqual(k.steuerZahlen(), null); assert.strictEqual(k.fa.offen, 0); assert.strictEqual(k.s.eur, Math.round((e - o) * 100) / 100); assert.ok(k.steuerZahlen()); k.steuermonat(-2500); assert.ok(k.fa.offen < 0); k.steuerZahlen(); assert.ok(k.fa.gez < o);
  const s = neu(6, { emp: false, rank: 4 }); assert.strictEqual(s.faAuto, true); s.steuermonat(20000); assert.strictEqual(s.fa.offen, 0); assert.ok(s.fa.gez > 0); s.fa.ll = false; s.steuermonat(6000); assert.ok(s.fa.offen > 0);
});
test('Abschreibung: geringwertige Güter sofort, sonst über Jahre, nie mehr als der Preis', () => {
  const k = neu(3, { site: 0 }); k.buy('ir'); k.buy('scope'); k.inventar(); const A = k.inventar(), ir = A.find((q) => q.g === 'ir').x, sc = A.find((q) => q.g === 'scope').x; assert.strictEqual(ir.bw, 0); assert.strictEqual(sc.bw, 1690); const m1 = k.afaMonat(); assert.ok(m1 >= 79 + 1690 * 0.3 / 12 - 1 && m1 < 79 + 60, String(m1)); let sum = m1; for (let i = 0; i < 150; i++) sum += k.afaMonat(); assert.ok(sc.bw < 1); assert.ok(sum <= 79 + 1690 + 90, String(sum)); assert.strictEqual(M.nd('lift'), 15);
});
test('Der Prüfer kommt nach dem Umzug: Brief nach drei Tagen, mindestens zehn Arbeitstage Vorlauf, einmal verlegbar', () => {
  const k = neu(); tag(k, 30); assert.strictEqual(k.fa.plan, null, 'ohne Umzug kein Besuch'); const p = umzug(k), d = k.s.day; tag(k, 2); assert.ok(!p.sent); tag(k, 1); assert.ok(p.sent && k.s.post.some((x) => x.k === 'fa' && x.a === 'order')); assert.ok(p.termin - k.s.day >= 10); assert.strictEqual(k.faVerlegen(), null); assert.ok(k.faVerlegen()); bisDa(k); assert.strictEqual(k.s.day, d + 18); assert.ok(k.s.post.some((x) => x.a === 'da')); tag(k, 3); assert.ok(p.sch, 'wer ihn warten lässt, wird geschätzt');
});
test('Bezahlt und richtig geantwortet: ohne Beanstandung. Nicht bezahlt: Nachzahlung', () => {
  const k = neu(8); k.fa.ll = true; umzug(k); bisDa(k); k.steuerZahlen(); const e0 = k.s.eur, r = spiel(k); assert.deepStrictEqual([r.sauber, r.sum <= 20], [true, true], JSON.stringify(r)); void e0; assert.strictEqual(k.fa.n, 1); assert.strictEqual(k.fa.plan, null); k.check(); assert.ok(k.s.ach.includes('amt'));
  const s = neu(9); s.steuermonat(4000); s.steuermonat(4000); const o = s.fa.offen; assert.ok(o > 500); umzug(s); bisDa(s); const o2 = s.fa.offen, a = s.faStart(); void a; const q = spiel(s, false); assert.ok(!q.sauber && q.sum > o2 + 100, `${q.sum} ${o2}`); assert.strictEqual(s.fa.offen, 0);
});
test('Bargeld ohne Rechnung: vor der Prüfungsanordnung nacherklärbar, danach nicht', () => {
  const k = neu(4); k.fa.schwarz = 350; assert.strictEqual(k.faAnzeige(), null); assert.strictEqual(k.fa.schwarz, 0); assert.ok(k.fa.offen > 100); k.fa.schwarz = 700; umzug(k); while (!k.fa.plan.sent) tag(k); assert.ok(/371/.test(k.faAnzeigeCan().de)); bisDa(k); let gef = 0; for (let i = 0; i < 40; i++) { const c = neu(i + 1); c.fa.schwarz = 700; umzug(c); bisDa(c); c.faStart(); const R = c.faRechnung(); if (R.L.some((x) => /153a/.test(x.n.de))) gef++; } assert.ok(gef > 18 && gef < 38, String(gef));
});
test('Zu wenig Geld: Raten statt Pleite', () => { const k = neu(7); k.steuermonat(9000); umzug(k); bisDa(k); k.s.eur = 50; const r = spiel(k, false); assert.ok(r.rate > 0 && k.fa.rate.rest > r.sum); const w = k.fa.rate.rest; for (let i = 0; i < 6; i++) k.steuermonat(0); assert.strictEqual(k.fa.rate, null, String(w)); });
test('Vier Besuche in vier Werkstätten, nie zweimal in derselben; Fragen wiederholen sich möglichst nicht', () => {
  const k = neu(11, { eur: 1e6, rank: 7, q: ['rolle'], ex: { gp1: 90, gp2: 90, mp: 90 }, emp: false }); const F = []; for (const id of ['r2', 'r3', 'r4', 'r5']) { const e = k.beziehe(id); assert.strictEqual(e, null, JSON.stringify(e)); bisDa(k); F.push(k.faStart().fr.map((q) => q.id)); spiel(k); } assert.strictEqual(k.fa.n, 4); assert.strictEqual(k.fa.akte.length, 4); assert.ok(F.every((q) => q.length === 5)); assert.ok(new Set([...F[0], ...F[1]]).size >= 9); k.beziehe('r4'); k.beziehe('r5'); assert.strictEqual(k.fa.plan, null); k.check(); assert.ok(k.s.ach.includes('amt4'));
});
test('Älterer Spielstand in größerer Werkstatt: Geräte bekommen Werte, der Besuch wird angekündigt; Speichern hält alles', () => {
  const s = K.Kar.fresh('T', 5); Object.assign(s, { site: 1, day: 200, own: { dmm: [{}], lift: [{ u: 1 }], scope: [{ def: 1 }] }, eur: 9000 }); const k = new K.Kar(s); assert.ok(k.fa.plan && k.fa.plan.brief > 200); assert.ok(k.inventar().every((q) => q.x.p > 0 && q.x.tag === null)); const w = new K.Kar(JSON.parse(JSON.stringify(k.s))); assert.deepStrictEqual(w.fa, k.fa); bisDa(w); assert.ok(w.faStart().fr.some((q) => q.id === 'lift')); const z = new K.Kar(JSON.parse(JSON.stringify(w.s))); assert.deepStrictEqual(z.faStart(), w.fa.plan.a);
});
test('Texte vollständig in beiden Sprachen, je Frage genau eine richtige Antwort', () => {
  const pruef = (x, w) => { if (typeof x === 'function') x = x({ g: 'scope', p: 100, n: () => 1 }); if (!x || typeof x !== 'object') return; if ('de' in x) { assert.ok(x.de && x.ru && x.de !== x.ru || /^Finanz/.test(x.de), w + JSON.stringify(x)); assert.ok(!/[а-я]/i.test(x.de) && /[а-я]/i.test(x.ru), w); assert.ok(!/undefined/.test(x.de + x.ru)); return; } for (const [i, y] of Object.entries(x)) pruef(y, w + i + '.'); };
  pruef(M.Y, 'Y.'); pruef(M.FRAGEN, 'F.'); pruef(M.FEST, 'E.'); for (const [id, q] of Object.entries(M.FRAGEN)) assert.strictEqual(q.a.filter((x) => x[1]).length, 1, id); assert.strictEqual(M.Y.S.length, 4); for (const F of M.FEST) assert.ok(F.length === 3 && F.some((q) => q.falsch) && F.some((q) => !q.falsch));
});
test('Post: neues Schreiben ersetzt das alte, Rückzug in die kleinere Halle sagt die Prüfung ab', () => {
  const k = neu(12, { eur: 1e6 }), fa = () => (k.s.post || []).filter((x) => x.k === 'fa').map((x) => x.a); umzug(k); bisDa(k); assert.deepStrictEqual(fa(), ['da']); tag(k, 3); assert.deepStrictEqual(fa(), ['sch']); const z = k.beziehe('r1'); if (z) return; tag(k, 1); assert.deepStrictEqual([fa(), k.fa.plan], [[], null]); assert.strictEqual(k.beziehe('r2'), null); while (!k.fa.plan.sent) tag(k); assert.deepStrictEqual(fa(), ['order']);
});
test('Begrüßung nennt die Zahlen des Betriebs; in der größten Halle ist es immer der Abschied', () => {
  const k = neu(14, { eur: 1e6, rank: 7, q: ['rolle'], ex: { gp1: 90, gp2: 90, mp: 90 }, emp: false }); k.fa.ll = true; assert.strictEqual(k.beziehe('r3'), null); let z = JSON.stringify(M.szene(k)); assert.ok(/Von 36 auf 195 Quadratmeter/.test(z) && /Раньше 36, теперь 195/.test(z) && !/\{\w+\}/.test(z), z.slice(0, 900)); bisDa(k); assert.strictEqual(k.faKap(), 0); spiel(k); assert.strictEqual(k.beziehe('r5'), null); assert.strictEqual(k.faKap(), 3); z = JSON.stringify(M.szene(k)); assert.ok(/8 Arbeitsplätze, 525 Quadratmeter/.test(z) && !/\{\w+\}/.test(z)); bisDa(k); spiel(k); assert.strictEqual(k.fa.letzt, 1); k.check(); assert.ok(k.s.ach.includes('amt4'));
  const s = K.Kar.fresh('T', 5); Object.assign(s, { site: 4, day: 200, own: { dmm: [{}] }, eur: 9000 }); const o = new K.Kar(s); void o.fa; z = JSON.stringify(M.szene(o)); assert.ok(/umgezogen. 525 Quadratmeter/.test(z) && !/undefined|\{\w+\}/.test(z));
});
