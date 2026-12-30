/* Schneller Start: nichts Großes und nichts Teures vor dem Menü */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), W = path.join(__dirname, '..'), html = fs.readFileSync(W + '/index.html', 'utf8'), JS = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
const K = (globalThis.KFZ = {}); for (const f of ['circuit', 'vehicles', 'f/liste', 'flotte', 'nfz', 'stadt_dienst', 'car', 'faults', 'sfx_quellen', 'motorklang', 'sound', 'sfx', 'lade']) require('../js/' + f + '.js');
test('Startskripte: jede Datei einmal, keine Aufnahmen, keine Netze, zusammen unter 2,9 MB', () => {
  assert.strictEqual(new Set(JS).size, JS.length); let s = 0; for (const f of JS) { const n = fs.statSync(path.join(W, f)).size; s += n; assert.ok(n < 200e3, `${f} ${n}`); } assert.ok(s < 2.9e6, String(s)); assert.ok(!JS.some((f) => /sounds|daten|modelle/.test(f)));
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
test('Plan im Leerlauf: gleiches Ergebnis in kleinen Schritten, Namen der Orte ohne Plan lesbar', async () => {
  const P = require.resolve('../js/stadt_plan.js'), A = K.CITY, n = JSON.stringify([A.trees, A.lots, A.solid, A.signs.length]); delete require.cache[P]; delete K.CITY; require(P); for (const [id, p] of Object.entries(A.places)) assert.deepStrictEqual(K.ORTE[id], p.n, id);
  let k = 0; globalThis.requestIdleCallback = (f) => { k++; setTimeout(() => f({ timeRemaining: () => 0 }), 0); }; K.Stadt.vor(); K.Stadt.vor(); await new Promise((r) => { const w = () => (K.Stadt.fertig?.() || k > 12 ? setTimeout(r, 30) : setTimeout(w, 5)); w(); }); delete globalThis.requestIdleCallback; assert.ok(k > 8, String(k)); assert.strictEqual(JSON.stringify([K.CITY.trees, K.CITY.lots, K.CITY.solid, K.CITY.signs.length]), n);
});
test('Boden für ein Rechteck wie Boden für den Punkt', () => { const C = K.CITY; for (let i = -50; i < 150; i += 3) for (let j = -48; j < 36; j += 3) { const b = C.bodenIn(i * 8, j * 8, i * 8 + 8, j * 8 + 8); for (const [u, v] of [[0.1, 0.7], [0.55, 0.2], [0.93, 0.93]]) assert.deepStrictEqual(b((i + u) * 8, (j + v) * 8), C.boden((i + u) * 8, (j + v) * 8)); } });
test('Motorton: in jedem Bild kleine Stücke, bei seltenem Aufruf voller Vorrat, nie eine Lücke', () => {
  const S = K.Sound, c = new K.Car([], { v: 'golf2', Tc: 80 }); c.key = 2; for (let i = 0; i < 40; i++) c.step(0.05); c.key = 1; for (let i = 0; i < 20; i++) c.step(0.05); assert.ok(c.running);
  const lauf = (dt) => { let n = 0, max = 0, luecke = 0, ende = 0; const q = { connect() {}, start(t) { if (ende && t > ende + 1e-6 && t < S.ctx.currentTime) luecke++; ende = t + 0.02; }, stop() {} }; S.car = null; S.zuletzt = undefined; S.ctx = { state: 'running', currentTime: 1, sampleRate: 48000, createBuffer: (a, l) => { n++; return { copyToChannel() {}, l }; }, createBufferSource: () => ({ ...q }) }; S.gain = {}; for (let i = 0; i < 60; i++) { n = 0; S.feed(c, 'm'); if (i > 14) max = Math.max(max, n); if (i > 2) assert.ok(S.next > S.ctx.currentTime + dt, `Vorrat zu klein bei ${dt}`); S.ctx.currentTime += dt; } return [max, luecke]; };
  assert.deepStrictEqual(lauf(1 / 60), [1, 0]); assert.ok(lauf(1 / 30)[0] <= 3); for (const dt of [0.1, 0.134]) { const [m, l] = lauf(dt); assert.ok(m <= 8 && l === 0, `${dt}: ${m} ${l}`); } S.ctx = null; S.syn = null;
});
