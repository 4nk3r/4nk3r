/* Kennzeichen im 3D-Bild: Schildgrund und Zeichen stehen in einer Bildtafel, jedes Zeichen ist ein Rechteck im selben Paket.
   So trägt jeder Wagen sein eigenes Schild, und alles zusammen ist ein Zeichenaufruf. Nur in der Nähe, weiter weg genügt das helle Feld am Modell. */
import * as THREE from './lib/three.module.min.js';
const K = globalThis.KFZ, ZEI = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-', B = 1024, H = 512, GW = 50, GH = 78, GS = 20;
/* Schildgründe in der Tafel: x, y, Breite, Höhe */ const GR = { n1: [0, 180, 520, 110], k1: [0, 294, 520, 110], n2: [530, 180, 255, 130], k2: [530, 316, 255, 130], o: [800, 180, 40, 40], p: [800, 230, 64, 110], x: [0, 410, 520, 100] };
function tafel() {
  const c = Object.assign(document.createElement('canvas'), { width: B, height: H }), g = c.getContext('2d'), f = (s, b = 700) => { g.font = `${b} ${s}px Barlow, sans-serif`; };
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; f(96); [...ZEI].forEach((z, i) => { const x = (i % GS) * GW + GW / 2, y = Math.floor(i / GS) * GH + GH - 6, w = g.measureText(z).width; g.save(); g.translate(x, y); g.scale(Math.min(1, 43 / w), 1); g.fillText(z, 0, 0); g.restore(); });
  const grund = (x, y, b, h, kurz, zwei) => { g.fillStyle = '#111'; g.fillRect(x, y, b, h); g.fillStyle = '#f5f5f0'; g.fillRect(x + 3, y + 3, b - 6, h - 6); const e = zwei ? 30 : 42; if (!kurz) { g.fillStyle = '#1238a0'; g.fillRect(x + 3, y + 3, e, (zwei ? h / 2 : h) - 6); g.fillStyle = '#ffd21c'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r = zwei ? 8 : 12; g.beginPath(); g.arc(x + 3 + e / 2 + Math.cos(a) * r, y + (zwei ? 20 : 34) + Math.sin(a) * r, zwei ? 1.5 : 2.2, 0, 7); g.fill(); } g.fillStyle = '#fff'; f(zwei ? 18 : 30); g.fillText('D', x + 3 + e / 2, y + (zwei ? 52 : 94)); } else { g.fillStyle = '#f2c300'; g.fillRect(x + b - 46, y + 3, 43, h - 6); g.fillStyle = '#111'; f(24); for (const [i, s] of ['05', '01', '27'].entries()) g.fillText(s, x + b - 24, y + h / 2 - 20 + i * 28); } };
  grund(...GR.n1, 0, 0); grund(...GR.k1, 1, 0); grund(...GR.n2, 0, 1); grund(...GR.k2, 1, 1); { const [x, y, b, h] = GR.o; g.fillStyle = '#14171a'; g.fillRect(x, y, b, h); } { /* Plaketten: HU oben, Zulassung unten */ const [x, y] = GR.p; g.fillStyle = '#3f8f4a'; g.beginPath(); g.arc(x + 32, y + 28, 21, 0, 7); g.fill(); g.fillStyle = '#b9bcc0'; g.beginPath(); g.arc(x + 32, y + 80, 21, 0, 7); g.fill(); g.fillStyle = '#c9473f'; g.beginPath(); g.arc(x + 32, y + 80, 9, 0, 7); g.fill(); g.fillStyle = '#111'; f(15); g.fillText('27', x + 32, y + 33); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), EU = new THREE.Euler(), QU = new THREE.Quaternion(), P = new THREE.Vector3(), E1 = new THREE.Vector3(1, 1, 1), SW = new THREE.Color('#101214'), RO = new THREE.Color('#b0141c'), WE = new THREE.Color('#fff');
export class Schilder {
  constructor(szene, n = 900) {
    const g = new THREE.PlaneGeometry(1, 1); this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aZ', this.a); const m = new THREE.MeshStandardMaterial({ map: tafel(), transparent: true, depthWrite: false, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aZ;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = aZ.xy + uv * aZ.zw;'); }; m.customProgramCacheKey = () => 'schilder';
    this.m = new THREE.InstancedMesh(g, m, n); this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.m.setColorAt(0, WE); this.m.frustumCulled = false; this.m.renderOrder = -1; this.m.count = 0; this.n = n; this.L = new Map(); szene.add(this.m);
  }
  neu() { this.m.count = 0; }
  ein(x, y, b, h, r, farbe) { const i = this.m.count; if (i >= this.n) return; this.m.count++; M2.makeScale(b, h, 1).setPosition(x, y, 0).premultiply(M1); this.m.setMatrixAt(i, M2); this.m.setColorAt(i, farbe); this.a.setXYZW(i, r[0] / B, 1 - (r[1] + r[3]) / H, r[2] / B, r[3] / H); }
  /** Beide Schilder eines Wagens: id Modell, q aus K.kennz, W Weltmatrix der Karosserie. nurGrund: ohne Zeichen */
  zeige(id, q, W) {
    const o = K.KZO[id]; if (!o || !q) return; for (let k = 0; k < 2; k++) {
      const [x, y, art, z, n] = o.slice(k * 5, k * 5 + 5), v = k ? 1 : -1, zw = art === 2, b = zw ? 0.255 : 0.52, h = zw ? 0.13 : 0.11; EU.set(k ? Math.atan(n) : -Math.atan(n), k ? 0 : Math.PI, 0, 'YXZ'); M1.compose(P.set(x, y, z + v * 0.011), QU.setFromEuler(EU), E1).premultiply(W);
      if (q.art === 'ohne') { this.ein(0, 0, b, h, [GR.o[0] + 4, GR.o[1] + 4, 32, 32], WE); continue; } const kz = q.art === 'kurz'; this.ein(0, 0, b + 0.002, h + 0.002, GR[(kz ? 'k' : 'n') + art], WE); const F = q.art === 'rot' ? RO : SW; let l = this.L.get(q); if (!l) this.L.set(q, (l = satz(q, zw))); if (l.zw !== zw) l = satz(q, zw); for (const [zx, zy, zb, zh, r, f] of l) this.ein(zx, zy, zb, zh, r, f ? WE : F);
    }
  }
  fertig() { const m = this.m; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = this.a.needsUpdate = true; if (this.L.size > 400) this.L.clear(); }
}
const feld = (z) => { const i = ZEI.indexOf(z); return [(i % GS) * GW + 2, Math.floor(i / GS) * GH + 1, GW - 4, GH - 1]; };
/** Zeichen setzen wie auf dem echten Schild: Ort, Plaketten, Erkennungsnummer */
function satz(q, zw) {
  const L = [], n = q.art === 'n', rest = q.rest.replace('-', ''), zeile = (S, y, h, x0, x1) => { /* S: Zeichen, ' ' schmale Lücke, '#' Plaketten */ const w = { ' ': 0.35, '#': 1.05 }, N = [...S].reduce((a, c) => a + (w[c] ?? 1), 0), p = Math.min((x1 - x0) / N, h * 0.72); let x = (x0 + x1) / 2 - p * N / 2; for (const c of S) { const b = p * (w[c] ?? 1); if (c === '#') L.push([x + b / 2, y, b * 0.9, h * 1.28, GR.p, 1]); else if (c !== ' ') L.push([x + b / 2, y, b * 0.94, h, feld(c), 0]); x += b; } };
  if (!zw) zeile(n ? `${q.ort}#${rest}` : `${q.ort}-${rest}`, 0, 0.075, q.art === 'kurz' ? -0.25 : -0.205, q.art === 'kurz' ? 0.205 : 0.25); else { zeile(n ? `${q.ort}#` : q.ort + '-', 0.031, 0.05, n ? -0.085 : -0.118, q.art === 'kurz' ? 0.07 : 0.118); zeile(rest, -0.031, 0.05, -0.12, q.art === 'kurz' ? 0.075 : 0.12); } L.zw = zw; return L;
}
