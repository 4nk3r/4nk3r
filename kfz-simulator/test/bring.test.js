const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), D = path.join(__dirname, '..');
globalThis.KFZ = globalThis.KFZ || {}; const g = globalThis; g.localStorage ||= { getItem: () => null, setItem() {}, removeItem() {} };
for (const f of fs.readFileSync(path.join(D, 'index.html'), 'utf8').match(/js\/[\w/.]+\.js/g)) { if (/circuit|vehicles|liste|flotte|nfz|car\.js|faults|klagen|kosten|karriere|zustand|technik|fuhrpark|instand|service|markt|raum|blech|fahrwerk/.test(f)) try { require(path.join(D, f)); } catch { /* braucht den Browser */ } }
const K = g.KFZ, neu = () => { const k = new K.Kar(K.Kar.fresh('T', 3)); k.s.bring = []; return k; };

test('Fertiges Kundenfahrzeug: nach zwei Tagen holt es der Kunde, ohne Zuschlag und ohne Nachteil', () => {
  const k = neu(); k.s.bring.push({ id: 5, veh: 'golf4', tag: k.s.day }); const r = k.s.ruf, n = k.s.news.length; k.nextDay(); assert.strictEqual(k.s.bring.length, 1, 'am ersten Tag steht es noch da'); k.nextDay(); assert.strictEqual(k.s.bring.length, 0); assert.ok(k.s.ruf >= r - 0.02); assert.ok(k.s.news.length > n && k.s.news.some((x) => /abgeholt/.test(x.n.de)));
});
test('Alter Spielstand ohne Datum: das Fahrzeug hängt nicht länger fest', () => { const k = neu(); k.s.bring.push({ id: 13, veh: 'golf4' }); k.nextDay(); assert.strictEqual(k.s.bring.length, 0); });
test('Selbst abholen lassen kostet nichts, Bringen gibt 25 Euro', () => {
  const k = neu(), e = k.s.eur; k.s.bring.push({ id: 1, veh: 'golf4', tag: k.s.day }, { id: 2, veh: 'astra', tag: k.s.day }); k.selbst(1); assert.strictEqual(k.s.eur, e); assert.deepStrictEqual(k.s.bring.map((b) => b.id), [2]); k.gebracht(2, 0); assert.strictEqual(k.s.eur, e + 25); assert.strictEqual(k.s.bring.length, 0); k.selbst(99);
});
test('Blickwinkel: nie mehr als eine halbe Umdrehung zurück', () => { for (const a of [0, 1, 3, 4, 6.3, -5, 12.6, -20]) { const w = K.kurz(a); assert.ok(Math.abs(w) <= Math.PI + 1e-9, String(a)); assert.ok(Math.abs(Math.sin(w) - Math.sin(a)) < 1e-9 && Math.abs(Math.cos(w) - Math.cos(a)) < 1e-9); } });
