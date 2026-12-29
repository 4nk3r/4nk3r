/* Controller (Gamepad): Fahren mit analogen Pedalen, Menüs über den Fokus, 3D-Arbeitsplatz, Zeiger für Flächen, auf denen ein Werkzeug geführt wird.
   Quelle ist die Gamepad-Schnittstelle des Browsers oder nativ() aus der Android-Hülle. Tastennummern nach der Standardbelegung: 0 A, 1 B, 2 X, 3 Y, 4 LB, 5 RB, 6 LT, 7 RT, 8 Ansicht, 9 Menü, 10 L3, 11 R3, 12 bis 15 Steuerkreuz */
(function (g) {
  'use strict';
  const K = g.KFZ, { L, $, $$, store } = K, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), app = () => K.app, PID = 9071;
  let N = null, idx = -1, raf = 0, alt = [], tl = 0, an = false, S = null, dt = 0, name = '';

  /* ================= Zustand lesen ================= */
  /** Knüppel mit runder Totzone, dahinter wieder ab null */
  const kn = (x = 0, y = 0, tot = 0.14) => { const r = Math.hypot(x, y); if (r < tot) return [0, 0]; const k = Math.min(1, (r - tot) / (0.96 - tot)) / r; return [x * k, y * k]; }, zug = (v = 0) => (v < 0.03 ? 0 : Math.min(1, (v - 0.03) / 0.95));
  const pads = () => { try { return [...(navigator.getGamepads?.() || [])].filter((p) => p && p.connected !== false); } catch { return []; } }, wert = (b) => (typeof b === 'object' ? b.value || (b.pressed ? 1 : 0) : b || 0);
  /* Trigger: Originale melden eine Achse mit Ruhewert 0, Nachbauten auch Achsen mit Ruhewert -1 oder nur eine Taste.
     TG merkt sich je Gerät, welches Achsenpaar die Trigger sind und ob je ein Zwischenwert kam */
  let TG = null; const neuTG = (id) => ({ id, paar: null, art: [0, 0] /* 0 offen, 1 stufenlos, 2 nur an und aus */, v: [0, 0], roh: [0, 0], r: [0, 0], n: 0, lebt: [0, 0], warte: [0, 0], zw: {}, ex: [null, null], reg: [0, 0] });
  /** Achse gemeldet, aber tot: Bleibt sie bei gedrückter Triggertaste auf null und hat sich nie bewegt, gilt die Taste */
  const lebend = (w, taste, k) => { if (w === undefined) return taste; if (w > 0.03) TG.lebt[k] = 1; if (TG.lebt[k]) return w; TG.warte[k] = taste > 0.5 ? TG.warte[k] + dt : 0; return TG.warte[k] > 0.12 ? taste : w; };
  /** Welches von mehreren Achsenpaaren ruht bei -1? Ein Knüppel steht nie auf beiden Achsen zugleich am Anschlag, und seine zweite Achse steht dabei nie genau auf 0 */
  const ruhepaar = (a, P) => { for (const p of P) if (p.every((i) => a[i] !== undefined && (a[i] < -0.96 || a[i] === 0)) && p.some((i) => a[i] < -0.96)) TG.paar = p; return TG.paar; }, halb = (v) => (v + 1) / 2;
  /** Rohwerte beider Trigger bewerten. Springt ein Wert ohne Zwischenstufe auf Anschlag, wird der Weg über die Zeit nachgebildet: antippen dosiert, halten gibt voll */
  function zuege(l, r) { const F = angelernt();
    return [l, r].map((w, k) => { if (F?.[k]) { let x = ROH[F[k].key]; /* Android meldet 0, bis die Achse sich das erste Mal rührt */ if (x) TG.reg[k] = 1; else if (!TG.reg[k]) x = undefined; w = clamp(((x ?? F[k].r) - F[k].r) / (F[k].e - F[k].r), 0, 1); TG.art[k] = 1; } w = clamp(w || 0, 0, 1); if (w > 0.06 && w < 0.94) TG.art[k] = 1; else if (w >= 0.94 && TG.roh[k] <= 0.06 && !TG.art[k]) { TG.art[k] = 2; }
      if (w >= 0.94 && TG.roh[k] <= 0.06 && TG.art[k] === 2 && ++TG.n > 2) { if (!AL && !store.get('pultd2', 0)) { store.set('pultd2', 1); setTimeout(() => app()?.say?.(L('Vom Trigger kommt nur an und aus an. In den Einstellungen unter Controller einmal „Trigger anlernen", dann folgt das Pedal dem Finger.', 'Курок сообщает только «нажат» и «отпущен», а насколько, не говорит. В настройках, раздел «Контроллер», есть «Научить курки»: после этого педаль пойдёт за пальцем.')), 300); } }
      TG.roh[k] = w; if (TG.art[k] !== 2) return (TG.r[k] = F?.[k] ? (w < 0.015 ? 0 : Math.min(1, w / 0.985)) : zug(w)); const x = TG.r[k], z = w > 0.5 ? 1 : 0; return (TG.r[k] = z > x ? Math.min(1, x + dt * (x < 0.35 ? 1.9 : 0.85)) : Math.max(z, x - dt * 4.5)); });
  }
  /* Angelernte Trigger je Gerät: {key Kanal, r Ruhewert, e Anschlag}. Kanäle: a Android-Achse, x Achse im Browser, b analoge Taste, k Taste */
  let ROH = {}; const angelernt = () => store.get('pulttr', {})[name], NAMEN = { 0: 'X', 1: 'Y', 11: 'Z', 12: 'RX', 13: 'RY', 14: 'RZ', 15: 'HAT X', 16: 'HAT Y', 17: 'LTRIGGER', 18: 'RTRIGGER', 19: 'THROTTLE', 20: 'RUDDER', 21: 'WHEEL', 22: 'GAS', 23: 'BRAKE' }, kanal = (k) => (k[0] === 'a' ? NAMEN[k.slice(1)] || 'AXIS ' + k.slice(1) : k[0] === 'x' ? 'Axis ' + k.slice(1) : 'Button ' + k.slice(1));
  /** Mehrere Kanäle kommen für einen Trigger in Frage: der mit Zwischenwerten zählt, dann der bewegte, dann der erste */
  const bester = (C, v) => { C = C.filter((i) => v[i] !== undefined); for (const i of C) { const z = (TG.zw[i] ||= [0, 0]); if (v[i] > 0.03) z[0] = 1; if (v[i] > 0.06 && v[i] < 0.94) z[1] = 1; } return C.find((i) => TG.zw[i][1]) ?? C.find((i) => TG.zw[i][0]) ?? C[0]; };
  /** Unübliche Achsen (Drossel, Ruder, frei belegte): Bewegt sich eine stufenlos, während die Triggertaste gedrückt ist, gehört sie dazu */
  function fremdachse(b) { for (const [q, x] of Object.entries(ROH)) { const i = +q.slice(1); if (q[0] !== 'a' || i < 17 && i !== 2 || i === 17 || i === 18 || i === 22 || i === 23) continue; const z = (TG.zw[q] ||= { r: x, L: [new Set(), new Set()] }); if (!b[6] && !b[7]) { if (Math.abs(x - z.r) < 0.02 || x < -0.96) z.r = x; continue; } const k = b[6] && !b[7] ? 0 : b[7] && !b[6] ? 1 : -1; if (k >= 0 && !TG.ex[k] && Math.abs(x - z.r) > 0.05) { z.L[k].add(Math.round(x * 40)); if (z.L[k].size > 3) TG.ex[k] = { key: q, r: z.r, e: x < z.r ? -1 : 1 }; } } }
  const A_ = { X: 0, Y: 1, Z: 2, RZ: 3, RX: 4, RY: 5, LT: 6, RT: 7, BR: 8, GA: 9 };
  const VIER = (da) => [A_.Z, A_.RZ, A_.RX, A_.RY].every((i) => da >> i & 1);
  /** Bei jeder Meldung prüfen, nicht nur je Bild: Der Ruhewert -1 ist beim Drücken oft nur in einer einzigen Meldung zu sehen */
  function beleg(a, da) { if (!VIER(da)) return null; /* Bits 10 und 11: Die Hülle hat den Ruhewert zwischen zwei Bildern gesehen */ if (!TG.paar) TG.paar = da >> 10 & 1 ? [A_.Z, A_.RZ] : da >> 11 & 1 ? [A_.RX, A_.RY] : null; const p = TG.paar || ruhepaar(a, [[A_.Z, A_.RZ], [A_.RX, A_.RY]]); if (p && p.every((i) => a[i] < -0.96)) TG.halb = 1; return p; }
  /** Android: a[10] Achsen, da Bits der vorhandenen Achsen, Tasten als Feld. Ergebnis wie die Standardbelegung */
  function android(a, da, b) {
    const hat = (...L) => L.every((i) => da >> i & 1), v = a.map((x, i) => (da >> i & 1 ? x : undefined)); let l, r, st = hat(A_.Z, A_.RZ) ? [A_.Z, A_.RZ] : [A_.RX, A_.RY];
    if (hat(A_.LT, A_.RT) || hat(A_.BR, A_.GA)) [l, r] = [v[bester([A_.LT, A_.BR], v)], v[bester([A_.RT, A_.GA], v)]];
    fremdachse(b);
    if (VIER(da)) { /* vier Achsen: ein Paar ist der rechte Knüppel, das andere sind die Trigger. Ohne eigenen Treiber liegen sie bei Xbox-Nachbauten auf Z und RZ, bei Sony auf RX und RY */ const p = beleg(a, da) || (PS() ? [A_.RX, A_.RY] : [A_.Z, A_.RZ]); if (l === undefined || TG.paar) { st = p[0] === A_.Z ? [A_.RX, A_.RY] : [A_.Z, A_.RZ]; /* ohne Beleg für das Paar gilt nur die Taste, sonst gäbe ein Knüppel mit Spiel halbes Gas */ if (l === undefined && TG.paar) [l, r] = p.map((i) => (v[i] === 0 && !TG.halb ? 0 : halb(v[i]))); } }
    /* angelernte Trigger auf einem Knüppelpaar: das andere Paar ist der rechte Knüppel */ const F = (angelernt() || []).filter(Boolean).map((q) => q.key); if (F.some((q) => q === 'a11' || q === 'a14')) st = [A_.RX, A_.RY]; else if (F.some((q) => q === 'a12' || q === 'a13')) st = [A_.Z, A_.RZ];
    const T = [lebend(l, b[6], 0), lebend(r, b[7], 1)].map((w, k) => { const x = TG.ex[k], i = bester(k ? [A_.RT, A_.GA] : [A_.LT, A_.BR], v); return x && !(i !== undefined && TG.zw[i][1]) && !TG.paar ? (ROH[x.key] - x.r) / (x.e - x.r) : w; }), t = zuege(...T); return { ax: [v[0] || 0, v[1] || 0, v[st[0]] || 0, v[st[1]] || 0], b, t };
  }
  /** Browser ohne Standardbelegung (Nachbauten unter Linux und Android): Achsen lx, ly, LT, rx, ry, RT oder Trigger am Ende */
  function fremd(a, b) {
    if (a.length < 6) return { ax: a, b, t: zuege(b[6], b[7]) }; const p = ruhepaar(a, [[2, 5], [4, 5], [3, 4]]) || [2, 5], st = { 2: [3, 4], 4: [2, 3], 3: [2, 5] }[p[0]], q = [...b]; if (b.length <= 11) { /* Reihenfolge des Linux-Treibers: Ansicht, Menü, Xbox, L3, R3 */ [q[6], q[7], q[8], q[9], q[10], q[11]] = [0, 0, b[6], b[7], b[9], b[10]]; if (a.length > 7) { q[12] = a[7] < -0.5 ? 1 : 0; q[13] = a[7] > 0.5 ? 1 : 0; q[14] = a[6] < -0.5 ? 1 : 0; q[15] = a[6] > 0.5 ? 1 : 0; } }
    const F = (angelernt() || []).filter((w) => w?.key[0] === 'x').map((w) => +w.key.slice(1)), f = [2, 3, 4, 5].filter((i) => !F.includes(i)), s2 = F.length && f.length > 1 ? f : st; return { ax: [a[0], a[1], a[s2[0]], a[s2[1]]], b: q, t: zuege(...p.map((i) => (!TG.paar || a[i] === 0 ? 0 : halb(a[i])))) };
  }
  function lies() {
    let q; if (N) { name = N.id; if (TG?.id !== name) TG = neuTG(name); ROH = {}; for (const i in N.rest) ROH['a' + i] = N.rest[i]; N.b.forEach((w, i) => { ROH['k' + i] = w; }); q = android(N.a, N.da, N.b); } else { const P = pads(); if (!P.length) return null; const g0 = P.find((p) => p.index !== idx && p.buttons.some((x) => x.pressed)) || P.find((p) => p.index === idx) || P[0]; idx = g0.index; name = g0.id; if (TG?.id !== name) TG = neuTG(name); const b = g0.buttons.map(wert), a = [...g0.axes]; ROH = {}; a.forEach((w, i) => { ROH['x' + i] = w; }); b.forEach((w, i) => { ROH['b' + i] = w; }); q = g0.mapping === 'standard' ? { ax: a, b, t: zuege(b[6], b[7]) } : fremd(a, b); }
    const { ax: a, b, t } = q, [x, y] = kn(a[0], a[1]); let [rx, ry] = kn(a[2], a[3]), [lt, rt] = t; /* wahlweise Pedale auf dem rechten Knüppel: hoch Gas, runter Bremse */ const kp = store.get('pultp', 0) ? [Math.max(0, ry), Math.max(0, -ry)] : [0, 0];
    return { x, y, rx, ry, lt, rt, kp, b: Array.from({ length: 17 }, (_, i) => (i === 6 ? TG.roh[0] : i === 7 ? TG.roh[1] : b[i] || 0) > 0.5) };
  }
  const PS = () => /054c|playstation|dualshock|dualsense|sony|^wireless controller/i.test(name), TX = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'L3', 'R3'], TP = ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3'], ta = (i) => (PS() ? TP : TX)[i];
  const flanke = (i) => S.b[i] && !alt[i], ende = (i) => !S.b[i] && alt[i];
  function setze(v) { if (an === v) return; an = v; document.body.classList.toggle('pult', v); if (v) autoZ = ''; else { /* nichts Gehaltenes bleibt hängen, die Lenkung rechnet wieder für Tasten */ K.FahrPult?.ein(null); if (ged) loslassen(); if (zu) zauf(); bearb = null; weg(); hinweisWeg(); } K.FahrPult?.hilfe(); }

  /* ================= Rütteln ================= */
  function ruettel(stark, schwach, ms = 90) {
    if (!an || !store.get('pultv', true)) return; if (N) { g.KfzApp?.ruettel?.(Math.round(clamp(Math.max(stark, schwach * 0.6), 0, 1) * 255), ms); return; }
    const p = pads().find((q) => q.index === idx); try { p?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: clamp(stark, 0, 1), weakMagnitude: clamp(schwach, 0, 1) })?.catch?.(() => 0); } catch { /* ohne Motoren */ }
  }

  /* ================= Fokus ================= */
  const LEISTE = 'header,nav,#nav', WAHL = 'a[href],button,input,select,textarea,summary,[tabindex]', dlg = () => $('#dlg'), sicht = (e) => !!e && !e.hidden && e.getClientRects().length > 0;
  let ring = null, cur = null, sigA = '', rA = null, kA = '', bearb = null, ged = null; const letzt = new Map();
  const bereich = () => (dlg().open ? dlg() : sicht($('#st-kt')) ? $('#st-kt') : sicht($('#st-tr')) ? $('#st-tr') : document.body), schl = () => (dlg().open ? 'dlg' : location.hash);
  const sig = (e) => `${e.tagName}${e.classList.contains('gp') ? ' gp' : ''}|${e.id}|${JSON.stringify({ ...e.dataset })}|${e.getAttribute('href') || ''}|${e.id || Object.keys(e.dataset).length ? '' : (e.getAttribute('aria-label') || e.textContent || '').slice(0, 40)}`;
  const rollt = (e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (/auto|scroll/.test(s.overflowY) && p.scrollHeight > p.clientHeight + 4 || /auto|scroll/.test(s.overflowX) && p.scrollWidth > p.clientWidth + 4) return p; } return null; };
  /** Erreichbar: sichtbar und nicht von etwas anderem verdeckt. Was nur herausgerollt ist, zählt mit */
  function geht(e) {
    if (e.disabled || e.tabIndex < 0 || e.type === 'hidden' || e.closest('[inert],[aria-hidden=true]')) return false; const r = e.getBoundingClientRect(); if (r.width < 3 || r.height < 3) return false; const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.pointerEvents === 'none' && !e.closest('svg')) return false;
    const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return !e.classList.contains('gp') && !!(rollt(e) || document.documentElement.scrollHeight > innerHeight + 4 && getComputedStyle(e).position !== 'fixed');
    const o = document.elementFromPoint(x, y); if (!o || o === e || e.classList.contains('gp') && o.closest('.gp') /* Punkte dürfen sich überdecken */ || e.contains(o) || o.contains(e) && !o.matches('body,main,html') || o.closest('label')?.contains(e)) return true; const p = rollt(e); if (p) { const q = p.getBoundingClientRect(); if (y < q.top || y > q.bottom || x < q.left || x > q.right) return true; }
    /* Knöpfe aus Text oder Schaltbildteile können in der Mitte leer sein */ return [[0.25, 0.5], [0.75, 0.5], [0.5, 0.2], [0.5, 0.8]].some(([a, b]) => { const q = document.elementFromPoint(r.left + r.width * a, r.top + r.height * b); return q && (q === e || e.contains(q)); });
  }
  const liste = () => $$(WAHL, bereich()).filter(geht);
  function waehle(e, roll = 1) { cur = e; if (!e) return weg(); sigA = sig(e); kA = schl(); letzt.set(kA, sigA); try { e.focus({ preventScroll: true }); } catch { /* SVG ohne Fokus */ } if (roll && !e.classList.contains('gp')) { const r = e.getBoundingClientRect(), p = rollt(e), q = p ? p.getBoundingClientRect() : { top: 70, bottom: innerHeight - 20, left: 0, right: innerWidth }; if (r.top < q.top + 8 || r.bottom > q.bottom - 8 || r.left < q.left || r.right > q.right || r.top < 0 || r.bottom > innerHeight) e.scrollIntoView({ block: r.height > innerHeight * 0.6 ? 'nearest' : 'center', inline: 'nearest' }); } rahmen(); }
  const start = (Q) => { const a = document.activeElement; return Q.includes(a) && !a.classList.contains('x') ? a : Q.find((e) => e.matches('.btn.or')) && dlg().open ? Q.find((e) => e.matches('.btn.or')) : Q.find((e) => !e.classList.contains('x') && !e.closest(LEISTE)) || Q[0]; };
  /** Nach jedem Neuzeichnen der Seite den Fokus wiederfinden: gleiches Element, sonst das nächstgelegene */
  function halte() {
    if (cur && cur.isConnected && kA === schl() && sicht(cur) && bereich().contains(cur)) return rahmen(); if (bearb && !bearb.isConnected) bearb = null; const Q = liste(); if (!Q.length) { cur = null; return weg(); } const k = schl(), s = k === kA ? sigA : letzt.get(k), e = s && Q.find((q) => sig(q) === s); if (e) return waehle(e, 0);
    if (k === kA && rA) { const m = (q) => { const r = q.getBoundingClientRect(); return Math.hypot(r.left + r.width / 2 - rA.left - rA.width / 2, r.top + r.height / 2 - rA.top - rA.height / 2) + (q.classList.contains('x') ? 400 : 0); }; return waehle(Q.reduce((a, b) => (m(b) < m(a) ? b : a)), 0); } waehle(start(Q), 0);
  }
  function rahmen() {
    if (!cur) return weg(); const r = cur.getBoundingClientRect(), P = dlg().open ? dlg() : document.body; rA = r; if (!ring) { ring = document.createElement('div'); ring.id = 'pu-r'; ring.setAttribute('aria-hidden', 'true'); } if (ring.parentNode !== P) P.append(ring); ring.classList.toggle('edit', bearb === cur);
    ring.style.transform = `translate(${Math.round(r.left - 5)}px,${Math.round(r.top - 5)}px)`; ring.style.width = Math.round(r.width + 10) + 'px'; ring.style.height = Math.round(r.height + 10) + 'px'; ring.hidden = zeig && spitze === 'zeiger';
  }
  const weg = () => { if (ring) ring.hidden = true; };
  /** Nächstes Element in einer Richtung: Abstand in Fahrtrichtung, seitlicher Versatz zählt doppelt. R: Lage je Element */
  function ziel(c, dx, dy, Q, R) {
    const a = R.get(c), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let b = null, m = 1e9;
    for (const e of Q) { if (e === c) continue; const r = R.get(e), x = r.left + r.width / 2, y = r.top + r.height / 2, vor = dx ? (x - ax) * dx : (y - ay) * dy; if (vor < 4) continue; const kante = dx ? (dx > 0 ? r.left - a.right : a.left - r.right) : dy > 0 ? r.top - a.bottom : a.top - r.bottom; if (kante < -Math.min(dx ? r.width : r.height, dx ? a.width : a.height) * 0.6) continue; const quer = dx ? Math.max(0, r.top - a.bottom, a.top - r.bottom) : Math.max(0, r.left - a.right, a.left - r.right), mitte = dx ? Math.abs(y - ay) : Math.abs(x - ax), w = Math.max(0, kante) + quer * 2.4 + mitte * 0.25 + vor * 0.05 + (r.leiste === a.leiste ? 0 : 420); if (w < m && !e.contains(c) && !c.contains(e)) { m = w; b = e; } }
    return b;
  }
  const RI = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  /** Elemente, die von nirgends das nächste sind, hängen an ihrem nächsten Nachbarn, damit keines unerreichbar bleibt */
  function waise(dx, dy, Q, R) {
    if (Q.length > 170) return null; const da = new Set(); for (const e of Q) for (const [x, y] of RI) { const z = ziel(e, x, y, Q, R); if (z) da.add(z); } let b = null, m = 1e9; const mi = (e) => { const r = R.get(e); return [r.left + r.width / 2, r.top + r.height / 2]; };
    for (const o of Q) { if (o === cur || da.has(o)) continue; const [ox, oy] = mi(o); let n = null, d = 1e9; for (const e of da) { const [x, y] = mi(e), q = Math.hypot(x - ox, y - oy); if (q < d) { d = q; n = e; } } if (n !== cur || d >= m) continue; const [cx, cy] = mi(cur), h = Math.abs(ox - cx) > Math.abs(oy - cy); if (h ? dx === Math.sign(ox - cx) : dy === (Math.sign(oy - cy) || 1)) { m = d; b = o; } } return b;
  }
  function schritt(dx, dy) {
    if (bearb) return stelle(dx - dy); halte(); const Q = liste(); if (!Q.length) return; if (!cur) return waehle(start(Q)); if (!Q.includes(cur)) Q.push(cur); const R = new Map(Q.map((e) => { const r = e.getBoundingClientRect(); return [e, { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height, leiste: !!e.closest(LEISTE) }]; })); let b = waise(dx, dy, Q, R) || ziel(cur, dx, dy, Q, R);
    /* seitlich nichts mehr: weiter in Lesereihenfolge, so ist jedes Element erreichbar */ if (!b && dx) b = Q[Q.indexOf(cur) + dx];
    if (b) { waehle(b); K.sfx?.('tipp', { v: 0.12 }); } else roll(dx * 160, dy * 160);
  }
  const roll = (x, y) => { const p = cur && rollt(cur) || (dlg().open ? dlg() : document.scrollingElement); p.scrollBy(x, y); };
  const melde = (e, ...T) => T.forEach((t) => e.dispatchEvent(new Event(t, { bubbles: true })));
  function stelle(d) {
    const e = bearb; if (!e?.isConnected) { bearb = null; return; } if (e.tagName === 'SELECT') { let i = e.selectedIndex; do i += d > 0 ? -1 : 1; while (e.options[i]?.disabled); if (e.options[i]) e.selectedIndex = i; } else if (e.type === 'range') { const a = +(e.min || 0), b = +(e.max || 100), s = +e.step || (e.step === 'any' ? (b - a) / 100 : 1); e.value = clamp(+e.value + Math.sign(d) * Math.max(s, Math.round((b - a) / 25 / s) * s), a, b); melde(e, 'input'); } else if (e.type === 'number') { d > 0 ? e.stepUp() : e.stepDown(); melde(e, 'input'); } K.sfx?.('tipp', { v: 0.12 });
  }
  function fertig(ok) { const e = bearb; bearb = null; if (!e?.isConnected) return; if (e.tagName === 'SELECT') { if (!ok) e.selectedIndex = e._pu; else if (e.selectedIndex !== e._pu) melde(e, 'input', 'change'); } else if (e.type === 'range' || e.type === 'number') melde(e, 'change'); else if (!ok) e.blur(); }
  const klick = (e, x, y) => e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: g, detail: x === undefined ? 0 : 1, clientX: x, clientY: y })), taste = (e, t) => e.dispatchEvent(new KeyboardEvent(t, { key: ' ', bubbles: true, cancelable: true }));
  /** Drücken wirkt wie die Leertaste: Bauteile, die gehalten werden müssen, laufen bis zum Loslassen, alles andere wird angeklickt */
  function druck() {
    if (bearb) return fertig(1); halte(); const e = cur; if (!e) return; K.Sound?.unlock?.(); if (e.tagName === 'SELECT') { e._pu = e.selectedIndex; bearb = e; return rahmen(); } if (e.matches('input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]),textarea')) { bearb = e; e.focus(); if (!['range', 'number'].includes(e.type)) g.KfzApp?.tastatur?.(); return rahmen(); }
    if (!taste(e, 'keydown')) { ged = e; return; } ged = e; klick(e);
  }
  const loslassen = () => { const e = ged; ged = null; if (e?.isConnected) taste(e, 'keyup'); };
  const reiter = (d) => { const B = bereich(), G = ['[role=toolbar]', '[role=tablist]', '[role=radiogroup]'].map((q) => $$(q, B).find(sicht)).find(Boolean); if (!G) return; const Q = $$('button,[role=tab],[role=radio]', G).filter((e) => !e.disabled && !e.classList.contains('fehlt') && sicht(e)), i = Q.findIndex((e) => ['aria-pressed', 'aria-selected', 'aria-checked'].some((a) => e.getAttribute(a) === 'true')); if (Q.length) { const s = cur ? sig(cur) : '', drin = G.contains(cur), e = Q[(i + d + Q.length) % Q.length], z = sig(e); klick(e); const n = $$(WAHL, bereich()).find((q) => sig(q) === z); n?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); if (drin || !cur) { if (n) waehle(n, 0); } else if (!cur.isConnected) { const f = $$(WAHL, bereich()).find((q) => sig(q) === s); if (f) waehle(f, 0); } } };
  let inApp = 0; addEventListener('hashchange', () => { inApp++; });
  function zurueck() {
    if (bearb) return fertig(0); if (dlg().open) { const x = $('.x', dlg()); return x ? klick(x) : dlg().close(); } const h = location.hash; if (h === '#menue' || !h) return; if (h === '#stadt') return K.FahrPult?.aktion('pause'); if (h === '#platz' && $('#pl-x')) return klick($('#pl-x')); if (inApp > 0) { inApp -= 2; history.back(); } else location.hash = '#menue';
  }

  /* ================= Zeiger ================= */
  let zeig = false, spitze = 'fokus', Z = null, zx = 0, zy = 0, zu = null, fang = null, ueber = null, autoZ = '';
  { const E = Element.prototype, s = E.setPointerCapture, r = E.releasePointerCapture, h = E.hasPointerCapture; /* Der gerechnete Zeiger hat keinen Eintrag im Browser, sein Einfangen wird hier geführt */ E.setPointerCapture = function (id) { if (id === PID) { fang = this; return undefined; } return s.call(this, id); }; E.releasePointerCapture = function (id) { if (id === PID) { fang = null; return undefined; } return r.call(this, id); }; E.hasPointerCapture = function (id) { return id === PID ? fang === this : h.call(this, id); }; }
  const zev = (e, t, x = zx, y = zy, q = {}) => e?.dispatchEvent(new PointerEvent(t, { pointerId: PID, pointerType: 'mouse', isPrimary: true, bubbles: !/enter|leave/.test(t), cancelable: true, view: g, clientX: x, clientY: y, button: t === 'pointermove' ? -1 : 0, buttons: zu ? 1 : 0, pressure: zu ? 0.5 : 0, ...q }));
  function zeiger(v) { zeig = v; if (!v) { zauf(); if (ueber) zev(ueber, 'pointerleave'); ueber = null; if (Z) Z.hidden = true; spitze = 'fokus'; return; } if (!Z) { Z = document.createElement('div'); Z.id = 'pu-z'; Z.setAttribute('aria-hidden', 'true'); Z.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 2l15 11h-7l4 8-3 1.500-4-8-5 5z"/></svg>'; } const r = cur?.isConnected && cur.getBoundingClientRect(), c = $('#gr-v')?.getBoundingClientRect(); zx = c ? c.left + c.width / 2 : r ? r.left + r.width / 2 : innerWidth / 2; zy = c ? c.top + c.height / 2 : r ? r.top + r.height / 2 : innerHeight / 2; spitze = 'zeiger'; zlage(); }
  function zlage() { const P = dlg().open ? dlg() : document.body; if (Z.parentNode !== P) P.append(Z); Z.hidden = spitze !== 'zeiger'; Z.style.transform = `translate(${zx}px,${zy}px)`; }
  const unter = () => document.elementFromPoint(zx, zy);
  function zfahre(x, y) { if (!x && !y) return; spitze = 'zeiger'; const v = 260 + 900 * Math.hypot(x, y) ** 1.6; zx = clamp(zx + x * v * dt, 1, innerWidth - 2); zy = clamp(zy + y * v * dt, 1, innerHeight - 2); zlage(); const e = unter(); if (e !== ueber && !fang) { if (ueber?.isConnected) zev(ueber, 'pointerleave'); ueber = e; zev(e, 'pointerenter'); } zev(fang || e, 'pointermove'); }
  function zab() { if (zu) return; const e = unter(); if (!e) return; K.Sound?.unlock?.(); zu = e; zev(e, 'pointerdown'); }
  function zauf() { if (!zu) return; const a = zu, b = unter(), f = fang; zu = null; fang = null; if (a.isConnected) zev(f || b, 'pointerup'); if (!b || !(a === b || a.contains(b) || b.contains(a))) return; const w = b.closest('select,input,textarea'); if (w && w.matches('select,input:not([type=checkbox]):not([type=radio]),textarea')) { spitze = 'fokus'; waehle(w, 0); return druck(); } klick(b, zx, zy); }

  /* ================= 3D-Bild drehen ================= */
  let zieh = null; /** rechter Knüppel: Kamera, sonst Seite rollen */
  function umsehen() {
    const z = S.rt - S.lt, h = location.hash; if (dlg().open) { if (S.ry) roll(0, S.ry * dt * 1300); return; } if (h === '#platz' && K.PlatzM?.kamera) return void ((S.rx || S.ry || z) && K.PlatzM.kamera(S.rx * dt, S.ry * dt, z * dt)); if (h === '#stadt') return void K.FahrPult?.blick(S.rx * dt, S.ry * dt, z * dt);
    const c = $$('canvas.gr-c').find(sicht); if (!c || $('#ks-c')) { if (S.ry) roll(0, S.ry * dt * 1300); return; } if (z) c.dispatchEvent(new WheelEvent('wheel', { deltaY: -z * dt * 900, bubbles: true, cancelable: true }));
    if (S.rx || S.ry) { const r = c.getBoundingClientRect(); if (!zieh) { zieh = { c, x: r.left + r.width / 2, y: r.top + r.height / 2 }; zev(c, 'pointerdown', zieh.x, zieh.y); } zieh.x -= S.rx * dt * 420; zieh.y -= S.ry * dt * 300; zev(c, 'pointermove', zieh.x, zieh.y); } else if (zieh) { const q = zieh; zieh = null; fang = null; if (q.c.isConnected) { zev(q.c, 'pointermove', q.x + 9, q.y); zev(q.c, 'pointermove', q.x, q.y); zev(q.c, 'pointerup', q.x, q.y); } }
  }

  /* ================= Hinweise und Belegung ================= */
  let H = null, hT = 0; const gez = new Set();
  const HIN = () => ({
    fahrt: K.FahrPult?.hand() ? [[ta(7), L('Gas', 'Газ')], [ta(6), L('Bremse', 'Тормоз')], [ta(4), L('Kupplung halten', 'Сцепление')], [`${ta(1)} / ${ta(2)}`, L('Gang höher / zurück', 'Передачи вверх и вниз')], [ta(0), L('Starten, Tür', 'Завести, войти')], [ta(9), L('Pause', 'Пауза')]] : [[ta(7), L('Gas', 'Газ')], [ta(6), L('Bremse', 'Тормоз')], [ta(4), L('D und R', 'D или R')], [ta(3), L('Kamera', 'Вид')], [ta(0), L('Eintreten', 'Войти')], [ta(9), L('Pause', 'Пауза')]],
    road: [[ta(7), L('Gas', 'Газ')], [ta(6), L('Bremse', 'Тормоз')]],
    platz: [[ta(0), L('Arbeiten, bei Drehmoment und Öl halten', 'Работать, для затяжки и масла держать')], [`${ta(4)} / ${ta(5)}`, L('Werkzeug', 'Инструмент')], [L('rechter Knüppel', 'правый стик'), L('Kamera', 'Вид')], [`${ta(6)} / ${ta(7)}`, L('Zoom', 'Ближе, дальше')], [ta(1), L('Unterbrechen', 'Бросить')]],
    zeiger: [[L('linker Knüppel', 'левый стик'), L('Zeiger führen', 'Водить указателем')], [`${ta(0)} / ${ta(7)}`, L('Drücken', 'Нажать')], [L('Steuerkreuz', 'крестовина'), L('Knöpfe', 'Кнопки')], [ta(11), L('Zeiger aus', 'Спрятать указатель')]],
    menue: [[ta(0), L('Wählen', 'Выбрать')], [ta(1), L('Zurück', 'Назад')], [`${ta(4)} / ${ta(5)}`, L('Reiter', 'Соседняя вкладка')], [ta(11), L('Zeiger', 'Указатель')]],
  });
  function hinweis(k, immer) { if (!immer && gez.has(k)) return; gez.add(k); const P = dlg().open ? dlg() : document.body; if (!H) { H = document.createElement('div'); H.id = 'pu-h'; H.setAttribute('aria-hidden', 'true'); } if (H.parentNode !== P) P.append(H); H.innerHTML = HIN()[k].map(([a, b]) => `<span><b>${a}</b> ${b}</span>`).join(''); H.hidden = false; clearTimeout(hT); hT = setTimeout(hinweisWeg, 5200); }
  function hinweisWeg() { if (H) H.hidden = true; }
  const belegung = () => { const z = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`, K1 = L('Steuerkreuz', 'Крестовина'), li = L('Linker Knüppel', 'Левый стик'), re = L('Rechter Knüppel', 'Правый стик'); app().show(`<h2>${L('Belegung des Controllers', 'Что на какой кнопке')}</h2><div class="two"><div><h3>${L('Fahren', 'За рулём')}</h3><table class="live">${z(li, L('Lenken', 'Руль'))}${z(re, L('Umsehen', 'Оглядеться'))}${z(ta(7), L('Gas', 'Газ'))}${z(ta(6), L('Bremse, im Stand halten: rückwärts (Automatik)', 'Тормоз. На месте держать: задний ход (автомат)'))}${z(ta(4), L('Schaltgetriebe: Kupplung. Automatik: D und R', 'Механика: сцепление. Автомат: D или R'))}${z(ta(1), L('Gang höher', 'Передача вверх'))}${z(ta(2), L('Gang zurück', 'Передача вниз'))}${z(ta(0), L('Motor starten, Ort betreten', 'Завести, войти'))}${z(ta(3), L('Kamera wechseln', 'Другой вид'))}${z(ta(5), L('Hupe', 'Сигнал'))}${z(`${K1} ↑ →`, L('Licht, Fernlicht', 'Ближний и дальний'))}${z(`${K1} ↓`, L('Leerlauf', 'Нейтраль'))}${z(ta(8), L('Karte und Ziele', 'Карта и что делать'))}${z(ta(9), L('Pause', 'Пауза'))}</table></div>
    <div><h3>${L('Menüs und Werkstatt', 'В меню и в мастерской')}</h3><table class="live">${z(`${li}, ${K1}`, L('Auswahl bewegen', 'Ходить по кнопкам'))}${z(ta(0), L('Wählen. Drehmoment und Einfüllen: halten', 'Нажать. Затягивать и лить: держать'))}${z(ta(1), L('Zurück, Dialog schließen', 'Назад, закрыть окно'))}${z(`${ta(4)} / ${ta(5)}`, L('Werkzeug oder Reiter', 'Другой инструмент или вкладка'))}${z(re, L('Kamera drehen, Seite rollen', 'Повернуть вид, листать'))}${z(`${ta(6)} / ${ta(7)}`, L('Zoom', 'Ближе, дальше'))}${z(ta(3), L('Hinweise einblenden', 'Что делает эта кнопка'))}${z(ta(11), L('Zeiger ein und aus', 'Указатель: включить, убрать'))}${z(ta(9), L('Hauptmenü', 'Главное меню'))}</table><p class="note">${L('Auswahllisten und Regler: wählen, mit dem Steuerkreuz ändern, wieder wählen. In der Lackiererei führt der Zeiger das Werkzeug.', 'Списки и ползунки: выбрать, крестовиной поменять, нажать ещё раз. В малярном цехе инструментом водит указатель.')}</p></div></div>`, 1); };

  /* ================= Takt ================= */
  let wd = 0, wx = 0, wy = 0, kont = ''; const LK = { d: 1, n: 1.45, r: 2 };
  /** Knüppel und Steuerkreuz als Schritte: erster sofort, dann mit Wiederholung */
  function schritte(knueppel) { let x = (S.b[15] ? 1 : 0) - (S.b[14] ? 1 : 0), y = (S.b[13] ? 1 : 0) - (S.b[12] ? 1 : 0); if (!x && !y && knueppel) { if (Math.abs(S.x) > 0.5 && Math.abs(S.x) > Math.abs(S.y)) x = Math.sign(S.x); else if (Math.abs(S.y) > 0.5) y = Math.sign(S.y); } if (x && y) y = 0; if (x !== wx || y !== wy) { wx = x; wy = y; wd = 0.38; } else if (!x && !y || (wd -= dt) > 0) return; else wd = 0.1; if (x || y) { spitze = 'fokus'; if (zeig) zlage(); schritt(x, y); } }
  let ruT = 0, ow = 0;
  function fahrt(F) {
    const e = LK[store.get('pultl', 'n')] || LK.n; F.ein({ st: Math.sign(S.x) * Math.abs(S.x) ** e, gas: Math.max(S.rt, S.kp[1]), brk: Math.max(S.lt, S.kp[0]), kup: S.b[4] && F.hand() ? 1 : 0, an: 1 }); { const ry = store.get('pultp', 0) ? 0 : S.ry; if (S.rx || ry) F.blick(S.rx * dt, ry * dt, 0); }
    const O = F.orte(); if (O.length > 1) { if (flanke(15)) ow++; if (flanke(14)) ow--; } ow = O.length ? (ow + O.length) % O.length : 0; if (O.length) { cur = O[ow]; rahmen(); } else weg();
    if (flanke(0)) { if (O[ow]) { klick(O[ow]); ow = 0; } else F.aktion('start'); } if (flanke(1)) F.aktion('hoch'); if (flanke(2)) F.aktion('runter'); if (flanke(3)) F.aktion('cam'); if (flanke(4) && !F.hand()) F.aktion('wechsel'); if (flanke(5)) F.aktion('horn'); if (flanke(8)) F.aktion('karte'); if (flanke(9)) F.aktion('pause'); if (flanke(11)) F.aktion('mitte'); if (flanke(12)) F.aktion('licht'); if (flanke(13)) F.aktion('leer'); if (flanke(15) && O.length < 2) F.aktion('fern');
    if ((ruT -= dt) <= 0) { ruT = 0.09; const r = F.stoss(); if (r) ruettel(...r); }
  }
  /* ================= Trigger anlernen ================= */
  let AL = null;
  /** Ein Trigger wird langsam durchgedrückt und losgelassen. Der Kanal mit den meisten Zwischenwerten gewinnt, Ruhewert und Anschlag werden gemerkt */
  function lernen() {
    const e = $('#tl-t'); if (!e || !$('#dlg')?.open) { AL = null; return; } const A = AL; A.t += dt;
    const zeile = Object.entries(ROH).filter(([q]) => q[0] !== 'k' && q[0] !== 'b' || ROH[q]).map(([q, x]) => { const d = Math.abs(x - (A.erst[q] ??= x)) > 0.03; return `<span${d ? ' class="an"' : ''}>${kanal(q)} ${x.toFixed(2)}</span>`; }).join(''); if (A.t > (A.z || 0)) { A.z = A.t + 0.06; $('#tl-r').innerHTML = zeile; }
    if (A.ph > 1) return; if (A.ph < 0) { /* warten, bis alles ruht */ const s = JSON.stringify(Object.values(ROH).map((x) => Math.round(x * 25))); if (s !== A.s) { A.s = s; A.still = 0; } A.still += dt; if (A.still > 0.7) { A.ph = 0; A.neu(); } return; }
    let ruhig = 1, weit = 0; for (const [q, x] of Object.entries(ROH)) { if (/^(a0|a1|a15|a16|x0|x1)$/.test(q)) continue; const c = (A.K[q] ||= { s: x, n: new Set(), lo: x, hi: x, l: x }); c.n.add(Math.round(x * 50)); c.lo = Math.min(c.lo, x); c.hi = Math.max(c.hi, x); if (Math.abs(x - c.l) > 0.015) { c.l = x; A.still = 0; } if (c.hi - c.lo > 0.5) { weit = 1; if (Math.abs(x - c.s) > 0.12 && !(c.s === 0 && x < -0.9)) ruhig = 0; } }
    { const c = Object.entries(A.K).filter(([q]) => q !== A.erg[0]?.key).sort((a, b) => b[1].n.size - a[1].n.size || b[1].hi - b[1].lo - a[1].hi + a[1].lo)[0]; if (c) { const [q, k] = c, w = k.hi - k.lo > 0.05 ? Math.abs(ROH[q] - (k.s === 0 && k.lo < -0.9 ? k.lo : k.s)) / Math.max(1, k.hi - k.lo) : 0; $('#tl-b').style.width = Math.round(clamp(w, 0, 1) * 100) + '%'; } }
    A.still += dt; if (!weit || !ruhig || A.still < 0.4) return;
    const G = Object.entries(A.K).filter(([q, c]) => c.hi - c.lo > 0.5 && q !== A.erg[0]?.key).sort((a, b) => b[1].n.size - a[1].n.size)[0]; A.erg[A.ph] = null; if (G) { const [q, c] = G, r = ROH[q]; if (c.n.size > 5) A.erg[A.ph] = { key: q, r, e: Math.abs(c.hi - r) > Math.abs(c.lo - r) ? c.hi : c.lo, n: c.n.size }; } A.ph++; if (A.ph < 2) A.neu(); else gelernt();
  }
  function gelernt() {
    const A = AL, M = store.get('pulttr', {}), gut = A.erg.filter(Boolean).length; if (gut) M[name] = A.erg.map((q) => q && { key: q.key, r: q.r, e: q.e }); else delete M[name]; store.set('pulttr', M); TG = neuTG(name);
    $('#tl-t').innerHTML = A.erg.map((q, k) => `<b>${ta(6 + k)}</b>: ${q ? L(`stufenlos, ${q.n} Stellungen, Kanal ${kanal(q.key)}`, `плавно, ступеней ${q.n}, канал ${kanal(q.key)}`) : L('nur an und aus', 'только «нажат» и «отпущен»')}`).join('<br>') + `<br>${gut === 2 ? L('Gespeichert. Das Pedal steht jetzt genau dort, wo der Trigger steht.', 'Запомнили. Педаль теперь повторяет курок.') : L('Dieser Controller schickt in diesem Modus keine Zwischenstellungen. Kein Spiel kann daraus einen Pedalweg lesen. Modus wechseln (Schalter oder Tastenkombination laut Anleitung, oft X-Input) und neu anlernen. Hilft das nicht, bitte ein Bildschirmfoto dieses Fensters schicken.', 'В этом режиме контроллер не говорит, насколько нажат курок, и педаль плавной не станет. Переключите режим, как написано в инструкции к контроллеру (нужен X-Input), и попробуйте снова. Не вышло? Пришлите снимок этого окна.')}`; $('#tl-b').style.width = '0%'; $('#tl-n').hidden = false;
  }
  function anlernen() {
    if (!S) return app()?.say?.(L('Erst den Controller verbinden und eine Taste drücken.', 'Подключите контроллер и нажмите на нём что угодно.'));
    app().show(`<h2>${L('Trigger anlernen', 'Учим курки')}</h2><p id="tl-t" class="tl-t">${L('Trigger und Knüppel loslassen.', 'Уберите пальцы с курков и стиков.')}</p><div class="tl-b"><u id="tl-b"></u></div><p class="note">${kurz(name)}${N?.info ? ' · ' + N.info : ''}</p><div class="tl-r" id="tl-r"></div><div class="row"><button type="button" id="tl-n" hidden>${L('Noch einmal', 'Ещё раз')}</button></div>`); $('#tl-n').onclick = anlernen;
    const M = store.get('pulttr', {}); if (M[name]) { delete M[name]; store.set('pulttr', M); } TG = neuTG(name);
    AL = { ph: -1, t: 0, still: 0, erst: {}, erg: [], K: {}, neu() { this.K = {}; this.still = 0; $('#tl-t').textContent = L(`${ta(6 + this.ph)} langsam bis zum Anschlag drücken und wieder loslassen.`, `Медленно дожмите ${ta(6 + this.ph)} до конца и отпустите.`); } };
  }
  function takt(t) {
    raf = 0; dt = clamp((t - tl) / 1000, 0, 0.1); tl = t; S = lies(); if (!S) return getrennt(); da = 1; raf = requestAnimationFrame(takt); try { if (AL) lernen(); if (!AL || AL.ph > 1) bild(); } finally { alt = S.b; }
  }
  /** Meldung nur einmal, gleich ob das Ereignis oder das leere Bild zuerst kommt */
  function getrennt() { if (!da) return; da = 0; const f = K.FahrPult, p = an && f?.faehrt() && !dlg().open; setze(false); if (p) f.aktion('pause'); app()?.say?.(L('Controller getrennt', 'Контроллер пропал')); }
  function bild() {
    { const e = $('#he-pt'); if (e) e.innerHTML = [[ta(6), S.lt, 0], [ta(7), S.rt, 1]].map(([n, v, k]) => `<span><b>${n}</b><i><u style="width:${Math.round(v * 100)}%"></u></i>${Math.round(v * 100)} % ${['', L('stufenlos', 'плавно'), L('nur an und aus', 'только да или нет')][TG.art[k]]}</span>`).join(''); }
    if (S.b.some(Boolean) || S.lt > 0.03 || S.rt > 0.03 || Math.abs(S.x) + Math.abs(S.y) + Math.abs(S.rx) + Math.abs(S.ry) > 0.35) setze(true); if (!an) return;
    const F = K.FahrPult; if (K.Lade?.an() || !N && !document.hasFocus()) { F?.ein(null); if (ged) loslassen(); weg(); return; }
    const r = K.Road, road = !dlg().open && r?.R && app()?.S?.view === 'road' && location.hash === '#auftrag', f = !dlg().open && !!F?.faehrt(); if (!f) F?.ein(null); let k = 'menue';
    if (f) { k = 'fahrt'; if (zeig) zeiger(false); fahrt(F); }
    else {
      if (road) { k = 'road'; const ga = Math.max(S.rt, S.kp[1]), br = Math.max(S.lt, S.kp[0]); r.k.a = ga; r.k.b = br; r.k.p = 1; pult_ = 1; for (const [i, v] of [['#rd-a', ga], ['#rd-b', br]]) $(i)?.style.setProperty('--f', v); } else if (pult_ && r) { pult_ = 0; r.k.a = r.k.b = r.k.p = 0; }
      /* Karosserie: Bauteil antippen und Werkzeug führen, dafür kommt der Zeiger von selbst */ const ks = location.hash === '#karosserie' && $('#gr-v') ? '1' : ''; if (ks !== autoZ) { autoZ = ks; if (!!ks !== zeig) zeiger(!!ks); } if (flanke(11)) zeiger(!zeig);
      if (zeig) { k = 'zeiger'; zlage(); zfahre(S.x, S.y); const d = spitze === 'zeiger' && (S.b[0] || !road && S.b[7]); if (d && !zu && (flanke(0) || flanke(7))) zab(); else if (!d && zu) zauf(); } if (location.hash === '#platz' && !zeig) k = 'platz';
      schritte(!zeig); if (spitze === 'fokus') halte(); if (spitze === 'fokus' || !zeig) { if (flanke(0) && !zu) druck(); if (ende(0) && ged) loslassen(); } if (flanke(1)) zurueck(); if (flanke(4)) reiter(-1); if (flanke(5)) reiter(1); if (flanke(3)) hinweis(k, 1); if (flanke(9)) { if (location.hash === '#stadt') { if (!dlg().open) F?.aktion('pause'); else dlg().close(); } else if (dlg().open) dlg().close(); else if (location.hash === '#menue') K.Menue.einstellungen(); else location.hash = '#menue'; } if (!road && !(zeig && S.b[7])) umsehen();
    }
    if (k !== kont) { kont = k; hinweis(k); }
  }
  let pult_ = 0, da = 0; const los = () => { if (!raf) { tl = performance.now(); raf = requestAnimationFrame(takt); } };
  const kurz = (n) => String(n).replace(/\s*\(.*\)\s*/g, ' ').trim().slice(0, 40) || 'Controller';
  addEventListener('gamepadconnected', (e) => { if (N) return; los(); name = e.gamepad.id; app()?.say?.(`${L('Controller verbunden', 'Контроллер на связи')}: ${kurz(name)}`); });
  addEventListener('gamepaddisconnected', () => { if (!N && !pads().length) getrennt(); });
  /* Finger, Maus oder Tastatur übernehmen sofort wieder */ addEventListener('pointerdown', (e) => { if (e.isTrusted) { setze(false); if (zeig) zeiger(false); } }, true); addEventListener('keydown', (e) => { if (e.isTrusted && !bearb) setze(false); }, true);
  if (pads().length) los();
  K.Pult = {
    get an() { return an; }, ta: (i) => ta(i), ruettel, belegung, anlernen, get da() { return N ? kurz(N.id) : pads().length ? kurz((pads().find((p) => p.index === idx) || pads()[0]).id) : ''; },
    /** Android: Achsen in Tausendsteln [X, Y, Z, RZ, RX, RY, LTRIGGER, RTRIGGER, BRAKE, GAS], da Bits der vorhandenen Achsen, Tasten als Bits, rest alle Achsen des Geräts {Nummer: Tausendstel}, info Kennung. null: getrennt */ nativ(a, da, bits, id, rest, info) { const neu = !N; if (!a) { if (N) { N = null; getrennt(); } return; } N = { a: a.map((v) => v / 1000), da, b: Array.from({ length: 17 }, (_, i) => bits >> i & 1), id: id || 'Controller', info, rest: Object.fromEntries(Object.entries(rest || {}).map(([k, v]) => [k, v / 1000])) }; if (TG?.id !== N.id) TG = neuTG(N.id); beleg(N.a, da); if (neu) app()?.say?.(`${L('Controller verbunden', 'Контроллер на связи')}: ${kurz(N.id)}`); los(); },
    /** Für Prüfungen. lies(s): ein Bild der Dauer s auswerten */ dbg: { bild(s) { dt = s; S = lies(); if (AL) lernen(); return S; }, get AL() { return AL; }, lies(s) { dt = s; return lies(); }, get S() { return S; }, get TG() { return TG; }, liste, schritt, waehle, sig, get cur() { return cur; }, get zeig() { return zeig; } },
    /** Abschnitt in den Einstellungen */ felder() { const v = store.get('pultl', 'n'); return `<h3>${L('Controller', 'Контроллер')}</h3><p class="note">${this.da ? `${L('Verbunden', 'На связи')}: ${this.da.replace(/[<>&]/g, '')}` : L('Nicht verbunden. Per USB oder Bluetooth koppeln und eine Taste drücken.', 'Контроллера не видно. Подключите по USB или Bluetooth и нажмите любую кнопку.')}</p><div class="hm-e"><label class="pick">${L('Lenkung mit dem Knüppel', 'Как стик крутит руль')}<select id="he-pl">${[['d', L('direkt', 'один к одному')], ['n', L('normal', 'обычно')], ['r', L('ruhig um die Mitte', 'мягче у середины')]].map(([w, n]) => `<option value="${w}" ${w === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div><p class="note">${L('Der Balken muss dem Finger folgen. Füllt er sich von selbst, die Trigger einmal anlernen.', 'Полоска идёт за пальцем? Всё хорошо. Живёт своей жизнью? Научите курки один раз.')}</p><div class="pu-t" id="he-pt"></div><div class="row"><button type="button" id="he-pk">${L('Trigger anlernen', 'Научить курки')}</button></div><label class="ck"><input type="checkbox" id="he-pp" ${store.get('pultp', 0) ? 'checked' : ''}> ${L('Gas und Bremse auch auf dem rechten Knüppel (hoch und runter)', 'Газ и тормоз ещё и правым стиком, вверх и вниз')}</label><label class="ck"><input type="checkbox" id="he-pv" ${store.get('pultv', true) ? 'checked' : ''}> ${L('Vibration', 'Вибрация')}</label><div class="row"><button type="button" id="he-pb">${L('Belegung anzeigen', 'Показать все кнопки')}</button></div>`; },
    binde() { $('#he-pl').onchange = (e) => store.set('pultl', e.target.value); $('#he-pv').onchange = (e) => { store.set('pultv', e.target.checked); if (e.target.checked) ruettel(0.6, 0.6, 160); }; $('#he-pp').onchange = (e) => store.set('pultp', e.target.checked ? 1 : 0); $('#he-pb').onclick = belegung; $('#he-pk').onclick = anlernen; },
  };
})(globalThis);
