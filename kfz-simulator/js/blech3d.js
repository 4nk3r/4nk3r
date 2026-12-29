/* Karosserieschäden und Lackzustand auf den 3D-Modellen. Das Schadenfeld aus blech.js läuft hier im Shader: Punkte werden verschoben, die Neigung der Fläche je Bildpunkt gerechnet.
   Räder und Lenkrad bekommen Kopien ihrer Werkstoffe und bleiben unberührt. */
import * as THREE from './lib/three.module.min.js';
import { maske } from './fremd3d.js';
const K = globalThis.KFZ, X = K.BLECH, N = X.ZONEN.length, MD = 12;
const KOPF = `
uniform int uDn; uniform bool uAn; uniform vec4 uDa[${MD}]; uniform vec4 uDb[${MD}]; uniform int uDo[${MD}], uDk0[${MD}], uDk1[${MD}]; uniform vec4 uP1, uP2, uP3, uP4, uP5; uniform mat4 uB;
/* Innenraum: hinter Türen und Scheiben, wird nie lackiert */
bool bInnen(vec3 p){ float a = abs(p.x); return p.y > 0.32 && p.y < uP3.w - 0.07 && p.z > uP1.z + 0.22 && p.z < uP1.y - 0.5 && a < uP5.y * (p.y < uP3.z ? 0.8 : 0.58) && !(p.z > uP4.w && p.y > uP3.z - 0.12); }
/* Rest der Tiefe nach teilweisem Ausbeulen, je Bauteil 4 Bit */
float bRest(int i, int z){ int k = z < 8 ? uDk0[i] >> (z * 4) : uDk1[i] >> ((z - 8) * 4); return 1.0 - float(k & 15) / 16.0; }
float bTri(float x){ return abs(fract(x) - 0.5) * 2.0; }
float bFalten(vec3 p, float s){ return bTri(p.x * 1.9 + p.y * 2.3 + p.z * 0.8 + s) * bTri(p.y * 3.1 - p.z * 2.3 + p.x * 0.7 + s * 1.7) + 0.42 * bTri(p.z * 3.3 + p.x * 4.3 + p.y * 1.3 + s * 2.3) + 0.12 * bTri(p.y * 9.1 + p.z * 5.7 - p.x * 6.3 + s); }
float bTiefe(int i, vec3 p){ vec3 q = p - uDa[i].xyz; float r = uDa[i].w; vec4 b = uDb[i]; float s = q.x * b.x + q.z * b.y, px = q.x - b.x * s, pz = q.z - b.y * s, r2 = (px * px + q.y * q.y * 1.2 + pz * pz) / (r * r); if (r2 >= 1.0) return 0.0; float w = (1.0 - r2) * (1.0 - r2), h = 1.0 - clamp(s / (3.0 * b.z + 0.35), 0.0, 1.0); return b.z * w * h * (1.0 + min(1.0, 0.25 + b.z * 9.0) * 0.75 * (bFalten(p, b.w) - 0.62)); }
int bZone(vec3 p){ if (p.y > uP3.w && p.z > uP2.y) return 11; int s = p.x > 0.0 ? 1 : 0; float a = abs(p.x); if (p.z < uP1.x + uP2.z && p.y < uP3.x) return 1; if (p.z > uP1.y - uP2.w && p.y < uP3.y) return 13; if (p.z < uP2.y && a < uP4.y && p.y > uP3.x) return 2; if (p.z > uP4.w && a < uP4.z && p.y > uP5.x) return 12; if (p.y < uP4.x && p.z > uP1.z && p.z < max(uP2.x, uP1.z + 0.6)) return 14 + s; if (p.y > uP3.z + 0.08 && p.z < uP1.z) return 11; return p.z < uP1.z ? 3 + s : p.z < uP1.w ? 5 + s : p.z < uP2.x ? 7 + s : 9 + s; }
`;
const FRAG = `
varying vec3 vB; uniform vec4 uZf[${N}]; uniform vec4 uZg[${N}]; uniform vec4 uZs[${N}]; uniform vec4 uF; uniform vec4 uRef; uniform vec4 uLa[4];
float bR(vec3 p){ return fract(sin(dot(floor(p), vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float bN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(bR(i), bR(i + vec3(1,0,0)), f.x), mix(bR(i + vec3(0,1,0)), bR(i + vec3(1,1,0)), f.x), f.y), mix(mix(bR(i + vec3(0,0,1)), bR(i + vec3(1,0,1)), f.x), mix(bR(i + vec3(0,1,1)), bR(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;
/** ma: Ausdruck für den Lackanteil eines Bildpunkts */
function flicken(m, U, ma) {
  const alt = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m), k0 = key ? key() : ''; m.onBeforeCompile = (s, r) => { alt?.call(m, s, r); Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + KOPF + 'varying vec3 vB; uniform mat4 uBi;').replace('#include <begin_vertex>', `#include <begin_vertex>
 vB = (uBi * modelMatrix * vec4(position, 1.0)).xyz; if (uDn > 0) { int z = bZone(vB); vec3 v = vec3(0.0); for (int i = 0; i < uDn; i++) { if (((uDo[i] >> z) & 1) == 1) continue; float f = bTiefe(i, vB) * bRest(i, z); v += vec3(uDb[i].x, 0.0, uDb[i].y) * f; v.y -= f * 0.12; } float l = length(v); if (l > 0.3) v *= 0.3 / l; transformed += v; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + KOPF + FRAG).replace('#include <alphamap_fragment>', `
 int bz = 0; float bM = 0.0, bF = 0.0, bMode = 0.0, bBr = 0.0, bRo = -1.0, bMe = -1.0, bCl = -1.0; vec4 zf = vec4(0.0), zg = vec4(0.0); if (uAn) { /* heiles Fahrzeug: nichts rechnen */ bz = bZone(vB); bM = bInnen(vB) ? 0.0 : ${ma}; zf = uZf[bz]; zg = uZg[bz]; bMode = zf.w; for (int i = 0; i < uDn; i++) if (((uDo[i] >> bz) & 1) == 0) bF += bTiefe(i, vB) * bRest(i, bz);
 if (bMode > 5.5 && bM > 0.5) discard; for (int i = 0; i < 4; i++) bBr = max(bBr, uLa[i].w * (1.0 - smoothstep(0.17, 0.24, distance(vB, uLa[i].xyz))));
 vec3 bC = diffuseColor.rgb;
 if (bM > 0.02) { if (bMode < 0.5) { if (uF.w > 0.5) bC = uF.rgb; }
  else if (bMode < 1.5 && uZs[bz].w > 0.0) { /* Lack fehlt nur in einem Fleck, ringsum bleibt die Farbe des Bauteils */ vec4 bS = uZs[bz]; vec3 dv = vB - bS.xyz; bool qz = bz == 1 || bz == 12 || bz == 13; dv *= vec3(qz || bz == 2 || bz == 11 ? 1.0 : 0.2, bz == 11 || bz == 2 && uP5.z < 0.5 ? 0.2 : 1.0, qz ? 0.2 : 1.0);
   float d = zg.w * (1.0 - smoothstep(0.45, 1.0, length(dv) / bS.w)), nn = bN(vB * 34.0) * 0.62 + bN(vB * 90.0) * 0.38, t = mix(0.86, 0.1, d), k = d > 0.004 ? smoothstep(t - 0.03, t + 0.03, nn) : 0.0; bC = zf.r >= 0.0 ? zf.rgb : uF.w > 0.5 ? uF.rgb : bC; bC = mix(bC, mix(vec3(0.34, 0.35, 0.36), vec3(0.55, 0.50, 0.36), smoothstep(0.7, 0.95, d) * smoothstep(0.42, 0.58, bN(vB * 4.0))), k); if (k > 0.5) { bRo = 0.5; bMe = 0.6; bCl = 0.0; } }
  else if (bMode < 1.5) { float n = smoothstep(0.42, 0.58, bN(vB * 4.0)); bC = mix(vec3(0.36, 0.37, 0.38), vec3(0.62, 0.55, 0.36), n); bRo = mix(0.42, 0.85, n); bMe = mix(0.85, 0.0, n); bCl = 0.0; }
  else if (bMode < 2.5) { bC = zf.rgb; bRo = 0.82; bMe = 0.0; bCl = 0.0; } else if (bMode < 3.5) { bC = zf.rgb; bRo = 0.6; bMe = 0.15; bCl = 0.0; }
  else if (bMode < 4.5) { /* gute Arbeit sieht aus wie der Werkslack */ bC = zf.rgb; if (zg.x < 0.88) { bRo = mix(0.75, 0.45, zg.x); bMe = 0.2; bCl = zg.x; } } else { bC = vec3(0.035, 0.036, 0.038); bRo = 0.5; bMe = 0.0; bCl = 0.0; }
  if (bF > 0.004) { float k = smoothstep(0.004, 0.05, bF) * smoothstep(0.52, 0.72, bN(vec3(vB.x * 9.0, vB.y * 46.0, vB.z * 9.0)) * 0.7 + bN(vB * 17.0) * 0.45); vec3 u = mix(vec3(0.30, 0.31, 0.32), vec3(0.42, 0.41, 0.39), bN(vB * 60.0)); bC = mix(bC, u, k * 0.9); if (k > 0.3) { bRo = 0.7; bCl = 0.0; bMe = 0.3; } }
  diffuseColor.rgb = mix(diffuseColor.rgb, bC, bM); }
 diffuseColor.rgb *= 1.0 - 0.45 * smoothstep(0.01, 0.16, bF);
 if (bBr > 0.0 && bM < 0.5) { diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03) + 0.12 * step(0.82, bN(vB * 90.0)), bBr); } }
#include <alphamap_fragment>`).replace('#include <normal_fragment_begin>', `
 if (bM > 0.5) { if (bRo >= 0.0) roughnessFactor = bRo; if (bMe >= 0.0) metalnessFactor = bMe; }
#include <normal_fragment_begin>`).replace('#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>
 if (uAn) { mat3 bV = mat3(viewMatrix) * mat3(uB); if (bF > 0.0) { const float h = 0.01; for (int i = 0; i < uDn; i++) { if (((uDo[i] >> bz) & 1) == 1) continue; float f0 = bTiefe(i, vB); if (f0 <= 0.0) continue; vec3 g = bRest(i, bz) * bV * (vec3(bTiefe(i, vB + vec3(h, 0, 0)), bTiefe(i, vB + vec3(0, h, 0)), bTiefe(i, vB + vec3(0, 0, h))) - f0) / h, d = bV * vec3(uDb[i].x, 0.0, uDb[i].y); normal = normalize(normal - g * clamp(dot(d, normal), -1.0, 1.0)); }
#ifdef USE_CLEARCOAT
 clearcoatNormal = normal;
#endif
 }
 if (bM > 0.5 && bMode > 0.5 && zg.y + zg.z > 0.001) { vec3 q = vB * 210.0, w = vB * 13.0; vec3 e = vec3(bN(q) - bN(q + vec3(0.7, 0, 0)), bN(q + 9.0) - bN(q + vec3(9, 9.7, 9)), bN(q + 5.0) - bN(q + vec3(5, 5, 5.7))) * zg.y * 0.16 + vec3(bN(w) - 0.5, bN(w + 7.0) - 0.5, bN(w + 3.0) - 0.5) * zg.z * 0.09; normal = normalize(normal + bV * e);
#ifdef USE_CLEARCOAT
 clearcoatNormal = normal;
#endif
 } }`).replace('#include <lights_fragment_begin>', `
#ifdef USE_CLEARCOAT
 if (bM > 0.5 && bCl >= 0.0) material.clearcoat = bCl;
#endif
 totalEmissiveRadiance *= 1.0 - bBr;
#include <lights_fragment_begin>`); };
  m.customProgramCacheKey = () => 'blech' + k0 + ma; m.needsUpdate = true;
}
const lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, MODE = { blank: 1, grund: 2, basis: 3, lack: 4, ktl: 5 };
/** Alle Werkstoffe unter root für Schäden vorbereiten. o: { id, fremd (Baugruppe aus fremd3d) oder eigen (Lack aus auto3d), raeder: Netze ohne Schaden } */
export function blechen(root, o) {
  const p = X.profil(o.id), v4 = (n) => Array.from({ length: n }, () => new THREE.Vector4(0, 0, 0, 0)), q = K.FREMDE?.[o.id], U = { uAn: { value: false }, uDn: { value: 0 }, uDa: { value: v4(MD) }, uDb: { value: v4(MD) }, uDo: { value: new Array(MD).fill(0) }, uDk0: { value: new Array(MD).fill(0) }, uDk1: { value: new Array(MD).fill(0) }, uZs: { value: v4(N) }, uZf: { value: v4(N) }, uZg: { value: v4(N) }, uF: { value: new THREE.Vector4() }, uRef: { value: new THREE.Vector4(...lin(o.farbe || p.col || q?.col || '#ffffff'), 1) }, uLa: { value: p.L.map((l) => new THREE.Vector4(...l, 0)) }, uB: { value: new THREE.Matrix4() }, uBi: { value: new THREE.Matrix4() },
    uP1: { value: new THREE.Vector4(p.v, p.e, p.f, p.m) }, uP2: { value: new THREE.Vector4(p.r, p.hz, p.bv, p.bh) }, uP3: { value: new THREE.Vector4(p.by, p.ry, p.gy, p.dy) }, uP4: { value: new THREE.Vector4(p.sy, p.hx, p.kx, p.kz) }, uP5: { value: new THREE.Vector4(p.ky, p.B / 2, p.fl ? 1 : 0, 0) } };
  const M = new Set(), C = new Map(), kopie = (m) => { if (!C.has(m)) { const l = m.userData.lack; m.userData.lack = undefined; const c = m.clone(); m.userData.lack = l; if (l) { c.userData.lack = l; maske(c, m.userData.vor); } C.set(m, c); } return C.get(m); };
  for (const r of o.raeder || []) r.traverse((e) => { if (e.isMesh && o.fremd) e.material = kopie(e.material); });
  if (o.fremd) { const S = o.fremd.stoffe, D = o.fremd.def; S.forEach((m, i) => { if (D[i].g && !D[i].li) { flicken(m, U, '0.0'); return; } const ma = D[i].l === 1 ? '1.0' : D[i].l > 1 ? '(1.0 - tx.a)' : D[i].li || D[i].kz ? '0.0' : o.slots ? '0.0' : '(1.0 - smoothstep(0.17, 0.32, distance(sqrt(diffuseColor.rgb), sqrt(uRef.rgb))))'; flicken(m, U, ma); M.add(m); }); }
  else for (const m of o.eigen) { flicken(m, U, m.userData.tafel ? '(step(0.5, vM.z) * (1.0 - texture2D(map, vMapUv).a))' : 'step(0.5, vM.z)'); M.add(m); }
  const ctl = { U, p, /** Anbauteil ohne Lack: verformt sich mit der Karosserie (Kennzeichen, Scheiben) */ dazu(m) { flicken(m, U, '0.0'); return m; }, /** Zustand übernehmen */ setze(B) { if (B) X.flecken(B, o.id); const D = B?.D || []; U.uDn.value = Math.min(MD, D.length); D.slice(0, MD).forEach((d, i) => { U.uDa.value[i].set(d.x, d.y, d.z, d.r); U.uDb.value[i].set(d.dx, d.dz, d.t, d.s); U.uDo.value[i] = (d.o || []).reduce((a, z) => a | 1 << z, 0); let k0 = 0, k1 = 0; for (const [z, l] of Object.entries(d.k || {})) if (z < 8) k0 |= l << z * 4; else if (z < 16) k1 |= l << (z - 8) * 4; U.uDk0.value[i] = k0; U.uDk1.value[i] = k1; }); if (B?.f) U.uF.value.set(...lin(B.f), 1); else U.uF.value.set(0, 0, 0, 0); for (let i = 1; i < N; i++) { const s = B?.Z?.[X.ZONEN[i].id]; U.uZf.value[i].set(0, 0, 0, 0); U.uZg.value[i].set(1, 0, 0, 0); U.uZs.value[i].set(0, 0, 0, 0); if (!s) continue; if (s.weg) U.uZf.value[i].w = 6; else if (s.st) { U.uZf.value[i].set(...lin(s.c || '#8d9296'), MODE[s.st]); U.uZg.value[i].set(s.g ?? 1, s.p ?? 0, s.w ?? 0, 0); if (s.st === 'blank' && s.s) { U.uZs.value[i].set(...s.s.slice(0, 4)); U.uZg.value[i].w = s.s[4]; if (s.u) U.uZf.value[i].set(...lin(s.u), 1); else U.uZf.value[i].set(-1, -1, -1, 1); } } }
      const L = B && o.id ? ['lvl', 'lvr', 'lhl', 'lhr'].map((z) => X.kaputt(B, o.id, z)) : [0, 0, 0, 0]; L.forEach((x, i) => { U.uLa.value[i].w = x ? 1 : 0; }); U.uAn.value = !!(D.length || B?.f || Object.keys(B?.Z || {}).length); ctl.lampen = L; },
    /** vor jedem Bild: Lage des Aufbaus */ lage() { root.updateWorldMatrix(true, false); U.uB.value.copy(root.matrixWorld); U.uBi.value.copy(root.matrixWorld).invert(); } };
  ctl.setze(null); ctl.lage(); return ctl;
}
