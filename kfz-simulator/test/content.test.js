const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
globalThis.window = globalThis; globalThis.document = globalThis.document || {}; const D = path.join(__dirname, '..', 'js');
for (const f of ['circuit', 'vehicles', 'f/liste', 'flotte', 'car', 'faults', 'ui', 'lessons', 'lessons2', 'quiz2', 'films', 'films2', 'photos', 'gemini']) require(path.join(D, f + '.js'));
const K = globalThis.KFZ, both = (x) => typeof x === 'function' ? Object.values(K.VEHICLES).every((v) => { try { return both(x(v)); } catch { return false; } }) : x && x.de && x.ru && x.en;

test('Jedes Thema hat Film, Artikel und Fragen', () => {
  for (const l of K.LESSONS) { assert.ok(l.film && K.FILMS[l.film], l.id + ' ohne Film'); assert.ok(l.s.length >= 2 && l.s.every(([a, b]) => both(a) && both(b)), l.id); assert.ok(K.QUIZ.some((q) => q.l === l.id), l.id + ' ohne Frage'); }
});
test('Fragen: gültige Lösung, keine doppelten Antworten, Begründung in allen drei Sprachen', () => {
  for (const q of K.QUIZ) { for (const l of ['de', 'ru', 'en']) { assert.ok(q.a >= 0 && q.a < q.o[l].length && q.o[l].length === q.o.de.length, q.q[l]); assert.equal(new Set(q.o[l]).size, q.o[l].length, q.q[l]); } assert.ok(!/[äöüßÄÖÜ]|\b(der|die|und|mit|nicht)\b/.test(q.o.ru.join(' ').replace(/Zulassungsbescheinigung/g, '')), 'deutsche Antwort: ' + q.o.ru); assert.ok(both(q.q) && both(q.w), q.q.de); assert.ok(['wa', 'bw', 'pa'].includes(q.g) ? q.l === undefined : K.LESSONS.some((l) => l.id === q.l), q.l); }
  assert.equal(new Set(K.QUIZ.map((q) => q.q.de)).size, K.QUIZ.length);
});
test('Filme: Abschnitte aufsteigend, je Abschnitt ein vertonter Satz in allen drei Sprachen', () => {
  const T = JSON.parse(fs.readFileSync(path.join(D, '..', 'voice', 'texte.json')));
  for (const [id, F] of Object.entries(K.FILMS)) {
    F.cues.forEach((c, i) => { assert.ok(both(c[1]), id); assert.ok(i ? c[0] > F.cues[i - 1][0] : c[0] === 0, id); }); assert.ok(F.dur > F.cues.at(-1)[0] + 4, id);
    for (const l of ['de', 'ru', 'en']) { const s = fs.readFileSync(path.join(D, 'voice', `${id}.${l}.js`), 'utf8'), V = JSON.parse(s.slice(s.indexOf('= ') + 2).trim().replace(/;$/, '')); assert.equal(V.length, F.cues.length, id + l); assert.equal(T[id][l].length, F.cues.length); assert.ok(V.every((b) => b.length > 20000), id + l); }
  }
});
test('Jede Ursache verweist auf ein vorhandenes Thema und eine ausführbare Reparatur', () => {
  for (const [k, f] of Object.entries(K.FAULTS)) { assert.ok(K.LESSONS.some((l) => l.id === f.lesson), k); assert.ok(both(f.n) && both(f.why), k); if (!f.hv) assert.ok(f.ev.length, k); }
  for (const j of K.JOBS) { assert.ok(both(j.n) && both(j.txt), j.id); assert.equal(j.h.length, 3, j.id); assert.ok(j.faults.every((f) => K.FAULTS[f]), j.id); }
});
test('Alle eingebundenen Bilder und Skripte sind vorhanden', () => {
  const R = path.join(D, '..'), html = fs.readFileSync(path.join(R, 'index.html'), 'utf8'); for (const m of html.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)) assert.ok(fs.existsSync(path.join(R, m[1])), m[1]);
  for (const p of Object.values(K.PHOTO)) assert.ok(fs.existsSync(path.join(R, 'img', p.f)) && p.by && p.lic && p.url, p.f);
  for (const v of Object.values(K.VEHICLES)) for (const f of ['m_' + (v.bild?.m || v.id), 'u_' + (v.bild?.u || v.id), 'x_' + v.id, 'i_' + +v.era]) assert.ok(fs.existsSync(path.join(R, 'img', f + '.webp')), f);
});
