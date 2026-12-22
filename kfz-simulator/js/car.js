/* Lehrfahrzeug K-140: 1,4-l-Turbo-Ottomotor (Saugrohreinspritzung), 103 kW.
   Elektrik: Gleichstromnetz, Motor: Mittelwertmodell. Fehler sind geänderte Parameter,
   alle Messwerte entstehen aus der Rechnung und sind nicht hinterlegt. */
(function (G) {
  const K = (G.KFZ = G.KFZ || {});
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const P0 = 101.3; // kPa
  const VD = 1.364; // l
  const FIRING = [1, 3, 4, 2];

  const FUSES = {
    F1: { a: 15, mr: 4.7, n: { de: 'Gateway / BCM', ru: 'Шлюз / BCM' }, awake: 1.1, sleep: 0.008, t: 300 },
    F2: { a: 20, mr: 3.3, n: { de: 'Radio / Infotainment', ru: 'Магнитола / мультимедиа' }, awake: 0.9, sleep: 0.003, t: 60 },
    F3: { a: 25, mr: 2.4, n: { de: 'Türsteuergeräte', ru: 'Блоки управления дверей' }, awake: 0.5, sleep: 0.002, t: 150 },
    F4: { a: 7.5, mr: 11, n: { de: 'Innen-/Handschuhfachlicht', ru: 'Свет салона и перчаточного ящика' }, awake: 0.8, sleep: 0, t: 30 },
    F5: { a: 5, mr: 17, n: { de: 'Kombiinstrument', ru: 'Комбинация приборов' }, awake: 0.35, sleep: 0.003, t: 120 },
    F7: { a: 15, mr: 4.7, n: { de: 'Diagnosebuchse / 12-V-Dose', ru: 'Разъём OBD / розетка 12 В' }, awake: 0, sleep: 0, t: 0 },
    F12: { a: 10, mr: 7.5, n: { de: 'Abblendlicht links', ru: 'Ближний свет, левый' } },
    F13: { a: 10, mr: 7.5, n: { de: 'Abblendlicht rechts', ru: 'Ближний свет, правый' } },
    F15: { a: 15, mr: 4.7, n: { de: 'Kraftstoffpumpe', ru: 'Топливный насос' } },
    F16: { a: 20, mr: 3.3, n: { de: 'Zündspulen / LMM', ru: 'Катушки зажигания / ДМРВ' } },
    F17: { a: 10, mr: 7.5, n: { de: 'Einspritzventile', ru: 'Форсунки' } },
    F20: { a: 40, mr: 1.3, n: { de: 'Innenraumgebläse', ru: 'Вентилятор салона' } },
    F21: { a: 30, mr: 1.9, n: { de: 'Heckscheibenheizung', ru: 'Обогрев заднего стекла' } },
    F24: { a: 25, mr: 2.4, n: { de: 'ABS/ESP', ru: 'ABS/ESP' }, awake: 0.4, sleep: 0.002, t: 60 },
  };

  const baseParams = () => ({
    batRi: 0.0085, batSoc: 0.95, batCcaF: 1,
    rBatPos: 0.0006, rGndStrap: 0.0004, rEngStrap: 0.0005, rBox: 0.0015, rGenCable: 0.0012,
    st50: 0.35, starterFric: 1, starterLoad: 1,
    genOn: true, genPhases: 1, genSet: 14.4,
    sleep: {}, // Sicherung → zusätzlicher Ruhestrom in A
    rLightGnd: { L: 0.01, R: 0.01 }, rLightFeed: { L: 0.02, R: 0.02 },
    ckpR: 880, ckpWire: 0.3, ckpGap: 1, cmpOk: true,
    pumpR: 2.45, pumpWear: 1, pumpRelay: 0.02, filter: 1,
    coilBad: {}, injGain: { 1: 1, 2: 1, 3: 1, 4: 1 }, comp: [1, 1, 1, 1], compCause: [null, null, null, null],
    leak: 0, // Falschluftquerschnitt mm²
    mafGain: 1, boostLeak: 0, wastegate: 1,
    thermoOpen: false, ctsK: 1,
    cat: 0.985, exLeak: 0,
    canKombi: true, canLgnd: false, canHL: false,
    absBad: {}, absRing: {},
    drag: [0, 0, 0, 0], brk: [1, 1, 1, 1], pads: [9.5, 9.3, 8.1, 8.0], discs: [24.6, 24.5, 9.7, 9.7], fluidT: 218,
  });

  const NTC = (tc) => 2500 * Math.exp(3500 * (1 / (tc + 273.15) - 1 / 293.15));

  class Car {
    constructor(faults = [], init = {}) {
      this.faults = new Set(faults);
      this.t = 0;
      this.key = 0;            // 0 aus, 1 Zündung, 2 Start
      this.running = false;
      this.rpm = 0; this.angle = 0; this.crankT = 0;
      this.pedal = 0; this.dyno = false; this.wheel = 0; // km/h
      this.lights = false; this.rearWin = false; this.blower = false;
      this.locked = false; this.offT = {}; for (const f in FUSES) this.offT[f] = 0;
      this.unplugged = new Set(); this.fuseOut = new Set(); this.fuseBlown = new Set();
      this.batDisc = false; this.tester = false;
      this.coilAt = [1, 2, 3, 4]; this.injAt = [1, 2, 3, 4];
      this.amb = 20; this.Tc = init.Tc ?? 20; this.Those = this.amb; this.Tcat = this.Tc > 60 ? 350 : 20;
      this.stft = 0; this.lt = { idle: 0, part: 0 }; this.lam = 1; this.lamSens = 1;
      this.map = P0; this.maf = 0; this.mafMeas = 0; this.air = 0; this.pRail = 0; this.boostSet = 0; this.wgDuty = 0;
      this.mf = [0, 0, 0, 0]; this.mfc = [0, 0, 0, 0]; this.torque = 0; this.power = 0; this.runT = 0; this.inj = 0;
      this.dtc = new Map(); this.cond = {}; this.meters = [];
      this.applyFaults();
      this.soc = this.P.batSoc;
      this.net = this.solve();
    }
    applyFaults() {
      const old = this.P; this.P = baseParams();
      for (const f of this.faults) K.FAULTS[f].apply(this.P);
      if (old && old.batSoc !== this.P.batSoc) this.soc = this.P.batSoc;
    }
    fix(id) { this.faults.delete(id); this.applyFaults(); this.cond = {}; }

    plugged(c) { return !this.unplugged.has(c); }
    fuseOk(f) { return !this.fuseOut.has(f) && !this.fuseBlown.has(f); }
    awake(f) { return this.key > 0 || this.tester && (f === 'F1' || f === 'F5' || f === 'F24') || this.offT[f] < FUSES[f].t; }
    busAwake() { return !this.batDisc && (this.key > 0 || this.awake('F1')); }
    canOk() { return !this.P.canHL && !this.P.canLgnd; }
    ocv() { return 11.8 + 0.95 * this.soc; }
    ctsRead() { // Temperatur, die das Steuergerät aus der Spannung ableitet
      if (!this.plugged('CTS')) return -40;
      const u = this.net ? this.net.v('ECU:cts') - this.net.v('ECU:gnd') : 2.5;
      if (this.key === 0 && !this.running) return this.Tc;
      const r = 2200 * u / Math.max(5 - u, 1e-3);
      return clamp(1 / (1 / 293.15 + Math.log(Math.max(r, 1) / 2500) / 3500) - 273.15, -40, 140);
    }
    ckpOk() { return this.plugged('CKP') && this.P.ckpR < 3000 && this.P.ckpWire < 1000 && this.P.ckpGap > 0.4; }

    /* ---------- Bordnetz ---------- */
    build(mode, lampV, extra) {
      const N = new K.Net('BAT-'), P = this.P, on = this.key > 0;
      const pin = (c, ...ps) => { if (this.plugged(c)) for (const p of ps) N.R(`${c}:${p}h`, `${c}:${p}c`, 0.004); };
      // Batterie
      const ocv = this.ocv();
      if (mode.bat === 'ch') N.V('BAT+', 'BAT-', ocv + 0.9, 0.06 + 0.2 * this.soc ** 4, 'bat');
      else if (mode.bat === 'zero') N.R('BAT+', 'BAT-', 1e5, 'bat');
      else N.V('BAT+', 'BAT-', ocv, P.batRi, 'bat');
      if (!this.batDisc) N.R('CHASSIS', 'BAT-', P.rGndStrap, 'gnd');
      N.R('ENG', 'CHASSIS', P.rEngStrap, 'eng');
      N.R('BAT+', 'ST:30', P.rBatPos, 'st30');
      N.R('BAT+', 'BOX', P.rBox, 'box');
      // Starter
      if (this.key === 2 && this.canOk() && !this.batDisc) N.R('BOX', 'ST:50', P.st50, 'k50');
      N.R('ST:50', 'ENG', 0.95, 'sol');
      if (mode.crank) {
        const Ra = 0.025, k = 0.03475, A = 110 * P.starterLoad * (1 + Math.max(0, 20 - this.Tc) * 0.012), B = 0.2;
        if (mode.stall) N.R('ST:30', 'ENG', Ra, 'starter');
        else { // stationär: I = A + B·n und n = (U/Ra − A)/(k/Ra + B)
          const d = k / Ra + B;
          N.R('ST:30', 'ENG', 1 / (B / Ra / d), 'starterG');
          N.I('ST:30', 'ENG', A - B * A / d, 'starterI');
        }
      }
      // Generator
      if (mode.gen === 'reg') N.V('GEN:B', 'ENG', P.genSet, 0.004, 'gen');
      else if (mode.gen === 'lim') { N.I('ENG', 'GEN:B', mode.genMax, 'genI'); N.R('GEN:B', 'ENG', 1e4); }
      N.R('GEN:B', 'ST:30', P.rGenCable, 'genCable');
      // Sicherungen
      const fuse = (f, from) => { N.R(from, f + ':a', 0.0004); if (this.fuseOk(f)) N.R(f + ':a', f + ':b', FUSES[f].mr / 1000, f); };
      for (const f of ['F1', 'F2', 'F3', 'F4', 'F5', 'F7', 'F12', 'F13', 'F15', 'F20', 'F21', 'F24']) fuse(f, 'BOX');
      for (const f of ['F1', 'F2', 'F3', 'F4', 'F5', 'F24']) {
        const I = (this.awake(f) ? FUSES[f].awake : FUSES[f].sleep) + (P.sleep[f] || 0);
        if (I > 0) N.R(f + ':b', 'CHASSIS', 12.5 / I, 'load' + f);
      }
      N.R('F7:b', 'OBD:16', 0.02); N.R('OBD:4', 'CHASSIS', 0.02); N.R('OBD:5', 'CHASSIS', 0.03);
      if (this.tester) N.R('OBD:16', 'OBD:4', 30, 'tester');
      // Kl. 15 / Hauptrelais
      if (on) { N.R('BOX', 'KL15', 0.01); N.R('BOX', 'KL87', 0.008); }
      N.R('KL15', 'CHASSIS', 5.5, 'ignLoad'); // Zündungsverbraucher ca. 2 A
      N.R('KL87', 'CHASSIS', this.running ? 1.4 : 6, 'ecuLoad');
      fuse('F16', 'KL87'); fuse('F17', 'KL87');
      N.R('ECU:gnd', 'ENG', 0.004);
      // Abblendlicht
      for (const [s, f] of [['L', 'F12'], ['R', 'F13']]) {
        const c = 'LP' + s;
        if (this.lights && (on || !this.locked)) N.R(f + ':b', c + ':1h', P.rLightFeed[s] + 0.02);
        pin(c, 1, 2);
        const u = lampV[s]; // Wolfram: Kaltwiderstand ~0,33 Ω, 3,2 Ω bei 13,2 V
        N.R(c + ':1c', c + ':2c', 0.33 + 2.87 * Math.pow(Math.abs(u) / 13.2, 0.5) * clamp(Math.abs(u) / 0.4, 0, 1), c);
        N.R(c + ':2h', c + ':gp', 0.008); N.R(c + ':gp', 'CHASSIS', P.rLightGnd[s], 'gp' + s);
      }
      if (this.blower && on) N.R('F20:b', 'CHASSIS', 0.85, 'blower'); 
      if (this.rearWin && on) N.R('F21:b', 'CHASSIS', 0.75, 'rearwin');
      // Kraftstoffpumpe
      const pumpCmd = on && (this.running || this.key === 2 || this.primeT > 0);
      if (pumpCmd) N.R('F15:b', 'K17:87', P.pumpRelay, 'K17');
      N.R('K17:87', 'FP:1h', 0.03); pin('FP', 1, 2);
      N.R('FP:1c', 'FP:2c', P.pumpR, 'FP'); N.R('FP:2h', 'CHASSIS', 0.015);
      // Zündspulen, Einspritzventile
      for (let k = 1; k <= 4; k++) {
        const c = 'C' + k, j = 'INJ' + k;
        N.R('F16:b', c + ':1h', 0.02); N.R(c + ':2h', 'ENG', 0.01); pin(c, 1, 2, 3);
        N.R(c + ':1c', c + ':2c', this.running ? 45 : 900, c);
        if (on) N.V(c + ':3h', 'ECU:gnd', this.running ? 0.35 : 0.02, 100);
        N.R(c + ':3c', c + ':2c', 1e4);
        N.R('F17:b', j + ':1h', 0.03); pin(j, 1, 2);
        N.R(j + ':1c', j + ':2c', 12.4, j);
        N.R(j + ':2h', 'ECU:gnd', this.running ? 12.4 / 0.03 : 2e6);
      }
      // Sensoren
      const five = on ? 5 : 0;
      if (on) N.V('ECU:5v', 'ECU:gnd', five, 0.5);
      N.R('CKP:1h', 'ECU:ckp1', P.ckpWire); N.R('CKP:2h', 'ECU:ckp2', 0.3); pin('CKP', 1, 2); N.R('CKP:1c', 'CKP:2c', P.ckpR);
      if (on) { N.V('ECU:ckp1', 'ECU:gnd', 2.5, 22000); N.V('ECU:ckp2', 'ECU:gnd', 2.5, 22000); }
      N.R('CMP:1h', 'ECU:5v', 0.3); N.R('CMP:3h', 'ECU:gnd', 0.3); N.R('CMP:2h', 'ECU:cmp', 0.3); pin('CMP', 1, 2, 3);
      N.R('CMP:1c', 'CMP:3c', 700); if (on) N.V('ECU:cmp', 'ECU:gnd', 5, 4700);
      N.R('CMP:2c', 'CMP:3c', this.rpm > 30 ? 4700 : 60);
      N.R('CTS:1h', 'ECU:cts', 0.3); N.R('CTS:2h', 'ECU:gnd', 0.3); pin('CTS', 1, 2);
      N.R('CTS:1c', 'CTS:2c', NTC(this.Tc) * P.ctsK, 'CTS'); if (on) N.V('ECU:cts', 'ECU:gnd', 5, 2200);
      N.R('F16:b', 'MAF:1h', 0.03); N.R('MAF:2h', 'ECU:gnd', 0.3); N.R('MAF:3h', 'ECU:maf', 0.3); pin('MAF', 1, 2, 3);
      N.R('MAF:1c', 'MAF:2c', 60); N.R('ECU:maf', 'ECU:gnd', 1e5);
      if (on) N.V('MAF:3c', 'MAF:2c', Car.mafU(this.mafMeas), 200);
      N.R('MAP:1h', 'ECU:5v', 0.3); N.R('MAP:2h', 'ECU:gnd', 0.3); N.R('MAP:3h', 'ECU:map', 0.3); pin('MAP', 1, 2, 3);
      N.R('MAP:1c', 'MAP:2c', 600); N.R('ECU:map', 'ECU:gnd', 1e5);
      if (on) N.V('MAP:3c', 'MAP:2c', 0.4 + (this.map - 20) / 230 * 4.25, 200);
      for (const [c, u] of [['O2A', this.o2Mean()], ['O2B', this.o2bMean()]]) {
        if (on) N.R('KL87', c + ':1h', 0.05); if (this.running) N.R(c + ':2h', 'ECU:gnd', 1.5);
        N.R(c + ':1c', c + ':2c', 9, c); pin(c, 1, 2, 3, 4);
        N.R(c + ':4h', 'ECU:gnd', 0.3); N.R(c + ':3h', c + ':ecu', 0.3); if (on) N.V(c + ':ecu', 'ECU:gnd', 0.45, 5e5);
        N.V(c + ':3c', c + ':4c', this.Tcat > 250 ? u : 0, this.Tcat > 250 ? 2000 : 5e6);
      }
      // CAN: Abschluss 120 Ω im Motorsteuergerät und im Kombiinstrument
      N.R('CAN:H', 'CAN:L', 120.4); N.R('OBD:6', 'CAN:H', 0.3); N.R('OBD:14', 'CAN:L', 0.3);
      N.R('CAN:H', 'KI:H', P.canKombi ? 0.2 : 1e9); N.R('CAN:L', 'KI:L', P.canKombi ? 0.2 : 1e9); N.R('KI:H', 'KI:L', 119.7);
      if (P.canLgnd) N.R('CAN:L', 'CHASSIS', 0.6); if (P.canHL) N.R('CAN:H', 'CAN:L', 0.3);
      if (this.busAwake()) { N.V('CAN:H', 'CHASSIS', P.canHL ? 2.5 : 2.66, 60); N.V('CAN:L', 'CHASSIS', P.canHL ? 2.5 : 2.34, 60); }
      // aktive Raddrehzahlsensoren: 7/14 mA über 115 Ω
      for (const w of ['VL', 'VR', 'HL', 'HR']) {
        const c = 'W' + w;
        if (on && this.fuseOk('F24')) N.R('F24:b', c + ':1h', 0.5);
        N.R(c + ':2h', 'CHASSIS', 115, c); pin(c, 1, 2);
        if (on && this.plugged(c) && !P.absBad[w]) N.I(c + ':1c', c + ':2c', this.wheel > 0 ? 0.0105 : 0.007);
        N.R(c + ':1c', c + ':2c', P.absBad[w] ? 5e6 : 2e4);
      }
      if (extra) extra(N);
      return N.solve();
    }
    solve(extra) {
      const mode = { bat: 'dis', gen: 'off', crank: false, stall: false };
      const genAvail = this.running && this.P.genOn;
      if (genAvail) {
        mode.genMax = 180 * (1 - Math.exp(-Math.max(0, this.rpm * 2.6 - 1200) / 1600)) * this.P.genPhases;
        mode.gen = 'reg'; mode.bat = 'ch';
      }
      const lampV = this.net ? { ...this.net.lampV } : { L: 12, R: 12 }; let N;
      if (this.net && this.net.mode.crank && this.key === 2) mode.crank = true;
      for (let it = 0; it < 14; it++) {
        N = this.build(mode, lampV, extra);
        let again = false;
        for (const s of ['L', 'R']) {
          const u = Math.abs(N.v(`LP${s}:1c`) - N.v(`LP${s}:2c`));
          if (Math.abs(u - lampV[s]) > 0.01) { lampV[s] += (u - lampV[s]) * 0.75; again = true; }
        }
        const uSol = N.v('ST:50') - N.v('ENG');
        const cr = this.key === 2 && uSol > (mode.crank ? 3 : 7);
        if (cr !== mode.crank) { mode.crank = cr; again = true; }
        if (mode.crank) {
          const u = N.v('ST:30') - N.v('ENG'), st = u / 0.025 < 110 * this.P.starterLoad;
          if (st && !mode.stall) { mode.stall = true; again = true; }
        }
        if (genAvail) {
          if (mode.gen === 'reg' && -N.i('gen') > mode.genMax) { mode.gen = 'lim'; again = true; }
          const ub = N.v('BAT+');
          const want = ub > this.ocv() + 0.9 ? 'ch' : ub < this.ocv() - 1e-3 ? 'dis' : mode.bat === 'dis' && N.i('bat') < 0 ? 'dis' : 'zero';
          if (want !== mode.bat && it < 8) { mode.bat = want; again = true; }
        }
        if (!again) break;
      }
      N.mode = mode; N.lampV = lampV;
      const u = N.v('ST:30') - N.v('ENG');
      N.crankRpm = mode.crank && !mode.stall ? Math.max(0, (u / 0.025 - 110 * this.P.starterLoad * (1 + Math.max(0, 20 - this.Tc) * 0.012)) / (0.03475 / 0.025 + 0.2)) : 0;
      N.crankA = mode.crank ? (mode.stall ? u / 0.025 : N.i('starterG') + N.i('starterI')) : 0;
      return N;
    }
    static mafU(gs) { return 0.95 + 3.9 * Math.pow(clamp(gs, 0, 160) / 160, 0.42); }

    /* ---------- Lambdasonden (Sprungsonden) ---------- */
    o2Osc() { return Math.sin(2 * Math.PI * this.t / 1.15); }
    o2Mean() { if (!this.running) return 0.45; return this.closed ? (Math.abs(this.lamSens - 1) < 0.02 ? 0.47 : this.lamSens > 1 ? 0.08 : 0.88) : this.lam > 1.01 ? 0.09 : 0.87; }
    o2bMean() { if (!this.running) return 0.45; return this.P.exLeak > 0.03 && this.lamSens >= 0.99 ? 0.15 : Math.abs(this.lamSens - 1) < 0.02 ? 0.66 : this.lamSens > 1 ? 0.1 : 0.82; }

    /* ---------- Motor ---------- */
    orifice(mm2, pUp, pDn) { // kompressible Drosselströmung, Rückgabe g/s
      const r = Math.max(pDn / pUp, 0.528), psi = Math.sqrt(2 * 1.4 / 0.4 * (r ** (2 / 1.4) - r ** (2.4 / 1.4)));
      return 0.62 * mm2 * 1e-6 * pUp * 1000 / Math.sqrt(287 * 293) * psi * 1000;
    }
    step(dt) {
      const P = this.P; this.t += dt;
      if (this.key > 0) { for (const f in FUSES) this.offT[f] = 0; this.primeT = Math.max(0, (this.primeT ?? 2) - dt); }
      else { this.primeT = 2; if (!this.batDisc) for (const f in FUSES) this.offT[f] = this.locked ? this.offT[f] + dt : Math.min(this.offT[f] + dt, (FUSES[f].t || 0) * 0.5); }
      this.net = this.solve(this.loadMeters());
      const N = this.net, uEcu = N.v('KL87') - N.v('ECU:gnd');
      this.blowFuses(N);
      this.uBat = N.v('BAT+');
      this.soc = clamp(this.soc + N.i('bat') * dt / (60 * 3600), 0.02, 1); // 60 Ah, Entladestrom negativ

      // Kraftstoffdruck
      const uP = Math.max(0, N.v('FP:1c') - N.v('FP:2c')), pumping = uP > 4 && P.pumpR < 50;
      const demand = this.fuel || 0;
      const pT = pumping ? Math.min(3.8, Math.max(1.75, 6.2 * P.pumpWear * Math.min(1, uP / 12.5) - 0.6 - (0.02 + 0.3 * demand) * (1 / P.filter ** 2 - 1))) : 0;
      this.pRail += (Math.max(0, pT) - this.pRail) * (1 - Math.exp(-dt / (pumping ? 0.35 : 400)));

      // Zylinderzustand
      let active = 0;
      for (let k = 0; k < 4; k++) {
        const c = this.coilAt[k], j = this.injAt[k];
        const spark = this.plugged('C' + (k + 1)) && this.fuseOk('F16');
        const fuelOn = this.plugged('INJ' + (k + 1)) && this.fuseOk('F17');
        const load = clamp(this.map / 100, 0.3, 1.8);
        let m = 0;
        if (!spark || !fuelOn) m = 1;
        else {
          m = Math.max(m, P.coilBad[c] ? clamp(0.55 + 0.45 * load, 0, 1) : 0);
          const ig = P.injGain[j]; if (ig < 0.9) m = Math.max(m, clamp((0.92 - ig) * 3.2, 0, 0.95));
          if (P.comp[k] < 0.75) m = Math.max(m, clamp((0.8 - P.comp[k]) * 2.4 / Math.max(0.6, load), 0, 1));
        }
        this.mf[k] = m; active += 1 - m;
        this.noFuel = this.noFuel || []; this.noFuel[k] = !fuelOn;
      }
      const eff = active / 4;

      // Drehzahl
      const spark = this.fuseOk('F16') && this.fuseOk('F17');
      const canRun = !this.noStart && this.key > 0 && uEcu > 7 && this.ckpOk() && this.pRail > 1.6 && active > 1.4 && spark && !P.canHL && !P.canLgnd;
      if (this.key === 2 && !this.running) {
        const n = N.crankRpm; this.rpm += (n - this.rpm) * (1 - Math.exp(-dt / 0.15));
        this.crankT = n > 0 ? this.crankT + dt : 0;
        if (canRun && n > 85 && this.crankT > 0.9 + (P.cmpOk && this.plugged('CMP') ? 0 : 1.6)) { this.running = true; this.runT = 0; }
      } else if (!this.running) { this.rpm *= Math.exp(-dt / 0.25); if (this.rpm < 5) this.rpm = 0; this.crankT = 0; }
      if (this.running && !canRun) this.running = false;

      if (this.running) {
        this.runT += dt;
        const ped = this.pedal, idle = 780 + (this.Tc < 60 ? (60 - this.Tc) * 6 : 0);
        const rough = this.mf.reduce((a, b) => a + b, 0);
        const jitter = (1 + rough * 16) * (Math.random() - 0.5) * 6;
        const target = this.dyno ? (ped < 0.05 ? idle : 3000) : idle + (5600 - idle) * Math.pow(ped, 1.25);
        this.rpm += (target - rough * (ped < 0.05 ? 45 : 0) - this.rpm) * (1 - Math.exp(-dt / 0.35)) + jitter * Math.sqrt(dt / 0.05);
        this.wheel = this.dyno ? (ped < 0.05 ? 0 : 82) : this.wheel;
        const loaded = this.dyno && ped >= 0.05;
        const genA = Math.max(0, N.i('genCable'));
        // Saugrohrdruck
        this.boostSet = 0; this.wgDuty = 0;
        let pm;
        if (loaded) {
          const want = 35 + ped * 145; // kPa absolut
          if (want <= 98) pm = want;
          else {
            const cap = 98 + 100 * P.wastegate - P.boostLeak * 0.8;
            this.boostSet = want; pm = Math.min(want, Math.max(98, cap));
            this.wgDuty = pm < want - 1 ? 95 : 25 + (pm - 98) * 0.35;
          }
        } else pm = (29 + 0.05 * genA + (this.rpm - 780) * 0.0012) / Math.max(eff, 0.45);
        this.map += (pm - this.map) * (1 - Math.exp(-dt / 0.2));
        // Luft
        const VE = 0.78 + 0.1 * clamp((this.rpm - 800) / 3000, 0, 1);
        this.air = VE * VD * this.rpm / 120 * this.map * 1000 / (287 * 308); // g/s
        const lk = this.map < P0 ? this.orifice(P.leak, P0, this.map) : -this.orifice(P.leak, this.map, P0);
        const lost = this.map > 101 ? this.orifice(P.boostLeak, this.map, P0) : 0;
        this.maf = Math.max(0.3, this.air - lk + lost);
        this.mafMeas = this.plugged('MAF') ? this.maf * P.mafGain : 0;
        const metered = this.plugged('MAF') ? this.mafMeas : this.air * 1.03; // Ersatzwert n/p
        // Regelung
        const tEcu = this.ctsRead(), wot = loaded && ped > 0.85;
        this.closed = tEcu > 35 && this.Tcat > 250 && this.plugged('O2A') && !wot;
        const cell = this.rpm < 1100 ? 'idle' : 'part'; this.cell = cell;
        const warm = 1 + clamp((60 - tEcu) * 0.004, 0, 0.35);
        const fDes = metered / 14.7 * (this.closed ? 1 + this.stft + this.lt[cell] : (1 + this.lt[cell]) * warm * (wot ? 1.13 : 1));
        const gI = this.injAt.reduce((a, j) => a + P.injGain[j], 0) / 4;
        this.fuel = fDes * gI * Math.sqrt(clamp(this.pRail, 0.2, 5) / 3.8);
        this.inj = fDes / (this.rpm / 120) / 4 / 0.0032 / 1000 * 1000 + 0.55; // ms, 3,2 mg/ms
        this.lam = this.air / (14.7 * this.fuel);
        const mfO2 = this.mf.reduce((a, m) => a + m, 0) / 4;
        this.lamSens = this.lam * (1 + 0.4 * mfO2) + P.exLeak * 0.25;
        if (this.closed) {
          const e = clamp(this.lamSens - 1, -0.3, 0.3);
          this.stft = clamp(this.stft + e * dt * 0.9, -0.25, 0.25);
          const d = this.stft * Math.min(1, dt / 14);
          const nl = clamp(this.lt[cell] + d, -0.25, 0.25); this.stft -= nl - this.lt[cell]; this.lt[cell] = nl;
        } else this.stft *= Math.exp(-dt / 0.5);
        this.torque = loaded ? 200 * (this.map - 25) / 155 * eff * (this.lam > 1.25 ? 0.8 : 1) : 0;
        this.power = this.torque * this.rpm / 9549;
        for (let k = 0; k < 4; k++) if (this.mf[k] > 0.15) this.mfc[k] += this.mf[k] * this.rpm / 120 * dt; else this.mfc[k] = 0;
        // Katalysator
        this.Tcat += ((loaded ? 620 : 430) - this.Tcat) * (1 - Math.exp(-dt / 45));
      } else {
        this.stft = 0; this.fuel = 0; this.air = 0; this.maf = this.mafMeas = 0; this.torque = this.power = 0; this.inj = 0; this.closed = false; this.runT = 0;
        this.map += (P0 - this.map) * (1 - Math.exp(-dt / 0.3)); this.wheel = 0; this.boostSet = 0; this.wgDuty = 0;
        this.Tcat += (this.amb - this.Tcat) * (1 - Math.exp(-dt / 900));
      }
      // Kühlung (kW, kJ/K)
      const Qin = (this.fuel || 0) * 43 * (this.dyno && this.pedal > 0.05 ? 0.27 : 0.42);
      const th = P.thermoOpen ? 1 : clamp((this.Tc - 87) / 15, 0, 1);
      this.fan = this.running && this.ctsRead() > 100 || this.fan && this.running && this.ctsRead() > 95;
      const UA = 0.012 + th * (this.wheel > 10 ? 0.65 : this.fan ? 0.4 : 0.05);
      this.Tc += (Qin - UA * (this.Tc - this.amb)) * dt / 45;
      const th2 = this.running ? this.amb + (this.Tc - this.amb) * (0.12 + 0.86 * clamp(th * 2.5, 0, 1)) : this.amb + (this.Tc - this.amb) * 0.6;
      this.Those += (th2 - this.Those) * (1 - Math.exp(-dt / 25));
      this.angle = (this.angle + this.rpm * 6 * dt) % 720;
      this.diagnose(dt);
    }
    loadMeters() { const ms = this.meters.filter(Boolean); return ms.length ? (N) => ms.forEach((m) => m(N)) : null; }
    blowFuses(N) {
      for (const f in FUSES) if (this.fuseOk(f) && Math.abs(N.i(f)) > FUSES[f].a * 1.6) this.fuseBlown.add(f);
    }

    /* ---------- Eigendiagnose ---------- */
    diagnose(dt) {
      const P = this.P, on = this.key > 0, run = this.running, C = {};
      if (on) {
        if (!this.plugged('CTS')) C.P0118 = 1;
        if (!this.plugged('MAF')) C.P0102 = 2;
        if (!this.plugged('MAP')) C.P0237 = 2;
        if (!this.plugged('O2A')) C.P0134 = 5; if (!this.plugged('O2B')) C.P0140 = 5;
        for (let k = 1; k <= 4; k++) { if (!this.plugged('C' + k)) C['P035' + k] = 1; if (!this.plugged('INJ' + k)) C['P020' + k] = 1; }
        if (this.key === 2 && this.rpm > 60 && !this.ckpOk()) C.P0335 = 1.2;
        if (this.rpm > 60 && !this.plugged('CMP')) C.P0340 = 1.5;
        for (const [w, c] of [['VL', 'C0035'], ['VR', 'C0040'], ['HL', 'C0045'], ['HR', 'C0050']]) {
          if (P.absBad[w] || !this.plugged('W' + w)) C[c] = 1;
          else if (P.absRing[w] && this.wheel > 15) C[c] = 3;
        }
        if (!P.canKombi) C.U0155 = 1;
        if (!this.canOk()) C.U0073 = 0.5;
      }
      if (run) {
        if (this.uBat < 12.2 && this.runT > 5) C.P0562 = 6;
        const trim = this.stft + this.lt[this.cell];
        if (this.closed && trim > 0.2) C.P0171 = 8; if (this.closed && trim < -0.2) C.P0172 = 8;
        for (let k = 0; k < 4; k++) if (this.mfc[k] > 30) { C['P030' + (k + 1)] = 0; C.P0300 = 6; }
        if (this.boostSet && this.boostSet - this.map > 20) C.P0299 = 3;
        if (this.runT > 900 && this.ctsRead() < 72) C.P0128 = 1;
        if (P.cat < 0.7 && this.closed && this.Tcat > 380) C.P0420 = 20;
      }
      if (this.rpm > 0 && this.key === 2 && this.pRail < 1.5 && this.crankT > 2) C.P0087 = 0.5;
      for (const c in C) {
        this.cond[c] = (this.cond[c] || 0) + dt;
        if (this.cond[c] >= C[c]) {
          const e = this.dtc.get(c);
          if (!e) this.dtc.set(c, { code: c, active: true, n: 1, ff: { rpm: Math.round(this.rpm), tc: Math.round(this.ctsRead()), map: Math.round(this.map), u: +this.uBat.toFixed(1), v: this.wheel, trim: Math.round((this.stft + (this.lt[this.cell] || 0)) * 100) } });
          else { if (!e.active) e.n++; e.active = true; }
        }
      }
      for (const [c, e] of this.dtc) if (!(c in C)) { e.active = false; this.cond[c] = 0; }
    }
    clearDtc() { this.dtc.clear(); this.cond = {}; this.lt = { idle: 0, part: 0 }; this.stft = 0; this.mfc = [0, 0, 0, 0]; }
    get mil() { return [...this.dtc.keys()].some((c) => c[0] === 'P' && !['P0562', 'P0087'].includes(c)); }

    /* ---------- Abgas ---------- */
    gas() {
      if (!this.running) return { co: 0, co2: 0.04, hc: 0, o2: 20.9, lam: null };
      const P = this.P, l = this.lam, mf = [0, 0, 0, 0].map((_, k) => this.noFuel[k] ? 0 : this.mf[k]).reduce((a, b) => a + b, 0) / 4;
      const dead = this.mf.reduce((a, b) => a + b, 0) / 4;
      let co = l < 1 ? 0.6 + (1 - l) * 30 : 0.6 * Math.exp(-(l - 1) * 25);
      let o2 = l > 1 ? 0.55 + (l - 1) * 19 : 0.55 * Math.exp(-(1 - l) * 25);
      let co2 = (l >= 1 ? 14.9 / l : 14.9 - (1 - l) * 28);
      let hc = 160 + Math.abs(1 - l) * 400;
      co *= 1 - dead; co2 *= 1 - dead; o2 = o2 * (1 - dead) + 20 * dead; hc += 15000 * mf;
      const eta = this.Tcat < 250 ? 0.05 : P.cat * (this.Tcat < 330 ? 0.8 : 1);
      const e2 = o2 < 0.3 ? eta * 0.4 : eta;
      const dCo = co * e2, dHc = hc * Math.min(e2, dead > 0.05 ? 0.6 : 1);
      co2 += dCo + dHc * 6e-4; o2 = Math.max(0.05, o2 - dCo / 2 - dHc * 9.5e-4); co -= dCo; hc -= dHc;
      const d = P.exLeak; co *= 1 - d; co2 *= 1 - d; hc *= 1 - d; o2 = o2 * (1 - d) + 20.9 * d;
      return { co, co2, hc, o2, lam: Car.brettschneider(co, co2, hc, o2) };
    }
    /** Lambda nach Brettschneider (Hcv 1,7261 / Ocv 0,0175 / K1 = 6 für Hexan) */
    static brettschneider(co, co2, hcPpm, o2) {
      const h = 1.7261, o = 0.0175, hc = hcPpm / 1e4;
      return (co2 + co / 2 + o2 + (h / 4 * 3.5 / (3.5 + co / co2) - o / 2) * (co2 + co)) / ((1 + h / 4 - o / 2) * (co2 + co + 6 * hc));
    }

    /* ---------- mechanische Prüfungen ---------- */
    compression(cyl, { wot, wet }) {
      let h = this.P.comp[cyl - 1]; const cause = this.P.compCause[cyl - 1];
      if (wet && cause === 'rings') h = 1 - (1 - h) * 0.3;
      return 13.6 * h * (wot ? 1 : 0.55) * (this.soc < 0.3 ? 0.85 : 1);
    }
    leakdown(cyl) { const h = this.P.comp[cyl - 1]; return { pct: 7 + cyl % 3 + (1 - h) * 95, cause: h < 0.8 ? this.P.compCause[cyl - 1] : null }; }
    /** Bremskraft in kN je Rad: VL, VR, HL, HR. foot = Pedalkraft N, hand = 0..1 */
    brakes(foot, hand) {
      const p = foot < 15 ? 0 : (foot - 15) * 0.27; // bar, inkl. Bremskraftverstärker
      const pr = p < 35 ? p : 35 + (p - 35) * 0.45; // EBV begrenzt Hinterachse
      const f = (d, rEff, pbar) => pbar * 1e5 * Math.PI / 4 * d * d * 2 * 0.38 * rEff / 0.305 / 1000;
      const F = [f(0.054, 0.118, p), f(0.054, 0.118, p) * 0.97, f(0.038, 0.112, pr) + hand * 1.55, f(0.038, 0.112, pr) * 0.98 + hand * 1.5];
      return F.map((x, i) => Math.min(x * this.P.brk[i] + 0.06 + this.P.drag[i], [4.4, 4.4, 2.6, 2.6][i]));
    }
  }
  Car.FUSES = FUSES; Car.FIRING = FIRING; Car.NTC = NTC; Car.MASS = 1395;
  K.Car = Car; K.clamp = clamp;
})(globalThis);
