/* Jedes Fahrzeugmodell trägt vorn und hinten ein deutsches Kennzeichen vor dem Blech (render/kennzeichen.py, render/umbau.py) */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), D = path.join(__dirname, '..', 'js', 'f');
const roh = (s) => Buffer.from(s, 'base64'), IDS = fs.readdirSync(D).filter((f) => f.endsWith('.js') && !/^(v_|liste)/.test(f)).map((f) => f.slice(0, -3));
/* Kennzeichen steckt dort in der Bildtafel des Modells (schild in render/fremd.py) */ const BILD = new Set(['a4', 'golf4', 'e36']);
test('Kennzeichen vorn und hinten, höchstens 520 mm breit', () => {
  globalThis.KFZ = {}; assert.ok(IDS.length > 45); for (const id of IDS) {
    (0, eval)(fs.readFileSync(path.join(D, id + '.js'), 'utf8')); const d = globalThis.KFZ.FREMD[id]; delete globalThis.KFZ.FREMD[id]; if (BILD.has(id)) continue; let vorn = 0, hinten = 0;
    for (const t of d.p) { if (!d.s[t.s].kz) continue; const b = roh(t.p), p = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); for (let i = 0; i < p.length; i += 12) { const X = [0, 3, 6, 9].map((k) => p[i + k] / 32767 * d.k), Z = p[i + 2]; assert.ok(Math.max(...X) - Math.min(...X) < 0.53, id); if (Z < 0) vorn++; else hinten++; } }
    assert.ok(vorn >= 1 && hinten >= 1, `${id}: vorn ${vorn}, hinten ${hinten}`);
  }
});

test('Eigene Schilder: Aufbau nach FZV, kaum doppelte, gesperrte Paare fehlen, bleibt gleich', () => {
  globalThis.KFZ = {}; for (const f of ['vehicles', 'f/liste', 'flotte', 'kennz']) { const q = path.join(__dirname, '..', 'js', f + '.js'); delete require.cache[q]; (0, eval)(fs.readFileSync(q, 'utf8')); } const K = globalThis.KFZ, S = new Set(); for (let i = 0; i < 3000; i++) { const q = K.kennz('t' + i, K.VEHICLES.golf2), x = K.kennzText(q); assert.match(x, /^[A-Z]{1,3} [A-Z]{1,2} [1-9][0-9]{0,3}[HE]?$/); assert.ok(x.replace(/ /g, '').length <= 8, x); assert.ok(!/ (HJ|KZ|NS|SA|SS) /.test(x), x); S.add(x); } assert.ok(S.size > 2900);
  assert.deepStrictEqual(K.kennz('a', null), K.kennz('a', null)); assert.match(K.kennzText(K.kennz('a', null, { art: 'rot' })), /^MBR-06\d{3}$/); assert.match(K.kennzText(K.kennz('a', null, { art: 'kurz' })), /^MBR-0[34]\d{3}$/); const s = { day: 5, q: [] }, c = { id: 3, veh: 'golf2' }; assert.strictEqual(K.kennzEigen(c, s).art, 'ohne'); assert.strictEqual(K.kennzEigen({ ...c, kk: 6 }, s).art, 'kurz'); assert.strictEqual(K.kennzEigen({ ...c, zul: 1 }, s).ort, 'MBR'); for (const id of IDS) assert.strictEqual(K.KZO[id]?.length, 10, id);
});
