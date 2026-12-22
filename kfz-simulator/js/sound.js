/* Motorgeräusch, aus dem Fahrzeugmodell gerechnet: Jede Verbrennung ist ein eigener Druckstoß im Auspuff.
   Zündaussetzer, Kompressionsverlust, Falschluft oder undichter Ladeluftschlauch sind dadurch hörbar.
   KFZ.Synth ist reine Signalrechnung und läuft auch in node, KFZ.Sound spielt sie im Browser ab. */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), TAU = Math.PI * 2, P0 = 101.3;
  /* Klangcharakter: L Rohrlänge m, cut Dämpferecke Hz, res Resonanzen [Hz, Güte, Pegel], asym Ungleichheit der Krümmerrohre, ein Ansauggeräusch, mech Ventiltrieb, tick Einspritzventile, body Tiefton */
  const TONE = {
    golf2: { L: 3.1, cut: 620, res: [[92, 3, 0.9], [210, 4, 0.5], [520, 5, 0.22]], asym: 0.2, ein: 1.5, mech: 1.5, tick: 0, body: 1 },
    w124: { L: 3.9, cut: 430, res: [[78, 3, 1], [165, 4, 0.4], [410, 5, 0.12]], asym: 0.12, ein: 0.8, mech: 0.9, tick: 0.25, body: 1.15 },
    golf3: { L: 3.2, cut: 540, res: [[88, 3, 0.9], [195, 4, 0.45], [480, 5, 0.18]], asym: 0.17, ein: 1.1, mech: 1.1, tick: 0.1, body: 1 },
    e46: { L: 3.7, cut: 760, res: [[118, 3, 0.8], [255, 4, 0.6], [610, 5, 0.3]], asym: 0.05, ein: 0.9, mech: 0.6, tick: 0.35, body: 0.9 },
    a4: { L: 3.6, cut: 470, res: [[84, 3, 1], [180, 4, 0.45], [430, 5, 0.16]], asym: 0.12, ein: 0.45, mech: 0.6, tick: 1.1, body: 1.1 },
    astra: { L: 3.3, cut: 480, res: [[96, 3, 0.9], [205, 4, 0.4], [470, 5, 0.14]], asym: 0.14, ein: 0.4, mech: 0.8, tick: 0.4, body: 0.95 },
    focus: { L: 3.2, cut: 560, res: [[74, 3, 1], [150, 4, 0.7], [390, 5, 0.25]], asym: 0.1, ein: 0.5, mech: 0.75, tick: 1, body: 1.2 },
    octavia: { L: 3.6, cut: 380, res: [[70, 3, 1], [148, 4, 0.4], [350, 5, 0.1]], asym: 0.12, ein: 0.35, mech: 0.9, tick: 0.5, body: 1.1 },
    golf8: { L: 3.4, cut: 420, res: [[90, 3, 0.9], [188, 4, 0.35], [440, 5, 0.12]], asym: 0.1, ein: 0.35, mech: 0.5, tick: 1.2, body: 0.95 },
  };
  /* Hörort: Anteile Auspuff, Ansaugung, Mechanik, Zischen, Turbo; lp Tiefpass der Karosserie */
  const EAR = { m: [0.5, 1, 1, 1, 1, 1], u: [1.35, 0.25, 0.45, 0.5, 0.5, 1], i: [0.55, 0.3, 0.22, 0.12, 0.25, 0.13] };

  class Bp { // Resonator
    constructor(f, q, fs) { const w = TAU * f / fs, a = Math.sin(w) / 2 / q, n = 1 + a; this.b = a / n; this.a1 = 2 * Math.cos(w) / n; this.a2 = (1 - a) / n; this.x1 = this.x2 = this.y1 = this.y2 = 0; }
    p(x) { const y = this.b * (x - this.x2) + this.a1 * this.y1 - this.a2 * this.y2; this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y; }
  }
  class Synth {
    constructor(v, fs = 48000, seed = 7) {
      const q = (this.q = TONE[v.id] || TONE.astra); this.v = v; this.fs = fs; this.r = seed; this.n = v.cyl; this.diesel = v.fuel === 'diesel';
      this.ph = 0; this.rpm = 0; this.fire = 0; this.load = 0; this.suck = 0; this.boost = 0; this.hiss = 0; this.exl = 0; this.crank = 0; this.pump = 0; this.gen = 0; this.ear = [...EAR.m];
      this.slot = v.firing.map((c, i) => ({ c: c - 1, at: i / v.cyl, g: 1 + q.asym * [0.6, -1, 0.35, -0.2, 0.8, -0.55][i], done: false })); // ungleiche Rohrlängen färben die halben Ordnungen
      this.s1 = this.s2 = this.w1 = 0; this.dl = new Float32Array(4096); this.di = 0; this.refl = 0;
      this.res = q.res.map(([f, g, a]) => [new Bp(f, g, fs), a]); this.lp = 1 - Math.exp(-TAU * q.cut / fs); this.m1 = this.m2 = 0;
      this.kn = (this.diesel ? [[1450, 7], [2600, 9], [4300, 10]] : [[2300, 8], [3700, 9]]).map(([f, g]) => new Bp(f, g, fs)); this.tk = new Bp(5200, 6, fs); this.vt = new Bp(2900, 5, fs); this.inb = new Bp(330, 1.6, fs); this.inh = new Bp(900, 1.1, fs);
      this.hp = this.hx = 0; this.sn = this.tn = this.pn = this.gn = 0; this.kick = 0; this.tick = 0; this.click = 0; this.cab = 0; this.cab2 = 0; this.env = 0; this.dc = this.dx = 0; this.squeeze = 0;
    }
    rnd() { this.r = (this.r * 1664525 + 1013904223) >>> 0; return this.r / 4294967296; }
    /** s: rpm, running, key, map, torque, mf[], comp[], leak, boostLeak, exLeak, pump, genA, timing, cold, view */
    render(n, s) {
      const { q, fs, v } = this, out = new Float32Array(n), a = 1 - Math.exp(-1 / (0.03 * fs)), ear = EAR[s.view] || EAR.m;
      const T = { rpm: s.rpm, fire: s.running ? 1 : 0, load: s.running ? Math.min(1.1, Math.max(0.06, s.torque / v.nm) + 0.1 * s.rpm / 6000) : 0, suck: s.running ? Math.min(1, s.map / P0) * s.rpm / 3000 : 0,
        boost: v.boost && s.running ? Math.max(0, s.map - P0) / 100 : 0, hiss: s.running ? Math.sqrt(s.leak || 0) * Math.max(0, P0 - s.map) / 70 * 0.05 + (s.map > P0 + 3 ? Math.sqrt(s.boostLeak || 0) * Math.sqrt((s.map - P0) / 60) * 0.018 : 0) : 0,
        exl: s.running ? (s.exLeak || 0) * 9 : 0, crank: s.key === 2 && !s.running && s.rpm > 5 ? 1 : 0, pump: s.pump ? 1 : 0, gen: s.running ? Math.min(1, (s.genA || 0) / v.gen) : 0 };
      const tau1 = Math.exp(-1 / (fs * 0.0011)), dly = Math.min(4090, Math.round(2 * q.L / 480 * fs));
      for (let i = 0; i < n; i++) {
        for (const k in T) this[k] += (T[k] - this[k]) * a; for (let k = 0; k < 6; k++) this.ear[k] += (ear[k] - this.ear[k]) * a * 0.3;
        const nz = this.rnd() * 2 - 1, rpm = this.rpm, before = this.ph;
        /* Beim Anlassen bremst jede Verdichtung den Starter, ein undichter Zylinder bremst weniger */
        let sq = 0; if (rpm > 5 && rpm < 600) { for (const c of this.slot) { let d = this.ph - c.at + 0.06; d -= Math.round(d); if (d > -0.12 && d < 0.04) sq += (s.comp ? s.comp[c.c] : 1) * Math.sin((d + 0.12) / 0.16 * Math.PI); } } this.squeeze = sq;
        const swing = rpm < 600 ? 1 + 0.16 - 0.36 * sq : 1; this.ph += rpm * swing / 120 / fs; const wrap = this.ph >= 1; if (wrap) this.ph -= 1;
        for (const c of this.slot) if (wrap ? c.at >= before || c.at < this.ph : c.at >= before && c.at < this.ph) {
          const m = s.mf ? s.mf[c.c] : 0, miss = this.rnd() < m, varr = 1 + (this.rnd() - 0.5) * (this.load < 0.2 ? 0.26 : 0.1), cp = s.comp ? s.comp[c.c] : 1;
          const burn = this.fire > 0.5 && !miss ? (0.62 + 1.1 * this.load) * Math.pow(900 / Math.max(500, rpm), 0.45) * (0.45 + 0.55 * cp) * varr * (s.timing ? 1.12 : 1) : 0.1 * cp * Math.min(1, rpm / 300);
          this.s1 += burn * c.g; this.w1 += burn * c.g;
          this.kick += (this.diesel ? (burn > 0.12 ? (0.95 - 0.35 * Math.min(1, this.load)) * (1 + (s.cold || 0) * 0.7) : 0.05) : burn * 0.13 * q.mech) * (0.8 + 0.4 * this.rnd());
          this.tick += (0.2 + this.rnd() * 0.12) * q.mech; if (q.tick && this.fire > 0.5) this.click += q.tick * 0.17 * (0.8 + 0.4 * this.rnd());
        }
        /* Auspuff: Druckstoß, Reflexion am offenen Ende, Dämpfer, Rohrresonanzen */
        this.s1 *= tau1; this.s2 += (this.s1 - this.s2) * 0.03; this.w1 *= Math.exp(-1 / (fs * 0.004)); const gas = this.s2 + nz * this.w1 * 0.16 * (0.3 + this.load), back = this.dl[(this.di - dly) & 4095]; this.refl += (back - this.refl) * 0.12;
        const y = gas - 0.42 * this.refl; this.dl[this.di & 4095] = y; this.di++; this.m1 += (y - this.m1) * this.lp; this.m2 += (this.m1 - this.m2) * this.lp; let ex = this.m2 * 1.1 * q.body; for (const [b, g] of this.res) ex += b.p(y) * g * 1.5; ex += this.m2 * nz * 0.12 * this.load;
        /* Ansaugung: Sog in Zündfolge, im Klang vom Luftdurchsatz abhängig */
        const sw = 0.55 + 0.45 * Math.cos(TAU * this.ph * this.n), fl = this.suck * q.ein, inn = (this.inb.p(nz * sw) * 1.5 + this.inh.p(nz * sw) * 0.5) * fl * 0.55 + this.inb.y1 * 0 + Math.sin(TAU * this.ph * this.n) * fl * 0.05;
        /* Mechanik: Verbrennungsschlag, Ventiltrieb, Einspritzventile */
        let me = 0; for (const b of this.kn) me += b.p(this.kick * 6 + nz * this.kick * 2); this.kick *= 0.93; me += this.vt.p(this.tick * 3) * 0.6; this.tick *= 0.9; me += this.tk.p(this.click * 5) * 0.55; this.click *= 0.8; me *= this.diesel ? 0.42 : 0.3;
        /* Nebenaggregate */
        const rs = rpm / 60 * swing; this.sn += rs * 132 / fs; this.gn += rs * 2.6 * 36 / fs; this.pn += 187 / fs; this.tn += (2600 + 5200 * Math.min(1.2, this.boost)) / fs; if (this.sn > 1e4) this.sn -= 1e4; if (this.gn > 1e4) this.gn -= 1e4; if (this.tn > 1e4) this.tn -= 1e4; if (this.pn > 1e4) this.pn -= 1e4;
        const w = this.sn * TAU, st = this.crank * (Math.sin(w) * 0.11 + Math.sin(2 * w + 0.6) * 0.07 + Math.sin(3 * w) * 0.035 + Math.sin(w * 0.27) * 0.05 + nz * 0.035) * (1 - 0.25 * sq);
        const ge = this.gen * Math.sin(this.gn * TAU) * 0.006 * (s.genBad ? 5 : 1), pu = this.pump * (Math.sin(this.pn * TAU) * 0.012 + Math.sin(this.pn * 2 * TAU) * 0.006 + nz * 0.004), tu = Math.pow(Math.min(1.2, this.boost), 1.3) * (Math.sin(this.tn * TAU) * 0.012 + nz * 0.03);
        this.hp = 0.86 * (this.hp + nz - this.hx); this.hx = nz; const hi = this.hp * this.hiss + this.exl * (this.s1 * nz * 0.5 + this.s2 * 0.25);
        const E = this.ear; let z = ex * E[0] + inn * E[1] + (me + st + ge) * E[2] + hi * E[3] + tu * E[4] + pu * (E[2] * 0.6 + 0.5); this.cab += (z - this.cab) * E[5]; this.cab2 += (this.cab - this.cab2) * E[5]; z = this.cab2;
        const o = 0.996 * (this.dc + z - this.dx); this.dx = z; this.dc = o; out[i] = Math.tanh(o * 1.5) * 0.9;
      }
      return out;
    }
  }
  K.Synth = Synth; K.TONE = TONE;

  /** Zustand des Fahrzeugmodells für die Klangrechnung */
  K.soundState = (c, view) => ({ rpm: c.rpm, running: c.running, key: c.key, map: c.map, torque: c.torque, mf: c.mf, comp: c.P.comp, leak: c.P.leak, boostLeak: c.P.boostLeak, exLeak: c.P.exLeak, pump: c.pumpHum(), genA: c.running ? 40 : 0, genBad: c.P.genPhases < 1, timing: c.P.timing, cold: Math.max(0, Math.min(1, (60 - c.Tc) / 60)), view });

  K.Sound = {
    ctx: null, on: true, vol: 0.6, next: 0, syn: null, car: null, key: 0,
    /** Muss aus einer Bedienung heraus aufgerufen werden, sonst verweigert der Browser die Wiedergabe */
    unlock() { try { if (!this.ctx) { this.ctx = new (G.AudioContext || G.webkitAudioContext)(); this.gain = this.ctx.createGain(); this.gain.gain.value = this.on ? this.vol : 0; this.gain.connect(this.ctx.destination); } if (this.ctx.state === 'suspended') this.ctx.resume(); } catch { this.ctx = null; } return this.ctx; },
    set(on, vol) { this.on = on; this.vol = vol; if (this.gain) this.gain.gain.setTargetAtTime(on ? vol : 0, this.ctx.currentTime, 0.03); },
    /** Motor leiser, solange der Sprecher redet */
    duck(q) { if (this.gain) this.gain.gain.setTargetAtTime(this.on ? this.vol * (q ? 0.12 : 1) : 0, this.ctx.currentTime, 0.08); },
    clack(f, g) { const c = this.ctx, n = Math.round(c.sampleRate * 0.05), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = g * Math.exp(-i / n * 9) * (Math.sin(TAU * f * i / c.sampleRate) + (Math.random() - 0.5) * 0.8); const s = c.createBufferSource(); s.buffer = b; s.connect(this.gain); s.start(); },
    /** car = null: Stille */
    feed(car, view) {
      const c = this.ctx; if (!c || !this.on || c.state !== 'running') return; if (!car) { this.car = null; return; }
      if (car !== this.car) { this.car = car; this.syn = new Synth(car.V, c.sampleRate); this.key = car.key; this.next = 0; }
      if (car.key !== this.key) { if (car.key === 2) this.clack(170, 0.35); else if (car.key === 1 && this.key === 0) this.clack(900, 0.06); this.key = car.key; }
      const s = K.soundState(car, view); if (s.rpm < 3 && this.syn.rpm < 3 && !s.pump) { this.next = 0; return; }
      if (this.next < c.currentTime + 0.01) this.next = c.currentTime + 0.04;
      while (this.next < c.currentTime + 0.24) { const n = Math.round(c.sampleRate * 0.05), b = c.createBuffer(1, n, c.sampleRate); b.copyToChannel(this.syn.render(n, s), 0); const q = c.createBufferSource(); q.buffer = b; q.connect(this.gain); q.start(this.next); this.next += n / c.sampleRate; }
    },
  };
})(globalThis);
