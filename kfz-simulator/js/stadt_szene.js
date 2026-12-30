/* 3D-Stadt: Vorgeschichte der Karriere. Papa am Morgen, Fahrt mit dem Sprinter, Abend, Unfallnachricht, Abschied. Texte in geschichte.js. H sind Dienste aus stadt_fahrt.js. */
import { W, figur, rollstuhl, light } from './stadt.js'; import { orbit, sprechblase } from './stadt_treff.js';
const K = globalThis.KFZ, C = K.CITY, { T, L, $, $$ } = K, Y = K.Story, esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), VAN = 'sprinter';
let H = null, M = null; /* M: laufender Abschnitt */ export const init = (h) => { H = h; }; export const laeuft = () => M;
const wer = (v) => (v === 't' ? Y.TANTE : v === 'f' ? K.Amt.PRUEFER : Y.VATER), kar = () => K.Werk.k, hof = () => { const p = C.places.werk; return [p.x, p.z + 6, 0, 1]; };
/* Winkel zur Wagennase, Abstand, Höhe, Zielhöhe, Versatz längs, Versatz seitlich */
const BLICK = { person: [0.32, 4.1, 1.55, 1.15, 1.6, 1], wagen: [0.5, 5.6, 1.8, 1, 0.8, 0.5], front: [0.5, 5, 1.5, 0.8, 1.2, 0], heck: [2.45, 5.6, 1.6, 0.95, -1.4, 0], halle: [0.16, 8.2, 2.3, 1.7, -1, 0.6] };

function wagen(id, x, z, dx, dz, o = {}) { const G = H.G(), c = new K.Car([], { v: id, Tc: o.Tc ?? 30 }), V = K.VEHICLES[id]; c.Z = o.Z || K.Zustand.neu(V, o.km ?? V.km, () => 0.5, 0.75); Object.assign(c.Z, { tank: 0.8, oel: 0.95, kw: 0.97, kup: 0.6 }); c.fest = 1; c.blech = o.bl || K.BLECH.neu(); G.nav = null; G.S = null; G.M = { k: 'szene', e0: G.err, weg: abbruch }; H.einsteigen(c, id, x, z, dx, dz); c.key = 0; c.running = false; return c; }
function steh(an) { const G = H.G(), b = H.box(); G.steh = an ? 1 : 0; b.classList.toggle('steh', !!an); G.k = {}; G.gas = G.brk = G.kup = 0; if (an) { G.F.ruhe(); G.v = 0; G.ox = G.oy = 0; G.z0 = 1; } }
function wetter(time, regen) { const G = H.G(); if (G.time !== time || G.rain !== !!regen) { G.time = time; G.rain = !!regen; light(G.time, G.rain); H.licht(); } }
/** Person neben den Wagen: s Seite, l längs zur Nase, dreh zusätzlich */
function hin(f, s, l, dreh = 0.35) { const G = H.G(), dx = -Math.sin(G.h), dz = -Math.cos(G.h), q = G.q; f.position.set(G.x + dx * l - dz * s * (q.B / 2 + 0.8), 0.13, G.z + dz * l + dx * s * (q.B / 2 + 0.8)); f.rotation.y = G.h + dreh; W.scene.add(f); (M.fig ||= []).push(f); return f; }
function leeren() { for (const f of M?.fig || []) W.scene.remove(f); if (M) M.fig = []; }
export function ende() { if (!M) return; K.Stimme.still(); leeren(); clearTimeout(M.st); M = null; for (const s of ['#st-tr', '#st-sp', '#st-kt']) { const e = $(s); if (e) { e.hidden = true; e.classList.remove('rede', 'emp'); } } const G = H.G(); G.steh = 0; G.M = null; H.box().classList.remove('steh'); }

/** Von außen beendet, etwa durch freie Fahrt: Tag und Wetter zurückstellen */
function abbruch() { if (M) { ende(); wetter('tag'); } }

/* ---------- Karte, Dialog ---------- */
function karte([a, b], f, knopf) { const e = $('#st-kt'); M.karte = [a, b, f, knopf]; e.hidden = false; e.innerHTML = `<div><h2>${esc(T(a))}</h2><p>${esc(T(b))}</p><button type="button" class="btn or">${esc(knopf ? T(knopf) : L('Weiter', 'Дальше', 'Next'))}</button></div>`; const b0 = $('button', e); b0.onclick = () => { K.Sound?.unlock?.(); e.hidden = true; M.karte = null; f(); }; b0.focus({ preventScroll: true }); }
/** Zeilen nacheinander; o.dunkel: Telefongespräch vor schwarzem Grund, o.ende Text des letzten Knopfs */
function dialog(N, o, fertig) { M.dia = { N, o: { ende: o.ende, dunkel: o.dunkel }, i: 0, fertig, antw: null }; zeile(); }
function zeile() { const D = M.dia, n = D.N[D.i]; D.n = typeof n === 'function' ? n(kar()?.s.vd || {}) : n; D.antw = null; M.blick = D.n.b || (D.n.v === 't' && M.tante ? 'tante' : 'person'); M.redet = performance.now() + Math.min(5000, T(D.n.x).length * 55); M.sprecher = D.n.v; H.G().ox = 0; zeichne(); }
function weiter() { const D = M.dia; K.sfx('tipp'); K.Stimme.still(); if (++D.i < D.N.length) return zeile(); M.dia = null; $('#st-tr').hidden = true; D.fertig(); }
export function zeichne() {
  if (!M) return; if (M.zeichne) return M.zeichne(); if (M.karte) karte(...[M.karte.slice(0, 2), M.karte[2], M.karte[3]]); const e = $('#st-tr'), D = M.dia; if (!e) return; e.hidden = !D; e.classList.toggle('rede', !!D); H.box().classList.toggle('steh', !!H.G().steh); H.box().classList.toggle('dunkel', !!D?.o.dunkel); if (!D) return; const p = wer(D.n.v), x = D.antw ? D.antw[1] : D.n.x, letzte = D.i === D.N.length - 1, A = !D.antw && D.n.a; if (D.ges !== x) { D.ges = x; const m = M; K.Stimme.sag(p, T(x), { tel: !!D.o.dunkel, fertig: (s) => { if (M === m) m.redet = performance.now() + s * 1000; } }); }
  e.innerHTML = `<div class="tr-k">${K.Gesicht(p)}<div><b>${esc(T(p.n))}</b><small>${D.o.dunkel ? L('Telefon', 'Телефон', 'Phone') : esc(T(p.rolle))}</small></div></div>${D.antw ? `<p class="tr-i">${esc(T(D.antw[0]))}</p>` : ''}<p class="tr-s" aria-live="polite">${esc(T(x))}</p><div class="tr-a">${A ? A.map(([q], i) => `<button type="button" data-aw="${i}">${esc(T(q))}</button>`).join('') : `<button type="button" class="btn or" id="tr-w">${letzte && D.o.ende ? esc(T(D.o.ende)) : L('Weiter', 'Дальше', 'Next')}</button>`}</div>`;
  $$('[data-aw]', e).forEach((b) => b.onclick = () => { D.antw = A[+b.dataset.aw]; M.redet = performance.now() + Math.min(5000, T(D.antw[1]).length * 55); K.sfx('tipp'); zeichne(); }); const w = $('#tr-w'); if (w) { w.onclick = weiter; w.focus({ preventScroll: true }); } else $('[data-aw]', e)?.focus({ preventScroll: true });
}
const stufe = (n) => { const k = kar(); k.s.vor = n; K.Werk.save(); };

/* ---------- Abschnitte ---------- */
export function start(n) {
  const G = H.G(); if (M) ende(); else G.M?.weg?.(); G.M = null; G.cam = G.cam === 'drohne' ? 'chase' : G.cam; ({ 1: morgen, 2: () => fahrt(2), 3: () => fahrt(3), 4: abend, 5: nachricht, 6: abschied }[n] || morgen)();
}
/** Neuer Abschnitt: M behält nichts vom vorigen */
function neu(x) { leeren(); if ($('#st-sp')) $('#st-sp').hidden = true; if ($('#toast')) $('#toast').className = ''; M = { fig: [], blick: 'person', ...x }; }
function vaterNeben(l = 1.7) { hin(figur(Y.VATER), 1, l); }
function morgen() { neu({ n: 1 }); wetter('morgen'); wagen(VAN, ...hof()); steh(true); vaterNeben(); const q = Y.S[1]; karte(q.karte, () => dialog(q.N, q, () => { stufe(2); fahrt(2, 1); })); }
/** Fahrabschnitt 2 hin, 3 zurück. weiterfahren: der Wagen steht schon da */
function fahrt(n, da) {
  const G = H.G(), k = kar(), v = k.s.vd ||= {}, a = C.places.sped, w = C.places.werk, c0 = G.c; leeren(); M = { n, fig: [], fahrt: 1, m: 0, i: 0, sperr: 0 }; wetter(n === 2 ? 'morgen' : 'tag'); let c = c0; if (!da || G.id !== VAN) { v.bl ||= K.BLECH.neu(); c = wagen(VAN, ...(n === 2 ? hof() : [a.x, a.z, 0, a.f === 'n' ? -1 : 1]), { bl: v.bl, Tc: 60 }); } else v.bl = c.blech; steh(false); K.Sound.unlock(); H.starten(c); H.anlassen(c); H.kasten(); G.M = { k: 'vater', e0: G.err, weg: abbruch, ...(n === 3 ? { last: v.last || 0 } : {}) }; if (n === 3) { G.F.m += 140; G.last_ = v.folge > 1 ? 0.5 : 0.8; /* richtig gesichert hält die Ladung 0,8 g nach vorn (VDI 2700) */ } G.cy = G.h; const z = n === 2 ? a : w; H.navi(z.x, z.z, T(z.n), () => angekommen(n)); H.zeichneTafel(); K.Werk.save(); H.say(n === 2 ? L('Zur Spedition fahren und den Austauschmotor laden.', 'Найдите перевозчика (Spedition) и заберите мотор.', 'Drive to the haulage yard and pick up the replacement engine.') : L('Zurück zur Werkstatt. Weich bremsen, die Ladung wiegt 110 kg.', 'Теперь обратно. Тормозите мягко, сзади 110 кило.', 'Back to the workshop. Brake gently, that’s 110 kg in the back.'));
}
function buchen(n) { const G = H.G(), v = kar().s.vd; v.fehler = (v.fehler || 0) + (G.err - (G.M?.e0 ?? G.err)); if (n === 3) v.rutsch = G.M?.last || 0; v.beule = (G.B?.D.length || 0); v.bl = G.B; }
function angekommen(n) {
  buchen(n); if (n === 3) { stufe(4); return abend(1); } const v = kar().s.vd; K.sfx('tuer_auf'); H.folge(L('Austauschmotor laden und sichern', 'Погрузить мотор и привязать', 'Load the engine and strap it down'), Y.LADEN, (f) => { v.folge = f; K.sfx('gurt', { v: 0.8 }); K.sfx('tuer_zu', { d: 0.9 }); stufe(3); fahrt(3, 1); });
}
function abend() { const v = kar().s.vd ||= {}; neu({ n: 4 }); wetter('abend'); wagen(VAN, ...hof(), { bl: v.bl, Tc: 80 }); steh(true); vaterNeben(); const q = Y.S[4]; H.zeichneTafel(); dialog(q.N, q, () => { stufe(5); nachricht(); }); }
/** Auffahrunfall: hinten der Lkw, vorn auf den Kombi geschoben */
function wrack() { const B = K.BLECH.neu(), p = K.BLECH.profil(VAN); for (const [x, y, v] of [[-0.45, 0.6, 16], [0.3, 0.75, 17], [0, 1.15, 13], [0.72, 0.9, 12], [-0.75, 1.3, 9]]) K.BLECH.stoss(B, { x, y, z: p.e, dx: 0, dz: -1, v }, VAN); for (const [x, y, v] of [[0.5, 0.6, 13], [-0.3, 0.7, 14], [0.1, 0.95, 10]]) K.BLECH.stoss(B, { x, y, z: p.v, dx: 0, dz: 1, v }, VAN); return B; }
function nachricht() {
  const q = Y.S[5]; neu({ n: 5 }); wetter('tag', 1); const c = wagen(VAN, ...hof(), { bl: wrack() }); Object.assign(c.Z, { fest: 1, platt: [0, 1, 1, 0], rad: [0.3, 0.8, 0.9, 0.4], kw: 0, oel: 0.4 }); steh(true); const klingel = () => { for (let i = 0; i < 4; i++) K.sfx('piep', { d: i * 0.22 + (i > 1 ? 0.7 : 0), rate: 0.9, v: 0.5 }); }; setTimeout(klingel, 300);
  karte(q.karte, () => dialog(q.tel, { dunkel: 1 }, () => karte(q.karte2, () => { hin(figur(Y.TANTE), 1, 1.9); M.tante = 1; dialog(q.N, q, () => { stufe(6); abschied(); }); })), { de: 'Abheben', ru: 'Ответить', en: 'Pick up' });
}
function abschied() {
  const q = Y.S[6]; neu({ n: 6 }); wetter('tag'); wagen('octavia', ...hof()); steh(true); const f = rollstuhl(Y.VATER); hin(f, 1, 1.75, 0.3); const t = figur(Y.TANTE); hin(t, 1, 0.75, 0.55); { const G = H.G(), dx = -Math.sin(G.h), dz = -Math.cos(G.h); t.position.x -= dz * 0.75; t.position.z += dx * 0.75; }
  karte(q.karte, () => dialog(q.N, q, () => { K.sfx('tuer_auf'); K.sfx('tuer_zu', { d: 1.1 }); karte(q.schluss, fertig, { de: 'In die Werkstatt', ru: 'К мастерской', en: 'Into the workshop' }); }));
}
/** Vorgeschichte abschließen oder überspringen */
export function fertig() { const k = kar(), G = H.G(); ende(); H.zeichneTafel(); wetter('tag'); G.M = G.nav = null; if (G.c?.road) G.c.endRoad(); G.c = null; if (k?.s.vor) { k.uebergabe(); K.Werk.save(); } K.Werk.hin('werk', 'an'); }
/** Kunde auf dem Hof: Gespräch neben dem Wagen. Die Tafel zeichnet annahme_ui.js */
export function empfang(c) {
  const G = H.G(), k = kar(), V = K.VEHICLES[c.veh === 'ev' ? 'golf8' : c.veh]; if (M) ende(); else G.M?.weg?.(); G.M = null; const T0 = k.gespraech(c); K.Annahme.neuGp(); neu({ n: 'e', emp: 1 }); const r = (n) => K.Leute.hash(c.id, n), bl = r(40) < 0.3 && K.BLECH.profil(V.id) ? K.BLECH.zufall(V.id, ((q) => () => (q = q * 16807 % 2147483647) / 2147483647)(1 + Math.floor(r(41) * 1e9)), 1) : undefined; wagen(V.id, ...hof(), { km: c.km, bl }); steh(true); const p = T0.p, f = figur(p); f.userData.p = Y.VATER; /* spricht, wenn M.sprecher nicht die Tante ist */ hin(f, 1, 1.6);
  const fertigE = () => { K.Annahme.ende(T0); ende(); G.c = null; K.Werk.save(); K.Werk.hin('werk', T0.ok ? 'auf' : 'an'); }; M.zeichne = () => { const e = $('#st-tr'); e.hidden = false; e.classList.add('rede', 'emp'); H.box().classList.add('steh'); const m = M; K.Annahme.tafel(e, T0, fertigE, (s) => { if (M === m) m.redet = performance.now() + s * 1000; }); }; M.dia = { o: {} }; M.kunde = c; K.sfx('tuer_zu', { d: 0.3 }); H.zeichneTafel(); M.zeichne();
}
/** Der Betriebsprüfer am Tor: Begrüßung, danach geht es in der Werkstatt weiter */
export function finanz() {
  const G = H.G(), k = kar(), q = K.Amt.szene(k); if (M) ende(); else G.M?.weg?.(); neu({ n: 'f' }); wetter('morgen'); wagen('golf2', ...hof(), { km: 412000, bl: { ...K.BLECH.neu(), f: '#8a8e90' } }); steh(true); hin(figur(K.Amt.PRUEFER), 1, 1.7); H.zeichneTafel(); K.sfx('tuer_zu', { d: 0.3 }); karte(q.karte, () => dialog(q.N, q, () => { ende(); wetter('tag'); G.M = G.nav = null; if (G.c?.road) G.c.endRoad(); G.c = null; k.faStart(); K.Werk.save(); K.Amt.offen = 1; K.Werk.hin('werk', 'kas'); }));
}
/** Wagen fährt nicht mehr oder steckt fest: Papa hilft, der Abschnitt beginnt neu */
export function hilfe() { if (!M?.fahrt) return false; buchen(M.n); const n = M.n; H.G().M = null; fahrt(n); H.say(L('Papa ist mit dem Rad gekommen und hat geholfen. Der Abschnitt beginnt neu.', 'Отец прикатил на велосипеде и помог. Проедем этот кусок ещё раз.', 'Dad cycled over and helped you out. This part starts again.')); return true; }

/* ---------- je Rechenschritt ---------- */
export function takt(dt, t) {
  if (!M) return; const G = H.G(); if (G.steh) { for (const [i, f] of M.fig.entries()) { const u = f.userData, r = M.redet > t && (M.sprecher === 't') === (u.p === Y.TANTE) ? 1 : 0, q = t + i * 700; if (!u.sitz) { u.k.rotation.z = Math.sin(q / 900) * 0.015 + r * Math.sin(q / 130) * 0.025; u.k.rotation.y = Math.sin(q / 1700) * 0.1; } u.kopf.rotation.y = Math.sin(q / 1300) * 0.2; u.kopf.rotation.x = r * Math.sin(q / 110) * 0.05; } return; }
  if (!M.fahrt) return; M.m += G.v * dt; M.sperr = Math.max(0, M.sperr - dt); const F = Y.FAHRT, sag = (n, d = 7) => { sprechblase(T(Y.VATER.n), T(n.x), Y.VATER); M.sperr = d; }; if (M.sperr) return; const k = G.v * 3.6, z1 = (w) => { const n = M.wort?.[w] || 0; (M.wort ||= {})[w] = n + 1; return F[w][n % F[w].length]; };
  if (G.hitT > 1) return sag(z1(M.n === 3 ? 'knall' : 'tonne'), 10); if (G.F.ax * Math.sign(G.F.v || 1) < -6 && G.v > 3) return sag(z1(M.n === 3 ? 'hart' : 'leer'), 9); if (k > (G.lim || 50) + 20) return sag(z1('schnell'), 11); const z = F[M.n][M.i]; if (z && M.m > z[0]) { M.i++; sag(z[1], 8); }
}
export function kamera(cam, dt) { const G = H.G(); if (!M || !G.steh) return 0; const b = M.blick === 'tante' ? (M.n === 6 ? BLICK.person : BLICK.person) : BLICK[M.blick] || BLICK.person; return orbit(cam, dt, b, M, !!M.dia); }
