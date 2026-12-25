const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), J = path.join(__dirname, '../js/');
for (const f of ['circuit', 'vehicles', 'f/liste', 'flotte', 'car', 'faults', 'ev', 'karriere', 'spr']) require(J + f + '.js');
globalThis.KFZ.KAR.HEUTE.iso = () => process.env.KFZ_HEUTE || '2026-09-01'; /* fester Tag, damit Jahreszeiten im Test nicht wandern */
const K = globalThis.KFZ, A = K.KAR, neu = (seed = 3) => { const k = new K.Kar(K.Kar.fresh('Test', seed)); k.fill(); return k; }, voll = (k, i) => { Object.assign(k.s, { rank: 6, xp: 3000, site: i, eur: 1e6, emp: false, q: ['rolle', 'klima', 'au'] }); for (const g of A.GEAR) if (g.site <= i) k.s.own[g.id] = [{}]; return k; };
test('Zweisprachig und vollständig: Ränge, Räume, Ausrüstung, Ereignisse', () => {
  const chk = (o, w) => { for (const l of ['de', 'ru']) assert.ok(typeof o[l] === 'string' && o[l].length > 1, w); }; for (const L of [A.RANKS, A.SITES, A.GEAR, A.ACH, A.EVENTS, Object.values(A.QUAL), Object.values(A.STAFF), Object.values(A.EXAMS)]) for (const q of L) { chk(q.n, q.id); if (q.d) chk(q.d, q.id); }
  for (const e of A.EVENTS) { assert.ok(e.o.length >= 2, e.id); for (const o of e.o) { chk(o.n, e.id); for (let i = 1; i < 6; i++) { const k = voll(neu(i), 3); k.s.staff = ['azubi']; chk(o.go(k), e.id); assert.ok(Number.isFinite(k.s.eur)); } } }
});
test('Reparaturkosten jeder Ursache sind bekannt', () => { for (const f of Object.keys(K.FAULTS)) { const c = A.fixCost(f); assert.ok(c.aw > 0 && c.eur >= 0, f); if (!K.FAULTS[f].hv) assert.ok(K.COMPONENTS[c.id], f); } });
test('Angebote sind mit den eigenen Geräten lösbar', () => {
  for (let s = 1; s < 12; s++) { const k = neu(s); for (let d = 0; d < 40; d++) { k.endDay(); for (const o of k.s.offers) { if (o.lock) { assert.ok(o.lock.length); continue; } assert.ok(k.solvable(o.fault), o.fault); assert.ok(!A.HEAVY.includes(A.fixOf(o.fault)[0]) || k.n('lift')); const v = K.VEHICLES[o.veh]; assert.ok(K.faultsFor(K.JOBS.find((j) => j.id === o.job), v).includes(o.fault)); } } assert.ok(k.s.offers.some((o) => o.kind === 'kunde'), 'nie ohne Kundenauftrag'); }
});
test('Ohne Handwerksrolle nur einfache Kundenarbeiten, Hochvolt nur mit Ausrüstung', () => {
  const k = neu(5); for (let i = 0; i < 200; i++) { const o = k.offer('kunde'); assert.ok(A.MINOR.includes(o.job), o.job); }
  const v = voll(neu(5), 3); v.s.q = []; assert.strictEqual(v.rolle, false); assert.ok(v.siteCan(4)); v.s.rank = 5; assert.ok(v.qualCan('rolle')); v.s.staff = ['meister']; assert.strictEqual(v.qualify('rolle'), null); assert.ok(v.rolle); v.s.staff = []; assert.ok(!v.rolle, 'ohne Betriebsleiter ruht die Eintragung');
  const w = voll(neu(8), 3); let hv = 0; for (let i = 0; i < 400; i++) hv += w.offer('kunde').veh === 'ev'; assert.ok(hv > 0); delete w.s.own.hvset; for (let i = 0; i < 400; i++) assert.notStrictEqual(w.offer('kunde').veh, 'ev');
});
test('Abrechnung: gelöst bringt Geld, Erfahrung und Bewertung, ungelöst nicht', () => {
  const lauf = (solved, score) => { const k = neu(4), o = k.s.offers.find((q) => q.kind === 'kunde' && !q.lock), e = k.s.eur, r = k.s.ruf; k.start(o.id); const p = k.plan(o), x = k.settle({ solved, score, aw: p.aw + 4, eur: p.eur }); return { d: k.s.eur - e, xp: k.s.xp, r: k.s.ruf - r, x }; }; const a = lauf(true, 100), b = lauf(false, 30);
  assert.ok(a.d > 80 && a.xp >= 100 && a.r > 0, JSON.stringify(a)); assert.ok(b.d <= 0 && b.xp < 40 && b.r < 0); assert.strictEqual(a.x.first, true);
});
test('Eigenes Fahrzeug: Kauf, Reparatur, Verkauf mit Gewinn', () => {
  let g = 0; for (let s = 1; s < 9; s++) { const k = neu(s), o = k.s.offers.find((q) => q.kind === 'eigen' && !q.lock && q.eur < k.s.eur); if (!o) continue; assert.strictEqual(k.buyCar(o.id), null); k.start(o.id); const p = k.plan(o); k.settle({ solved: true, score: 90, aw: p.aw, eur: p.eur }); const c = k.s.cars[0]; assert.strictEqual(c.st, 'ready'); k.list(c.id, 0); assert.ok(c.ask > o.eur + p.eur * 0.8, `${o.veh} ${c.ask} ${o.eur}`); for (let i = 0; i < 60 && k.s.cars.length; i++) k.endDay(); assert.strictEqual(k.s.cars.length, 0); assert.strictEqual(k.s.stat.sold, 1); g++; } assert.ok(g > 4);
});
test('Prüfungen: Rang folgt erst nach dem Bestehen, Wiederholung nach zehn Tagen', () => {
  const k = neu(2); k.gain(500); k.check(); assert.strictEqual(k.rank.id, 'a2'); assert.strictEqual(k.examCan('gp1'), null); assert.strictEqual(k.examPart('gp1', 't', 40), 'fail'); assert.ok(k.examCan('gp1')); for (let i = 0; i < 10; i++) k.endDay(); assert.strictEqual(k.examPart('gp1', 't', 70), 'part'); assert.strictEqual(k.rank.id, 'a2'); assert.strictEqual(k.examPart('gp1', 'p', 90), 'pass'); assert.strictEqual(k.rank.id, 'a3'); assert.ok(k.quitCan());
});
test('Monatsabschluss, Personal, Kredit, Zahlungsunfähigkeit', () => {
  const k = voll(neu(6), 3); k.s.ruf = 4.5; for (let i = 0; i < 4; i++) assert.strictEqual(k.hire('geselle'), null); assert.strictEqual(k.borrow(0), null); assert.ok(k.borrow(0)); const e = k.s.eur; for (let i = 0; i < A.MON * 2 + 3; i++) { k.endDay(); k.s.ev = null; } assert.strictEqual(k.s.hist.length, 2); assert.ok(k.s.loan.rest < 5000); assert.ok(k.s.eur > e, 'vier Gesellen bei guter Auslastung tragen sich'); for (let i = 0; i < A.MON * 40 && k.s.loan; i++) { k.endDay(); k.s.ev = null; } assert.strictEqual(k.s.loan, null, 'Kredit läuft aus');
  const b = voll(neu(7), 3); b.s.eur = -30000; b.month(); assert.strictEqual(b.s.site, 0); assert.strictEqual(b.s.rank, 6); assert.ok(b.s.eur > 0);
  const p = voll(neu(6), 2); p.s.rate = 96; const n = p.demand; p.s.rate = 150; assert.ok(p.demand < n * 0.6, 'teurer heißt weniger Nachfrage');
});
test('Spielstand übersteht Speichern und Laden', () => { const k = neu(9); for (let i = 0; i < 30; i++) k.endDay(); const m = new K.Kar(JSON.parse(JSON.stringify(k.s))); m.s.ev = k.s.ev = null; for (let i = 0; i < 20; i++) { k.endDay(); m.endDay(); m.s.ev = k.s.ev = null; } assert.deepStrictEqual(JSON.parse(JSON.stringify(m.s)), JSON.parse(JSON.stringify(k.s))); });
test('Bilder zu Räumen, Fahrzeugen und Ausrüstung vorhanden', () => {
  const W = fs.readFileSync(J + 'werk.js', 'utf8'), M = [...W.matchAll(/'([a-z_]+)'\]/g)].map((m) => m[1]).filter((n) => K.SPR[n]); assert.ok(M.length > 10); for (const n of [...A.SITES.map((s) => s.id), ...Object.keys(K.VEHICLES).map((v) => 'a_' + v), 'a_ev', ...Object.keys(K.SPR)]) { assert.ok(K.SPR[n], n); assert.ok(fs.existsSync(path.join(J, '../img/k', n + '.webp')), n); }
});

test('Kalender: beginnt heute, überspringt Wochenenden und hessische Feiertage, Monatsabschluss zum Monatswechsel', () => {
  const f = A.feiertage; for (const [y, o] of [[2024, '2024-04-01'], [2025, '2025-04-21'], [2026, '2026-04-06'], [2027, '2027-03-29'], [2038, '2038-04-26']]) assert.ok(f(y).has(o), `Ostermontag ${y}`); assert.ok(f(2026).has('2026-06-04') && f(2026).has('2026-05-14') && f(2026).has('2026-05-25')); assert.strictEqual(f(2026).size, 10);
  const alt = A.HEUTE.iso; A.HEUTE.iso = () => '2026-12-25'; const k = new K.Kar(K.Kar.fresh('T', 4)), s = (d) => { const q = k.date(d); return `${q.d}.${q.m + 1}.${q.y}`; }; assert.strictEqual(s(0), '25.12.2026'); assert.strictEqual(s(1), '28.12.2026'); assert.strictEqual(s(5), '4.1.2027'); assert.strictEqual(k.date(0).w, 5);
  const z = K.Kar.fresh('Alt', 4); delete z.kal; z.day = 130; const o = new K.Kar(z); assert.deepStrictEqual([o.date().d, o.date().m, o.date().y], [25, 11, 2026]); assert.strictEqual(`${o.date(129).d}.${o.date(129).m + 1}`, '24.12');
  k.s.eur = 5000; for (let i = 0; i < 6; i++) { k.nextDay(); k.s.ev = null; } assert.strictEqual(k.s.hist.length, 1); assert.deepStrictEqual(k.s.hist[0].mj, [11, 2026]); const m = k.s.led.find((l) => /Miete/.test(l.n.de)); assert.ok(m && m.eur > -290 && m.eur < 0, 'anteilige Miete ' + m?.eur); assert.strictEqual(k.s.yr, 0); for (let i = 0; i < 20; i++) { k.nextDay(); k.s.ev = null; } assert.ok(k.s.led.some((l) => /Miete/.test(l.n.de) && l.eur === -290)); A.HEUTE.iso = alt; });
