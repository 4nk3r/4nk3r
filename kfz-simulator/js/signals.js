/* Zeitsignale für das Oszilloskop. Gleichanteil kommt aus dem Netzwerk, der Wechselanteil aus Motorwinkel und Zustand. */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), TAU = Math.PI * 2, clamp = K.clamp;
  const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (t, k) => (hash(Math.floor(t * 4e5) + k * 991) - 0.5);

  /** Kurbelwinkel in Grad zum Zeitpunkt t (Drehzahl im Fenster konstant) */
  const ang = (c, t) => { const a = c.angle + c.rpm * 6 * (t - c.t); return ((a % 720) + 720) % 720; };

  const hall60 = (c, t) => { const a = ang(c, t) % 360 / 6; return a >= 58 ? 4.95 : a % 1 < 0.5 ? 0.12 : 4.95; };
  function ckp(c, t) { // 60−2 Zähne, induktiv: Amplitude proportional zur Drehzahl
    if (c.rpm < 20 || c.P.ckpR > 3000) return 0;
    const a = ang(c, t) % 360, tooth = a / 6, A = 0.0036 * c.rpm * c.P.ckpGap; let y = Math.sin(TAU * tooth);
    if (tooth >= 58) y = tooth > 59.6 ? y * 0.6 : 0; /* zwei fehlende Zähne */ if (tooth < 1) y *= 1.35;
    return Math.min(A, 22) * y;
  }
  const cmpHigh = (a) => (a < 90 || (a >= 180 && a < 225) || (a >= 360 && a < 495) || (a >= 585 && a < 675));

  /** Zeit seit Dwell-Beginn für Zylinder k; Zündzeitpunkt 10° vor OT */
  function coilPhase(c, k, t) {
    const F = c.V.firing, g = 720 / c.V.cyl, i = F.indexOf(k), fire = (i * g + 710) % 720, a = ang(c, t);
    const since = ((a - fire + 720) % 720) / (c.rpm * 6); // s seit letzter Zündung
    const period = 720 / (c.rpm * 6), dwell = c.key === 2 ? 0.0045 : 0.003;
    return { since, toFire: period - since, dwell };
  }
  function coilI(c, k, t) {
    if (c.rpm < 40 || !c.plugged('C' + k) || !c.fuseOk('F16') || !c.ckpOk()) return 0;
    const p = coilPhase(c, k, t); if (p.toFire > p.dwell) return 0;
    const bad = c.P.coilBad[c.coilAt[k - 1]], L = bad ? 0.0011 : 0.0034, R = bad ? 0.75 : 0.95, U = Math.max(0, c.uBat - 1);
    const i = U / R * (1 - Math.exp(-(p.dwell - p.toFire) * R / L)); return bad ? Math.min(i, 14) : Math.min(i, 8.2);
  }
  /** Einzelspule mit Verteiler: alle Zylinder nacheinander */
  function distPhase(c, t) {
    const g = 720 / c.V.cyl, off = (710 - c.P.timing) % 720, a = ((ang(c, t) - off) % 720 + 720) % 720, w = c.rpm * 6, since = (a % g) / w, i = Math.floor(a / g);
    return { since, toFire: g / w - since, dwell: Math.min(0.0042, g / w * 0.6), cyl: c.V.firing[i % c.V.cyl] };
  }
  const distOn = (c) => c.rpm > 40 && c.ckpOk() && c.sparkOk() && c.key > 0;
  function distI(c, t) { if (!distOn(c)) return 0; const p = distPhase(c, t); if (p.toFire > p.dwell) return 0; return Math.min(7.5, (c.uBat - 1.2) / 0.75 * (1 - Math.exp(-(p.dwell - p.toFire) * 0.75 / 0.0036))); }
  function distU1(c, t) { // Klemme 1
    if (!distOn(c)) return null; const p = distPhase(c, t), U = c.uBat - 0.4; if (p.toFire < p.dwell) return 0.9;
    const s = p.since; if (s < 4e-5) return 340; if (s < 0.0013) return U + 26 + 6 * Math.exp(-s / 2e-4); return U + 22 * Math.exp(-(s - 0.0013) / 3e-4) * Math.cos((s - 0.0013) * 2.4e4);
  }
  /** Zündspannung in kV an Zylinder k: Nadel, Brennlinie, Ausschwingen */
  function secKv(c, k, t) {
    const dist = c.V.ign === 'dist'; if (dist ? !distOn(c) : c.rpm < 40 || !c.ckpOk() || !c.plugged('C' + k)) return 0; const p = dist ? distPhase(c, t) : coilPhase(c, k, t); if (dist && p.cyl !== k) return 0.05 * noise(t, 4);
    const open = c.P.plugWire[k], bad = !dist && c.P.coilBad[c.coilAt[k - 1]], need = (open ? 24 : bad ? 5 : 11) + 3 * clamp((c.map - 40) / 100, 0, 1), s = p.since; if (s < 5e-5) return need; const tb = open ? 0.0006 : bad ? 0.0003 : 0.0014;
    if (s < tb) return (open ? 4.5 : 1.6) + 0.15 * noise(t, 6); return 1.8 * Math.exp(-(s - tb) / 3e-4) * Math.cos((s - tb) * 2.6e4);
  }
  function injPhase(c, k, t) {
    const g = 720 / c.V.cyl, mono = c.V.inj === 'mono', a = ang(c, t); if (mono) return (a % g) / (c.rpm * 6);
    const i = c.V.firing.indexOf(k), open = (i * g + (c.V.hp ? 700 : 400)) % 720; return ((a - open + 720) % 720) / (c.rpm * 6);
  }
  const injOn = (c, k) => c.rpm > 60 && (c.running || c.key === 2) && c.ckpOk() && c.plugged('INJ' + k) && c.fuseOk('F17');
  /** Hochdruckventile: Boost 65 V, Anzugsstrom, Haltestrom */
  function hpInj(c, k, t) {
    const ti = Math.max(c.inj || 1, 0.35) / 1000, s = injPhase(c, k, t), pk = c.V.fuel === 'diesel' ? 19 : 11, hold = c.V.fuel === 'diesel' ? 11 : 2.6; if (s > ti + 8e-5) return [0, 0]; if (s > ti) return [-60 * (1 - (s - ti) / 8e-5), hold * (1 - (s - ti) / 8e-5)];
    const tp = 0.00028; return s < tp ? [65, pk * s / tp] : [Math.floor(s * 5e4) % 2 ? 13 : 0.6, hold + (pk - hold) * Math.exp(-(s - tp) / 6e-5)];
  }
  function injU(c, k, t) { // Pin 2 (Steuergerät schaltet Masse)
    const ti = Math.max(c.inj || 6, 0.8) / 1000, s = injPhase(c, k, t), U = c.uBat - 0.3;
    if (s < ti) return 0.25; const x = s - ti;
    let y = U + (64 - U) * Math.exp(-x / 0.00022); if (x > 0.0009 && x < 0.0013) y += 2.2 * Math.sin((x - 0.0009) / 0.0004 * Math.PI); return y;
  }
  function injI(c, k, t) {
    if (!injOn(c, k)) return 0; if (c.V.hp) return hpInj(c, k, t)[1]; const ti = Math.max(c.inj || 6, 0.8) / 1000, s = injPhase(c, k, t); if (s > ti + 0.0004) return 0;
    const I = Math.min(c.uBat / c.V.injR, 2.6), f = (x) => I * (1 - Math.exp(-x / 0.0011)) * (x > 0.0011 && x < 0.0015 ? 0.93 : 1); return s < ti ? f(s) : f(ti) * Math.exp(-(s - ti) / 0.0001);
  }
  function crankI(c, t) { // Stromwelligkeit = relative Kompression
    if (!c.net.mode.crank) return 0; const a = ang(c, t); let r = 0;
    const g = 720 / c.V.cyl; c.V.firing.forEach((k, i) => { const d = ((a - i * g + 900) % 720) - 180; if (Math.abs(d) < 95) r = Math.max(r, Math.cos(d / 95 * Math.PI / 2) ** 2 * c.P.comp[k - 1]); });
    return c.net.crankA * (0.78 + 0.42 * r) * (1 + 2.6 * Math.exp(-c.crankT / 0.06));
  }
  function ripple(c, t) {
    if (!c.running || !c.P.genOn) return 0; const w = TAU * c.rpm * 2.6 / 60 * 6, x = w * (t - c.t) + c.angle;
    if (c.P.genPhases < 0.9) return 0.62 * Math.max(-0.75, 0.3 - Math.pow(Math.abs(Math.sin(x / 2)), 3)) + 0.12 * Math.sin(6 * x);
    return 0.035 * Math.abs(Math.sin(3 * x)) - 0.02;
  }
  // CAN 500 kbit/s: 2-µs-Bits, Telegramme mit Pausen
  function canBit(t) {
    const b = Math.floor(t / 2e-6), fr = Math.floor(b / 150), pos = b - fr * 150, len = 95 + Math.floor(hash(fr) * 40);
    if (pos > len) return 0; if (pos === 0) return 1; return hash(fr * 157 + pos) > 0.52 ? 1 : 0;
  }
  function can(c, t, hi) {
    if (!c.busAwake()) return 0; if (c.P.canHL) return 2.5; if (c.P.canLgnd) return hi ? 0.35 + 1.6 * canBit(t) * (hash(Math.floor(t / 3e-4)) > 0.7) : 0.02;
    const T = 2e-6, f = (t / T) % 1, now = canBit(t), prev = canBit(t - T), tau = now ? 0.045 : (c.P.canKombi ? 0.07 : 0.26);
    let y = now + (prev - now) * Math.exp(-f / tau); if (!c.P.canKombi && now !== prev) y += (now - prev) * 0.33 * Math.exp(-f / 0.22) * Math.sin(f * 28);
    return hi ? 2.5 + y : 2.5 - y;
  }
  function wheelU(c, w, t) { // 48 Polpaare, Abrollumfang 1,93 m
    if (c.key === 0 || c.P.absBad[w] || !c.plugged('W' + w) || !c.fuseOk('F24')) return 0;
    const n = c.wheel / 3.6 / 1.93, x = n * 48 * t, tooth = Math.floor(x) % 48;
    if (c.V.abs === 'passive') return !c.wheel || c.P.absRing[w] && tooth >= 20 && tooth < 23 ? 0 : 0.026 * c.wheel * Math.sin(TAU * x);
    if (!c.wheel) return 0.805;
    if (c.P.absRing[w] && tooth >= 20 && tooth < 25) return 0.805; return x % 1 < 0.5 ? 1.61 : 0.805;
  }
  function o2(c, t, rear) {
    const dead = c.Tcat <= 250 || !c.running; if (dead) return 0.45;
    const w = Math.sin(TAU * t / 1.15), sw = 0.47 + 0.4 * Math.tanh(2.8 * w);
    if (!rear) { if (!c.plugged('O2A')) return 0.45; return c.closed && Math.abs(c.lamSens - 1) < 0.03 ? sw : c.o2Mean() + 0.02 * noise(t, 3); }
    if (c.closed && c.P.cat < 0.7) return 0.47 + 0.36 * Math.tanh(2.8 * Math.sin(TAU * (t - 0.16) / 1.15)); return c.o2bMean() + 0.025 * Math.sin(TAU * t / 6.5);
  }

  /** Momentanspannung eines Knotens gegen BAT− */
  K.nodeU = function (c, node, t) {
    const N = c.net, dc = N.v(node), m = node.match(/^(C|INJ)([1-6]):(\d)(h|c)$/), con = node.slice(-1) === 'h';
    if (node === 'CKP:1c' || node === 'CKP:2c' || node === 'CKP:1h' || node === 'CKP:2h' || node === 'CKP:3h' || node === 'CKP:3c' || node === 'ECU:ckp1' || node === 'ECU:ckp2') {
      if (c.V.ckp === 'hall') { const sig = node === 'ECU:ckp1' ? c.P.ckpWire < 1000 : node.startsWith('CKP:2'); if (!sig || con && !c.plugged('CKP') || c.key === 0) return dc; return N.v('ECU:gnd') + (c.P.ckpR > 3000 || c.rpm < 20 ? 4.95 : hall60(c, t)); }
      const s = node.includes('1') ? 0.5 : -0.5; if (con && !c.plugged('CKP')) return dc; if (node.startsWith('ECU') && (!c.ckpOk())) return dc + 0.01 * noise(t, 5);
      return dc + s * ckp(c, t);
    }
    if (/^CMP:2|ECU:cmp/.test(node)) { if (c.key === 0) return dc; if (!c.plugged('CMP')) return dc; return N.v('ECU:gnd') + (c.rpm > 20 ? (cmpHigh(ang(c, t)) ? 4.95 : 0.12) : 4.95); }
    if (/^DIST:2/.test(node) && c.key > 0) { if (con && !c.plugged('DIST')) return dc; const a = ang(c, t) % (720 / c.V.cyl); return N.v('ENG') + (c.P.hallDead || c.rpm < 20 ? 10.6 : a < 720 / c.V.cyl * 0.62 ? 10.6 : 0.35); }
    if (/^COIL:1[hc]$/.test(node)) { const u = c.plugged('COIL') ? distU1(c, t) : null; return u === null ? dc : u; }
    if (m) {
      const k = +m[2];
      if (m[1] === 'C' && m[3] === '3' && c.key > 0) { if (c.rpm < 40 || !c.ckpOk()) return N.v('ECU:gnd') + 0.05; const p = coilPhase(c, k, t); return N.v('ECU:gnd') + (p.toFire < p.dwell ? 4.6 : 0.05); }
      if (m[1] === 'INJ' && c.V.hp) return injOn(c, k) && m[3] === '1' ? hpInj(c, k, t)[0] : dc + (injOn(c, k) ? 0.2 : 0);
      if (m[1] === 'INJ' && m[3] === '2' && injOn(c, k)) return injU(c, k, t);
    }
    if (/^O2A:3|^O2A:ecu/.test(node)) return c.key > 0 ? N.v('ECU:gnd') + o2(c, t, false) : dc;
    if (/^O2B:3|^O2B:ecu/.test(node)) return c.key > 0 ? N.v('ECU:gnd') + o2(c, t, true) : dc;
    if (/CAN:H|KI:H|OBD:6/.test(node)) { if (node === 'KI:H' && !c.P.canKombi) return dc; return N.v('CHASSIS') + can(c, t, true); }
    if (/CAN:L|KI:L|OBD:14/.test(node)) { if (node === 'KI:L' && !c.P.canKombi) return dc; return N.v('CHASSIS') + can(c, t, false); }
    const w = node.match(c.V.abs === 'passive' ? /^(?:W|ABS:)(VL|VR|HL|HR)(:1|$)/ : /^W(VL|VR|HL|HR):2/); if (w) return (c.V.abs === 'passive' ? dc : N.v('CHASSIS')) + wheelU(c, w[1], t);
    const hot = /^(BAT\+|ST:30|BOX|GEN:B|F\d+:a|KL)/.test(node) || (/^F\d+:b/.test(node) && dc > 5);
    if (hot) { let y = dc + ripple(c, t) * (node === 'GEN:B' ? 1.3 : 1); if (c.net.mode.crank) y -= (crankI(c, t) - c.net.crankA) * c.P.batRi * 0.8; return y + 0.008 * noise(t, 1); }
    return dc + 0.006 * noise(t, 2);
  };
  /** Stromzange: Momentanstrom in A */
  const CL = [
    { id: 'bat', n: { de: 'Batteriemassekabel', ru: 'Масса аккумулятора', en: 'Battery earth cable' }, f: (c, t) => c.batDisc ? 0 : (c.net.mode.crank ? crankI(c, t) : -c.net.i('bat') + (c.running ? 0.5 * noise(t, 7) : 0)) },
    { id: 'gen', n: { de: 'Generatorleitung B+', ru: 'Плюсовой провод генератора', en: 'Alternator cable B+' }, f: (c, t) => c.net.i('genCable') * (1 + (c.running ? ripple(c, t) * (c.P.genPhases < 0.9 ? 1.1 : 0.5) : 0)) },
    { id: 'fp', ok: (v) => v.pump === 'el', n: { de: 'Kraftstoffpumpe', ru: 'Топливный насос', en: 'Fuel pump' }, f: (c, t) => { const i = c.net.i('FP'); return i > 0.1 ? i * (1 + 0.06 * Math.abs(Math.sin(TAU * 420 * t))) : i; } },
    { id: 'glow', ok: (v) => v.ign === 'glow', n: { de: 'Glühkerzenleitung', ru: 'Провод свечей накала', en: 'Glow plug cable' }, f: (c) => c.net.i('F18') },
    { id: 'coil', ok: (v) => v.ign === 'dist', n: { de: 'Zündspule primär', ru: 'Катушка, ток в первичке', en: 'Ignition coil, primary' }, f: distI },
    ...[1, 2, 3, 4, 5, 6].map((k) => ({ id: 'C' + k, ok: (v) => v.ign === 'cop' && k <= v.cyl, n: { de: `Zündspule ${k} primär`, ru: `Катушка ${k}, ток в первичке`, en: `Ignition coil ${k}, primary` }, f: (c, t) => coilI(c, k, t) })),
    ...[1, 2, 3, 4, 5, 6, 7, 8].map((k) => ({ id: 'KV' + k, unit: 'kV', ok: (v) => v.ign !== 'glow' && k <= v.cyl, n: { de: `Zündspannung Zylinder ${k} (kapazitiver Geber)`, ru: `Искра, цилиндр ${k} (датчик на проводе)`, en: `Firing voltage, cylinder ${k} (capacitive pickup)` }, f: (c, t) => secKv(c, k, t) })),
    ...[1, 2, 3, 4, 5, 6].map((k) => ({ id: 'INJ' + k, ok: (v) => v.inj === 'cyl' && k <= v.cyl || v.inj === 'mono' && k === 1, n: { de: `Einspritzventil ${k}`, ru: `Форсунка ${k}`, en: `Injector ${k}` }, f: (c, t) => injI(c, k, t) })),
  ];
  K.clamps = (v) => CL.filter((q) => !q.ok || q.ok(v));
  K.sig = { ang, coilI, crankI, ckp, canBit, secKv, distI, hpInj };
})(globalThis);
