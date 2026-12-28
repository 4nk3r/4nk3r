/* Schneller Start: nichts Großes und nichts Teures vor dem Menü */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), W = path.join(__dirname, '..'), html = fs.readFileSync(W + '/index.html', 'utf8'), JS = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
const K = (globalThis.KFZ = {}); for (const f of ['circuit', 'vehicles', 'f/liste', 'flotte', 'nfz', 'stadt_dienst', 'car', 'faults', 'sfx_quellen', 'motorklang', 'sound', 'sfx', 'lade']) require('../js/' + f + '.js');
test('Startskripte: jede Datei einmal, keine Aufnahmen, keine Netze, zusammen unter 2,6 MB', () => {
  assert.strictEqual(new Set(JS).size, JS.length); let s = 0; for (const f of JS) { const n = fs.statSync(path.join(W, f)).size; s += n; assert.ok(n < 200e3, `${f} ${n}`); } assert.ok(s < 2.6e6, String(s)); assert.ok(!JS.some((f) => /sounds|daten|modelle/.test(f)));
});
test('Stadtplan entsteht erst beim ersten Zugriff und nur einmal', () => {
  const t0 = performance.now(); require('../js/stadt_plan.js'); const t1 = performance.now(); assert.strictEqual(typeof Object.getOwnPropertyDescriptor(K, 'CITY').get, 'function'); assert.ok(t1 - t0 < 60, String(t1 - t0)); assert.strictEqual(K.CITY, K.CITY); assert.ok(K.CITY.lanes.length > 100 && K.CITY.trees.length > 500 && K.Stadt);
});
test('Berührungsbereiche der Kreuzungen stimmen mit der einfachen Rechnung überein', () => {
  const C = K.CITY; for (const n of C.nodes.filter((x, i) => i % 5 === 1 || x.kr)) { const L = C.conns.filter((c) => c.n === n.id); for (const a of L) for (const b of L) { if (a.A === b.A) continue; let e = null; for (let i = 0; i <= a.len; i++) { const p = C.at(a, i); for (let q = 0; q <= b.len; q++) { const r = C.at(b, q); if (Math.hypot(p[0] - r[0], p[1] - r[1]) < 2.5) { e ??= [i, i, q, q]; e[1] = i; e[2] = Math.min(e[2], q); e[3] = Math.max(e[3], q); } } } const x = a.conf.find((q) => q.c === b); assert.deepStrictEqual(x ? [x.a0, x.a1, x.b0, x.b1] : null, e); } }
});
test('Vorab-Listen der 3D-Seiten entsprechen den import-Zeilen', () => {
  for (const [s, L] of Object.entries(K.Lade.TEILE)) { const S = new Set(), w = (f) => { if (S.has(f)) return; S.add(f); for (const m of fs.readFileSync(W + `/js/${f}.js`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(?:from|import)\s*'\.\/([^']+)\.js'/g)) w(m[1]); }; w(s === 'stadt' ? 'stadt_fahrt' : s); assert.deepStrictEqual([...L].sort(), [...S].sort(), s); }
});
test('Ohne geladene Bausteine bleibt der Motor still, danach läuft er; Quellen vollständig', () => {
  assert.strictEqual(K.BANK, undefined); const S = K.Sound; S.ctx = { state: 'running', currentTime: 0, sampleRate: 48000 }; const c = new K.Car([], { v: 'golf2', Tc: 80 }); S.feed(c, 'm'); assert.strictEqual(S.syn, null); S.engage(); K.Sfx.crank(c, 1); S.ctx = null; require('../js/sounds.js'); assert.deepStrictEqual(Object.keys(K.BANK).sort(), ['ai', 'cr', 'ma', 'on', 'pu', 'zi']); assert.ok(new K.Synth(c.V, 48000).render(480, K.soundState(c, 'm')).every(Number.isFinite)); assert.ok(K.SFXQ.some((q) => /32416/.test(q.u)) && K.SFXQ.every((q) => q.by && q.lic && q.u));
});
