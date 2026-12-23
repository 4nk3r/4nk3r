/* Fahrzeugmodelle für die Stadt: entpackt die Netze aus render/auto_hd.py und liefert die Materialien dazu.
   Ein Material je Netz: Farbe, Rauheit, Metall, Lack, Klarlack und Leuchte stehen je Punkt im Netz. */
import * as THREE from './lib/three.module.min.js';
const K = globalThis.KFZ, dec = (s, T) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new T(a.buffer); }, lin = (v) => { v /= 255; return Math.round((v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) * 65535); };
export function netz(q) {
  const g = new THREE.BufferGeometry(), p = dec(q.p, Int16Array), m = dec(q.m, Uint8Array), n = m.length, f = new Float32Array(n * 3), c = new Uint16Array(n * 4), a = new Uint8Array(n * 4), l = new Uint8Array(n), C = q.c.map((x) => [lin(x[0]), lin(x[1]), lin(x[2]), Math.round(x[8] * 257)]);
  for (let i = 0; i < n * 3; i++) f[i] = p[i] / 32767 * q.k; for (let i = 0; i < n; i++) { const k = m[i], x = q.c[k]; c.set(C[k], i * 4); a[i * 4] = x[3]; a[i * 4 + 1] = x[4]; a[i * 4 + 2] = x[5]; a[i * 4 + 3] = x[6]; l[i] = x[7]; }
  const s = (k, v, d, z) => g.setAttribute(k, new THREE.BufferAttribute(v, d, z)); s('position', f, 3); s('normal', dec(q.n, Int8Array), 3, true); s('color', c, 4, true); s('aM', a, 4, true); s('aL', l, 1); g.setIndex(new THREE.BufferAttribute(dec(q.i, Uint16Array), 1)); g.computeBoundingSphere(); return g;
}
/** Leuchten: 1 Rück- und Bremslicht, 2 Scheinwerfer, 3 Blinker, 4 Rückfahrlicht, 5 Anzeigen */
export function lack(glas = false, licht = [0, 0, 0, 0, 0, 0], lacke = null) {
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 1, roughness: 1, clearcoat: 1, clearcoatRoughness: 0.035, side: glas ? THREE.FrontSide : THREE.DoubleSide, transparent: glas, depthWrite: !glas, envMapIntensity: glas ? 1.5 : 1.05 }); m.userData.licht = { value: licht }; m.userData.lack = { value: lacke };
  m.onBeforeCompile = (s) => { s.uniforms.uL = m.userData.licht; s.uniforms.uP = { value: lacke || new THREE.Color(1, 1, 1) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aM; attribute float aL; varying vec4 vM; varying float vL;').replace('#include <color_vertex>', 'vColor = color; vM = aM; vL = aL;\n#ifdef USE_INSTANCING_COLOR\n vColor.rgb = mix(vColor.rgb, instanceColor.rgb, step(0.5, aM.z));\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vM; varying float vL; uniform float uL[6]; uniform vec3 uP;').replace('#include <color_fragment>', `diffuseColor *= vColor; bool innen = !gl_FrontFacing; ${lacke ? 'if (vM.z > 0.5) diffuseColor.rgb = uP;' : ''} if (innen) diffuseColor.rgb = vec3(0.022, 0.023, 0.026);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = innen ? 0.9 : vM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = innen ? 0.0 : vM.y;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor.rgb * uL[int(vL + 0.5)];').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat = innen ? 0.0 : vM.w;'); };
  m.customProgramCacheKey = () => 'auto' + glas + !!lacke; return m;
}
const L = {}; /** HD-Netze eines Fahrzeugs nachladen */
export function hd(id) { return (L[id] = L[id] || new Promise((ok, no) => { const s = document.createElement('script'); s.src = `js/m/${id}.js`; s.onload = () => { const q = K.HD[id]; ok({ o: netz(q.o), g: netz(q.g), r: netz(q.r), b: netz(q.b), kz: q.kz }); delete K.HD[id]; }; s.onerror = () => { delete L[id]; no(new Error(id)); }; document.head.append(s); })); }
