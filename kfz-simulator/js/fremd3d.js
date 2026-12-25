/* Fremde Fahrzeugmodelle mit Texturen (js/f/<id>.js aus render/fremd.py): entpackt Netze und Bilder ohne Netzwerkzugriff und liefert fertige Baugruppen.
   Die Bilder werden mit createImageBitmap aus dem Speicher gelesen, damit es auch in der App und unter strenger Inhaltsrichtlinie läuft. */
import * as THREE from './lib/three.module.min.js';
const K = globalThis.KFZ, roh = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }, dec = (s, T) => new T(roh(s).buffer);
const script = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error(src)); document.head.append(s); });
/** Verweise: Abstand zum höchsten bisher benutzten Punkt, 7 Bit je Byte */
function verweise(q, n) { const b = roh(q.i), o = n > 65535 ? new Uint32Array(q.a) : new Uint16Array(q.a); let h = 0, j = 0; for (let i = 0; i < q.a; i++) { let d = 0, s = 0, x; do { x = b[j++]; d |= (x & 127) << s; s += 7; } while (x > 127); o[i] = h - d; if (!d) h++; } return o; }
export function netzT(q, k, c) {
  const g = new THREE.BufferGeometry(), p = dec(q.p, Int16Array), n = p.length / 3, f = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) f[i] = p[i] / 32767 * k; const s = (a, v, d, z) => g.setAttribute(a, new THREE.BufferAttribute(v, d, z)); s('position', f, 3); s('normal', dec(q.n, Int8Array), 3, true); if (q.u) s('uv', dec(q.u, Uint16Array), 2, true);
  if (c) { /* Stoffwerte je Punkt wie in auto3d.js */ const m = roh(q.m), a = new Uint8Array(n * 4), l = new Uint8Array(n), C = new Uint16Array(n * 4), lin = (v) => { v /= 255; return Math.round((v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) * 65535); }, L = c.map((x) => [lin(x[0]), lin(x[1]), lin(x[2]), Math.round(x[8] * 257)]); for (let i = 0; i < n; i++) { const x = c[m[i]]; C.set(L[m[i]], i * 4); a[i * 4] = x[3]; a[i * 4 + 1] = x[4]; a[i * 4 + 2] = x[5]; a[i * 4 + 3] = x[6]; l[i] = x[7]; } s('color', C, 4, true); s('aM', a, 4, true); s('aL', l, 1); }
  g.setIndex(new THREE.BufferAttribute(verweise(q, n), 1)); g.computeBoundingSphere(); return g;
}
async function bild(s, farbe) { const b = await createImageBitmap(new Blob([roh(s)], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), t = new THREE.Texture(b); t.flipY = false; if (farbe) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; return t; }
const LICHT = ['#000', '#ff2010', '#fff2d8', '#ff8a10', '#ffffff'];
/** Lack in einer Mischtextur: Alpha 0 heißt einfärben */
export const maske = (m) => { m.onBeforeCompile = (s) => { s.uniforms.uLack = { value: m.userData.lack }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uLack;').replace('#include <map_fragment>', 'vec4 tx = texture2D(map, vMapUv); diffuseColor.rgb *= mix(tx.rgb * uLack, tx.rgb, tx.a);'); }; m.customProgramCacheKey = () => 'maske'; };
const L = {};
/** Modell laden. Ergebnis: q Maße, bau(farbe) liefert { g, raeder, lenk, haube, licht } */
export const fremd = (id) => (L[id] = L[id] || (async () => {
  if (!K.FREMD?.[id]) await script(`js/f/${id}.js`); const d = K.FREMD[id]; delete K.FREMD[id]; const farb = new Set(d.s.map((s) => s.t).filter((x) => x !== undefined)), T = await Promise.all(d.t.map((t, i) => bild(t, farb.has(i)))), N = d.p.map((p) => [p.r, p.s, netzT(p, d.k)]);
  return { q: d.q, cab: d.cab, h: d.h, li: new Set(d.s.map((s) => s.li).filter(Boolean)), bau(farbe = d.q.col) {
    const lack = new THREE.Color(farbe), LM = [], GM = [], S = d.s.map((s) => {
      const glas = s.g, m = s.l || glas ? new THREE.MeshPhysicalMaterial() : new THREE.MeshStandardMaterial(); m.color.setRGB(s.c[0], s.c[1], s.c[2]); m.metalness = s.me; m.roughness = Math.max(0.04, s.ro); if (s.t !== undefined) m.map = T[s.t]; if (s.o !== undefined) { m.metalnessMap = m.roughnessMap = T[s.o]; } if (s.n !== undefined) m.normalMap = T[s.n]; m.side = THREE.DoubleSide; m.envMapIntensity = 0.95;
      if (s.l) { m.clearcoat = 1; m.clearcoatRoughness = 0.04; m.metalness = s.l === 2 ? m.metalness : 0.25; m.roughness = s.l === 2 ? m.roughness : 0.42; if (s.l === 2) { m.userData.lack = lack; m.color.setRGB(1, 1, 1); maske(m); } else m.color.copy(lack); }
      if (glas) { m.transparent = true; m.depthWrite = false; m.opacity = s.li ? Math.max(s.li === 2 ? 0.86 : 0.6, s.c[3]) : Math.min(0.62, Math.max(0.28, s.c[3])); m.metalness = 0; m.roughness = 0.03; if (!s.li) { m.color.setRGB(0.03, 0.045, 0.045); m.map = null; GM.push([m, m.opacity]); } }
      if (s.li) { m.emissive = new THREE.Color(LICHT[s.li]); if (m.map) m.emissiveMap = m.map; m.emissiveIntensity = 0; LM.push([s.li, m]); } return m; });
    const G = {}, grp = (r) => (G[r] = G[r] || new THREE.Group()); for (const [r, s, g] of N) { const o = new THREE.Mesh(g, S[s]); o.castShadow = !d.s[s].g; o.receiveShadow = false; if (d.s[s].g) o.renderOrder = 3; grp(r).add(o); }
    const g = new THREE.Group(); g.add(G.k); if (G.s) { G.s.position.set(...d.cab.l); g.add(G.s); } if (G.h) { G.h.position.set(...d.h); g.add(G.h); }
    /* Räder: rechts wie abgelegt, links um die Hochachse gedreht */ const raeder = d.q.ax.map(([z, x, w, r], i) => [-1, 1].map((s) => { const p = new THREE.Group(), o = new THREE.Group(); for (const m of G[`r${w}`].children) { const c = m.clone(); o.add(c); } o.rotation.order = 'YXZ'; if (s < 0) o.rotation.y = Math.PI; p.position.set(s * x, r, z); p.add(o); /* Bremssattel lenkt mit, dreht sich nicht */ if (G[`b${w}`]) { const b = new THREE.Group(); for (const m of G[`b${w}`].children) b.add(m.clone()); if (s < 0) b.rotation.y = Math.PI; p.add(b); } return [p, o, i ? 1 : -1, s, r]; })).flat();
    return { g, raeder, /** von innen kaum getönt */ innen(an) { for (const [m, o] of GM) { m.opacity = an ? 0.07 : o; m.envMapIntensity = an ? 0.25 : 0.95; } }, lenk: G.s, haube: G.h, stoffe: S, def: d.s, lack, licht(l) { for (const [i, m] of LM) m.emissiveIntensity = l[i] * (i === 1 ? 2 : 0.8); } }; } };
})().catch((e) => { delete L[id]; throw e; }));
/** Verkehrsstufen laden: nah mit Bildtafel, fern mit Punktfarben */
export const fremdV = async (id) => { if (!K.FREMDV?.[id]) await script(`js/f/v_${id}.js`); const d = K.FREMDV[id]; delete K.FREMDV[id]; return { q: d.q, nah: netzT(d.n, d.k, d.n.c || d.c), ohneBild: !!d.n.c, fern: netzT(d.f, d.k, d.f.c), rad: d.r.map((r) => netzT(r, 1, r.c || d.c)), radOhne: !!d.r[0].c, t: await bild(d.t, true) }; };
