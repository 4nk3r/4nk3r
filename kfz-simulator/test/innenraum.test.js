const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), fs = require('node:fs');
/* Innenräume: ohne Bildschirm mit einer Zeichenfläche, die nichts zeichnet */
const G = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'canvas' ? { width: 256, height: 128 } : /ImageData$/.test(k) && k !== 'putImageData' ? (a, b, c, d) => { const w = c ?? a, h = d ?? b; return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; } : k === 'measureText' ? () => ({ width: 10 }) : () => ({ addColorStop() {} }), set: (o, k, v) => { o[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 1, height: 1, getContext: () => G }) };
globalThis.KFZ = globalThis.KFZ || {}; const J = path.join(__dirname, '../js'); for (const f of ['circuit', 'vehicles', 'f/liste', 'modelle', 'flotte']) require(`${J}/${f}.js`);
const K = globalThis.KFZ, NICHT = new Set(['muell', 'post', 'bus', 'ev']); /* nur im Verkehr */
const daten = (id) => { const t = fs.readFileSync(`${J}/f/${id}.js`, 'utf8'), i = t.indexOf(`.${id} = `); return JSON.parse(t.slice(i + id.length + 4).trim().replace(/;$/, '')); };
test('Jedes fahrbare Modell hat Fahrerplatz, Lenkrad und laufende Anzeigen', async () => {
  const I = await import(`${J}/innenraum.js`), ids = [...new Set([...Object.keys(K.FREMDE), ...Object.keys(K.MODELLE)])].filter((id) => !NICHT.has(id)); let n = 0;
  for (const id of ids) {
    const r = I.raum(id, K.VEHICLES[id] || { nk: 6500, vmax: 180 }) || I.feld(id, K.VEHICLES[id] || { nk: 6500, vmax: 180 }), eigen = K.FREMDE[id] ? daten(id).cab : fs.readFileSync(`${J}/m/${id}.js`, 'utf8').includes('"cab"'); if (!r && eigen && !K.FREMDE[id]) continue;
    assert.ok(r, `${id}: weder erzeugter Innenraum noch Anzeigen`); assert.ok(r.L || eigen, `${id}: kein drehbares Lenkrad`); r.takt({ v: 50, n: 2000, L: { l: true } }); n++;
    const b = K.FREMDE[id] || K.MODELLE[id]; r.g.updateMatrixWorld(true); r.g.traverse((m) => { if (!m.isMesh) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i += 7) assert.ok(Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i)), `${id}: ungültiger Punkt`); m.geometry.computeBoundingBox(); const q = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld); assert.ok(Math.max(-q.min.x, q.max.x) < b.B / 2 + 0.02 && q.max.y < b.H + 0.02 && q.min.y > 0.05, `${id}: ragt aus dem Wagen ${JSON.stringify(q)}`); });
  }
  assert.ok(n > 40, `nur ${n} Fahrzeuge geprüft`);
});
