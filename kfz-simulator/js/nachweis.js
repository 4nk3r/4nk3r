/* Nachweis der Ursache: Zählt nur, wenn die Messung den Fehler wirklich zeigt.
   Elektrische Werte werden mit demselben Fahrzeug im selben Zustand, aber ohne Fehler verglichen (gleiche Messpunkte, gleicher Betriebszustand).
   Bei den übrigen Prüfmitteln gilt der Sollwert, der auch am Gerät steht. Nach der Reparatur gibt es nichts mehr nachzuweisen. */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), { abs, max, min } = Math, H = {};
  const heil = (c) => (H[c.V.id] = H[c.V.id] || new K.Car([], { v: c.V.id }).P);
  /** fn am fehlerfreien Fahrzeug im gleichen Zustand auswerten */
  function gesund(c, fn) {
    const P = c.P, N = c.net, m = c.mafMeas; try { c.P = heil(c); if (P.mafGain !== 1) c.mafMeas = m / P.mafGain; c.net = c.solve(c.loadMeters()); return fn(c); } finally { c.P = P; c.net = N; c.mafMeas = m; }
  }
  const beide = (c, fn) => [fn(c), gesund(c, fn)];
  const rel = (a, b) => abs(a - b) / max(abs(a), abs(b), 1e-9);
  /** Abweichung, die am Gerät ablesbar ist und nicht in der üblichen Streuung liegt */
  const volt = (a, b, fein) => abs(a - b) > 0.3 || abs(a - b) > (fein ? 0.0008 : 0.1) && rel(a, b) > 0.3;
  /** Millivolt zählen nur über einer Sicherung (Ruhestrom), sonst wäre jede Streuung ein Nachweis */
  const fein = (a, b) => /^F\d+:[ab]$/.test(a) && /^F\d+:[ab]$/.test(b) && a.split(':')[0] === b.split(':')[0];
  const ohm = (a, b) => { a = min(a, 4e7); b = min(b, 4e7); return abs(a - b) > 0.15 && rel(a, b) > 0.15; };
  const amp = (a, b, s = 0.02) => abs(a - b) > s && rel(a, b) > 0.15;

  const dmm = (c, mode, a, b) => {
    if (!a || !b || a === b) return false; const u = (q) => q.net.v(a) - q.net.v(b);
    if (mode === 'vdc') { const [x, y] = beide(c, u); return volt(x, y, fein(a, b)) || c.running && /MAF:3|ECU:maf/.test(a + b) && abs(x - y) > 0.15; } // Luftmassensignal: unter Last mit dem Sollwert vergleichbar
    if (mode === 'ohm') return abs(u(c)) < 0.02 && ohm(...beide(c, (q) => { const n = q.solve((N) => N.I(b, a, 1e-3)), o = q.solve(); return (n.v(a) - n.v(b) - o.v(a) + o.v(b)) / 1e-3; }));
    if (mode === 'a' || mode === 'ma') return amp(...beide(c, (q) => q.net.i('dmm')));
    if (mode === 'vac') { const w = c.rpm > 30 ? 240 / c.rpm : 0.1, eff = (q) => { const y = Array.from({ length: 400 }, (_, i) => K.nodeU(q, a, q.t + i * w / 400) - K.nodeU(q, b, q.t + i * w / 400)), m = y.reduce((x, z) => x + z) / 400; return Math.sqrt(y.reduce((x, z) => x + (z - m) ** 2, 0) / 400); }; const [x, y] = beide(c, eff); return abs(x - y) > 0.08 && rel(x, y) > 0.25; }
    return false;
  };
  /** g Signal über der Zeit, win Bildbreite in s. Sichtbar ist eine Abweichung ab einem Zehntel der Signalhöhe auf 3 % der Bildbreite oder ein verschobener Mittelwert */
  const kurve = (c, g, win) => {
    const span = max(win, c.rpm > 40 ? 125 / c.rpm : 0), n = 2400, [y, z] = beide(c, () => Array.from({ length: n }, (_, i) => g(c.t + i * span / n))), hub = (q) => { let lo = 1e9, hi = -1e9; for (const v of q) { lo = min(lo, v); hi = max(hi, v); } return hi - lo; }, mw = (q) => q.reduce((a, b) => a + b, 0) / n;
    const a = mw(y), b = mw(z), lim = max(0.05, 0.1 * max(hub(y), hub(z))); let k = 0; for (let i = 0; i < n; i++) if (abs(y[i] - a - z[i] + b) > lim) k++; return k * span / n > 0.03 * win || abs(a - b) > 0.3 && rel(a, b) > 0.05;
  };
  const zange = (c, at, null_) => amp(...beide(c, (q) => (at === 'bat' ? (q.batDisc ? 0 : -q.net.i('bat')) : q.net.i(at))), null_ ? 0.05 : 0.25);

  /** Messwerte im Tester, die den Fehler zeigen; Fehlercodes siehe CODE */
  const /* Anteile, nicht Prozent */ trim = (c) => abs(c.stft + (c.lt[c.cell] || 0)) > 0.1 || abs(c.lt.part) > 0.1 || abs(c.lt.idle) > 0.1, laden = (c) => c.boostSet - c.map > 15, aussetzer = (c) => c.running && c.mf.some((m) => m > 0.05);
  /** Motor bleibt kalt, obwohl er auch im Leerlauf längst Betriebstemperatur hätte (Diesel im Leerlauf braucht deutlich länger) */
  const zuKalt = (c) => c.running && c.runT > (c.V.fuel === 'diesel' ? 2400 : 1200) && c.Tc < 80;
  /** Schlauch vor der Öffnungstemperatur wärmer, als er bei geschlossenem Thermostat durch Wärmeleitung würde */
  const frueh = (c) => c.running && c.Tc < 82 && c.Those > c.amb + 0.12 * (c.Tc - c.amb) + 5;
  const LIVE = { coil: aussetzer, inj: (c) => aussetzer(c) || trim(c), vac: trim, maf: trim, boostHose: laden, wastegate: laden, thermo: (c) => zuKalt(c), cts: (c) => abs(c.ctsRead() - c.Tc) > 8, cat: (c) => c.running && c.closed && c.Tcat > 250, absSensor: (c) => c.wheel > 5, hpp: (c) => c.running && c.hpSet > 0 && c.pHp < c.hpSet * 0.85, injLeak: (c) => (c.running || c.key === 2) && c.hpSet > 0 && c.pHp < c.hpSet * 0.85, egr: (c) => c.running, dpfFull: (c) => c.running, haldexDead: (c) => c.wheel > 5 && c.pedal > 0.05, glow: () => false };

  /** Fehlercodes, die auf diese Ursache führen. Codes durch abgezogene Stecker zählen nicht */
  const CODE = { vac: /P0171/, maf: /P0171/, coil: /P030/, inj: /P030|P0171/, boostHose: /P0299|P0172/, wastegate: /P0299/, thermo: /P0128/, cts: /P0128/, cat: /P0420/, absSensor: /C0045/, hpp: /P0087/, injLeak: /P0087/, glow: /P067/, egr: /P0402/, dpfFull: /P2463/, haldexDead: /C1112/ };

  const heiss = { gloveLamp: ['glove', (c) => true], caliper: ['hr', (c, S) => S.rolled > 0.15], thermo: ['eng', (c, S) => S.ir === 'hose' ? frueh(c) : zuKalt(c)] };
  const PR = {
    dmm: (c, S) => { const d = S.dmm; return !!d && d.mode !== 'off' && ({ vdc: 'v', vac: 'v', ohm: 'v', ma: 'ma', a: 'a' })[d.mode] === d.jack && dmm(c, d.mode, S.leads.dr, S.leads.db); },
    scope: (c, S, app) => { const s = S.sc; if (!s || !s.run || (s.pn = (s.pn || 0) + 1) % 8 !== 1) return false; return s.ch.some((_, i) => { const g = K.TOOLS.scope.fn(app, i); return g && kurve(c, g, K.TB[s.tb] * 10); }); },
    clamp: (c, S, app) => { const s = S.cl; return !!s && K.hooked(K.hookOf(app)) === true && zange(c, s.at, s.zero); },
    obd: (c, S) => { const o = S.obd; return !!o && !!o.on && (o.tab === 'live' ? !!LIVE[S.fault]?.(c) : ['dtc', 'eobd'].includes(o.tab) && [...c.dtc.keys()].some((k) => CODE[S.fault]?.test(k))); },
    bat: (c, S) => (S.fault === 'batOld' ? 680 * c.P.batCcaF * (0.82 + 0.18 * c.soc) < 450 : c.soc < 0.65),
    comp: (c, S) => c.P.comp[S.co.cyl - 1] < 0.75, leak: (c, S) => c.P.comp[S.le.cyl - 1] < 0.8,
    /* Druck im Betrieb zu niedrig; bei der Hochdruckpumpe schließt der richtige Vordruck die Förderpumpe aus */
    fuel: (c, S) => { const lauf = c.running || c.key === 2 || c.key === 1 && c.V.pump === 'el' && c.P.pumpR + c.P.pumpRelay > 1e3 /* Vorlauf der Pumpe beim Einschalten der Zündung */, tief = c.pRail < c.V.pLow * 0.92; S.fuT = lauf ? (S.fuT || 0) + 1 : 0; return S.fuT > 12 && (S.fault === 'hpp' ? !tief : tief); },
    gas: (c, S) => { if (!c.running) return false; const v = S.ga?.v; if (!v || v.co2 < 3) return false; if (S.fault === 'dpfCrack') return v.pn > 2.5e5; if (['cat', 'exLeak'].includes(S.fault)) { const [a, b] = beide(c, (q) => q.gas()); return ['co', 'o2', 'hc'].some((k) => rel(a[k], b[k]) > 0.3 && rel(v[k], b[k]) > 0.2); } return v.co > (c.V.limCO?.[0] || 3.5) || !!v.lam && (v.lam > 1.05 || v.lam < 0.92) || v.hc > 600; },
    smoke: (c, S) => ({ in: c.P.leak > 1, bo: c.P.boostLeak > 5, ex: c.P.exLeak > 0.02 })[S.sm],
    ir: (c, S, app) => { const q = heiss[S.fault]; return !!q && (S.ir === q[0] || S.fault === 'thermo' && S.ir === 'hose') && K.hooked(K.hookOf(app)) === true && q[1](c, S); },
    brake: (c, S) => { const s = S.br, [a, b] = beide(c, (q) => q.brakes(s.foot, s.hand / 100)), i = s.ax === 'v' ? [0, 1] : [2, 3]; return i.some((k) => abs(a[k] - b[k]) > 0.15 && rel(a[k], b[k]) > 0.12); },
    gauge: (c) => c.P.discs.some((d, i) => i < 2 && d < c.V.disc[1]) || c.P.pads.some((p) => p < 2), fluid: (c) => c.P.fluidT < 155, strobe: (c) => abs(c.P.timing) > 2,
    endo: (c, S) => (S.en === 'v' ? !!c.P.carbon : S.en === 'e' ? !!c.P.egr : c.P.compCause[c.V.cyl - 1] === 'exhaust'), leakoff: (c) => Object.keys(c.P.railLeak).length > 0,
  };
  /** Bei jeder Ablesung aufgerufen (app.use). info: Ergebnis bei Prüfungen ohne Messwert */
  K.beweis = function (app, tool, info) {
    const S = app.S, c = S.car, F = K.FAULTS[S.fault]; S.proof = S.proof || new Set(); if (!F || S.proof.has(tool) || !F.ev.includes(tool)) return false;
    if (c && !c.faults.has(S.fault) || info === undefined && (!c || !PR[tool])) return false; const ok = info === undefined ? PR[tool](c, S, app) : info; if (ok) S.proof.add(tool); return !!ok;
  };
  /** Quertausch beweist erst etwas, wenn der Motor danach läuft und der Aussetzer mitgewandert ist */
  K.beweisLauf = function (app, dt) { const S = app.S, c = S.car; if (!S.swT || !c?.faults.size) return; if (c.running) S.swT -= dt; if (S.swT <= 0.01) { S.swT = 0; K.beweis(app, 'swap', true); } };
  /** Punkte einer Starkstrom- oder Masseverbindung: hier entscheidet der Spannungsfall unter Last */
  const STARK = /^(BAT[+-]|ENG|CHASSIS|ST:30|GEN:B|BOX|KL\d+|LP[LR]:(\dh|gp)|K\d+:\d+|F\d+:[ab])$/; K.starkstrom = (a, b) => STARK.test(a) && STARK.test(b) && a.split(':')[0] !== b.split(':')[0];
  K.Nachweis = { gesund, volt, fein, dmm, kurve, zange, LIVE, PR };
})(globalThis);
