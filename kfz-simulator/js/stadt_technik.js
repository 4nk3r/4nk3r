/* 3D-Stadt: Technik unterwegs. Verschleiß, Betriebsstoffe, Hitze, Warnlampen, Dampf, Liegenbleiben und weggeschobene parkende Fahrzeuge.
   Rechenmodell in zustand.js. G ist der Fahrtzustand aus stadt_fahrt.js, W die Welt aus stadt.js. */
import { W, umsetzen, beule, THREE } from './stadt.js';
const K = globalThis.KFZ, { T, L, $, store } = K, X = K.Zustand, clamp = K.clamp, { abs, hypot, max, min } = Math;
K.Zustand.ZR = store.get('zr', 20);

/* ================= Zustand zuordnen ================= */
const alle = () => store.get('zustand', {});
/** Karrierefahrzeug behält seinen Zustand am Fahrzeug, in der freien Fahrt je Modell. Kundenfahrzeuge bekommen einen nach ihrer Laufleistung */
export function zuordnen(G) {
  const V = G.c.V, km = G.wag?.km ?? V.km ?? 80000; let Z; if (G.c.fest) Z = G.c.Z; else if (G.wag) Z = G.wag.z = G.wag.z || X.neu(V, km); else if (G.eig && K.Werk?.k) Z = X.neu(V, 0); /* Leihfahrzeug der Karriere: gewartet, Zustand wird nicht gespeichert */ else if (G.eig) { Z = alle()[G.id]; if (!Z || Z.v !== 1) { Z = X.neu(V, 0); Z.km = V.km || 0; } } else { let s = (G.M?.id || 7) * 7919 % 2147483647 || 1; Z = X.neu(V, V.km || 90000, () => (s = s * 16807 % 2147483647) / 2147483647, 0.6); Z.kup = max(Z.kup, 0.25); }
  Z._m = {}; Z.kT = 40; G.Z = Z; G.c.Z = Z; if (G.S1) G.S1.z = Z; G.F.achs = X.achsen(Z, V, G.rain); G.tk = { m: 0, br: [0, 0], sl: [0, 0, 0, 0], t: 0, l: 0 }; G.lag = null;
}
/** Freie Fahrt: Technik auf einen Schlag instand setzen. Erst sichern, dann zuordnen: zuordnen liest den gespeicherten Zustand und brächte sonst die alten Schäden zurück */
export function neuwertig(G) { K.Instand.alles(G.id, G.Z); sichern(G); zuordnen(G); }
export function sichern(G) { if (!G?.Z || !G.eig || G.wag || K.Werk?.k) return; const M = alle(), { _m, p, ...Z } = G.Z; void _m; void p; M[G.id] = Z; store.set('zustand', M); }

/* ================= Meldungen ================= */
const TXT = {
  kwlow: ['Kühlmittelstand zu niedrig. Anhalten und nachsehen, bevor der Motor zu heiß wird.', 'Антифриза мало. Встаньте и посмотрите, пока не закипели.', 'Coolant is low. Pull over and check before the engine overheats.'],
  heiss: ['Motor wird zu heiß. Heizung voll auf, wenig Gas, anhalten und abkühlen lassen.', 'Мотор греется. Печку на полную, газ отпустить, встать и остудить.', 'The engine is getting too hot. Heater on full, easy on the throttle, stop and let it cool.'],
  kocht: ['Das Kühlwasser kocht. Motor abstellen. Den Deckel erst nach dem Abkühlen öffnen: Verbrühungsgefahr.', 'Кипим. Глушите. Крышку не открывать, пока не остынет: ошпарит.', 'The coolant is boiling. Switch off. Don’t touch the cap until it has cooled, it will scald you.'],
  oelarm: ['Ölstand unter Minimum. Nachfüllen.', 'Масло ниже минимума, долейте.', 'Oil is below minimum. Top it up.'], druck: ['Öldruckwarnung: Motor sofort abstellen.', 'Давления масла нет. Глушите сейчас же!', 'No oil pressure! Switch off right now.'],
  klopft: ['Dumpfes Klopfen aus dem Motor: Pleuellager beschädigt.', 'Из мотора глухой стук: провернуло вкладыши.', 'Dull knocking from the engine: a big-end bearing is going.'], klemmt: ['Der Motor verliert Leistung und läuft schwer: Kolben reiben am Zylinder.', 'Мотор слабеет и крутится с трудом: поршни задирают цилиндры.', 'The engine is losing power and turning stiffly: the pistons are scuffing.'],
  dichtung: ['Zylinderkopfdichtung durchgebrannt: weißer Dampf aus dem Auspuff, Kühlmittel geht verloren.', 'Из трубы белый пар, антифриз убывает: пробило прокладку головки.', 'The head gasket has blown: white steam from the exhaust, coolant disappearing.'],
  fresser: ['Kolbenfresser: der Motor sitzt fest.', 'Мотор встал: поршни прихватило.', 'The pistons have seized. The engine is stuck.'], lager: ['Lagerschaden: der Motor sitzt fest.', 'Мотор встал: вкладышей больше нет.', 'The bearings are gone. The engine is stuck.'],
  kuehler: ['Kühler beschädigt, Kühlmittel läuft aus.', 'Радиатор пробит, антифриз на дороге.', 'The radiator is holed, coolant is running out.'], oelwanne: ['Ölwanne undicht, Öl läuft aus.', 'Поддон пробит, масло на дороге.', 'The sump is cracked, oil is running out.'], front: ['Der Vorbau ist zerstört, das Fahrzeug fährt nicht mehr.', 'Передок разбит, дальше никак.', 'The front end is wrecked. This car goes nowhere.'],
};
function melde(G, e, say) {
  if (TXT[e]) return say(L(...TXT[e]), 1); const i = +e.slice(-1), n = X.RADN[i]; if (e.startsWith('platt')) say(L(`Reifen ${n.de} platt.`, `Колесо спустило: ${n.ru}.`, `The ${n.en} tyre is flat.`), 1); else if (e.startsWith('achse')) say(L(`Achsgeometrie verstellt: Rad ${n.de}. Das Fahrzeug zieht zur Seite.`, `Подвеску повело, колесо ${n.ru}. Теперь тянет в сторону.`, `The ${n.en} wheel is knocked out of line. The car pulls to one side.`), 1);
}
const wichtig = ['fresser', 'lager', 'front', 'druck', 'kocht', 'oelwanne', 'kuehler', 'dichtung'];
function melden(G, E, say) { if (!E.length) return; const e = wichtig.find((w) => E.includes(w)) || E[0]; melde(G, e, say); if (E.includes('fresser') || E.includes('lager')) { G.c.running = false; K.sfx('schlag', { v: 0.9 }); K.sfx('metall', { v: 0.7 }); G.sh = 0.8; } }

/* ================= Rechenschritte ================= */
/** nach jedem Motorschritt von 0,05 s */
export function motortakt(G, say) { const c = G.c, Z = G.Z; if (!Z) return; melden(G, X.motor(Z, c.V, 0.05, { n: c.rpm, T: c.Tc, last: c.pedal, an: c.running, quer: G.F.ay / 9.81 }), say); if (G.S1) { G.S1.blk = !!Z.fest; if (Z.kT > 285 && !(G.kuT > performance.now())) { G.kuT = performance.now() + 20000; say(L(`Kupplung überhitzt (${Math.round(Z.kT)} °C), es riecht verbrannt. Nicht weiter schleifen lassen.`, `Сцепление горит (${Math.round(Z.kT)} °C), чувствуете запах? Хватит буксовать.`, `The clutch is cooking (${Math.round(Z.kT)} °C), you can smell it. Stop slipping it.`), 1); } } if (c.running && X.tanken(Z, c.V, (c.fuel || 0) * 0.05 / (c.V.fuel === 'diesel' ? 835 : 745) * (G.v > 1 ? X.ZR : 1))) say(L('Tank leer.', 'Бак пуст.', 'Out of fuel.'), 1); }
/** je Fahrschritt: Wege sammeln, alle 0,5 s auf den Verschleiß umrechnen. B Bremskräfte je Rad in N */
export function verschleiss(G, dt, B, rau) {
  const k = G.tk, F = G.F, Z = G.Z; if (!k) return; const v = abs(F.v), Q = X.ZR; k.m += v * dt; if (v > 0.3) for (let i = 0; i < 4; i++) { k.br[i >> 1] += B[i] * v * dt * Q; k.sl[i] += (abs(F.om[i] - F.v) + abs(F.al[i]) * v * 0.03) * dt * (abs(F.om[i] - F.v) > 0.6 ? 1 : 0); }
  k.t += dt; if (k.t < 0.5) return; const c = G.c; X.fahrt(Z, c.V, k.m * Q, { T: c.Tc, dreh: (G.S1 ? G.S1.n : c.rpm) / (c.V.nk || c.V.rpmP), an: c.running, brems: k.br, schl: k.sl, rau }); if (G.wag) G.wag.km = Math.round(Z.km); G.weg = (G.weg || 0) + k.m; k.m = 0; k.br = [0, 0]; k.sl = [0, 0, 0, 0]; k.t = 0; F.achs = X.achsen(Z, c.V, G.rain); if ((k.l += 0.5) > 6) { k.l = 0; sichern(G); }
}
/** Bremsen: verbrauchter Belag wirkt kaum noch */
export const belag = (Z, i) => (Z && Z.bel[i >> 1] < 0.4 ? 0.35 : 1);
export function gestossen(G, s, say) { if (!G.Z) return; const E = X.stoss(G.Z, G.c.V, G.q, s); G.F.achs = X.achsen(G.Z, G.c.V, G.rain); melden(G, E, say); if (s.v > 12 && G.c.running) { G.c.running = false; if (!E.length) say(L('Motor steht nach dem Aufprall: die Kraftstoffabschaltung hat ausgelöst. Neu starten.', 'От удара отключилась подача топлива, мотор заглох. Заведите ещё раз.', 'The engine stopped after the impact: the fuel cut-off tripped. Start it again.'), 1); } sichern(G); }
/** i Rad, das den Bordstein hinauffährt */
export function bordstein(G, i, v, say) { if (!G.Z) return; const E = X.bord(G.Z, G.c.V, i, v); if (E.length) { K.sfx('schlag', { v: 0.6 }); melden(G, E, say); } }

/* ================= Dampf und Qualm unter der Haube ================= */
let DT = null; const wolke = () => { if (DT) return DT; const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); for (const [x, y, r, a] of [[48, 48, 44, 0.5], [30, 42, 24, 0.4], [64, 38, 26, 0.4], [52, 64, 24, 0.35]]) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 96, 96); } return (DT = new THREE.CanvasTexture(c)); };
export function dampf(G, dt) {
  const P = (W.dampf = W.dampf || Array.from({ length: 30 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: wolke(), transparent: true, opacity: 0, depthWrite: false })); s.visible = false; W.scene.add(s); return { s, t: 9 }; })), Z = G.Z, c = G.c; if (!Z) return;
  const dx = -Math.sin(G.h), dz = -Math.cos(G.h), aus = (art, vor, hoch, f, a, g) => { const q = P.find((p) => !p.s.visible); if (!q) return; const s = (Math.random() - 0.5) * 0.7; q.s.position.set(G.x + dx * vor + dz * s, hoch, G.z + dz * vor - dx * s); Object.assign(q, { t: 0, vx: dx * G.v * 0.45, vz: dz * G.v * 0.45, a, g }); q.s.material.color.set(f); q.s.visible = true; void art; };
  G.dz = (G.dz || 0) - dt; if (G.dz <= 0) { const vorn = G.q.vo - 0.55, st = clamp((Z.lkw * 30 + max(0, c.Tc - 114) / 14) * (Z.kw > 0.02 ? 1 : 0.25) * (c.Tc > 70 ? 1 : 0), 0, 1); if (st > 0.04) { aus('dampf', vorn, 0.85, '#e3eaee', 0.45 + 0.5 * st, 2.1); G.dz = 0.18 - 0.11 * st; } else if (Z.fress > 0.6 && c.Tc > 110) { aus('rauch', vorn, 0.85, '#5f6468', 0.6, 1.9); G.dz = 0.2; } else if (Z.zkd >= 1 && c.running) { aus('auspuff', -G.q.L + G.q.vo - 0.1, 0.35, '#e6ebee', 0.6, 1.7); G.dz = 0.14; } else if (Z.mot > 0.8 && c.running && c.pedal > 0.4) { aus('oel', -G.q.L + G.q.vo - 0.1, 0.35, '#8497b0', 0.35, 1.2); G.dz = 0.16; } else if (Z.kT > 300 && G.S1) { aus('kupplung', 0.6, 0.3, '#8b8078', 0.5, 1.2); G.dz = 0.15; } else G.dz = 0.2; }
  for (const q of P) { if (!q.s.visible) continue; q.t += dt; const u = q.t / 1.7; if (u > 1) { q.s.visible = false; continue; } q.s.position.x += q.vx * dt; q.s.position.z += q.vz * dt; q.s.position.y += dt * 0.9; q.s.scale.setScalar(0.35 + q.g * u); q.s.material.opacity = q.a * (1 - u) * (G.cam === 'cab' ? 0.7 : 1); }
}
/** Geräusche beschädigter Teile */
export function klang(G, t) { const Z = G.Z, c = G.c; if (!Z || G.halt) return; if (Z.lag > 0.4 && c.running && t > (G.kl1 || 0)) { G.kl1 = t + max(85, 120000 / max(500, c.rpm)); K.sfx('knack', { v: 0.18 + 0.4 * Z.lag, rate: 0.55 }); } const p = Z.platt.some(Boolean), r = max(...Z.rad); if ((p || r > 0.25) && G.v > 1.5 && t > (G.kl2 || 0)) { G.kl2 = t + max(110, 1000 * 6.28 * G.q.r / G.v); K.sfx('stoss2', { v: (p ? 0.55 : 0.3 * r) * min(1, G.v / 8), rate: p ? 0.7 : 1 }); } if (G.S1 && Z.aus < 0.15 && G.S1.ku > 0.4 && c.running && t > (G.kl3 || 0)) { G.kl3 = t + 380; K.sfx('schleifen', { v: 0.12, len: 0.4, rate: 2 }); } }

/* ================= Warnlampen, Temperatur und Tank ================= */
export const lampenleiste = () => `<div class="st-wl" id="st-wl" hidden></div><div class="st-tk" id="st-tk"><span data-tip="${L('Kühlmitteltemperatur', 'Температура антифриза', 'Coolant temperature')}">${K.ico('temp')}<i><u></u></i></span><span data-tip="${L('Kraftstoff', 'Топливо', 'Fuel')}">${K.ico('tank')}<i><u></u></i></span></div>`;
export function anzeige(G) {
  const Z = G.Z, c = G.c, e = $('#st-wl'); if (!e || !Z) return; const V = c.V, M = X.MENGE(V), an = c.key > 0, bl = performance.now() % 1000 < 550, A = c.ctsRead(), neu = V.y >= 1988, R = [];
  if (an && (Z.p < 0.35 && c.running || !c.running)) R.push(['oel', 'r', L('Öldruck', 'Давление масла', 'Oil pressure')]); if (A > 112 && (bl || A < 118)) R.push(['temp', 'r', L('Motor zu heiß', 'Перегрев', 'Engine too hot')]); else if (neu && Z.kw < 0.62 && bl) R.push(['temp', 'r', L('Kühlmittelstand', 'Мало антифриза', 'Coolant level')]); if (V.y >= 1998 && Z.oel < 0.6 && c.running && Z.p >= 0.35) R.push(['oel', 'g', L('Ölstand', 'Мало масла', 'Oil level')]); if (Z.tank < 0.12) R.push(['tank', 'g', L('Tankreserve', 'Пора заправиться', 'Low fuel')]); if (G.S1 && Z.kT > 260) R.push(['kupplung', Z.kT > 320 ? 'r' : 'g', L('Kupplung heiß', 'Сцепление горит', 'Clutch hot')]); if (c.mil || V.obd === 'obd2' && Z.zkd >= 1) R.push(['motor', 'g', L('Motorkontrolle', 'Двигатель', 'Check engine')]); if (c.absLamp) R.push(['abs', 'g', 'ABS']); if (V.y >= 2015 && Z.platt.some(Boolean)) R.push(['rad', 'g', L('Reifendruck', 'Мало воздуха в колёсах', 'Tyre pressure')]); if (V.y >= 1990 && min(...Z.bel) < 2) R.push(['bremsw', 'g', L('Bremsbelag', 'Колодки стёрлись', 'Brake pads')]);
  const h = R.map(([i, f, n]) => `<span class="${f}" role="img" aria-label="${n}" data-tip="${n}">${K.ico(i)}</span>`).join(''); if (e._h !== h) { e.innerHTML = e._h = h; e.hidden = !h; } const [a, b] = $('#st-tk').querySelectorAll('u'); a.style.transform = `scaleX(${clamp((A - 40) / 90, 0.02, 1).toFixed(2)})`; a.className = A > 112 ? 'rot' : A < 65 ? 'kalt' : ''; b.style.transform = `scaleX(${clamp(Z.tank, 0, 1).toFixed(2)})`; b.className = Z.tank < 0.12 ? 'rot' : ''; void M;
}

/* ================= Parkende Fahrzeuge ================= */
/** Stoß: p Eintrag aus C.parked, (dvx, dvz) Geschwindigkeitsänderung, Hebel (hx, hz) zum Treffpunkt, l Länge */
export function anstossen(p, dvx, dvz, hx, hz, l) { p.fv ||= [0, 0, 0]; p.h0 ??= [p[0], p[1]]; p.fv[0] += dvx; p.fv[1] += dvz; p.fv[2] = clamp(p.fv[2] + (hx * dvz - hz * dvx) * 9 / (l * l), -2.5, 2.5); (W.rutsch ||= new Set()).add(p); }
/** Handbremse und eingelegter Gang: längs rollt es leichter als quer, quer rutschen alle vier Reifen */
export function schieben(dt, C, masse) {
  if (!W.rutsch?.size) return; for (const p of W.rutsch) {
    const f = p.fv, sx = -Math.sin(p[2]), sz = -Math.cos(p[2]); let l = f[0] * sx + f[1] * sz, q = f[0] * -sz + f[1] * sx; const ab = (v, a) => Math.sign(v) * max(0, abs(v) - a * dt); l = ab(l, 3.4); q = ab(q, 7.2); f[2] = ab(f[2], 4.5); f[0] = l * sx - q * sz; f[1] = l * sz + q * sx; p[0] += f[0] * dt; p[1] += f[1] * dt; p[2] -= f[2] * dt;
    /* gegen Häuser, Bäume und andere Fahrzeuge */ const S = new Set(); for (const [u, w] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]]) for (const o of W.grid.get(W.key(p[0] + u, p[1] + w)) || []) if (o.p !== p) S.add(o); const m0 = masse(W.pt[C.parked.indexOf(p)]);
    for (const k of [-1.3, 0, 1.3]) for (const o of S) { const x = p[0] - sx * k, z = p[1] - sz * k; let nx, nz, t; if (o.b) { const [a, b, c, d] = o.b, cx = clamp(x, a, c), cz = clamp(z, b, d), e = hypot(x - cx, z - cz); if (e >= 0.85 || e < 1e-4) continue; nx = (x - cx) / e; nz = (z - cz) / e; t = 0.85 - e; } else { const e = hypot(x - o.c[0], z - o.c[1]), r = 0.85 + o.c[2]; if (e >= r || e < 1e-4) continue; nx = (x - o.c[0]) / e; nz = (z - o.c[1]) / e; t = r - e; }
      const v = -(f[0] * nx + f[1] * nz); if (o.p) { const m1 = masse(W.pt[C.parked.indexOf(o.p)]), a = m1 / (m0 + m1); p[0] += nx * t * 0.5; p[1] += nz * t * 0.5; if (v > 0.15) { f[0] += nx * v * a * 1.1; f[1] += nz * v * a * 1.1; anstossen(o.p, -nx * v * (1 - a) * 1.1, -nz * v * (1 - a) * 1.1, o.c[0] - o.p[0], o.c[1] - o.p[1], 4.4); if (v > 1.4) beul2(o.p, C, x, z, -nx, -nz, v * a); } else anstossen(o.p, -nx * 0.02, -nz * 0.02, 0, 0, 4.4); } else { p[0] += nx * t; p[1] += nz * t; if (v > 0) { f[0] += nx * v * 1.1; f[1] += nz * v * 1.1; if (v > 1.4) beul2(p, C, x, z, nx, nz, v); } } }
    umsetzen(p); if (!f[0] && !f[1] && !f[2]) { W.rutsch.delete(p); /* liegt der Wagen auf einer Spur, hält der Verkehr davor */ W.V.hind = W.V.hind.filter((q) => q.p !== p); const n = C.near(p[0], p[1]); if (n.d < 2.6) W.V.hind.push({ p, x: p[0], z: p[1], dx: sx, dz: sz, v: 0, L: 4.4 }); }
  }
}
function beul2(p, C, x, z, nx, nz, v) { const id = W.pt[C.parked.indexOf(p)], h = p[2], c = Math.cos(h), s = Math.sin(h), ax = x - nx * 0.85 - p[0], az = z - nz * 0.85 - p[1]; if (performance.now() < (p.bz || 0)) return; p.bz = performance.now() + 350; K.sfx('metall', { v: min(0.8, v / 6) }); beule(p, id, { x: ax * c - az * s, z: ax * s + az * c, dx: nx * c - nz * s, dz: nx * s + nz * c, v, y: 0.55 }); }
