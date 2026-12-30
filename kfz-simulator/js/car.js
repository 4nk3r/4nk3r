/* Fahrzeugmodell: Bordnetz als Gleichstromnetz, Motor als Mittelwertmodell.
   Aufbau und Kennwerte kommen aus vehicles.js, Fehler sind geänderte Parameter.
   Alle Messwerte entstehen aus der Rechnung und sind nicht hinterlegt. */
(function (G) {
  const K = (G.KFZ = G.KFZ || {});
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const P0 = 101.3; // kPa
  const rng = (n) => Array.from({ length: n }, (_, i) => i + 1);
  const FN = (de, ru, en) => ({ de, ru, en });

  const FUSES = {
    F1: { a: 15, mr: 4.7, n: FN('Gateway / BCM', 'Блок кузова и шлюз (BCM)', 'Gateway / BCM'), awake: 1.1, sleep: 0.008, t: 300, ok: (v) => v.can },
    F2: { a: 20, mr: 3.3, n: FN('Radio / Infotainment', 'Магнитола', 'Radio / infotainment'), awake: 0.9, sleep: 0.003, t: 60 },
    F3: { a: 25, mr: 2.4, n: FN('Türsteuergeräte', 'Двери', 'Door modules'), awake: 0.5, sleep: 0.002, t: 150, ok: (v) => v.can },
    F4: { a: 7.5, mr: 11, n: FN('Innenlicht, Handschuhfach', 'Свет в салоне и бардачке', 'Interior light, glovebox'), awake: 0.8, sleep: 0, t: 30 },
    F5: { a: 5, mr: 17, n: FN('Kombiinstrument', 'Щиток приборов', 'Dashboard'), awake: 0.35, sleep: 0.003, t: 120 },
    F7: { a: 15, mr: 4.7, n: FN('Diagnosebuchse / 12-V-Dose', 'OBD и прикуриватель', 'OBD socket / 12 V socket'), awake: 0, sleep: 0, t: 0, ok: (v) => v.obd !== 'none' },
    F12: { a: 10, mr: 7.5, n: FN('Abblendlicht links', 'Левый ближний', 'Left low beam') },
    F13: { a: 10, mr: 7.5, n: FN('Abblendlicht rechts', 'Правый ближний', 'Right low beam') },
    F15: { a: 15, mr: 4.7, n: FN('Kraftstoffpumpe', 'Топливный насос', 'Fuel pump'), ok: (v) => v.pump === 'el' },
    F16: { a: 20, mr: 3.3, n: FN('Zündung / Sensoren', 'Зажигание и датчики', 'Ignition / sensors') },
    F17: { a: 10, mr: 7.5, n: FN('Einspritzung', 'Впрыск', 'Injection'), ok: (v) => ['cyl', 'mono'].includes(v.inj) && !v.hp },
    F18: { a: 50, mr: 1.1, n: FN('Glühkerzen', 'Свечи накала', 'Glow plugs'), ok: (v) => v.ign === 'glow' },
    F20: { a: 40, mr: 1.3, n: FN('Innenraumgebläse', 'Вентилятор печки', 'Cabin blower') },
    F21: { a: 30, mr: 1.9, n: FN('Heckscheibenheizung', 'Обогрев заднего стекла', 'Heated rear window') },
    F22: { a: 15, mr: 4.7, n: FN('Allradkupplung', 'Муфта полного привода', '4WD coupling'), ok: (v) => v.haldex },
    F24: { a: 25, mr: 2.4, n: FN('ABS/ESP', 'ABS/ESP'), awake: 0.4, sleep: 0.002, t: 60, ok: (v) => v.abs !== 'none' },
  };

  const baseParams = (v) => ({
    batRi: 0.0085 * 680 / v.cca, batSoc: 0.95, batCcaF: 1,
    rBatPos: 0.0006, rGndStrap: 0.0004, rEngStrap: 0.0005, rBox: 0.0015, rGenCable: 0.0012,
    st50: 0.35, genOn: true, genPhases: 1, genSet: 14.4,
    sleep: {}, // Sicherung → zusätzlicher Ruhestrom in A
    rLightGnd: { L: 0.01, R: 0.01 }, rLightFeed: { L: 0.02, R: 0.02 },
    ckpR: 880, ckpWire: 0.3, ckpGap: 1, hallDead: false,
    pumpR: 2.45, pumpRelay: 0.02, filter: 1,
    coilBad: {}, coilOpen: false, plugWire: {}, timing: 0, injGain: Object.fromEntries(rng(v.cyl).map((k) => [k, 1])), railLeak: {},
    comp: rng(v.cyl).map(() => 1), compCause: rng(v.cyl).map(() => null),
    leak: 0, mafGain: 1, boostLeak: 0, wastegate: 1,
    idleLam: 0.955, idleValve: true, choke: false, mainJet: 1, ovp: true,
    hpp: 1, carbon: 0, egr: false, dpf: 0.25, dpfCrack: false, glow: {},
    thermoOpen: false, ctsK: 1, cat: v.kat, exLeak: 0,
    canKombi: true, canLgnd: false, canHL: false, absBad: {}, absRing: {}, haldex: true, hardy: false, cv: false,
    drag: [0, 0, 0, 0], brk: [1, 1, 1, 1], pads: [9.5, 9.3, v.rear === 'drum' ? 4.6 : 8.1, v.rear === 'drum' ? 4.5 : 8.0],
    discs: v.rear === 'drum' ? [v.disc[0] - 0.4, v.disc[0] - 0.5, v.disc[2], v.disc[2] + 0.1] : [v.disc[0] - 0.4, v.disc[0] - 0.5, v.disc[2] - 0.3, v.disc[2] - 0.3], fluidT: 218,
  });

  const NTC = (tc) => 2500 * Math.exp(3500 * (1 / (tc + 273.15) - 1 / 293.15));

  class Car {
    constructor(faults = [], init = {}) {
      this.V = K.VEHICLES[init.v || 'astra'];
      const V = this.V, n = V.cyl;
      this.faults = new Set(faults);
      this.t = 0; this.key = 0; this.running = false; this.noStart = false; // 0 aus, 1 Zündung, 2 Start
      this.rpm = 0; this.angle = 0; this.crankT = 0; this.pedal = 0; this.dyno = false; this.wheel = 0;
      this.lights = false; this.rearWin = false; this.blower = false; this.locked = false;
      this.offT = {}; for (const f in FUSES) this.offT[f] = 0;
      this.unplugged = new Set(); this.fuseOut = new Set(); this.fuseBlown = new Set(); this.batDisc = false; this.tester = false;
      this.coilAt = rng(n); this.injAt = rng(n);
      this.amb = 20; this.Tc = init.Tc ?? 20; this.Those = this.amb; this.Tcat = this.Tc > 60 ? 350 : 20;
      this.stft = 0; this.lt = { idle: 0, part: 0 }; this.lam = 1; this.lamSens = 1; this.lamW = V.fuel === 'diesel' ? 4 : 1;
      this.map = P0; this.maf = 0; this.mafMeas = 0; this.air = 0; this.pRail = 0; this.pHp = 0; this.hpSet = 0; this.boostSet = 0; this.wgDuty = 0; this.egrPos = 0;
      this.mf = rng(n).map(() => 0); this.mfc = rng(n).map(() => 0); this.noFuel = []; this.torque = 0; this.power = 0; this.runT = 0; this.inj = 0; this.fuel = 0; this.glowT = 0;
      this.dtc = new Map(); this.initReady(1); this.cond = {}; this.meters = [];
      this.applyFaults(); this.soc = this.P.batSoc; this.net = this.solve(); this.uBat = this.net.v('BAT+');
    }
    applyFaults() {
      const old = this.P; this.P = baseParams(this.V);
      for (const f of this.faults) K.FAULTS[f].apply(this.P, this.V);
      if (old && old.batSoc !== this.P.batSoc) this.soc = this.P.batSoc;
    }
    fix(id) { this.faults.delete(id); this.applyFaults(); this.cond = {}; this.absSeen = false; }

    get cyls() { return rng(this.V.cyl); }
    plugged(c) { return !this.unplugged.has(c); }
    hasFuse(f) { const o = FUSES[f].ok; return !o || !!o(this.V); }
    fuseOk(f) { return !this.hasFuse(f) || (!this.fuseOut.has(f) && !this.fuseBlown.has(f)); }
    fuses() { return Object.keys(FUSES).filter((f) => this.hasFuse(f)); }
    sleepT(f) { return this.V.can ? FUSES[f].t || 0 : 0; } // ohne Datenbus kein Nachlauf
    awake(f) { return this.key > 0 || this.tester && ['F1', 'F5', 'F24'].includes(f) || this.offT[f] < this.sleepT(f) || (f === 'F4' && this.offT.F4 < 5 && !this.locked); }
    busAwake() { return this.V.can && !this.batDisc && (this.key > 0 || this.awake('F1')); }
    canOk() { return !this.V.can || !this.P.canHL && !this.P.canLgnd; }
    ocv() { return 11.8 + 0.95 * this.soc; }
    get hasCts() { return this.V.mix !== 'carb'; }
    ctsRead() { // Temperatur, die das Steuergerät aus der Spannung ableitet
      if (!this.hasCts) return this.Z ? K.Zustand.fuehler(this.Z, this.Tc) : this.Tc;
      if (!this.plugged('CTS')) return -40; if (this.key === 0 && !this.running) return this.Tc;
      const u = this.net ? this.net.v('ECU:cts') - this.net.v('ECU:gnd') : 2.5, r = 2200 * u / Math.max(5 - u, 1e-3);
      return clamp(1 / (1 / 293.15 + Math.log(Math.max(r, 1) / 2500) / 3500) - 273.15, -40, 140);
    }
    ckpOk() {
      const P = this.P; if (this.V.ckp === 'none') return this.plugged('DIST') && !P.hallDead; // Hallgeber im Verteiler
      return this.plugged('CKP') && P.ckpR < 3000 && P.ckpWire < 1000 && P.ckpGap > 0.4;
    }
    sparkOk() { const d = this.V.ign === 'dist'; return this.fuseOk('F16') && (!d || this.plugged('COIL') && !this.P.coilOpen); }
    ecuOn() { return this.key > 0 && (!this.V.ovp || this.P.ovp); }

    /* ---------- Bordnetz ---------- */
    build(mode, lampV, extra) {
      const N = new K.Net('BAT-'), P = this.P, V = this.V, on = this.key > 0;
      const pin = (c, ...ps) => { if (this.plugged(c)) for (const p of ps) N.R(`${c}:${p}h`, `${c}:${p}c`, 0.004); };
      const ocv = this.ocv(), q = 60 / V.ah;
      if (mode.bat === 'ch') N.V('BAT+', 'BAT-', ocv + 0.9, (0.06 + 0.2 * this.soc ** 4) * q, 'bat');
      else if (mode.bat === 'zero') N.R('BAT+', 'BAT-', 1e5, 'bat');
      else N.V('BAT+', 'BAT-', ocv, P.batRi, 'bat');
      if (!this.batDisc) N.R('CHASSIS', 'BAT-', P.rGndStrap, 'gnd');
      N.R('ENG', 'CHASSIS', P.rEngStrap, 'eng'); N.R('BAT+', 'ST:30', P.rBatPos, 'st30'); N.R('BAT+', 'BOX', P.rBox, 'box');
      if (this.key === 2 && this.canOk() && !this.batDisc) N.R('BOX', 'ST:50', P.st50, 'k50');
      N.R('ST:50', 'ENG', 0.95, 'sol');
      if (mode.crank) {
        const { Ra, k, A, B } = this.starter();
        if (mode.stall) N.R('ST:30', 'ENG', Ra, 'starter');
        else { const d = k / Ra + B; N.R('ST:30', 'ENG', 1 / (B / Ra / d), 'starterG'); N.I('ST:30', 'ENG', A - B * A / d, 'starterI'); } // stationär: I = A + B·n, n = (U/Ra − A)/(k/Ra + B)
      }
      if (mode.gen === 'reg') N.V('GEN:B', 'ENG', P.genSet, 0.004, 'gen');
      else if (mode.gen === 'lim') { N.I('ENG', 'GEN:B', mode.genMax, 'genI'); N.R('GEN:B', 'ENG', 1e4); }
      N.R('GEN:B', 'ST:30', P.rGenCable, 'genCable');
      const fuse = (f, from) => { if (!this.hasFuse(f)) return; N.R(from, f + ':a', 0.0004); if (this.fuseOk(f)) N.R(f + ':a', f + ':b', FUSES[f].mr / 1000, f); };
      for (const f of ['F1', 'F2', 'F3', 'F4', 'F5', 'F7', 'F12', 'F13', 'F15', 'F18', 'F20', 'F21', 'F22', 'F24']) fuse(f, 'BOX');
      for (const f of ['F1', 'F2', 'F3', 'F4', 'F5', 'F24']) {
        if (!this.hasFuse(f)) continue; const I = (this.awake(f) ? FUSES[f].awake : FUSES[f].sleep) + (P.sleep[f] || 0); if (I > 0) N.R(f + ':b', 'CHASSIS', 12.5 / I, 'load' + f);
      }
      if (V.obd !== 'none') { N.R('F7:b', 'OBD:16', 0.02); N.R('OBD:4', 'CHASSIS', 0.02); N.R('OBD:5', 'CHASSIS', 0.03); if (this.tester) N.R('OBD:16', 'OBD:4', 30, 'tester'); }
      if (on) { N.R('BOX', 'KL15', 0.01); N.R('BOX', 'KL87', 0.008); }
      N.R('KL15', 'CHASSIS', 5.5, 'ignLoad'); N.R('KL87', 'CHASSIS', V.mix === 'carb' ? 30 : this.running ? 1.4 : 6, 'ecuLoad');
      fuse('F16', 'KL87'); fuse('F17', 'KL87'); N.R('ECU:gnd', 'ENG', 0.004);
      if (V.ovp) { N.R('KL87', 'K1:87', P.ovp ? 0.03 : 5e6, 'K1'); N.R('K1:87', 'ECU:gnd', 14, 'keEcu'); }
      for (const [s, f] of [['L', 'F12'], ['R', 'F13']]) {
        const c = 'LP' + s, u = Math.abs(lampV[s]); if (this.lights && (on || !this.locked)) N.R(f + ':b', c + ':1h', P.rLightFeed[s] + 0.02); pin(c, 1, 2);
        N.R(c + ':1c', c + ':2c', 0.33 + 2.87 * Math.pow(u / 13.2, 0.5) * clamp(u / 0.4, 0, 1), c); // Wolfram: kalt 0,33 Ω, 3,2 Ω bei 13,2 V
        N.R(c + ':2h', c + ':gp', 0.008); N.R(c + ':gp', 'CHASSIS', P.rLightGnd[s], 'gp' + s);
      }
      if (this.blower && on) N.R('F20:b', 'CHASSIS', 0.85, 'blower'); if (this.rearWin && on) N.R('F21:b', 'CHASSIS', 0.75, 'rearwin');
      if (V.pump === 'el') {
        if (on && (this.running || this.key === 2 || this.primeT > 0)) N.R('F15:b', 'K17:87', P.pumpRelay, 'K17');
        N.R('K17:87', 'FP:1h', 0.03); pin('FP', 1, 2); N.R('FP:1c', 'FP:2c', P.pumpR, 'FP'); N.R('FP:2h', 'CHASSIS', 0.015);
      }
      if (V.haldex) { if (on) N.R('F22:b', 'HX:1h', 0.05); pin('HX', 1, 2); N.R('HX:1c', 'HX:2c', P.haldex ? (this.dyno && this.pedal > 0.05 ? 2.6 : 9) : 4e6, 'HX'); N.R('HX:2h', 'CHASSIS', 0.02); }
      // Zündung
      if (V.ign === 'cop') for (const k of this.cyls) {
        const c = 'C' + k; N.R('F16:b', c + ':1h', 0.02); N.R(c + ':2h', 'ENG', 0.01); pin(c, 1, 2, 3); N.R(c + ':1c', c + ':2c', this.running ? 45 : 900, c);
        if (on) N.V(c + ':3h', 'ECU:gnd', this.running ? 0.35 : 0.02, 100); N.R(c + ':3c', c + ':2c', 1e4);
      } else if (V.ign === 'dist') { // Einzelspule: Kl. 15, Kl. 1, Kl. 4 (Hochspannung)
        N.R('F16:b', 'COIL:15h', 0.04); pin('COIL', 15, 1); N.R('COIL:15c', 'COIL:1c', P.coilOpen ? 5e6 : 0.65, 'COIL'); N.R('COIL:15c', 'COIL:4c', P.coilOpen ? 5e6 : 3200);
        N.R('COIL:1h', 'ENG', this.running ? 5 : 1e6);
        if (V.ckp === 'none') { N.R('F16:b', 'DIST:1h', 0.6); N.R('DIST:3h', 'ENG', 0.02); pin('DIST', 1, 2, 3); N.R('DIST:1c', 'DIST:3c', 900); N.R('DIST:2c', 'DIST:3c', P.hallDead ? 5e6 : this.rpm > 30 ? 2400 : 30); if (on) N.V('DIST:2h', 'ENG', 10, 2200); }
      } else if (V.ign === 'glow') for (const k of this.cyls) {
        const c = 'GL' + k; if (on && this.glowOn) N.R('F18:b', c + ':1h', 0.02); N.R(c + ':1h', c + ':1c', this.plugged('GL') ? 0.004 : 1e9); N.R(c + ':1c', 'ENG', P.glow[k] ? 5e6 : this.glowOn ? 0.95 : 0.6, c);
      }
      // Einspritzventile
      if (V.inj === 'cyl') for (const k of this.cyls) {
        const j = 'INJ' + k; pin(j, 1, 2); N.R(j + ':1c', j + ':2c', V.injR, j);
        if (V.hp) { N.R(j + ':1h', 'ECU:gnd', 1e5); N.R(j + ':2h', 'ECU:gnd', 1e5); } // beide Leitungen vom Steuergerät
        else { N.R('F17:b', j + ':1h', 0.03); N.R(j + ':2h', 'ECU:gnd', this.running ? V.injR / 0.03 : 2e6); }
      } else if (V.inj === 'mono') { pin('INJ1', 1, 2); N.R('F17:b', 'INJ1:1h', 3); N.R('INJ1:1c', 'INJ1:2c', V.injR, 'INJ1'); N.R('INJ1:2h', 'ECU:gnd', this.running ? 40 : 2e6); }
      // Sensoren
      if (V.mix !== 'carb') {
        if (on) N.V('ECU:5v', 'ECU:gnd', 5, 0.5);
        if (V.ckp === 'ind') { N.R('CKP:1h', 'ECU:ckp1', P.ckpWire); N.R('CKP:2h', 'ECU:ckp2', 0.3); pin('CKP', 1, 2); N.R('CKP:1c', 'CKP:2c', P.ckpR); if (on) { N.V('ECU:ckp1', 'ECU:gnd', 2.5, 22000); N.V('ECU:ckp2', 'ECU:gnd', 2.5, 22000); } }
        if (V.ckp === 'hall') { N.R('CKP:1h', 'ECU:5v', 0.3); N.R('CKP:2h', 'ECU:ckp1', P.ckpWire); N.R('CKP:3h', 'ECU:gnd', 0.3); pin('CKP', 1, 2, 3); N.R('CKP:1c', 'CKP:3c', 800); N.R('CKP:2c', 'CKP:3c', P.ckpR > 3000 ? 5e6 : this.rpm > 20 ? 4700 : 60); if (on) N.V('ECU:ckp1', 'ECU:gnd', 5, 4700); }
        if (V.cmp) { N.R('CMP:1h', 'ECU:5v', 0.3); N.R('CMP:3h', 'ECU:gnd', 0.3); N.R('CMP:2h', 'ECU:cmp', 0.3); pin('CMP', 1, 2, 3); N.R('CMP:1c', 'CMP:3c', 700); if (on) N.V('ECU:cmp', 'ECU:gnd', 5, 4700); N.R('CMP:2c', 'CMP:3c', this.rpm > 30 ? 4700 : 60); }
        N.R('CTS:1h', 'ECU:cts', 0.3); N.R('CTS:2h', 'ECU:gnd', 0.3); pin('CTS', 1, 2); N.R('CTS:1c', 'CTS:2c', NTC(this.Z ? K.Zustand.fuehler(this.Z, this.Tc) : this.Tc) * P.ctsK, 'CTS'); if (on) N.V('ECU:cts', 'ECU:gnd', 5, 2200);
        if (this.hasMaf) { N.R('F16:b', 'MAF:1h', 0.03); N.R('MAF:2h', 'ECU:gnd', 0.3); N.R('MAF:3h', 'ECU:maf', 0.3); pin('MAF', 1, 2, 3); N.R('MAF:1c', 'MAF:2c', 60); N.R('ECU:maf', 'ECU:gnd', 1e5); if (on) N.V('MAF:3c', 'MAF:2c', Car.mafU(this.mafMeas), 200); }
        if (this.hasMap) { N.R('MAP:1h', 'ECU:5v', 0.3); N.R('MAP:2h', 'ECU:gnd', 0.3); N.R('MAP:3h', 'ECU:map', 0.3); pin('MAP', 1, 2, 3); N.R('MAP:1c', 'MAP:2c', 600); N.R('ECU:map', 'ECU:gnd', 1e5); if (on) N.V('MAP:3c', 'MAP:2c', 0.4 + (this.map - 20) / 230 * 4.25, 200); }
        for (const [i, c, u] of [[1, 'O2A', this.o2Mean()], [2, 'O2B', this.o2bMean()]]) {
          if (V.o2 < i || V.fuel === 'diesel') continue;
          if (on) N.R('KL87', c + ':1h', 0.05); if (this.running) N.R(c + ':2h', 'ECU:gnd', 1.5); N.R(c + ':1c', c + ':2c', 9, c); pin(c, 1, 2, 3, 4);
          N.R(c + ':4h', 'ECU:gnd', 0.3); N.R(c + ':3h', c + ':ecu', 0.3); if (on) N.V(c + ':ecu', 'ECU:gnd', 0.45, 5e5); N.V(c + ':3c', c + ':4c', this.Tcat > 250 ? u : 0, this.Tcat > 250 ? 2000 : 5e6);
        }
      }
      if (V.can) { // Abschluss 120 Ω im Motorsteuergerät und im Kombiinstrument
        N.R('CAN:H', 'CAN:L', 120.4); N.R('OBD:6', 'CAN:H', 0.3); N.R('OBD:14', 'CAN:L', 0.3);
        N.R('CAN:H', 'KI:H', P.canKombi ? 0.2 : 1e9); N.R('CAN:L', 'KI:L', P.canKombi ? 0.2 : 1e9); N.R('KI:H', 'KI:L', 119.7);
        if (P.canLgnd) N.R('CAN:L', 'CHASSIS', 0.6); if (P.canHL) N.R('CAN:H', 'CAN:L', 0.3);
        if (this.busAwake()) { N.V('CAN:H', 'CHASSIS', P.canHL ? 2.5 : 2.66, 60); N.V('CAN:L', 'CHASSIS', P.canHL ? 2.5 : 2.34, 60); }
      }
      if (V.abs !== 'none') for (const w of ['VL', 'VR', 'HL', 'HR']) {
        const c = 'W' + w; pin(c, 1, 2);
        if (V.abs === 'passive') { N.R(c + ':1h', 'ABS:' + w, 0.3); N.R(c + ':2h', 'CHASSIS', 0.5); N.R(c + ':1c', c + ':2c', P.absBad[w] ? 5e6 : 1100, c); if (on && this.fuseOk('F24')) N.V('ABS:' + w, 'CHASSIS', 2.5, 22000); continue; }
        if (on && this.fuseOk('F24')) N.R('F24:b', c + ':1h', 0.5); N.R(c + ':2h', 'CHASSIS', 115, c); // aktiv: 7/14 mA über 115 Ω
        if (on && this.plugged(c) && !P.absBad[w]) N.I(c + ':1c', c + ':2c', this.wheel > 0 ? 0.0105 : 0.007); N.R(c + ':1c', c + ':2c', P.absBad[w] ? 5e6 : 2e4);
      }
      if (extra) extra(N);
      return N.solve();
    }
    get hasMaf() { return this.V.load === 'maf'; }
    get hasMap() { return this.V.boost; }
    starter() { return { Ra: 0.025 / Math.sqrt(this.V.starter), k: 0.03475, A: 110 * this.V.starter * (1 + Math.max(0, 20 - this.Tc) * 0.012), B: 0.2 }; }
    solve(extra) {
      const mode = { bat: 'dis', gen: 'off', crank: false, stall: false }, genAvail = this.running && this.P.genOn;
      if (genAvail) { mode.genMax = this.V.gen * (1 - Math.exp(-Math.max(0, this.rpm * 2.6 - 1200) / 1600)) * this.P.genPhases; mode.gen = 'reg'; mode.bat = 'ch'; }
      const lampV = this.net ? { ...this.net.lampV } : { L: 12, R: 12 }; let N; if (this.net && this.net.mode.crank && this.key === 2) mode.crank = true;
      const s = this.starter();
      for (let it = 0; it < 14; it++) {
        N = this.build(mode, lampV, extra); let again = false;
        for (const q of ['L', 'R']) { const u = Math.abs(N.v(`LP${q}:1c`) - N.v(`LP${q}:2c`)); if (Math.abs(u - lampV[q]) > 0.01) { lampV[q] += (u - lampV[q]) * 0.75; again = true; } }
        const uSol = N.v('ST:50') - N.v('ENG'), cr = this.key === 2 && uSol > (mode.crank ? 3 : 7);
        if (cr !== mode.crank) { mode.crank = cr; again = true; }
        if (mode.crank && !mode.stall && (N.v('ST:30') - N.v('ENG')) / s.Ra < s.A) { mode.stall = true; again = true; }
        if (genAvail) {
          if (mode.gen === 'reg' && -N.i('gen') > mode.genMax) { mode.gen = 'lim'; again = true; }
          const ub = N.v('BAT+'), want = ub > this.ocv() + 0.9 ? 'ch' : ub < this.ocv() - 1e-3 ? 'dis' : mode.bat === 'dis' && N.i('bat') < 0 ? 'dis' : 'zero';
          if (want !== mode.bat && it < 8) { mode.bat = want; again = true; }
        }
        if (!again) break;
      }
      N.mode = mode; N.lampV = lampV; const u = N.v('ST:30') - N.v('ENG');
      N.crankRpm = mode.crank && !mode.stall ? Math.max(0, (u / s.Ra - s.A) / (s.k / s.Ra + s.B)) : 0;
      N.crankA = mode.crank ? (mode.stall ? u / s.Ra : N.i('starterG') + N.i('starterI')) : 0;
      return N;
    }
    static mafU(gs) { return 0.95 + 3.9 * Math.pow(clamp(gs, 0, 200) / 200, 0.42); }

    /* ---------- Lambdasonden (Sprungsonden) ---------- */
    o2Osc() { return Math.sin(2 * Math.PI * this.t / 1.15); }
    o2Mean() { if (!this.running) return 0.45; return this.closed ? (Math.abs(this.lamSens - 1) < 0.02 ? 0.47 : this.lamSens > 1 ? 0.08 : 0.88) : this.lam > 1.01 ? 0.09 : 0.87; }
    o2bMean() { if (!this.running) return 0.45; return this.P.exLeak > 0.03 && this.lamSens >= 0.99 ? 0.15 : Math.abs(this.lamSens - 1) < 0.02 ? 0.66 : this.lamSens > 1 ? 0.1 : 0.82; }

    /* ---------- Motor ---------- */
    orifice(mm2, pUp, pDn) { // kompressible Drosselströmung, Rückgabe g/s
      const r = Math.max(pDn / pUp, 0.528), psi = Math.sqrt(2 * 1.4 / 0.4 * (r ** (2 / 1.4) - r ** (2.4 / 1.4)));
      return 0.62 * mm2 * 1e-6 * pUp * 1000 / Math.sqrt(287 * 293) * psi * 1000;
    }
    get glowOn() { return this.V.ign === 'glow' && this.key > 0 && this.Tc < 60 && this.glowT < 8 + (this.running ? 40 : 0); }
    /** Elektrische Kraftstoffpumpe läuft hörbar */
    pumpHum() { return this.V.pump === 'el' && !!this.fpOn && this.key > 0; }
    step(dt) {
      const P = this.P, V = this.V, diesel = V.fuel === 'diesel'; this.t += dt;
      if (this.key > 0) { for (const f in FUSES) this.offT[f] = 0; this.primeT = Math.max(0, (this.primeT ?? 2) - dt); this.glowT += dt; }
      else { this.primeT = 2; this.glowT = 0; if (!this.batDisc) for (const f in FUSES) this.offT[f] = this.locked || !V.can ? this.offT[f] + dt : Math.min(this.offT[f] + dt, this.sleepT(f) * 0.5); }
      this.net = this.solve(this.loadMeters());
      const N = this.net, uEcu = N.v('KL87') - N.v('ECU:gnd'); this.blowFuses(N); this.uBat = N.v('BAT+');
      this.soc = clamp(this.soc + N.i('bat') * dt / (V.ah * 3600), 0.02, 1); // Entladestrom negativ
      this.fuelSystem(dt, N); if (Object.keys(P.absRing).length && this.wheel > 15) this.absSeen = true;

      // Zylinderzustand: Anteil ausgefallener Verbrennungen je Zylinder
      const load = clamp(this.map / 100, 0.3, 1.8), cold = clamp((50 - this.Tc) / 40, 0, 1); let active = 0;
      for (let i = 0; i < V.cyl; i++) {
        const k = i + 1; let m = 0; const fuelOn = V.inj !== 'cyl' || this.plugged('INJ' + k) && this.fuseOk('F17');
        if (!fuelOn || !diesel && (!this.sparkOk() || V.ign === 'cop' && !this.plugged('C' + k))) m = 1;
        else {
          if (P.coilBad[this.coilAt[i]] && V.ign === 'cop') m = clamp(0.55 + 0.45 * load, 0, 1);
          if (P.plugWire[k]) m = Math.max(m, clamp(0.5 + 0.4 * load, 0, 1));
          const ig = P.injGain[this.injAt[i]]; if (ig < 0.9) m = Math.max(m, clamp((0.92 - ig) * 3.2, 0, 0.95));
          if (P.comp[i] < 0.75) m = Math.max(m, clamp((0.8 - P.comp[i]) * 2.4 / Math.max(0.6, load), 0, 1));
          if (P.carbon) m = Math.max(m, P.carbon * cold * (i % 2 ? 0.7 : 1)); // Ablagerungen stören vor allem kalt
          if (diesel && P.glow[k]) m = Math.max(m, 0.9 * cold);
          if (!diesel) m = Math.max(m, clamp((this.lam - 1.22) * 2.4, 0, 0.9), clamp((0.68 - this.lam) * 5, 0, 0.6));
        }
        this.mf[i] = m; active += 1 - m; this.noFuel[i] = !fuelOn;
      }
      const eff = active / V.cyl; this.eff = eff;

      const hpOk = !V.hp || this.pHp > (diesel ? 190 : 18), idleDead = V.mix === 'carb' && !P.idleValve && this.pedal < 0.07;
      const canRun = !this.noStart && !(this.Z && K.Zustand.steht(this.Z)) && this.key > 0 && uEcu > 7 && this.ckpOk() && this.pRail > V.pLow * 0.42 && hpOk && eff > 0.36 && this.fuseOk('F16') && this.fuseOk('F17') && this.canOk() && !idleDead;
      if (this.key === 2 && !this.running) {
        const n = this.Z?.fest ? 0 : N.crankRpm; this.rpm += (n - this.rpm) * (1 - Math.exp(-dt / 0.15)); this.crankT = n > 0 ? this.crankT + dt : 0;
        const wait = 0.9 + (V.cmp && !this.plugged('CMP') ? 1.6 : 0) + (diesel ? 0.4 + Object.keys(P.glow).length * 0.9 * cold : 0) + (P.carbon ? cold : 0) + (!P.ovp ? 1 : 0);
        if (canRun && n > 85 && this.crankT > wait) { this.running = true; this.runT = 0; }
      } else if (!this.running) { this.rpm *= Math.exp(-dt / 0.25); if (this.rpm < 5) this.rpm = 0; this.crankT = 0; }
      if (this.running && !canRun) this.running = false;
      if (this.road) this.drive(dt); if (this.running) this.run(dt, eff, N, uEcu);
      else {
        this.stft = 0; this.fuel = 0; this.air = 0; this.maf = this.mafMeas = 0; this.torque = this.power = 0; this.inj = 0; this.closed = false; this.runT = 0; this.egrPos = 0; this.lam = 1;
        this.map += (P0 - this.map) * (1 - Math.exp(-dt / 0.3)); this.wheel = this.road ? this.road.v * 3.6 : 0; this.boostSet = 0; this.wgDuty = 0; this.Tcat += (this.amb - this.Tcat) * (1 - Math.exp(-dt / 900));
      }
      // Kühlung (kW, kJ/K)
      const Qin = this.fuel * 43 * (this.dyno && this.pedal > 0.05 ? 0.27 : 0.42), th = P.thermoOpen ? 1 : clamp((this.Tc - 87) / 15, 0, 1);
      this.fan = this.running && this.ctsRead() > 100 || this.fan && this.running && this.ctsRead() > 95;
      const UA = 0.009 + th * (this.wheel > 10 ? 0.65 : this.fan ? 0.4 : 0.05) * Math.max(1, V.vd / 2.2) ** 2.4 /* Kühler nach Motorgröße */ + th * V.kw * 0.022 * Math.max(0, this.wheel - 90) / 100; /* Fahrtwind: ausgelegt für Volllast bei Höchstgeschwindigkeit */ this.Tc += (Qin - UA * (this.Z ? K.Zustand.kuehl(this.Z) * (this.Z.lue && this.wheel <= 10 ? 0.15 : 1) : 1) * (this.Tc - this.amb)) * dt / (30 + 11 * V.vd);
      const th2 = this.running ? this.amb + (this.Tc - this.amb) * (0.12 + 0.86 * clamp(th * 2.5, 0, 1)) : this.amb + (this.Tc - this.amb) * 0.6; this.Those += (th2 - this.Those) * (1 - Math.exp(-dt / 25));
      this.angle = (this.angle + this.rpm * 6 * dt) % 720; this.diagnose(dt);
    }
    fuelSystem(dt, N) {
      const P = this.P, V = this.V; let pT = 0;
      if (V.pump === 'mech') { pT = this.rpm > 60 ? V.pLow : 0; this.pRail += (pT - this.pRail) * (1 - Math.exp(-dt / (pT ? 0.3 : 900))); if (this.pRail < 0.2 && this.rpm < 60) this.pRail = 0.2; } // Schwimmerkammer gefüllt
      else {
        const uP = Math.max(0, N.v('FP:1c') - N.v('FP:2c')), on = uP > 4 && P.pumpR < 50; this.fpOn = on;
        pT = on ? Math.min(V.pLow, Math.max(V.pLow * 0.46, V.pLow * (1.63 * Math.min(1, uP / 12.5) - 0.16 - (0.005 + 0.08 * this.fuel * 1.364 / V.vd) * (1 / P.filter ** 2 - 1)))) : 0;
        this.pRail += (pT - this.pRail) * (1 - Math.exp(-dt / (on ? 0.35 : 400)));
      }
      if (!V.hp) return;
      const ld = this.dyno && this.pedal > 0.05 ? this.pedal : this.running ? clamp((this.rpm - V.idle) / 6000, 0, 0.5) : 0;
      const hs = this.running ? V.hpIdle + (V.hp - V.hpIdle) * Math.pow(ld, 0.8) : this.rpm > 60 ? V.hpIdle * 1.1 : 0; this.hpSet = hs ? this.hpSet + (hs - this.hpSet) * (this.hpSet ? 1 - Math.exp(-dt / 0.5) : 1) : 0;
      const leak = Object.keys(P.railLeak).length ? 0.62 : 0, cap = this.rpm < 400 ? V.hpIdle * 1.25 * (1 - leak) : V.hp * 1.12 * P.hpp * (1 - leak * 0.55);
      const hT = this.rpm > 60 && this.pRail > V.pLow * 0.5 ? Math.min(this.hpSet, cap) : 0; this.pHp += (hT - this.pHp) * (1 - Math.exp(-dt / (hT > this.pHp ? 0.3 : hT ? 0.5 : 6)));
    }
    run(dt, eff, N, uEcu) {
      const P = this.P, V = this.V, diesel = V.fuel === 'diesel', ped = this.pedal, sm = (tau) => 1 - Math.exp(-dt / tau); this.runT += dt; void uEcu;
      const idle = V.idle + (this.Tc < 60 ? (60 - this.Tc) * (diesel ? 3 : 6) : 0) + (V.load === 'map' ? P.leak * 60 : 0), rough = this.mf.reduce((a, b) => a + b, 0) * 4 / V.cyl;
      const top = diesel ? 4400 : 5600, target = this.road ? this.road.rpmT : this.dyno ? (ped < 0.05 ? idle : V.dynoRpm) : idle + (top - idle) * Math.pow(ped, 1.25);
      this.rpm += (target - rough * (ped < 0.05 ? 45 : 0) - (P.timing && ped < 0.05 ? 60 : 0) - this.rpm) * sm(this.road?.man || this.road?.A ? 0.03 : 0.35) + (1 + rough * 16) * (Math.random() - 0.5) * 6 * Math.sqrt(dt / 0.05);
      const loaded = this.dyno && ped >= 0.05; this.wheel = this.road ? this.road.v * 3.6 : loaded ? 82 : 0; const genA = Math.max(0, N.i('genCable'));
      // Saugrohr- und Ladedruck
      this.boostSet = 0; this.wgDuty = 0; let pm; const leakB = P.boostLeak * 0.8 * (V.pmax - 98) / 82;
      if (loaded || diesel) {
        const want = diesel ? P0 - 1 + (loaded ? ped * (V.pmax - P0) : 0) : 35 + ped * (V.pmax - 35);
        if (want <= 99 || !V.boost) pm = Math.min(want, 98 + (diesel ? 2.3 : 0));
        else { const back = P.dpf > 0.9 ? 0.6 : 1, cap = 98 + (V.pmax * 1.1 - 98) * P.wastegate * back - leakB * 1.05; this.boostSet = want; pm = Math.min(want, Math.max(98, cap)); this.wgDuty = pm < want - 1 ? 95 : 25 + (pm - 98) * 0.35; }
      } else pm = (29 + 0.05 * genA + (this.rpm - V.idle) * 0.0012) / Math.max(eff, 0.45) * (P.timing ? 1.15 : 1);
      this.map += (pm - this.map) * sm(0.2);
      /* Füllung: Saugmotoren mit hohem Literdrehmoment füllen unter Last besser (Schwingrohr, Vierventilkopf). Bezug 82 Nm je Liter */ const VE = diesel ? 0.88 : (0.78 + 0.1 * clamp((this.rpm - 800) / 3000, 0, 1)) * (1 + (V.asp === 'na' ? clamp(V.nm / V.vd / 82 - 1, 0, 0.35) : 0) * clamp((this.map - 45) / 45, 0, 1)); this.air = VE * V.vd * this.rpm / 120 * this.map * 1000 / (287 * 308); // g/s
      const cell = this.rpm < V.idle + 320 ? 'idle' : 'part'; this.cell = cell; const mfSum = this.mf.reduce((a, m) => a + m, 0) / V.cyl, tEcu = this.ctsRead();
      const lost = this.map > 101.5 ? this.orifice(P.boostLeak * V.vd / 1.364, this.map, P0) : 0;
      if (diesel) {
        this.egrPos = P.egr ? 0.5 : this.Tc < 30 ? 0.05 : loaded ? Math.max(0.03, 0.3 - ped * 0.5) : 0.35;
        const fresh = this.air * (1 - this.egrPos); this.maf = fresh + lost; this.mafMeas = this.plugged('MAF') ? this.maf * P.mafGain : 0;
        const need = loaded ? 0.35 + ped * V.nm * (this.road ? clamp(this.rpm, 1000, V.kw * 9549 / V.nm) : V.dynoRpm) / 9549 / 0.38 / 43 : 0.055 * V.vd * this.rpm / 830 * (1 + genA / 120);
        this.fuel = Math.min(need, fresh / (V.stoich * 1.18)); this.lam = Math.min(12, fresh / (V.stoich * this.fuel)); this.lamSens = this.lam; this.closed = false; this.inj = 0.15 + this.fuel / (this.rpm / 120 * V.cyl) * 1000 / V.injQ / 6 / Math.sqrt(Math.max(this.hpSet, 200) / V.hp);
        this.torque = loaded ? (this.fuel - 0.35) * 43 * 0.38 * 9549 / this.rpm * eff * (P.dpf > 0.9 ? 0.75 : 1) : 0; if (P.dpf > 0.25 && loaded) P.dpf = Math.min(1, P.dpf + dt * 2e-5);
      } else {
        const lk = this.map < P0 ? this.orifice(P.leak * V.vd / 1.364, P0, this.map) : -this.orifice(P.leak * V.vd / 1.364, this.map, P0);
        this.maf = Math.max(0.3, this.air - lk + lost); this.mafMeas = this.hasMaf ? this.plugged('MAF') ? this.maf * P.mafGain : 0 : 0;
        const metered = V.load === 'map' || this.hasMaf && !this.plugged('MAF') ? this.air : this.hasMaf ? this.mafMeas : this.maf; // Saugrohrdruck erfasst Falschluft mit
        const wot = loaded && ped > 0.85, warm = 1 + clamp((60 - tEcu) * 0.004, 0, 0.35), gI = this.injAt.reduce((a, j) => a + P.injGain[j], 0) / V.cyl; let fDes;
        if (V.mix === 'carb') {
          this.closed = false; const idl = !loaded && ped < 0.05, choke = P.choke ? 1.38 : 1 + 0.3 * clamp((60 - this.Tc) / 45, 0, 1);
          const ls = idl ? P.idleLam : wot ? 0.88 : (P.idleLam + 1.03) / 2 / (loaded || ped > 0.25 ? P.mainJet : 1); this.fuel = this.maf / (V.stoich * ls) * choke; fDes = this.fuel;
        } else {
          this.closed = V.o2 > 0 && this.ecuOn() && tEcu > 35 && this.Tcat > 250 && this.plugged('O2A') && !wot;
          fDes = metered / V.stoich * (this.closed ? 1 + this.stft + this.lt[cell] : (1 + this.lt[cell]) * warm * (wot ? 1.13 : 1) * (P.ovp ? 1 : 0.86));
          const pq = V.hp ? Math.min(1, 1.2 * Math.sqrt(clamp(this.pHp / Math.max(this.hpSet, 1), 0.1, 1))) : Math.sqrt(clamp(this.pRail, 0.2, 7) / V.pLow); this.fuel = fDes * gI * pq;
        }
        const per = V.inj === 'mono' ? this.rpm / 30 : this.rpm / 120 * V.cyl; this.inj = ['cyl', 'mono'].includes(V.inj) ? fDes / per * 1000 / V.injQ / (V.hp ? Math.sqrt(Math.max(this.hpSet, 20) / V.hp) : 1) + (V.hp ? 0.25 : 0.55) : 0;
        this.lam = clamp(this.air / (V.stoich * this.fuel), 0.5, 3); this.lamSens = this.lam * (1 + 0.4 * mfSum);
        if (this.closed) {
          const e = clamp(this.lamSens - 1, -0.3, 0.3); this.stft = clamp(this.stft + e * dt * 0.9, -0.25, 0.25);
          const nl = clamp(this.lt[cell] + this.stft * Math.min(1, dt / 14), -0.25, 0.25); this.stft -= nl - this.lt[cell]; this.lt[cell] = nl;
        } else this.stft *= Math.exp(-dt / 0.5);
        this.torque = loaded ? (this.road ? V.nm : K.vollast(V, this.rpm)) /* Straße: zugmoment() rechnet die Kurve */ * (this.map - 25) / (V.pmax - 25) * eff * (this.lam > 1.2 ? 0.8 : 1) * (P.timing ? 0.82 : 1) * (P.hpp < 1 && this.pHp < this.hpSet * 0.8 ? 0.8 : 1) : 0;
      }
      this.power = this.torque * this.rpm / 9549;
      for (let k = 0; k < V.cyl; k++) if (this.mf[k] > 0.15) this.mfc[k] += this.mf[k] * this.rpm / 120 * dt; else this.mfc[k] = 0;
      this.Tcat += ((loaded ? (diesel ? 480 : 620) : diesel ? 190 : 430) - this.Tcat) * sm(45);
    }
    loadMeters() { const ms = this.meters.filter(Boolean); return ms.length ? (N) => ms.forEach((m) => m(N)) : null; }
    blowFuses(N) { for (const f of this.fuses()) if (this.fuseOk(f) && Math.abs(N.i(f)) > FUSES[f].a * 1.6) this.fuseBlown.add(f); }
    /** Differenzdruck Partikelfilter in hPa */
    get dpDpf() { return this.running ? (this.P.dpfCrack ? 0.35 : 1) * (0.4 + 3.4 * this.P.dpf ** 1.6) * Math.max(3, this.air) * 0.55 : 0; }
    get haldexNm() { return this.V.haldex && this.P.haldex && this.plugged('HX') && this.fuseOk('F22') && this.wheel ? Math.round(this.torque * 2.6) : 0; }

    /* ---------- Eigendiagnose ---------- */
    diagnose(dt) {
      const P = this.P, V = this.V, on = this.key > 0, run = this.running, C = {}; if (V.obd === 'none') return; const o2 = V.obd === 'obd2';
      if (on) {
        if (!this.plugged('CTS')) C.P0118 = 1; if (this.hasMaf && !this.plugged('MAF')) C.P0102 = 2; if (this.hasMap && !this.plugged('MAP')) C.P0237 = 2;
        if (V.fuel === 'otto') { if (!this.plugged('O2A')) C.P0134 = 5; if (V.o2 > 1 && !this.plugged('O2B')) C.P0140 = 5; }
        for (const k of this.cyls) { if (V.ign === 'cop' && !this.plugged('C' + k)) C['P035' + k] = 1; if (V.inj === 'cyl' && !this.plugged('INJ' + k)) C['P020' + k] = 1; if (P.glow[k] && this.glowOn) C['P067' + k] = 2; }
        if (this.key === 2 && this.rpm > 60 && !this.ckpOk()) C.P0335 = 1.2; if (V.cmp && this.rpm > 60 && !this.plugged('CMP')) C.P0340 = 1.5;
        if (V.abs !== 'none') for (const [w, c] of [['VL', 'C0035'], ['VR', 'C0040'], ['HL', 'C0045'], ['HR', 'C0050']]) { if (P.absBad[w] || !this.plugged('W' + w)) C[c] = 1; else if (P.absRing[w] && this.wheel > 15) C[c] = 3; }
        if (!P.canKombi) C.U0155 = 1; if (!this.canOk()) C.U0073 = 0.5; if (V.haldex && (!P.haldex || !this.plugged('HX'))) C.C1112 = 2;
      }
      if (run) {
        if (this.uBat < 12.2 && this.runT > 5) C.P0562 = 6;
        if (this.closed) { const tr = this.stft + this.lt[this.cell]; if (tr > 0.2) C.P0171 = 8; if (tr < -0.2) C.P0172 = 8; }
        if (o2) for (let k = 0; k < V.cyl; k++) if (this.mfc[k] > 30) { C['P030' + (k + 1)] = 0; C.P0300 = 6; }
        if (this.boostSet && this.boostSet - this.map > 20 && (!this.road || this.rpm > 1900 && !this.road.sh)) C.P0299 = 3; if (this.runT > 900 && this.ctsRead() < 72 && V.fuel === 'otto') C.P0128 = 1; if (this.runT > 1500 && this.ctsRead() < 68) C.P0128 = 1;
        if (o2 && V.fuel === 'otto' && P.cat < 0.7 && this.closed && this.Tcat > 380) C.P0420 = 20;
        if (V.hp && this.hpSet > 0 && this.pHp < this.hpSet * 0.8 && this.runT > 2) C.P0087 = 3; if (P.egr && this.runT > 3) C.P0402 = 6; if (V.dpf && P.dpf > 0.8) C.P2463 = 2;
      }
      if (this.key === 2 && this.crankT > 2 && (this.pRail < V.pLow * 0.4 || V.hp && this.pHp < V.hpIdle * 0.6)) C.P0087 = 0.5;
      for (const c in C) {
        this.cond[c] = (this.cond[c] || 0) + dt; if (this.cond[c] < C[c]) continue; const e = this.dtc.get(c);
        if (!e) this.dtc.set(c, { code: c, active: true, n: 1, ff: { rpm: Math.round(this.rpm), tc: Math.round(this.ctsRead()), map: Math.round(this.map), u: +this.uBat.toFixed(1), v: this.wheel, trim: Math.round((this.stft + (this.lt[this.cell] || 0)) * 100) } }); else { if (!e.active) e.n++; e.active = true; }
      }
      this.monitors(dt); if (this.road) for (const k in this.cond) if (!(k in C) && this.cond[k] > 0) this.cond[k] = Math.max(0, this.cond[k] - dt * 0.6); /* Entprellzähler läuft zurück */ for (const [c, e] of this.dtc) if (!(c in C)) { e.active = false; this.cond[c] = 0; }
    }
    /** OBD-Prüfbereitschaft: nach dem Löschen laufen die Überwachungen erst im Fahrbetrieb wieder durch (0 offen, 1 fertig) */
    monitors(dt) {
      const V = this.V, r = this.rdy, up = (k, on, s) => { if (r[k] !== undefined && r[k] < 1 && on) r[k] = Math.min(1, r[k] + dt / s); }, load = this.dyno && this.pedal > 0.05, warm = this.running && this.Tc > 70;
      up('o2h', this.running, 40); up('o2', warm && (this.closed || V.fuel === 'diesel'), 60); up('cat', warm && load && this.Tcat > 380, 120); up('egr', warm && load, 90); up('boost', warm && load, 60); up('pm', warm && load, 180);
      if (this.wheel) { this.kmClr += this.wheel * dt / 3600; if (this.mil) this.kmMil += this.wheel * dt / 3600; }
    }
    initReady(v) { const V = this.V; this.rdy = V.obd !== 'obd2' ? {} : V.fuel === 'diesel' ? { cat: v, o2: v, boost: v, pm: v, egr: v } : { cat: v, o2: v, o2h: v, ...(V.hp || V.boost ? { egr: v } : {}) }; this.kmClr = v ? 1840 : 0; this.kmMil = v ? 12 : 0; }
    clearDtc() { this.initReady(0); this.dtc.clear(); this.cond = {}; this.lt = { idle: 0, part: 0 }; this.stft = 0; this.mfc = this.mfc.map(() => 0); }
    /** Fahrbetrieb: Längsdynamik. road.A: Automatikgetriebe aus automatik.js; road.man: Getriebe rechnet die Stadt; sonst schaltet der Fahrer das Schaltgetriebe selbsttätig. Steigung in Prozent, Bremspedal 0 bis 1 */
    startRoad() { this.dyno = true; this.road = { v: 0, s: 0, g: 0, brk: 0, grade: 0, a: 0, sh: 0, rpmT: this.V.idle, pull: 0, lock: false, F: 0 }; }
    endRoad() { this.road = null; this.dyno = false; this.pedal = 0; }
    /** Motordrehzahl je km/h und Gang: Gesamtübersetzung durch Abrollumfang */
    get gears() { const V = this.V; return V.ig.map((i) => i * V.ia * 1000 / 60 / V.u); }
    /** Motormoment beim Fahren: Volllastkurve mal Füllung; Fehler wirken über torque und eff */
    zugmoment(n, ped) { const V = this.V, T = K.vollast(V, n) * (this.Z ? K.Zustand.kraft(this.Z, this.Tc) : 1); return this.running && ped >= 0.05 ? (V.fuel === 'diesel' ? Math.min(this.torque * 1.3 * (0.6 + 0.4 * T / V.nm), T * Math.max(this.eff, 0.2)) : this.torque * T / V.nm) : -V.vd * 10 * (1 + n / 4000); }
    /** Zuschlag für drehende Massen: Räder 4 %, Motor mit dem Quadrat der Übersetzung */
    drehmasse(k) { return 1.04 + this.V.J * (k * 0.377) ** 2 / (this.mass + 15); }
    drive(dt) {
      const r = this.road, V = this.V, G = this.gears, ped = this.pedal, kmh = (r.ext && !r.man ? r.vr ?? r.v : r.v) * 3.6 /* Stadt: Drehzahl der Antriebsräder, auch bei Schlupf */, g = 9.81, red = V.nk; if (!this.running) { r.sh = 0; }
      /* Schaltgetriebe: Gang und Drehzahl kommen aus getriebe.js, hier nur das Motormoment */ if (r.man) { r.sh = 0; r.T = this.zugmoment(Math.max(500, this.rpm), ped); r.mr = 1.04; r.absF = r.brk > 0.02 && V.abs !== 'none' && !this.absLamp && Object.keys(this.P.absRing).length > 0 && kmh > 3 && kmh < 25; r.s += r.v * dt; return; }
      const lk = V.kl === 'lkw' && red < 3000, up = 1500 + (red - (lk ? 1600 : 1500)) * Math.pow(ped, 0.8), lo = lk ? 950 + 150 * ped : 1050 + (ped > 0.5 ? (red * 0.55 - 1050) * (ped - 0.5) * 2 : 0), wd = Math.min(1700, (red - V.idle) * 0.32); r.sh = Math.max(0, r.sh - dt); r.dw = Math.max(0, (r.dw || 0) - dt); const g1 = r.g;
      /* geschaltet wird nach dem Fahrtempo; drehen die Räder durch, erst an der Höchstdrehzahl hoch und nicht herunter */ const ks = r.v * 3.6, durch = kmh > ks * 1.15 + 3; r.halt = Math.max(0, (r.halt || 0) - dt); if (!r.A && !r.sh && (!r.dw || kmh * G[r.g] > red || ks * G[r.g] < 1000)) { if ((durch ? kmh * G[r.g] > red * 0.985 : ks * G[r.g] > up) && r.g < G.length - 1) { r.g++; if (durch) r.halt = 2.5; /* viele Gänge: beim Anfahren überspringen */ while (lk && r.g < G.length - 1 && ks * G[r.g + 1] > 1050 + 250 * ped) r.g++; r.sh = V.ts; } else if (r.g && !durch && !r.halt && ks * G[r.g] < lo && ks * G[r.g - 1] < red * 0.97) { r.g--; r.sh = V.ts * 0.7; } if (r.g !== g1) r.dw = 1.4; }
      const k = r.A ? r.A.kw || r.A.k[0] : G[r.g], idle = V.idle, slip = !!r.A || !r.g && kmh * k < idle + wd * ped; r.rpmT = Math.max(idle + (slip ? ped * wd * 1.12 : 0), kmh * k); if (r.sh) r.rpmT = Math.max(idle, kmh * k);
      const n = Math.max(700, slip ? r.rpmT : this.rpm); let T = this.running ? ped < 0.05 && slip ? V.nm * 0.05 : this.zugmoment(n, ped) : 0; if (r.sh) T *= 0.1; /* Wandler: überhöht das Moment beim Anfahren, bis die Turbine aufholt; Doppelkupplung (kurze Schaltzeit) nur wenig */ if (slip && T > 0) T *= 1 + (V.ts < 0.16 ? 0.15 : r.ext ? 0.5 : 0.75) * (1 - clamp(kmh * k / n, 0, 1));
      const m = this.mass + 15; /* Haftgrenze der Antriebsachse: Heckantrieb gewinnt beim Beschleunigen Achslast, Frontantrieb verliert sie */ const haft = m * g * (V.drive === 'awd' ? 0.9 : V.drive === 'rwd' ? 0.62 : 0.52) * (r.mu || 1); let drv = Math.max(T * V.eta * k * 0.377, -4000); const res = m * g * 0.012 + 0.6 * V.cwa * r.v * r.v + m * g * r.grade / 100, W = m * g;
      if (r.A) { drv = clamp(r.A.takt(dt, kmh / 3.6, this.zugmoment(Math.max(500, this.rpm), ped), ped, this.running, { v: r.v, brk: r.brk }), -4000, haft); r.g = r.A.g - 1; r.rpmT = this.running ? r.A.n : idle; }
      /* Stadt: Kräfte an fahrwerk.js abgeben, dort entsteht die Geschwindigkeit */ if (r.ext) { r.drv = T * V.eta * k * 0.377; r.mr = this.drehmasse(k); r.jr = slip || r.sh ? 0 : V.J * (k * 0.377) ** 2; r.absF = r.brk > 0.02 && V.abs !== 'none' && !this.absLamp && Object.keys(this.P.absRing).length > 0 && kmh > 3 && kmh < 25; r.s += r.v * dt; return; }
      /* Reifen und Fahrwerk der Zeit bestimmen die Haftung: 1971 rund 0,75, heute über 1. Ohne ABS dosiert der Fahrer knapp unter der Blockiergrenze */ const ha = (V.y < 1975 ? 0.76 : V.y < 1985 ? 0.82 : V.y < 1995 ? 0.88 : V.y < 2005 ? 0.95 : V.y < 2015 ? 1 : 1.05) - (V.zul >= 3500 || V.mass > 1850 ? 0.1 : 0), foot = r.brk > 0.02 ? 15 + r.brk * 335 * (V.abs !== 'none' ? 1 : Math.min(1, ha * 0.79)) : 0, B = this.brakes(foot, 0, true).map((x) => x * 1000), sum = B[0] + B[1] + B[2] + B[3], abs = V.abs !== 'none' && !this.absLamp, lim = W * ha * (r.mu || 1); r.lock = foot && sum > lim && r.v > 1; const Fb = r.v > 0.05 ? Math.min(sum, r.lock && !abs ? W * 0.74 * (r.mu || 1) : lim) : 0;
      r.pull = foot && r.v > 2 ? (B[0] - B[1]) / Math.max(1, B[0] + B[1]) + 0.35 * (B[2] - B[3]) / Math.max(1, sum) : r.v > 5 ? (this.P.drag[1] - this.P.drag[0]) * -0.25 : 0; r.abs = r.lock && abs || foot && V.abs !== 'none' && !this.absLamp && Object.keys(this.P.absRing).length && kmh > 3 && kmh < 25;
      r.F = Fb; { const w0 = res * (r.v > 0.05 || drv > res ? 1 : 0) + Fb; r.a = Math.min((drv - w0) / (m * this.drehmasse(k)), (haft - w0) / (m * 1.04)); /* an der Haftgrenze wirkt die Kraft schon an der Straße, die Motormasse zehrt nicht mehr daran */ } r.v = Math.max(0, r.v + r.a * dt); if (r.v < 0.15 && ped < 0.05) { r.v = foot || r.grade >= 0 && !slip ? 0 : r.v; } r.s += r.v * dt;
    }
    get mil() { return this.V.obd === 'obd2' && [...this.dtc.keys()].some((c) => c[0] === 'P' && !['P0562'].includes(c)); }
    get absLamp() { const V = this.V; return V.abs !== 'none' && ([...this.dtc.keys()].some((c) => c[0] === 'C' && c !== 'C1112') || V.obd === 'none' && (Object.keys(this.P.absBad).length || this.absSeen) || !this.P.ovp); }

    /* ---------- Abgas ---------- */
    gas() {
      if (!this.running) return { co: 0, co2: 0.04, hc: 0, o2: 20.9, lam: null, pn: 3000 };
      const P = this.P, l = this.lam, n = this.V.cyl, mf = this.mf.reduce((a, m, k) => a + (this.noFuel[k] ? 0 : m), 0) / n, dead = this.mf.reduce((a, b) => a + b, 0) / n; let co, o2, co2, hc;
      if (this.V.fuel === 'diesel') { co = 0.03; o2 = 20.9 * (1 - 1 / l) * 0.98; co2 = 15.2 / l; hc = 20 + 900 * dead; return { co: co * 0.1, co2, hc: hc * 0.3, o2, lam: Car.brettschneider(co * 0.1, co2, hc * 0.3, o2), pn: P.dpfCrack ? 2.4e6 : 4200 }; }
      co = l < 1 ? 0.6 + (1 - l) * 30 : 0.6 * Math.exp(-(l - 1) * 25); o2 = l > 1 ? 0.55 + (l - 1) * 19 : 0.55 * Math.exp(-(1 - l) * 25); co2 = l >= 1 ? 14.9 / l : 14.9 - (1 - l) * 28; hc = 160 + Math.abs(1 - l) * 900;
      co *= 1 - dead; co2 *= 1 - dead; o2 = o2 * (1 - dead) + 20 * dead; hc += 15000 * mf;
      const eta = this.Tcat < 250 ? 0.05 : P.cat * (this.Tcat < 330 ? 0.8 : 1), e2 = this.V.kat ? (o2 < 0.3 ? eta * 0.4 : eta) : 0, dCo = co * e2, dHc = hc * Math.min(e2, dead > 0.05 ? 0.6 : 1);
      co2 += dCo + dHc * 6e-4; o2 = Math.max(0.05, o2 - dCo / 2 - dHc * 9.5e-4); co -= dCo; hc -= dHc; const d = P.exLeak; co *= 1 - d; co2 *= 1 - d; hc *= 1 - d; o2 = o2 * (1 - d) + 20.9 * d;
      return { co, co2, hc, o2, lam: Car.brettschneider(co, co2, hc, o2), pn: 9000 };
    }
    /** Lambda nach Brettschneider (Hcv 1,7261 / Ocv 0,0175 / K1 = 6 für Hexan) */
    static brettschneider(co, co2, hcPpm, o2) { const h = 1.7261, o = 0.0175, hc = hcPpm / 1e4; return (co2 + co / 2 + o2 + (h / 4 * 3.5 / (3.5 + co / co2) - o / 2) * (co2 + co)) / ((1 + h / 4 - o / 2) * (co2 + co + 6 * hc)); }

    /* ---------- mechanische Prüfungen ---------- */
    compression(cyl, { wot, wet }) { let h = this.P.comp[cyl - 1]; if (wet && this.P.compCause[cyl - 1] === 'rings') h = 1 - (1 - h) * 0.3; return this.V.comp * h * (wot || this.V.fuel === 'diesel' ? 1 : 0.55) * (this.soc < 0.3 ? 0.85 : 1); }
    leakdown(cyl) { const h = this.P.comp[cyl - 1]; return { pct: 7 + cyl % 3 + (1 - h) * 95, cause: h < 0.8 ? this.P.compCause[cyl - 1] : null }; }
    /** Injektor-Rücklaufmenge in ml nach Prüflauf */
    leakoff(k) { return this.P.railLeak[this.injAt[k - 1]] ? 78 : 14 + (k * 7) % 5; }
    /** Bremskraft in kN je Rad: VL, VR, HL, HR. foot = Pedalkraft N, hand = 0..1 */
    /** Bremskraft je Rad in kN. Auf dem Prüfstand endet sie am Schlupf der Rollen, auf der Straße (strasse) erst an der Haftung des Reifens */
    brakes(foot, hand, strasse) {
      const p = foot < 15 ? 0 : (foot - 15) * 0.27, pr = p < 35 ? p : 35 + (p - 35) * 0.45, s = this.V.mass / 1395, f = (d, r, x) => x * 1e5 * Math.PI / 4 * d * d * 2 * 0.38 * r / 0.305 / 1000 * s;
      const F = [f(0.054, 0.118, p), f(0.054, 0.118, p) * 0.97, f(0.038, 0.112, pr) + hand * 1.55 * s, f(0.038, 0.112, pr) * 0.98 + hand * 1.5 * s], r0 = this.V.drive === 'awd' ? 0.12 : 0.06;
      return F.map((x, i) => Math.min(x * this.P.brk[i] + r0 + this.P.drag[i], strasse ? 99 : [4.4, 4.4, 2.6, 2.6][i] * s));
    }
    get mass() { return this.V.mass; }
  }
  Car.FUSES = FUSES; Car.NTC = NTC;
  K.Car = Car; K.clamp = clamp;
})(globalThis);
