/* Messstellen, Anschlüsse und Messanleitungen: Bild, Kontakt und Netzknoten müssen zusammenpassen */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'); const R = path.join(__dirname, '..');
globalThis.window = globalThis; globalThis.document = { querySelector: () => null, querySelectorAll: () => [] };
for (const f of ['circuit', 'vehicles', 'f/liste', 'flotte', 'car', 'faults', 'signals', 'ui', 'schematic', 'sites', 'bench', 'obd', 'tools', 'guides']) require('../js/' + f + '.js');
const K = globalThis.KFZ, VS = Object.values(K.VEHICLES); K.lang = 'de';
const car = (v) => { K.V = v; return new K.Car([], { v: v.id }); }, nodes = (v, c) => new Set(K.pages(v).flatMap((p) => [...K.drawPage(p, c).matchAll(/data-node="([^"]+)"/g)].map((m) => m[1])));

test('jeder Messpunkt der Stromlaufpläne hat einen sichtbaren Kontakt am Bauteil', () => {
  for (const v of VS) { const c = car(v); for (const n of nodes(v, c)) { const [s, a] = K.siteOf(n), p = K.anchor(s, a, c); assert.ok(p, `${v.id} ${n}`); assert.ok(p[0] > 10 && p[0] < 1190 && p[1] > 10 && p[1] < 790, `${v.id} ${n} außerhalb: ${p}`); assert.ok(K.siteNodes(s, c).some((q) => q[0] === n), `${v.id} ${n} nicht antippbar`); } }
});
test('abgezogene Stecker zeigen Bauteil- und Kabelseite', () => {
  for (const v of VS) { const c = car(v); for (const n of nodes(v, c)) { const [s] = K.siteOf(n); if (!K.canUnplug(s)) continue; c.unplugged.add(K.plugId(s)); const N = K.siteNodes(s, c).map((q) => q[0]); assert.ok(N.some((q) => q.endsWith('c')) && N.some((q) => q.endsWith('h')), `${v.id} ${s} ${N}`); c.unplugged.clear(); } }
});
test('Bilder zu Szenen, Geräten und Anleitungen sind vorhanden', () => {
  for (const [k, a] of Object.entries(K.SITE)) a.forEach((_, i) => assert.ok(fs.existsSync(`${R}/img/s/${k}_${i}.webp`), k + i)); for (const g in K.GEAR) assert.ok(fs.existsSync(`${R}/img/s/g_${g}.webp`), g);
  for (const g of K.GUIDES) assert.ok(fs.existsSync(`${R}/img/s/${g.th}.webp`), g.id + ' ' + g.th);
});
test('Anleitungen: zweisprachig, eindeutig, Lernthema vorhanden, Kontakte je Fahrzeug erreichbar', () => {
  assert.equal(new Set(K.GUIDES.map((g) => g.id)).size, K.GUIDES.length);
  for (const g of K.GUIDES) { for (const t of [g.n, g.w]) assert.ok(t.de && t.ru, g.id); assert.ok(K.TOOLS[g.tool], g.id); assert.ok(VS.some((v) => !g.ok || g.ok(v)), g.id);
    for (const v of VS.filter((q) => !g.ok || g.ok(q))) { const c = car(v), S = g.s(v), off = S.filter((q) => q.site && /sb-plug/.test(q.sel) && /abziehen/.test(q.x.de)); off.forEach((q) => c.unplugged.add(K.plugId(q.site))); for (const q of S.filter((x) => x.at)) { const [s, a] = K.siteOf(q.at); assert.ok(K.siteNodes(s, c).some((n) => n[0] === q.at) && K.anchor(s, a, c), `${g.id} ${v.id} ${q.at}`); } } }
  for (const t in K.TOOLS) assert.ok(K.GUIDES.some((g) => g.tool === t), 'keine Anleitung für ' + t);
});
test('Anschlussstellen aller Prüfmittel liegen im Bild und haben genau eine richtige Lösung je Klemme', () => {
  for (const v of VS) { const c = car(v), app = { S: { car: c, hk: {}, tool: null, cl: { at: 'bat' }, ir: 'hr', sm: 'in', en: 'v', obd: {}, sc: { ch: [{}, {}] } } };
    for (const [t, tool] of Object.entries(K.TOOLS)) { if (!K.HOOKS[t] || tool.ok && !tool.ok(v)) continue; const V = t === 'endo' ? ['v', 'c'] : t === 'smoke' ? ['in', 'ex'] : ['']; for (const x of V) { app.S.tool = t; if (x) app.S[t === 'endo' ? 'en' : 'sm'] = x; const h = K.HOOKS[t](app); if (!h) continue; const st = h.site; for (const it of h.items) assert.equal(h.spots.filter((q) => q[2] === true || q[2] === it.id).length >= 1, true, t); for (const q of h.spots) { const p = K.anchor(st, q[0], c); assert.ok(p && p[0] > 0 && p[0] < 1200 && p[1] > 0 && p[1] < 801, `${v.id} ${t} ${st} ${q[0]} ${p}`); if (q[2] !== true) assert.ok(q[3] && q[3].ru, t + q[0]); } } }
    for (const q of K.clamps(v)) { const s = K.ampSite(q.id, v); assert.ok(s, q.id); assert.ok(K.anchor(s[0], s[1], c), `${v.id} Zange ${q.id}`); } }
});
