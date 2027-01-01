/* Gebautes Stadtbild in die geschwungene Landschaft legen (stadt_form.js): feste Netze einmal nach dem Bau, Bewegliches über Rahmen.
   Lange Kanten werden vorher geteilt, sonst schnitten sie die Kurven ab. Flächen ohne Biegung bleiben, wie sie sind. */
import * as THREE from './lib/three.module.min.js';
const F = globalThis.KFZ.Form, M = new THREE.Matrix4(), V = new THREE.Vector3(), E = new Float64Array(16);
/** Hier ist die Welt gleich dem Plan */ const eben = (x0, x1, z0, z1) => z1 < -292 && x1 < 2600 || x0 < -2000 && x1 < -700;
/** Ecken eines Netzes, jede nur einmal: st Werte je Ecke (Lage im Plan, Normale, übrige Angaben) */
class Ecken {
  constructor(st, n) { this.st = st; this.n = 0; this.v = new Float64Array(st * Math.max(64, n)); this.t = new Int32Array(1024).fill(-1); }
  schluessel(a, o) { let h = 2166136261; const st = this.st; for (let i = 0; i < st; i++) h = Math.imul(h ^ Math.round(a[o + i] * 256), 16777619); return h ^ (h >>> 15); }
  /** Werte stehen ab o in a. Liefert die Nummer */
  ein(a, o) {
    const st = this.st, m = this.t.length - 1; let k = this.schluessel(a, o) & m; for (;;) { const e = this.t[k]; if (e < 0) break; const p = e * st; let i = 0; while (i < st && Math.abs(this.v[p + i] - a[o + i]) < 1e-4) i++; if (i === st) return e; k = (k + 1) & m; }
    if ((this.n + 1) * st > this.v.length) { const v = new Float64Array(this.v.length * 2); v.set(this.v); this.v = v; } const e = this.n++; for (let i = 0; i < st; i++) this.v[e * st + i] = a[o + i]; this.t[k] = e;
    if (this.n * 2 > this.t.length) { const t = new Int32Array(this.t.length * 2).fill(-1), q = t.length - 1; for (let e2 = 0; e2 < this.n; e2++) { let z = this.schluessel(this.v, e2 * st) & q; while (t[z] >= 0) z = (z + 1) & q; t[z] = e2; } this.t = t; } return e;
  }
}
/** Netz eines Objekts in die Welt bringen. o.matrixWorld muss stimmen */
function netz(o) {
  const g = o.geometry, p0 = g.attributes.position; if (!p0) return 0; o.updateWorldMatrix(true, false); const W = o.matrixWorld, N0 = g.attributes.normal, nm = new THREE.Matrix3().getNormalMatrix(W), ii = g.index?.array, zahl = ii ? ii.length : p0.count, punkte = o.isPoints || o.isLine, licht = o.material.userData?.licht;
  const at = Object.entries(g.attributes).filter(([k]) => k !== 'position' && k !== 'normal'), off = []; let st = 6; for (const [, a] of at) { off.push(st); st += a.itemSize; }
  const X = new Float64Array(p0.count * st); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < p0.count; i++) { const k = i * st; V.fromBufferAttribute(p0, i).applyMatrix4(W); X[k] = V.x; X[k + 1] = V.y; X[k + 2] = V.z; x0 = Math.min(x0, V.x); x1 = Math.max(x1, V.x); z0 = Math.min(z0, V.z); z1 = Math.max(z1, V.z); if (N0) { V.fromBufferAttribute(N0, i).applyMatrix3(nm).normalize(); X[k + 3] = V.x; X[k + 4] = V.y; X[k + 5] = V.z; } else X[k + 4] = 1; at.forEach(([, a], q) => { for (let c = 0; c < a.itemSize; c++) X[k + off[q] + c] = a.getComponent(i, c); }); }
  if (eben(x0, x1, z0, z1)) return 0;
  /* wie fein? Häuser und Möbel bleiben fast ganz, am Boden zählt die Krümmung: Randlinien 9 m, die Asphaltplatte darunter nur, wo es bergauf geht. Weit draußen gar nicht */
  const wi = o.userData.wiese, pl = o.userData.platte, C = globalThis.KFZ.CITY, max = (x, z) => { if (x < -900 || x > 3500 || z > 760 || z < -700 || z < -296 && x < 2600) return 9e4; const berg = x > 452 && z > -226; if (!licht) return berg ? 420 : 620; if (wi && (x > 1236 && !C.blocks_(x, z) || x < -437 || z > 297)) return z < -130 || z > 430 ? 1200 : berg ? 225 : 900; if (pl) return berg ? 100 : 9e4; return berg ? 70 : 90; };
  const E0 = new Ecken(st, p0.count), I = []; const nr = new Int32Array(p0.count).fill(-1), ecke = (i) => (nr[i] < 0 ? (nr[i] = E0.ein(X, i * st)) : nr[i]), m = new Float64Array(st), mitte = (a, b) => { const v = E0.v; for (let i = 0; i < st; i++) m[i] = (v[a * st + i] + v[b * st + i]) / 2; return E0.ein(m, 0); }, lang = (a, b) => { const v = E0.v, x = v[a * st] - v[b * st], z = v[a * st + 2] - v[b * st + 2]; return x * x + z * z; }, mx = (a) => max(E0.v[a * st], E0.v[a * st + 2]);
  if (punkte) for (let i = 0; i < zahl; i++) I.push(ecke(ii ? ii[i] : i)); else { const S = []; for (let i = 0; i < zahl; i += 3) { S.push(ecke(ii ? ii[i] : i), ecke(ii ? ii[i + 1] : i + 1), ecke(ii ? ii[i + 2] : i + 2)); while (S.length) { const c = S.pop(), b = S.pop(), a = S.pop(), u = lang(a, b), v = lang(b, c), w = lang(c, a), [d, e, f, l] = u >= v && u >= w ? [a, b, c, u] : v >= w ? [b, c, a, v] : [c, a, b, w]; if (l > 64 && l > Math.min(mx(d), mx(e)) * 1.000001) { const q = mitte(d, e); S.push(d, q, f, q, e, f); } else I.push(a, b, c); } } }
  const n = E0.n, v = E0.v, P = new Float32Array(n * 3), N = new Float32Array(n * 3), J = [1, 0, 0, 1], H = [0, 0]; for (let i = 0; i < n; i++) {
    const k = i * st, x = v[k], z = v[k + 2], q = F.welt(x, z); P[i * 3] = q[0]; P[i * 3 + 1] = v[k + 1] + F.hoehe(x, z); P[i * 3 + 2] = q[1]; if (!N0) continue;
    /* Normalen wie Lote: Drehung mit Scherung */ const nx = v[k + 3], ny = v[k + 4], nz = v[k + 5]; F.jacF(x, z, J); const d = J[0] * J[3] - J[1] * J[2] || 1; let a = (nx * J[3] - nz * J[2]) / d, c = (nz * J[0] - nx * J[1]) / d; if (ny > 0.3) { const s = F.hangF(x, z, H); a -= s[0] * ny; c -= s[1] * ny; } const l = Math.hypot(a, ny, c) || 1; N[i * 3] = a / l; N[i * 3 + 1] = ny / l; N[i * 3 + 2] = c / l;
  }
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(P, 3)); if (N0) h.setAttribute('normal', new THREE.BufferAttribute(N, 3)); at.forEach(([k, a], j) => { const A = new a.array.constructor(n * a.itemSize); for (let i = 0; i < n; i++) for (let c = 0; c < a.itemSize; c++) A[i * a.itemSize + c] = a.normalized ? Math.round(v[i * st + off[j] + c] * (a.array.BYTES_PER_ELEMENT === 1 ? 255 : 65535)) : v[i * st + off[j] + c]; h.setAttribute(k, new THREE.BufferAttribute(A, a.itemSize, a.normalized)); });
  if (licht) { const A = new Float32Array(n * 2); for (let i = 0; i < n; i++) { A[i * 2] = v[i * st]; A[i * 2 + 1] = v[i * st + 2]; } h.setAttribute('aPl', new THREE.BufferAttribute(A, 2)); } h.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1));
  g.dispose(); o.geometry = h; /* die Lage steckt jetzt im Netz */ o.removeFromParent(); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix(); return n;
}
/** Große Netze in Felder von 360 m teilen. Die Ecken bleiben gemeinsam, jedes Feld hat nur seine eigene Dreiecksliste und fällt außer Sicht weg */
export const felder = []; const FM = 360;
function zerlegen(o) {
  const g = o.geometry, I = g.index.array, P = g.attributes.position.array; if (I.length < 9000) return; const T = new Map(); for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, k = `${Math.floor((P[a] + P[b] + P[c]) / 3 / FM)},${Math.floor((P[a + 2] + P[b + 2] + P[c + 2]) / 3 / FM)}`; let q = T.get(k); if (!q) T.set(k, (q = [])); q.push(I[i], I[i + 1], I[i + 2]); } if (T.size < 2) return;
  let erst = 1; for (const L of T.values()) { const h = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) h.setAttribute(k, a); h.setIndex(new THREE.BufferAttribute(new (I.constructor)(L), 1)); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (const i of L) { const k = i * 3; x0 = Math.min(x0, P[k]); x1 = Math.max(x1, P[k]); y0 = Math.min(y0, P[k + 1]); y1 = Math.max(y1, P[k + 1]); z0 = Math.min(z0, P[k + 2]); z1 = Math.max(z1, P[k + 2]); } h.boundingSphere = new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2);
    if (erst) { o.geometry = h; erst = 0; felder.push([null, x0, z0, x1, z1]); continue; } const m = new THREE.Mesh(h, o.material); m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.renderOrder = o.renderOrder; m.frustumCulled = true; m.matrixAutoUpdate = false; o.add(m); felder.push([m, x0, z0, x1, z1]); } o.frustumCulled = true;
}
/** Felder jenseits der Sichtweite abschalten. x, z in der Welt */
export function sichtbar(x, z, weit) { for (const [m, x0, z0, x1, z1] of felder) if (m) { const dx = Math.max(0, x0 - x, x - x1), dz = Math.max(0, z0 - z, z - z1); m.visible = dx * dx + dz * dz < weit * weit; } }
/** Pakete: jedes Stück starr an seinen Platz */
function paket(o) { const A = o.instanceMatrix.array; for (let i = 0; i < o.count; i++) { const k = i * 16; if (eben(A[k + 12], A[k + 12], A[k + 14], A[k + 14])) continue; rahmenM(A[k + 12], A[k + 14]); M2.fromArray(A, k).premultiply(M); M2.toArray(A, k); } o.instanceMatrix.needsUpdate = true; o.boundingSphere = null; }
const M2 = new THREE.Matrix4();
/** Starrer Rahmen als Matrix4 (wird wiederverwendet) */
export function rahmenM(x, z, h, o = M) { F.rahmen(x, z, h, E); o.elements.splice?.(0, 16, ...E); return o; }
/** Alles Feste der Szene biegen. nicht: Menge beweglicher Objekte */
export async function biegen(S, nicht, atem) {
  const L = []; S.updateMatrixWorld(true); const geh = (o) => { if (nicht.has(o)) return; if (o.userData.starr) { L.push(o); return; } if (o.isInstancedMesh ? o.count > 0 : (o.isMesh || o.isPoints || o.isLine)) L.push(o); for (const c of o.children) geh(c); }; geh(S); let n = 0;
  for (const o of L) { if (o.userData.starr) { const p = o.position; if (eben(p.x, p.x, p.z, p.z)) continue; rahmenM(p.x, p.z); o.updateMatrix(); M2.multiplyMatrices(M, o.matrix); M2.decompose(o.position, o.quaternion, o.scale); continue; } if (o.isInstancedMesh) paket(o); else { const k = netz(o); if (k) { if (o.isMesh) zerlegen(o); S.add(o); } n += k; if (k > 6000 && atem) await atem(); } } return n;
}
