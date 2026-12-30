/* Karosserie: Schäden, Bauteile, Preise und Teilehandel ohne Oberfläche (in node prüfbar).
   Fahrzeugkoordinaten wie in den 3D-Modellen: x rechts, y oben, Nullpunkt zwischen den Achsen am Boden, vorn ist −z. Längen in m, Schadentiefen in mm.
   Schadenfeld und Zoneneinteilung stehen noch einmal gleichlautend als Shader in blech3d.js. Änderungen immer an beiden Stellen. */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), t = (de, ru, en) => ({ de, ru, en }), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  /* art: blech, plast, lampe. zu: von innen nicht zugänglich. schw: geschweißt. eur: Teilepreis netto eines Kleinwagens, aw: Aus- und Einbau, gr: sperriges Teil */
  const z = (id, n, art, eur, aw, o) => ({ id, n, art, eur, aw, zu: 0, schw: 0, gr: 1, ...o });
  const ZONEN = [null,
    z('stf', t('Stoßfänger vorn', 'Передний бампер', 'Front bumper'), 'plast', 165, 8), z('hb', t('Motorhaube', 'Капот', 'Bonnet'), 'blech', 185, 6, { liegt: 1 }),
    z('kvl', t('Kotflügel vorn links', 'Левое переднее крыло', 'Front left wing'), 'blech', 78, 10), z('kvr', t('Kotflügel vorn rechts', 'Правое переднее крыло', 'Front right wing'), 'blech', 78, 10),
    z('tvl', t('Tür vorn links', 'Левая передняя дверь', 'Front left door'), 'blech', 285, 14), z('tvr', t('Tür vorn rechts', 'Правая передняя дверь', 'Front right door'), 'blech', 285, 14),
    z('thl', t('Tür hinten links', 'Левая задняя дверь', 'Rear left door'), 'blech', 265, 14), z('thr', t('Tür hinten rechts', 'Правая задняя дверь', 'Rear right door'), 'blech', 265, 14),
    z('swl', t('Seitenwand links', 'Левая боковина', 'Left rear quarter'), 'blech', 330, 62, { zu: 1, schw: 1 }), z('swr', t('Seitenwand rechts', 'Правая боковина', 'Right rear quarter'), 'blech', 330, 62, { zu: 1, schw: 1 }),
    z('da', t('Dach', 'Крыша', 'Roof'), 'blech', 480, 92, { schw: 1, liegt: 1 }), z('kl', t('Heckklappe', 'Крышка багажника', 'Tailgate'), 'blech', 310, 12), z('sth', t('Stoßfänger hinten', 'Задний бампер', 'Rear bumper'), 'plast', 155, 8),
    z('sll', t('Schweller links', 'Левый порог', 'Left sill'), 'blech', 72, 46, { zu: 1, schw: 1 }), z('slr', t('Schweller rechts', 'Правый порог', 'Right sill'), 'blech', 72, 46, { zu: 1, schw: 1 }),
    z('lvl', t('Scheinwerfer links', 'Левая фара', 'Left headlight'), 'lampe', 135, 3, { gr: 0 }), z('lvr', t('Scheinwerfer rechts', 'Правая фара', 'Right headlight'), 'lampe', 135, 3, { gr: 0 }), z('lhl', t('Rückleuchte links', 'Левый задний фонарь', 'Left tail light'), 'lampe', 62, 2, { gr: 0 }), z('lhr', t('Rückleuchte rechts', 'Правый задний фонарь', 'Right tail light'), 'lampe', 62, 2, { gr: 0 })];
  const NR = {}; ZONEN.forEach((q, i) => { if (q) { q.i = i; NR[q.id] = i; } });

  /* ---------- Aufteilung der Karosserie ----------
     f Kotflügel/Tür, m Tür vorn/hinten, r Tür/Seitenwand (z); hz Ende der Haube; bv, bh Tiefe der Stoßfänger; by, ry ihre Oberkante; gy Gürtellinie, dy Dachkante, sy Oberkante Schweller, hx halbe Breite Haube, kx Heckklappe, kz Beginn der Heckklappe, ky Unterkante; m === r: Zweitürer */
  /* an den Modellen abgelesene Fugen: [f, m, r (0: Zweitürer), gy, Länge der Heckklappe, Lackfarbe des Modells falls nicht aus der Liste, Oberkante Stoßfänger bei Frontlenkern] */
  const FUGEN = { golf2: [-0.77, 0.42, 0, 0.94, 0.42], golf3: [-0.88, 0.23, 1.08, 0.95, 0.42], golf4: [-0.88, 0.44, 0, 0.95, 0.42], golf8: [-0.87, 0.24, 1.2, 1.0, 0.42], w124: [-0.73, 0.5, 0, 0.93, 0.8], ce124: [-0.73, 0.5, 0, 0.93, 0.8], e46: [-0.78, 0.55, 0, 0.92, 0.85], m3: [-0.73, 0.55, 0, 0.97, 0.85], a4: [-0.85, 0.22, 1.14, 0.96, 0.42], astra: [-0.8, 0.53, 0, 1.04, 0.42], focus: [-0.9, 0.21, 1.15, 1.05, 0.42], focusst: [-0.85, 0.22, 1.12, 1.06, 0.42], octavia: [-0.88, 0.2, 1.25, 1.02, 0.42], felicia: [-0.75, 0.25, 1.05, 0.96, 0.42], milano: [-0.77, 0.47, 0, 0.95, 0.42], lasley: [-0.73, 0.28, 0, 0.84, 0.42], asti: [-0.8, 0.27, 1.12, 0.91, 0.42], libeccio: [-0.7, 0.5, 0, 0.92, 0.6], kiri86: [-0.75, 0.3, 1.08, 0.94, 0.95], kiri10: [-1, 0.25, 1.18, 1.08, 0.8],
    sialia: [-0.66, 0.28, 1.15, 0.88, 0.42], sigil: [-0.97, 0.42, 0, 1.06, 0.42], ace: [-0.9, 0.22, 1.1, 1.07, 0.42], compact: [-0.52, 0.6, 0, 1.08, 0.35], urban: [-0.85, 0.15, 1.1, 1.08, 0.42], e36: [-0.82, 0.5, 0, 0.86, 0.35], bmw1: [-0.7, 0.5, 0, 1.02, 0.42, '#bcbcbc'], phoenix: [-0.55, 0.83, 0, 0.93, 0.6], mustang: [-0.6, 0.66, 0, 0.98, 0.5, '#0018c0'], exterm: [-0.75, 0.8, 0, 0.93, 0.9], saba: [-0.6, 0.35, 0, 0.95, 0.8, '#050505'], negot: [-0.8, 0.3, 1.1, 0.98, 1.05], fairh: [-0.65, 0.25, 1.1, 0.97, 1.05], riverside: [-0.62, 0.22, 1.05, 0.9, 1.05], doutrive: [-0.75, 0.42, 0, 0.9, 0.18], eugene: [-0.42, 0.5, 0, 1.26, 0.2], bokaroo: [-0.52, 0.35, 0, 1.25, 0.3], conquer: [-0.65, 0.45, 0, 1.12, 0.18], lightb: [-0.7, 0.28, 0, 1.24, 0.18], sprinter: [-1.35, -0.4, 0, 0, 0.15, '#dcdcdc'], ducato: [-1.3, -0.32, 0, 0, 0.15, '#9c2424'], vwt3: [-1.95, -0.82, 0, 0, 0.3, '#78540c'], shvan: [-1.4, -0.5, 0, 0, 0.2], frvan: [-1.1, -0.8, 0, 0, 0.2], ambulanz: [-1.2, -0.2, 0, 0, 0.2, '#909090'], post: [-1.35, -0.28, 0, 1.3, 0.2, '#0c306c'],
    abschlepp: [-2.95, -1.48, 0, 0, 0.2, '#fca800', 0.85], bus: [-4.95, -3.95, 0, 0, 0.2, null, 1.16], dafcf: [-2.75, -1.15, 0, 0, 0.2, '#d8d8d8', 1.2], lct: [-2.85, -1.1, 0, 0, 0.12, null, 0.75], lct07: [-2.7, -1.1, 0, 0, 0.12, null, 0.75], md: [-1.45, -0.35, 0, 0, 0.2], muell: [-3.3, -1.9, 0, 0, 0.2, '#cccccc', 1.0], scania: [-2.95, -1.2, 0, 0, 0.2, null, 1.0], scania4: [-2.95, -0.95, 0, 0, 0.2, '#c4c4c4', 1.0], stadtbus: [-4.45, -3.35, 0, 0, 0.2, '#e4e4e2', 0.9] };
  /* Maße der eigenen Modelle [L, B, H, wb, r, vo]: modelle.js selbst wird erst mit der Stadt geladen (Prüfung in test/blech.test.js) */
  const MASS = { golf2: [3.985, 1.665, 1.415, 2.475, 0.285, 2.008], w124: [4.74, 1.74, 1.43, 2.8, 0.312, 2.24], golf3: [4.02, 1.695, 1.42, 2.475, 0.295, 2.027], e46: [4.471, 1.739, 1.415, 2.725, 0.315, 2.118], a4: [4.703, 1.826, 1.425, 2.808, 0.325, 2.234], astra: [4.419, 1.814, 1.51, 2.685, 0.32, 2.233], focus: [4.358, 1.823, 1.484, 2.648, 0.318, 2.194], octavia: [4.659, 1.814, 1.465, 2.68, 0.32, 2.23], golf8: [4.284, 1.789, 1.455, 2.636, 0.32, 2.163], ev: [4.26, 1.81, 1.56, 2.77, 0.35, 2.175] };
  function profil(id) {
    if (profil.m?.[id]) return profil.m[id]; const M = MASS[id], q = K.FREMDE?.[id] || M && { L: M[0], B: M[1], H: M[2], wb: M[3], r: M[4], vo: M[5] }; if (!q) return null; const V = K.VEHICLES?.[id] || {}, W = q.wb / 2, v = -q.vo, e = q.L - q.vo, H = q.H, kasten = V.kl === 'bus' || V.kl === 'lkw', A = FUGEN[id], zwei = A ? !A[2] : kasten, f = A ? A[0] : -W + q.r + 0.12, r0 = W - q.r * 0.55, p = { v, e, B: q.B, H, W, r: 0, r0: q.r, f, bv: 0.42, bh: 0.36, by: 0.4 * H + 0.02, ry: 0.42 * H + 0.02, gy: 0.69 * H, dy: 0.9 * H, sy: 0.3, hx: q.B * 0.405, hz: f + 0.35, kx: q.B * 0.38, kz: e - 0.42, ky: 0.46 * H, zwei };
    p.m = A ? A[1] : zwei ? f + 1.22 : f + (r0 - f) * 0.54; p.r = zwei ? p.m : A ? A[2] : r0; if (kasten) Object.assign(p, { kasten, by: 0.6, ry: 0.55, gy: 0.95 * H, dy: 0.95 * H, hz: v + 0.95, kz: e - 0.15, kx: q.B * 0.46, ky: 0.6 }); if (A?.[3]) p.gy = A[3]; if (A) p.kz = e - A[4]; p.col = A?.[5]; if (A?.[6]) Object.assign(p, { fl: 1, by: A[6], hz: v + 0.4, nurKabine: ['dafcf', 'scania', 'scania4', 'abschlepp'].includes(id) }); else if (id === 'md') p.hz = -1.5; p.L = q.lp ? [[-q.lp[0], q.lp[1], q.lp[2]], [q.lp[0], q.lp[1], q.lp[2]], [-q.lp[3], q.lp[4], q.lp[5]], [q.lp[3], q.lp[4], q.lp[5]]] : [[-0.36 * q.B, 0.45 * H, v + 0.12], [0.36 * q.B, 0.45 * H, v + 0.12], [-0.4 * q.B, 0.55 * H, e - 0.1], [0.4 * q.B, 0.55 * H, e - 0.1]];
    (profil.m = profil.m || {})[id] = p; return p;
  }
  /** Zone eines Punktes. Türrahmen zählen zur Tür, die hintere Dachsäule zur Seitenwand, die vordere zum Dach */
  function zone(x, y, z, p) {
    if (y > p.dy && z > p.hz) return 11; const s = x > 0 ? 1 : 0, a = Math.abs(x); if (z < p.v + p.bv && y < p.by) return 1; if (z > p.e - p.bh && y < p.ry) return 13; if (z < p.hz && a < p.hx && y > p.by) return 2; if (z > p.kz && a < p.kx && y > p.ky) return 12;
    if (y < p.sy && z > p.f && z < Math.max(p.r, p.f + 0.6)) return 14 + s; if (y > p.gy + 0.08 && z < p.f) return 11; return z < p.f ? 3 + s : z < p.m ? 5 + s : z < p.r ? 7 + s : 9 + s;
  }
  /** Außenfläche eines Bauteils: u 0..1 von links nach rechts von außen gesehen, v 0..1 von unten nach oben (liegende Teile: von vorn nach hinten). Liefert Punkt, w und h in m */
  function flaeche(i, p) {
    const q = ZONEN[i], B = p.B / 2, l = q.id.endsWith('l') && !['kl'].includes(q.id), seite = (z0, z1, y0, y1) => ({ w: z1 - z0, h: y1 - y0, p: (u, v) => [l ? -B : B, y0 + (y1 - y0) * v, l ? z0 + (z1 - z0) * u : z1 - (z1 - z0) * u] }), quer = (x, y0, y1, z, s) => ({ w: 2 * x, h: y1 - y0, p: (u, v) => [s * x * (1 - 2 * u), y0 + (y1 - y0) * v, z] });
    if (i === 1) return quer(B * 0.98, 0.24, p.by, p.v + 0.04, 1); if (i === 13) return quer(B * 0.98, 0.26, p.ry, p.e - 0.04, -1); if (i === 2 && p.fl) return quer(p.hx, p.by, Math.min(p.by + 0.95, p.gy), p.v + 0.06, 1); if (i === 2) { const e = p.kasten ? p.hz : p.f - 0.08, l = e - p.v - 0.15; return { w: 2 * p.hx, h: l, p: (u, v) => [p.hx * (1 - 2 * u), p.by + (p.gy - p.by) * (0.45 + 0.5 * v), p.v + 0.15 + l * v] }; }
    if (i === 11) return { w: 2 * p.hx, h: Math.max(0.8, p.r - p.f), p: (u, v) => [p.hx * (1 - 2 * u), p.H, p.f + 0.3 + (p.r - p.f) * v] }; if (i === 12) return quer(p.kx, p.ky, p.gy, p.e - 0.1, -1); if (i < 5) return seite(p.v + p.bv * 0.7, p.f, p.sy + 0.1, p.gy * 0.98); if (i < 7) return seite(p.f, p.m, p.fl ? p.by : p.sy, p.gy); if (i < 9) return seite(p.m, Math.max(p.r, p.m + 0.5), p.sy, p.gy); if (i < 11) return seite(p.r, p.e - p.bh * 0.7, p.sy + 0.1, p.gy); if (i < 16) return seite(p.f, Math.max(p.r, p.f + 0.6), 0.16, p.sy);
    const m = p.L[i - 16]; return { w: 0.36, h: 0.2, p: (u, v) => [m[0] + (u - 0.5) * 0.3, m[1] + (v - 0.5) * 0.16, m[2]] };
  }
  /** Ausschnitt für die Werkbank: große Flächen nur rund um die tiefste Stelle, höchstens W mal H Meter. Liefert Fläche mit eigenem p(u, v) */
  function ausschnitt(B, i, p, W = 1.7, H = 1.15) {
    const F = flaeche(i, p); if (F.w <= W && F.h <= H) return F; const w = Math.min(F.w, W), h = Math.min(F.h, H), du = w / F.w, dv = h / F.h; let m = 0, uc = 0.5, vc = 0.4; const nu = Math.ceil(F.w / 0.08), nv = Math.ceil(F.h / 0.08); for (let a = 0; a <= nu; a++) for (let b = 0; b <= nv; b++) { const f = B ? feld(B, ...F.p(a / nu, b / nv), i) : 0; if (f > m) { m = f; uc = a / nu; vc = b / nv; } }
    const u0 = clamp(uc - du / 2, 0, 1 - du), v0 = clamp(vc - dv / 2, 0, 1 - dv); return { w, h, teil: 1, p: (u, v) => F.p(u0 + u * du, v0 + v * dv) };
  }
  const gibts = (i, p) => !(p.zwei && (i === 7 || i === 8)) && !(p.nurKabine && [9, 10, 12, 13, 14, 15].includes(i));

  /** Bezeichnung am Fahrzeug: Frontlenker haben eine Frontklappe statt der Haube */
  const zname = (z, id) => (z === 'hb' && profil(id)?.fl ? t('Frontklappe', 'Передняя панель', 'Front lid') : z === 'kvl' && profil(id)?.fl ? t('Eckblech links', 'Левый угол кабины', 'Left front corner') : z === 'kvr' && profil(id)?.fl ? t('Eckblech rechts', 'Правый угол кабины', 'Right front corner') : ZONEN[NR[z]].n);

  /* ---------- Schadenfeld ---------- */
  const fr = (x) => x - Math.floor(x), tri = (x) => Math.abs(fr(x) - 0.5) * 2, falten = (x, y, z, s) => tri(x * 1.9 + y * 2.3 + z * 0.8 + s) * tri(y * 3.1 - z * 2.3 + x * 0.7 + s * 1.7) + 0.42 * tri(z * 3.3 + x * 4.3 + y * 1.3 + s * 2.3) + 0.12 * tri(y * 9.1 + z * 5.7 - x * 6.3 + s);
  /** Eindrücktiefe eines Schadens in m am Punkt; d zeigt ins Fahrzeug */
  function tiefe(D, x, y, z) { const a = x - D.x, b = y - D.y, c = z - D.z, s = a * D.dx + c * D.dz, px = a - D.dx * s, pz = c - D.dz * s, r2 = (px * px + b * b * 1.2 + pz * pz) / (D.r * D.r); if (r2 >= 1) return 0; const w = (1 - r2) * (1 - r2), h = 1 - clamp(s / (3 * D.t + 0.35), 0, 1); return D.t * w * h * (1 + Math.min(1, 0.25 + D.t * 9) * 0.75 * (falten(x, y, z, D.s) - 0.62)); }
  /** Summe aller Schäden, die im Bauteil i noch nicht behoben sind */
  /** Anteil der Tiefe, der nach teilweisem Ausbeulen im Bauteil i geblieben ist. D.k[i] zählt Sechzehntel, die schon heraus sind; blech3d.js rechnet im Shader gleich */
  const rueck = (D, i) => 1 - (D.k?.[i] || 0) / 16;
  const feld = (B, x, y, z, i) => { let f = 0; for (const D of B.D) if (!(D.o || []).includes(i)) f += tiefe(D, x, y, z) * rueck(D, i); return Math.min(0.3, f); };
  const neu = (f = null) => ({ v: 1, f, D: [], Z: {} });
  /** Stoß: Ort und Richtung im Fahrzeug, v Aufprallgeschwindigkeit in m/s. Liefert den eingetragenen Schaden oder null */
  function stoss(B, o, id) {
    const p = profil(id); if (!p || !(o.v > 1.3)) return null; const l = Math.hypot(o.dx, o.dz) || 1, tt = clamp(0.0075 * Math.pow(o.v - 0.7, 1.5), 0.004, 0.26), D = { x: clamp(o.x, -p.B / 2, p.B / 2), y: o.y ?? 0.56, z: clamp(o.z, p.v, p.e), dx: o.dx / l, dz: o.dz / l, t: tt, r: clamp(0.17 + 0.04 * o.v, 0.18, 0.75), s: Math.round((o.s ?? fr(o.x * 7.3 + o.z * 3.1 + o.v)) * 100) / 10 };
    for (const k of ['x', 'y', 'z', 'dx', 'dz', 't', 'r']) D[k] = Math.round(D[k] * 1e4) / 1e4;
    const n = B.D.find((q) => Math.hypot(q.x - D.x, q.z - D.z, q.y - D.y) < 0.16 && q.dx * D.dx + q.dz * D.dz > 0.7 && !(q.o || []).length && !q.k); if (n) { n.t = Math.min(0.28, Math.round(Math.hypot(n.t, D.t) * 1e4) / 1e4); n.r = Math.max(n.r, D.r); } else { if (B.D.length >= 12) { const k = B.D.reduce((a, q, i) => q.t < B.D[a].t ? i : a, 0); B.D.splice(k, 1); } B.D.push(D); } return n || D;
  }
  /** Schadenbild je Bauteil: t größte Tiefe in mm, a betroffener Anteil, art: kratzer, delle, kaputt */
  function bild(B, id) {
    const p = profil(id), L = []; if (!p) return L; for (let i = 1; i < ZONEN.length; i++) { if (!gibts(i, p)) continue; const q = ZONEN[i], F = flaeche(i, p); const nu = Math.max(11, Math.ceil(F.w / 0.12)), nv = Math.max(7, Math.ceil(F.h / 0.12)); let m = 0, n = 0, N = 0; for (let a = 0; a <= nu; a++) for (let b = 0; b <= nv; b++) { const [x, y, zz] = F.p(a / nu, b / nv), f = feld(B, x, y, zz, i) * 1000; m = Math.max(m, f); if (f > 4) n++; N++; } N = Math.min(N, 110); const Z = B.Z[q.id]; if (Z?.weg) { L.push({ i, id: q.id, t: 0, a: 1, art: 'weg' }); continue; } if (m < 1.5) continue; const a = Math.min(1, n / N);
      if (q.art === 'lampe') { if (m > 18) L.push({ i, id: q.id, t: Math.round(m), a, art: 'kaputt' }); continue; } L.push({ i, id: q.id, t: Math.round(m), a, art: m > (q.art === 'plast' ? 60 : 80) || a > 0.6 && m > 50 ? 'kaputt' : m < 4 ? 'kratzer' : 'delle' }); }
    return L;
  }
  const kaputt = (B, id, zid) => !!B && (B.Z[zid]?.weg || bild(B, id).some((s) => s.id === zid && s.art === 'kaputt'));

  /* ---------- Werte und Kosten ---------- */
  /** Wiederbeschaffungswert */
  const wert = (id) => { const V = K.VEHICLES[id], w = K.KAR?.VALUE?.[id]; if (w) return w; const a = 2025 - V.y; return Math.round((V.kl === 'lkw' ? 24000 : V.kl === 'us' ? 21000 : V.kl === 'bus' ? 9500 : a > 40 ? 14000 : Math.max(1900, 24000 * Math.pow(0.885, a))) / 100) * 100; };
  const faktor = (id) => clamp(Math.pow(wert(id) / 5500, 0.38), 0.8, 2.6), MAT = { blech: 78, plast: 66, lampe: 0 }, LACK_AW = 21;
  const teil = (id, zid) => Math.round(ZONEN[NR[zid]].eur * faktor(id) / 5) * 5;
  /** Kalkulation eines Bauteils: Instandsetzung gegen Ersatz, Stundensatz in Euro */
  function kalk(id, s, satz = 95) {
    const q = ZONEN[s.i], K1 = teil(id, q.id), ersAw = q.aw + (q.art === 'lampe' ? 0 : LACK_AW), ers = K1 + ersAw * satz / 10 + MAT[q.art]; if (q.art === 'lampe') return { ers, ersAw, teil: K1, rat: 'ers' }; const repAw = Math.round((s.art === 'kratzer' ? 2 : 5 + s.t * (q.art === 'plast' ? 0.25 : 0.62) * (0.7 + 1.6 * s.a) * (q.zu ? 1.35 : 1)) + LACK_AW), rep = repAw * satz / 10 + MAT[q.art]; return { rep, repAw, ers, ersAw, teil: K1, rat: s.art === 'kaputt' || s.art === 'weg' ? 'ers' : rep > ers ? 'unw' : 'rep' };
  }
  /** Gesamtschaden mit Einordnung nach der 130-Prozent-Grenze (BGH, § 249 BGB) */
  function gutachten(B, id, satz) { const L = bild(B, id).map((s) => ({ ...s, ...kalk(id, s, satz) })), sum = Math.round(L.reduce((a, s) => a + (s.rat === 'rep' ? s.rep : s.ers), 0)), w = wert(id), q = sum * 1.19 / w; return { L, sum, wert: w, q, stufe: !L.length ? 'ok' : q <= 1 ? 'rep' : q <= 1.3 ? 'grenze' : 'total', lack: Object.values(B.Z).filter((x) => x.st && x.st !== 'lack').length }; }
  /** Abzug bis a voll, darüber immer schwächer bis höchstens b: So hebt auch bei einem Wrack jede Reparatur den Preis */
  const sanft = (m, a, b, w = b) => (m <= a ? m : a + (b - a) * (m - a) / (m - a + w));
  /** Minderung des Verkaufswerts durch sichtbare Schäden und schlechte Lackarbeit */
  const OFFEN = { blank: 120, ktl: 120, grund: 90, basis: 60 };
  const minder = (B, id) => Math.round(sanft(verlust(B, id), wert(id) * 0.75, wert(id)));
  /** dasselbe ohne Obergrenze */
  function verlust(B, id) {
    if (!B) return 0; const w = wert(id), jetzt = bild(B, id), offen = {}; let m = 0; /* Kosten nach dem ursprünglichen Schaden; was schon ausgebeult ist, zählt bis auf den Lack nicht mehr mit */
    for (const s of gutachten({ ...B, D: B.D.map(({ k, ...D }) => D) }, id, 78).L) { const q = jetzt.find((x) => x.id === s.id); if (!q) continue; const k = (s.rat === 'rep' ? s.rep : s.ers) * 0.95; offen[s.id] = 1; m += Math.max(k * (s.t ? 0.4 + 0.6 * Math.min(1, q.t / s.t) : 1), OFFEN[B.Z[s.id]?.st] || 0); }
    for (const [z, x] of Object.entries(B.Z)) if (!offen[z]) m += OFFEN[x.st] || (x.st === 'lack' ? Math.max(0, 80 - (x.q ?? 80)) * w * 0.00022 : 0); return m;
  }

  /* ---------- Handel: Internet etwas teurer, kommt ins Haus; Laden vor Ort sofort, aber nicht alles auf Lager ---------- */
  const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
  const lager = (id, zid, tag) => { const y = K.VEHICLES[id].y; return hash(id + zid + Math.floor(tag / 7)) < (K.VEHICLES[id].kl === 'us' ? 0.25 : y >= 2004 ? 0.85 : y >= 1990 ? 0.65 : 0.4); };
  const angebot = (id, zid, tag = 0) => { const e = teil(id, zid), q = ZONEN[NR[zid]], alt = K.VEHICLES[id].y < 1990 || K.VEHICLES[id].kl === 'us'; return { laden: { eur: e, da: lager(id, zid, tag), aw: 3 }, netz: { eur: Math.round(e * 1.08), porto: q.gr ? 29 : 6, tage: alt ? 3 : 2 } }; };

  /* ---------- Farben ---------- */
  /** Lackfarbe ab Werk, wie das Modell sie zeigt */
  const baufarbe = (id) => (K.VEHICLES[id].color && !['sprinter', 'dafcf', 'lct', 'lct07'].includes(id) ? K.VEHICLES[id].color : undefined), farbe = (id) => profil(id)?.col || baufarbe(id) || K.FREMDE?.[id]?.col || K.VEHICLES[id].color || '#c9ccd0';
  const FARBEN = [['#f2f3f2', 'Reinweiß', 'Белый', 'Pure white'], ['#0b0c0e', 'Tiefschwarz', 'Чёрный', 'Deep black'], ['#c9ccd0', 'Silber metallic', 'Серебристый металлик', 'Silver metallic', 1], ['#5d6268', 'Anthrazit metallic', 'Антрацит металлик', 'Anthracite metallic', 1], ['#a8111a', 'Signalrot', 'Красный', 'Bright red'], ['#5e1016', 'Dunkelrot metallic', 'Тёмно-красный металлик', 'Dark red metallic', 1], ['#16386f', 'Dunkelblau metallic', 'Тёмно-синий металлик', 'Navy metallic', 1], ['#2f74c0', 'Himmelblau', 'Голубой', 'Sky blue'], ['#1d4a34', 'Tannengrün metallic', 'Тёмно-зелёный металлик', 'Fir green metallic', 1], ['#5a6b3f', 'Olivgrün', 'Оливковый', 'Olive green'], ['#e2b007', 'Verkehrsgelb', 'Жёлтый', 'Signal yellow'], ['#d95a10', 'Orange', 'Оранжевый', 'Orange'], ['#b8a98a', 'Beige', 'Бежевый', 'Beige'], ['#5a3a24', 'Braun metallic', 'Коричневый металлик', 'Brown metallic', 1], ['#7b8f98', 'Graublau metallic', 'Серо-голубой металлик', 'Slate blue metallic', 1], ['#5b2d6e', 'Violett metallic', 'Фиолетовый металлик', 'Purple metallic', 1]].map(([h, de, ru, en, m]) => ({ h, n: t(de, ru, en), m: !!m }));
  /** Übergabe eines bearbeiteten Bauteils an das Fahrzeug. st: blank, grund, basis, lack */
  /** Lage im Fleck s = [x, y, z, r, Dichte]: 0 Mitte, 1 Rand. Quer zur Fläche zählt der Abstand kaum, weil die Karosserie gewölbt ist */
  const imFleck = (i, s, [x, y, z], fl) => Math.hypot((x - s[0]) * (i === 2 || i > 10 && i < 14 || i === 1 ? 1 : 0.2), (y - s[1]) * (i === 11 || i === 2 && !fl ? 0.2 : 1), (z - s[2]) * (i === 1 || i === 12 || i === 13 ? 0.2 : 1)) / s[3];
  /** Ältere Spielstände: Ein Bauteil galt schon wegen einzelner Lackplatzer als ganz blank. Jetzt nur noch dort, wo der Stoß saß */
  function flecken(B, id) { const p = profil(id); if (p && B?.Z) for (const [zid, Z] of Object.entries(B.Z)) { if (Z.st !== 'blank' || Z.s !== undefined || Z.neu) continue; const i = NR[zid], F = flaeche(i, p); let m = 0.0015, P = F.p(0.5, 0.5), r = 0.22; for (let a = 0; a <= 12; a++) for (let b = 0; b <= 8; b++) for (const D of B.D) { const q = F.p(a / 12, b / 8), f = tiefe(D, ...q); if (f > m) { m = f; P = q; r = clamp(D.r * 0.6, 0.15, 0.4); } } Z.s = [...P, r, 0.35].map((v) => Math.round(v * 1e3) / 1e3); Z.w = 0; Z.p = 0; } return B; }
  /** o.rest: Anteil der Tiefe, der nach dem Ausbeulen übrig ist; o.s: Lack fehlt nur in diesem Fleck, o.u Farbe darum herum */
  function fertig(B, zid, o) { const i = NR[zid]; if (!o.glatt && o.rest < 1) for (const D of B.D) if (!D.o?.includes(i)) { const l = clamp(Math.round((1 - rueck(D, i) * o.rest) * 16), 0, 15); if (l) (D.k ||= {})[i] = l; } if (o.glatt) for (const D of B.D) { D.o = D.o || []; if (!D.o.includes(i)) D.o.push(i); } if (o.st) B.Z[zid] = { ...(o.neu ? { neu: 1 } : B.Z[zid]?.neu ? { neu: 1 } : {}), st: o.st, c: o.c, g: o.g ?? 1, p: o.p ?? 0, w: o.w ?? 0, ...(o.q !== undefined ? { q: o.q } : {}), ...(o.m ? { m: 1 } : {}), ...(o.st === 'blank' ? { s: o.s || 0 } : {}), ...(o.s && o.u ? { u: o.u } : {}) }; else if (o.weg === false) delete B.Z[zid]; B.D = B.D.filter((D) => { const n = ZONEN.filter((q) => q && !D.o?.includes(q.i)).length; return n > 0 && (!D.o || rest(D, B)); }); return B; }
  /* Schaden ganz entfernen, sobald kein offenes Bauteil mehr getroffen ist */
  function rest(D, B) { const id = B.id; if (!id) return true; const p = profil(id); for (let i = 1; i < ZONEN.length; i++) { if (D.o.includes(i) || !gibts(i, p)) continue; const F = flaeche(i, p); const nu = Math.max(11, Math.ceil(F.w / 0.12)), nv = Math.max(7, Math.ceil(F.h / 0.12)); for (let a = 0; a <= nu; a++) for (let b = 0; b <= nv; b++) if (tiefe(D, ...F.p(a / nu, b / nv)) > 0.0015) return true; } return false; }
  /** Zufälliger Schaden für Kundenaufträge und Ankauf; r Zufallsfunktion, stufe 1 bis 3 */
  function zufall(id, r, stufe = 1) {
    const p = profil(id), B = neu(); B.id = id; const n = stufe === 1 ? 1 : 1 + Math.floor(r() * stufe); for (let k = 0; k < n; k++) { const w = r(), v = [2.4, 3.6, 5.6][stufe - 1] * (0.75 + 0.5 * r()), s = r() < 0.5 ? -1 : 1; stoss(B, w < 0.3 ? { x: s * r() * p.B * 0.42, z: p.v, dx: 0, dz: 1, v, y: 0.5 + 0.2 * r() } : w < 0.45 ? { x: s * r() * p.B * 0.4, z: p.e, dx: 0, dz: -1, v, y: 0.55 + 0.2 * r() } : { x: s * p.B / 2, z: p.v + 0.5 + r() * (p.e - p.v - 1), dx: -s, dz: (r() - 0.5) * 0.5, v, y: 0.5 + 0.25 * r() }, id); } return B;
  }
  K.Karo = { key: null };
  K.BLECH = { ZONEN, NR, MASS, zname, farbe, baufarbe, profil, zone, flaeche, ausschnitt, gibts, tiefe, feld, falten, neu, stoss, bild, kaputt, wert, teil, faktor, kalk, gutachten, minder, verlust, sanft, angebot, lager, FARBEN, fertig, imFleck, flecken, zufall, hash, MAT, LACK_AW };
})(globalThis);
