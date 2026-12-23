const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
globalThis.KFZ = globalThis.KFZ || {}; const J = path.join(__dirname, '../js/');
for (const f of ['circuit', 'vehicles', 'car', 'faults', 'sounds', 'sfx_quellen', 'sfx_daten', 'sound', 'sfx']) require(J + f + '.js');
const K = globalThis.KFZ, D = K.SFXDATA, src = fs.readdirSync(J).filter((f) => f.endsWith('.js') && !/^(sfx_|sounds)/.test(f)).map((f) => [f, fs.readFileSync(J + f, 'utf8')]);
test('Jedes Geräusch: Aufnahme, Lautstärke und Quelle mit freier Lizenz', () => {
  assert.deepStrictEqual(Object.keys(D).sort(), Object.keys(K.Sfx.VOL).sort()); const used = new Set(K.SFXQ.flatMap((q) => q.use.split(', ')));
  for (const n in D) { assert.ok(used.has(n), n + ' ohne Quelle'); const b = Buffer.from(D[n], 'base64'); assert.ok(b.length > 500 && (b[0] === 0xff || b.toString('latin1', 0, 3) === 'ID3'), n); }
  for (const q of K.SFXQ) { assert.match(q.lic, /^CC(0 1| BY 3)\.0$/); assert.ok(q.t && q.by && q.u.startsWith('https://freesound.org/s/')); }
});
test('Alle aufgerufenen Geräusche sind vorhanden, alle Dauergeräusche haben eine Schleife', () => {
  const N = new Set(); for (const [, s] of src) for (const m of s.matchAll(/(?:sfx|want|Sfx\.play|X\.play)\('([a-z_0-9]+)'/g)) N.add(m[1]); assert.ok(N.size > 25);
  for (const n of N) assert.ok(D[n], n + ' fehlt'); for (const [, s] of src) for (const m of s.matchAll(/want\('([a-z_0-9]+)'/g)) assert.ok(K.SFXLOOP[m[1]], m[1] + ' ohne Schleife');
  const S = src.find(([f]) => f === 'sfx.js')[1]; for (const m of S.matchAll(/\bq\('([a-z_0-9]+)'/g)) assert.ok(D[m[1]], m[1]);
});
test('Arbeitskarte: Schritte klingen nach der Tätigkeit', () => {
  const X = [...src.find(([f]) => f === 'repair.js')[1].matchAll(/\bs\('([^']+)'/g)].map((m) => m[1]); assert.ok(X.length > 100); const N = X.map((x) => K.sfxStep(x)); N.forEach((n, i) => assert.ok(!n || D[n], X[i])); assert.ok(N.filter(Boolean).length > X.length * 0.6);
  for (const [x, n] of [['Stecker aufstecken, bis er hörbar rastet.', 'stecker_an'], ['Zündung aus, Schlüssel abziehen.', 'schluessel'], ['Radschrauben lösen, Rad abnehmen, Nabe reinigen.', 'schlagschrauber5'], ['Kühlmittel auffangen.', 'gluckern'], ['Fehlerspeicher löschen und Funktion prüfen.', 'piep'], ['Kopfschrauben in vorgegebener Reihenfolge lösen, Teile vermessen.', 'ratsche4'], ['Motor abkühlen lassen.', '']]) assert.strictEqual(K.sfxStep(x), n);
});
