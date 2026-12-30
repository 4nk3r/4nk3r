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
