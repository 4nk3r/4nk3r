const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), J = path.join(__dirname, '../js/');
globalThis.KFZ = globalThis.KFZ || {}; for (const f of ['circuit', 'vehicles', 'f/liste', 'flotte', 'car', 'faults', 'klagen', 'signals', 'nachweis']) require(J + f + '.js'); const K = globalThis.KFZ, SPR = ['de', 'ru', 'en'];
const alle = (f) => { for (const j of K.JOBS.filter((q) => !q.hv)) for (const v of Object.values(K.VEHICLES)) for (const u of K.faultsFor(j, v)) f(j, v, u, K.klage(j, v, u), K.tipps(j, v, u)); };

test('Jede Ursache hat an jedem Fahrzeug eine Beanstandung und drei verschiedene Hinweise in drei Sprachen', () => {
  alle((j, v, u, k, h) => { const w = `${j.id} ${v.id} ${u}`; assert.strictEqual(h.length, 3, w); for (const x of [k, ...h]) for (const s of SPR) assert.ok(typeof x[s] === 'string' && x[s].length > 20 && !/undefined|NaN|#|\[object/.test(x[s]), `${w} ${s}: ${x[s]}`); for (const s of SPR) assert.strictEqual(new Set(h.map((x) => x[s])).size, 3, w); });
});
test('Hinweise schlagen nur vor, was am Fahrzeug geht: kein Tester ohne Diagnosestecker, keine Motorlampe und kein ESP, wo es sie nicht gibt', () => {
  alle((j, v, u, k, h) => {
    const w = `${j.id} ${v.id} ${u}: `, H = h.map((x) => x.ru.replace(/Разъёма для сканера[^.,]*[.,]/g, '').replace(/Сама машина пропусков не заметит\./, '')).join(' '), D = h.map((x) => x.de).join(' ').replace(/(hat keinen|Kein) Diagnosestecker/g, '');
    if (v.obd === 'none') { assert.ok(!/сканер|прочитайте код/i.test(H), w + H); assert.ok(!/\bTester\b|Diagnosetester|Fehlerspeicher/.test(D), w + D); }
    if (v.obd !== 'obd2') assert.ok(!/ламп.{0,30}(мига|мотора)|жёлт/i.test(k.ru) && !/Motorlampe/.test(k.de), w + k.ru);
    if (v.abs !== 'active') assert.ok(!/ESP/.test(k.de + H), w + k.de); if (v.pump !== 'el') assert.ok(!/K17|F15/.test(H), w + H); if (v.ckp === 'none') assert.ok(!/коленвал/.test(H), w + H); if (v.load !== 'maf') assert.ok(!/расходомер/.test(H.replace(/Если в машине расходомер/, '')), w + H);
  });
});
test('Kraftstofffilter: Solldruck des Fahrzeugs, und genau dieser Druck bricht unter Volllast ein, im Leerlauf nicht', () => {
  const j = K.JOBS.find((q) => q.id === 'lean'); let n = 0;
  for (const v of Object.values(K.VEHICLES)) { if (!K.faultsFor(j, v).includes('fuelLow')) continue; n++; const h = K.tipps(j, v, 'fuelLow')[2]; assert.ok(h.de.includes(`${String(v.pLow).replace('.', ',')} bar`), v.id + h.de); assert.ok(h.en.includes(`${v.pLow} bar`), v.id); assert.ok(/не даёт топливу пройти/.test(h.ru));
    const c = new K.Car(['fuelLow'], { v: v.id, Tc: 85 }), lauf = (s) => { for (let i = 0; i < s * 20; i++) c.step(0.05); }; c.key = 2; for (let i = 0; i < 160 && !c.running; i++) c.step(0.05); c.key = 1; lauf(15); assert.ok(c.pRail > v.pLow * 0.95 && !c.dtc.size, v.id + ' Leerlauf ' + c.pRail); c.dyno = true; c.pedal = 1; lauf(20); assert.ok(c.pRail < v.pLow * 0.85, v.id + ' Volllast ' + c.pRail); }
  assert.ok(n >= 6);
});
test('Verschiedene Symptome, verschiedene Beanstandungen; der Kunde nennt nie die Ursache', () => {
  for (const [id, F] of Object.entries({ lean: ['vac', 'maf', 'fuelLow'], carb: ['idleValve', 'choke', 'mainJet'], cold: ['thermo', 'cts'], hp: ['hpp', 'carbon'], abs: ['absSensor', 'absRing'], brake: ['caliper', 'discs', 'fluid'] })) { const j = K.JOBS.find((q) => q.id === id), v = Object.values(K.VEHICLES).find((q) => F.every((f) => K.faultsFor(j, q).includes(f))); assert.ok(v, id); for (const s of SPR) assert.strictEqual(new Set(F.map((f) => K.klage(j, v, f)[s])).size, F.length, id + s); }
  alle((j, v, u, k) => assert.ok(!/фильтр топл|термостат|расходомер|датчик|форсунк|катушк|жиклёр|суппорт|клапан/i.test(k.ru), `${j.id} ${u} ${k.ru}`));
});
test('Gemischkorrektur zählt als Nachweis: Anteile statt Prozent', () => {
  const c = new K.Car(['vac'], { v: 'astra', Tc: 88 }), N = K.Nachweis; c.key = 2; for (let i = 0; i < 160 && !c.running; i++) c.step(0.05); c.key = 1; for (let i = 0; i < 4000; i++) c.step(0.05); assert.strictEqual(N.LIVE.vac(c), true); const h = new K.Car([], { v: 'astra', Tc: 88 }); h.key = 2; for (let i = 0; i < 160 && !h.running; i++) h.step(0.05); h.key = 1; for (let i = 0; i < 2000; i++) h.step(0.05); assert.strictEqual(N.LIVE.vac(h), false);
});
