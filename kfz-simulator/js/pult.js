/* Controller (Gamepad): Fahren mit analogen Pedalen, Menüs über den Fokus, 3D-Arbeitsplatz, Zeiger für Flächen, auf denen ein Werkzeug geführt wird.
   Quelle ist die Gamepad-Schnittstelle des Browsers oder nativ() aus der Android-Hülle. Tastennummern nach der Standardbelegung: 0 A, 1 B, 2 X, 3 Y, 4 LB, 5 RB, 6 LT, 7 RT, 8 Ansicht, 9 Menü, 10 L3, 11 R3, 12 bis 15 Steuerkreuz */
(function (g) {
  'use strict';
  const K = g.KFZ, { L, $, $$, store } = K, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), app = () => K.app, PID = 9071;
  let N = null, idx = -1, raf = 0, alt = [], tl = 0, an = false, S = null, dt = 0, name = '';

  /* ================= Zustand lesen ================= */
  /** Knüppel mit runder Totzone, dahinter wieder ab null */
  const kn = (x = 0, y = 0, tot = 0.14) => { const r = Math.hypot(x, y); if (r < tot) return [0, 0]; const k = Math.min(1, (r - tot) / (0.96 - tot)) / r; return [x * k, y * k]; }, zug = (v = 0) => (v < 0.05 ? 0 : Math.min(1, (v - 0.05) / 0.9));
  const pads = () => { try { return [...(navigator.getGamepads?.() || [])].filter((p) => p && p.connected !== false); } catch { return []; } }, wert = (b) => (typeof b === 'object' ? b.value || (b.pressed ? 1 : 0) : b || 0);
  /* Trigger: Originale melden eine Achse mit Ruhewert 0, Nachbauten auch Achsen mit Ruhewert -1 oder nur eine Taste.
     TG merkt sich je Gerät, welches Achsenpaar die Trigger sind und ob je ein Zwischenwert kam */
  let TG = null; const neuTG = (id) => ({ id, paar: null, art: [0, 0] /* 0 offen, 1 stufenlos, 2 nur an und aus */, v: [0, 0], roh: [0, 0], r: [0, 0], n: 0, lebt: [0, 0], warte: [0, 0] });
  /** Achse gemeldet, aber tot: Bleibt sie bei gedrückter Triggertaste auf null und hat sich nie bewegt, gilt die Taste */
  const lebend = (w, taste, k) => { if (w === undefined) return taste; if (w > 0.03) TG.lebt[k] = 1; if (TG.lebt[k]) return w; TG.warte[k] = taste > 0.5 ? TG.warte[k] + dt : 0; return TG.warte[k] > 0.12 ? taste : w; };
  /** Welches von mehreren Achsenpaaren ruht bei -1? Ein Knüppel steht nie auf beiden Achsen zugleich am Anschlag, und seine zweite Achse steht dabei nie genau auf 0 */
  const ruhepaar = (a, P) => { for (const p of P) if (p.every((i) => a[i] !== undefined && (a[i] < -0.96 || a[i] === 0)) && p.some((i) => a[i] < -0.96)) TG.paar = p; return TG.paar; }, halb = (v) => (v + 1) / 2;
  /** Rohwerte beider Trigger bewerten. Springt ein Wert ohne Zwischenstufe auf Anschlag, wird der Weg über die Zeit nachgebildet: antippen dosiert, halten gibt voll */
  function zuege(l, r) {
    return [l, r].map((w, k) => { w = clamp(w || 0, 0, 1); if (w > 0.06 && w < 0.94) TG.art[k] = 1; else if (w >= 0.94 && TG.roh[k] <= 0.06 && !TG.art[k]) { TG.art[k] = 2; }
      if (w >= 0.94 && TG.roh[k] <= 0.06 && TG.art[k] === 2 && ++TG.n > 2) { if (!store.get('pultd', 0)) { store.set('pultd', 1); setTimeout(() => app()?.say?.(L('Die Trigger dieses Controllers melden nur an und aus. Gas und Bremse bauen sich daher weich auf. Stufenlos geht es mit dem rechten Knüppel, siehe Einstellungen.', 'Курки этого контроллера сообщают только «нажато». Поэтому газ и тормоз нарастают плавно. Точнее дозировать можно правым стиком, см. настройки.')), 300); } }
      TG.roh[k] = w; if (TG.art[k] !== 2) return (TG.r[k] = zug(w)); const x = TG.r[k], z = w > 0.5 ? 1 : 0; return (TG.r[k] = z > x ? Math.min(1, x + dt * (x < 0.35 ? 1.9 : 0.85)) : Math.max(z, x - dt * 4.5)); });
  }
  const A_ = { X: 0, Y: 1, Z: 2, RZ: 3, RX: 4, RY: 5, LT: 6, RT: 7, BR: 8, GA: 9 };
  const VIER = (da) => [A_.Z, A_.RZ, A_.RX, A_.RY].every((i) => da >> i & 1);
  /** Bei jeder Meldung prüfen, nicht nur je Bild: Der Ruhewert -1 ist beim Drücken oft nur in einer einzigen Meldung zu sehen */
  function beleg(a, da) { if (!VIER(da)) return null; /* Bits 10 und 11: Die Hülle hat den Ruhewert zwischen zwei Bildern gesehen */ if (!TG.paar) TG.paar = da >> 10 & 1 ? [A_.Z, A_.RZ] : da >> 11 & 1 ? [A_.RX, A_.RY] : null; const p = TG.paar || ruhepaar(a, [[A_.Z, A_.RZ], [A_.RX, A_.RY]]); if (p && p.every((i) => a[i] < -0.96)) TG.halb = 1; return p; }
  /** Android: a[10] Achsen, da Bits der vorhandenen Achsen, Tasten als Feld. Ergebnis wie die Standardbelegung */
  function android(a, da, b) {
    const hat = (...L) => L.every((i) => da >> i & 1), v = a.map((x, i) => (da >> i & 1 ? x : undefined)); let l, r, st = hat(A_.Z, A_.RZ) ? [A_.Z, A_.RZ] : [A_.RX, A_.RY];
    if (hat(A_.LT, A_.RT)) [l, r] = [v[A_.LT], v[A_.RT]]; else if (hat(A_.BR, A_.GA)) [l, r] = [v[A_.BR], v[A_.GA]];
    if (VIER(da)) { /* vier Achsen: ein Paar ist der rechte Knüppel, das andere sind die Trigger. Ohne eigenen Treiber liegen sie bei Xbox-Nachbauten auf Z und RZ, bei Sony auf RX und RY */ const p = beleg(a, da) || (PS() ? [A_.RX, A_.RY] : [A_.Z, A_.RZ]); if (l === undefined || TG.paar) { st = p[0] === A_.Z ? [A_.RX, A_.RY] : [A_.Z, A_.RZ]; /* ohne Beleg für das Paar gilt nur die Taste, sonst gäbe ein Knüppel mit Spiel halbes Gas */ if (l === undefined && TG.paar) [l, r] = p.map((i) => (v[i] === 0 && !TG.halb ? 0 : halb(v[i]))); } }
    const t = zuege(lebend(l, b[6], 0), lebend(r, b[7], 1)); return { ax: [v[0] || 0, v[1] || 0, v[st[0]] || 0, v[st[1]] || 0], b, t };
  }
  /** Browser ohne Standardbelegung (Nachbauten unter Linux und Android): Achsen lx, ly, LT, rx, ry, RT oder Trigger am Ende */
  function fremd(a, b) {
    if (a.length < 6) return { ax: a, b, t: zuege(b[6], b[7]) }; const p = ruhepaar(a, [[2, 5], [4, 5], [3, 4]]) || [2, 5], st = { 2: [3, 4], 4: [2, 3], 3: [2, 5] }[p[0]], q = [...b]; if (b.length <= 11) { /* Reihenfolge des Linux-Treibers: Ansicht, Menü, Xbox, L3, R3 */ [q[6], q[7], q[8], q[9], q[10], q[11]] = [0, 0, b[6], b[7], b[9], b[10]]; if (a.length > 7) { q[12] = a[7] < -0.5 ? 1 : 0; q[13] = a[7] > 0.5 ? 1 : 0; q[14] = a[6] < -0.5 ? 1 : 0; q[15] = a[6] > 0.5 ? 1 : 0; } }
    return { ax: [a[0], a[1], a[st[0]], a[st[1]]], b: q, t: zuege(...p.map((i) => (!TG.paar || a[i] === 0 ? 0 : halb(a[i])))) };
  }
  function lies() {
    let q; if (N) { name = N.id; if (TG?.id !== name) TG = neuTG(name); q = android(N.a, N.da, N.b); } else { const P = pads(); if (!P.length) return null; const g0 = P.find((p) => p.index !== idx && p.buttons.some((x) => x.pressed)) || P.find((p) => p.index === idx) || P[0]; idx = g0.index; name = g0.id; if (TG?.id !== name) TG = neuTG(name); const b = g0.buttons.map(wert), a = [...g0.axes]; q = g0.mapping === 'standard' ? { ax: a, b, t: zuege(b[6], b[7]) } : fremd(a, b); }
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
    fahrt: K.FahrPult?.hand() ? [[ta(7), L('Gas', 'Газ')], [ta(6), L('Bremse', 'Тормоз')], [ta(4), L('Kupplung halten', 'Сцепление')], [`${ta(1)} / ${ta(2)}`, L('Gang höher / zurück', 'Передача выше / ниже')], [ta(0), L('Starten, Tür', 'Пуск, вход')], [ta(9), L('Pause', 'Пауза')]] : [[ta(7), L('Gas', 'Газ')], [ta(6), L('Bremse', 'Тормоз')], [ta(4), L('D und R', 'D и R')], [ta(3), L('Kamera', 'Камера')], [ta(0), L('Eintreten', 'Войти')], [ta(9), L('Pause', 'Пауза')]],
    road: [[ta(7), L('Gas', 'Газ')], [ta(6), L('Bremse', 'Тормоз')]],
    platz: [[ta(0), L('Arbeiten, bei Drehmoment und Öl halten', 'Работать, момент и масло удерживать')], [`${ta(4)} / ${ta(5)}`, L('Werkzeug', 'Инструмент')], [L('rechter Knüppel', 'правый стик'), L('Kamera', 'Камера')], [`${ta(6)} / ${ta(7)}`, L('Zoom', 'Масштаб')], [ta(1), L('Unterbrechen', 'Прервать')]],
    zeiger: [[L('linker Knüppel', 'левый стик'), L('Zeiger führen', 'Вести указатель')], [`${ta(0)} / ${ta(7)}`, L('Drücken', 'Нажать')], [L('Steuerkreuz', 'крестовина'), L('Knöpfe', 'Кнопки')], [ta(11), L('Zeiger aus', 'Убрать указатель')]],
    menue: [[ta(0), L('Wählen', 'Выбрать')], [ta(1), L('Zurück', 'Назад')], [`${ta(4)} / ${ta(5)}`, L('Reiter', 'Вкладки')], [ta(11), L('Zeiger', 'Указатель')]],
  });
  function hinweis(k, immer) { if (!immer && gez.has(k)) return; gez.add(k); const P = dlg().open ? dlg() : document.body; if (!H) { H = document.createElement('div'); H.id = 'pu-h'; H.setAttribute('aria-hidden', 'true'); } if (H.parentNode !== P) P.append(H); H.innerHTML = HIN()[k].map(([a, b]) => `<span><b>${a}</b> ${b}</span>`).join(''); H.hidden = false; clearTimeout(hT); hT = setTimeout(hinweisWeg, 5200); }
  function hinweisWeg() { if (H) H.hidden = true; }
  const belegung = () => { const z = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`, K1 = L('Steuerkreuz', 'Крестовина'), li = L('Linker Knüppel', 'Левый стик'), re = L('Rechter Knüppel', 'Правый стик'); app().show(`<h2>${L('Belegung des Controllers', 'Кнопки контроллера')}</h2><div class="two"><div><h3>${L('Fahren', 'Вождение')}</h3><table class="live">${z(li, L('Lenken', 'Руль'))}${z(re, L('Umsehen', 'Осмотреться'))}${z(ta(7), L('Gas', 'Газ'))}${z(ta(6), L('Bremse, im Stand halten: rückwärts (Automatik)', 'Тормоз, стоя удерживать: назад (автомат)'))}${z(ta(4), L('Schaltgetriebe: Kupplung. Automatik: D und R', 'Механика: сцепление. Автомат: D и R'))}${z(ta(1), L('Gang höher', 'Передача выше'))}${z(ta(2), L('Gang zurück', 'Передача ниже'))}${z(ta(0), L('Motor starten, Ort betreten', 'Завести, войти в место'))}${z(ta(3), L('Kamera wechseln', 'Сменить камеру'))}${z(ta(5), L('Hupe', 'Гудок'))}${z(`${K1} ↑ →`, L('Licht, Fernlicht', 'Свет, дальний'))}${z(`${K1} ↓`, L('Leerlauf', 'Нейтраль'))}${z(ta(8), L('Karte und Ziele', 'Карта и цели'))}${z(ta(9), L('Pause', 'Пауза'))}</table></div>
    <div><h3>${L('Menüs und Werkstatt', 'Меню и мастерская')}</h3><table class="live">${z(`${li}, ${K1}`, L('Auswahl bewegen', 'Перемещать выбор'))}${z(ta(0), L('Wählen. Drehmoment und Einfüllen: halten', 'Выбрать. Момент и заливка: удерживать'))}${z(ta(1), L('Zurück, Dialog schließen', 'Назад, закрыть окно'))}${z(`${ta(4)} / ${ta(5)}`, L('Werkzeug oder Reiter', 'Инструмент или вкладка'))}${z(re, L('Kamera drehen, Seite rollen', 'Вращать камеру, листать'))}${z(`${ta(6)} / ${ta(7)}`, L('Zoom', 'Масштаб'))}${z(ta(3), L('Hinweise einblenden', 'Показать подсказки'))}${z(ta(11), L('Zeiger ein und aus', 'Указатель вкл./выкл.'))}${z(ta(9), L('Hauptmenü', 'Главное меню'))}</table><p class="note">${L('Auswahllisten und Regler: wählen, mit dem Steuerkreuz ändern, wieder wählen. In der Lackiererei führt der Zeiger das Werkzeug.', 'Списки и ползунки: выбрать, изменить крестовиной, снова нажать. В малярном цехе инструмент ведёт указатель.')}</p></div></div>`, 1); };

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
  function takt(t) {
    raf = 0; dt = clamp((t - tl) / 1000, 0, 0.1); tl = t; S = lies(); if (!S) return getrennt(); da = 1; raf = requestAnimationFrame(takt); try { bild(); } finally { alt = S.b; }
  }
  /** Meldung nur einmal, gleich ob das Ereignis oder das leere Bild zuerst kommt */
  function getrennt() { if (!da) return; da = 0; const f = K.FahrPult, p = an && f?.faehrt() && !dlg().open; setze(false); if (p) f.aktion('pause'); app()?.say?.(L('Controller getrennt', 'Контроллер отключён')); }
  function bild() {
    { const e = $('#he-pt'); if (e) e.innerHTML = [[ta(6), S.lt, 0], [ta(7), S.rt, 1]].map(([n, v, k]) => `<span><b>${n}</b><i><u style="width:${Math.round(v * 100)}%"></u></i>${Math.round(v * 100)} % ${['', L('stufenlos', 'плавно'), L('nur an und aus', 'только вкл./выкл.')][TG.art[k]]}</span>`).join(''); }
    if (S.b.some(Boolean) || S.lt > 0.03 || S.rt > 0.03 || Math.abs(S.x) + Math.abs(S.y) + Math.abs(S.rx) + Math.abs(S.ry) > 0.35) setze(true); if (!an) return;
    const F = K.FahrPult; if (K.Lade?.an() || !N && !document.hasFocus()) { F?.ein(null); if (ged) loslassen(); weg(); return; }
    const r = K.Road, road = !dlg().open && r?.R && app()?.S?.view === 'road' && location.hash === '#auftrag', f = !dlg().open && !!F?.faehrt(); if (!f) F?.ein(null); let k = 'menue';
    if (f) { k = 'fahrt'; if (zeig) zeiger(false); fahrt(F); }
    else {
      if (road) { k = 'road'; const ga = Math.max(S.rt, S.kp[1]), br = Math.max(S.lt, S.kp[0]); r.k.a = ga; r.k.b = br; pult_ = 1; for (const [i, v] of [['#rd-a', ga], ['#rd-b', br]]) $(i)?.style.setProperty('--f', v); } else if (pult_ && r) { pult_ = 0; r.k.a = r.k.b = 0; }
      /* Karosserie: Bauteil antippen und Werkzeug führen, dafür kommt der Zeiger von selbst */ const ks = location.hash === '#karosserie' && $('#gr-v') ? '1' : ''; if (ks !== autoZ) { autoZ = ks; if (!!ks !== zeig) zeiger(!!ks); } if (flanke(11)) zeiger(!zeig);
      if (zeig) { k = 'zeiger'; zlage(); zfahre(S.x, S.y); const d = spitze === 'zeiger' && (S.b[0] || !road && S.b[7]); if (d && !zu && (flanke(0) || flanke(7))) zab(); else if (!d && zu) zauf(); } if (location.hash === '#platz' && !zeig) k = 'platz';
      schritte(!zeig); if (spitze === 'fokus') halte(); if (spitze === 'fokus' || !zeig) { if (flanke(0) && !zu) druck(); if (ende(0) && ged) loslassen(); } if (flanke(1)) zurueck(); if (flanke(4)) reiter(-1); if (flanke(5)) reiter(1); if (flanke(3)) hinweis(k, 1); if (flanke(9)) { if (location.hash === '#stadt') { if (!dlg().open) F?.aktion('pause'); else dlg().close(); } else if (dlg().open) dlg().close(); else if (location.hash === '#menue') K.Menue.einstellungen(); else location.hash = '#menue'; } if (!road && !(zeig && S.b[7])) umsehen();
    }
    if (k !== kont) { kont = k; hinweis(k); }
  }
  let pult_ = 0, da = 0; const los = () => { if (!raf) { tl = performance.now(); raf = requestAnimationFrame(takt); } };
  const kurz = (n) => String(n).replace(/\s*\(.*\)\s*/g, ' ').trim().slice(0, 40) || 'Controller';
  addEventListener('gamepadconnected', (e) => { if (N) return; los(); name = e.gamepad.id; app()?.say?.(`${L('Controller verbunden', 'Контроллер подключён')}: ${kurz(name)}`); });
  addEventListener('gamepaddisconnected', () => { if (!N && !pads().length) getrennt(); });
  /* Finger, Maus oder Tastatur übernehmen sofort wieder */ addEventListener('pointerdown', (e) => { if (e.isTrusted) { setze(false); if (zeig) zeiger(false); } }, true); addEventListener('keydown', (e) => { if (e.isTrusted && !bearb) setze(false); }, true);
  if (pads().length) los();
  K.Pult = {
    get an() { return an; }, ta: (i) => ta(i), ruettel, belegung, get da() { return N ? kurz(N.id) : pads().length ? kurz((pads().find((p) => p.index === idx) || pads()[0]).id) : ''; },
    /** Android: Achsen in Tausendsteln [X, Y, Z, RZ, RX, RY, LTRIGGER, RTRIGGER, BRAKE, GAS], da Bits der vorhandenen Achsen, Tasten als Bits. null: getrennt */ nativ(a, da, bits, id) { const neu = !N; if (!a) { if (N) { N = null; getrennt(); } return; } N = { a: a.map((v) => v / 1000), da, b: Array.from({ length: 17 }, (_, i) => bits >> i & 1), id: id || 'Controller' }; if (TG?.id !== N.id) TG = neuTG(N.id); beleg(N.a, da); if (neu) app()?.say?.(`${L('Controller verbunden', 'Контроллер подключён')}: ${kurz(N.id)}`); los(); },
    /** Für Prüfungen. lies(s): ein Bild der Dauer s auswerten */ dbg: { lies(s) { dt = s; return lies(); }, get S() { return S; }, get TG() { return TG; }, liste, schritt, waehle, sig, get cur() { return cur; }, get zeig() { return zeig; } },
    /** Abschnitt in den Einstellungen */ felder() { const v = store.get('pultl', 'n'); return `<h3>${L('Controller', 'Контроллер')}</h3><p class="note">${this.da ? `${L('Verbunden', 'Подключён')}: ${this.da.replace(/[<>&]/g, '')}` : L('Nicht verbunden. Per USB oder Bluetooth koppeln und eine Taste drücken.', 'Не подключён. Соедините по USB или Bluetooth и нажмите любую кнопку.')}</p><div class="hm-e"><label class="pick">${L('Lenkung mit dem Knüppel', 'Руль на стике')}<select id="he-pl">${[['d', L('direkt', 'прямой')], ['n', L('normal', 'обычный')], ['r', L('ruhig um die Mitte', 'мягкий у центра')]].map(([w, n]) => `<option value="${w}" ${w === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div><p class="note">${L('Trigger drücken: Der Balken zeigt, was der Controller meldet. Füllt er sich von selbst statt mit dem Finger, hat der Controller oft einen zweiten Modus (Schalter X oder Xbox), der stufenlos arbeitet.', 'Нажмите курки: полоска показывает, что передаёт контроллер. Если она нарастает сама, а не за пальцем, у таких контроллеров часто есть второй режим (переключатель X или Xbox) с плавными курками.')}</p><div class="pu-t" id="he-pt"></div><label class="ck"><input type="checkbox" id="he-pp" ${store.get('pultp', 0) ? 'checked' : ''}> ${L('Gas und Bremse auch auf dem rechten Knüppel (hoch und runter)', 'Газ и тормоз также на правом стике (вверх и вниз)')}</label><label class="ck"><input type="checkbox" id="he-pv" ${store.get('pultv', true) ? 'checked' : ''}> ${L('Vibration', 'Вибрация')}</label><div class="row"><button type="button" id="he-pb">${L('Belegung anzeigen', 'Показать кнопки')}</button></div>`; },
    binde() { $('#he-pl').onchange = (e) => store.set('pultl', e.target.value); $('#he-pv').onchange = (e) => { store.set('pultv', e.target.checked); if (e.target.checked) ruettel(0.6, 0.6, 160); }; $('#he-pp').onchange = (e) => store.set('pultp', e.target.checked ? 1 : 0); $('#he-pb').onclick = belegung; },
  };
})(globalThis);
