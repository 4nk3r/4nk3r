/* Motorgeräusch aus echten Aufnahmen (js/ton, Bausteine in sounds.js, beides erst bei Bedarf geladen), gesteuert vom Fahrzeugmodell. Die Aufnahmen sind an den Zündungen ausgerichtet
   und laufen starr mit der Kurbelwelle: Drehzahl, Last, Zylinderzahl, Aussetzer und Kompressionsverlust kommen aus dem Modell.
   KFZ.Synth ist reine Signalrechnung und läuft auch in node, KFZ.Sound spielt sie im Browser ab. */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), TAU = Math.PI * 2, P0 = 101.3, FS = 24000;
  /* Feinabstimmung je Klangfamilie (motorklang.js): Bass und Höhen in dB, Lautstärke */
  const TONE = { v8: [2, 0, 1.1], v8r: [1, 1, 1.15], v8n: [1, 0, 1.05], v12: [0, 1, 1.05], r6: [1, 0, 1], vr6: [1, 0, 1.05], r3: [1, 0, 0.95], turbo4: [1, -1.5, 0.9], neu4: [0, -1, 0.92], ke: [1, -1, 0.95], diesel: [0, 0, 1], lkw4: [2, 0, 1.15], lkw6: [3, -2.5, 1.15], dv8: [3, 0, 1.15] };
  /* Hörort: Anteil Motorraum, Auspuff, Anlasser, Zischen, Turbo, Pumpe; lp Tiefpass der Karosserie */
  const EAR = { m: [0.95, 0.3, 1, 1, 1, 0.7, 1], u: [0.25, 1.15, 0.55, 0.5, 0.5, 1, 1], i: [0.6, 0.55, 0.6, 0.2, 0.3, 0.6, 0.16] };
  const db = (x) => Math.pow(10, x / 20), dec = {}; let lad = null; const Kai = 1.4, Kzi = 2.5, Kpu = 0.04, Kge = 0.07;
  /** Aufnahme entpacken: mu-law nach Gleitkomma */
  const bank = (f, i) => dec[f + i] || (dec[f + i] = (() => { const q = i < 0 ? { d: K.BANK[f] } : K.BANK[f][i], z = K.mulaw(q.d); return { ...q, z }; })());

  /** Liest eine Schicht an der Kurbelwellenstellung P (in Zündungen). Springt in unregelmäßigen Abständen weich an eine andere Stelle, damit keine Schleife hörbar wird. */
  class Head {
    constructor(l, rnd) { this.l = l; this.rnd = rnd; this.o = this.o2 = 0; this.end = -1; this.x = 0; this.last = 0; }
    at(c) { const { z, s } = this.l, p = c * s, i = Math.floor(p), t = p - i, n = z.length, a = z[Math.max(0, i - 1)] || 0, b = z[i] || 0, d = z[Math.min(n - 1, i + 1)] || 0, e = z[Math.min(n - 1, i + 2)] || 0; return b + 0.5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a))); }
    read(P) {
      const c = P / 4, dc = c - this.last; this.last = c; let q = c - this.o;
      if (q >= this.end || q < 0 || dc < 0 || dc > 0.5) { const run = Math.max(2, Math.round((this.l.c - 2) * (0.45 + 0.5 * this.rnd()))), st = Math.floor(this.rnd() * (this.l.c - 1.01 - run)), first = this.end < 0; this.o2 = this.o; this.o = Math.floor(c) - Math.max(0, st); this.end = Math.max(0, st) + run; this.x = first || dc > 0.5 ? 0 : 1; q = c - this.o; }
      let v = this.at(q); if (this.x > 0) { v = v * (1 - this.x) + this.at(c - this.o2) * this.x; this.x -= dc; } return v;
    }
  }
  class Synth {
    constructor(v, fs = 48000, seed = 7) {
      this.v = v; this.fs = fs; this.r = seed; this.n = v.cyl; const rnd = () => this.rnd();
      this.cr = new Head(bank('cr', 0), rnd);
      this.mk = new K.Motorklang(v, fs, rnd); const T = TONE[this.mk.p.fam] || [0, 0, 1], q = (this.q = { lo: T[0], hi: T[1], vol: T[2], ein: ({ carb: 1, mono: 0.7, ke: 0.6 }[v.mix] ?? 0.35) * (v.boost || v.fuel === 'diesel' ? 0.6 : 1) }); this.P = 0; this.rpm = this.rg = 0; this.fire = this.load = this.suck = this.boost = this.hiss = this.exl = this.crank = this.pump = this.gen = 0; this.ear = [...EAR.m]; this.flare = 0; this.was = false; this.k = 0; this.miss = 0; this.bump = 0; this.wob = 0; this.drift = 0;
      this.l1 = this.h1 = this.l2 = this.h2 = this.n1 = this.n2 = this.cab = this.cab2 = this.t1 = this.t2 = this.dc = this.dx = 0; this.gl = db(q.lo) - 1; this.gh = db(q.hi) - 1; this.air = { zi: 0, ai: 0, pu: 0, ma: 0 }; this.az = {}; for (const k in this.air) this.az[k] = bank(k, -1).z;
    }
    /** Nächster Wert einer Schleife: zi Zischen, ai Luftstrom, pu Pumpe, ma elektrische Maschine; v Abspielgeschwindigkeit */
    tape(k, v) { const z = this.az[k], p = this.air[k], i = p | 0, a = z[i], b = z[i + 1 === z.length ? 0 : i + 1]; let q = p + v * FS / this.fs; if (q >= z.length) q -= z.length; this.air[k] = q; return a + (b - a) * (p - i); }
    rnd() { this.r = (this.r * 1664525 + 1013904223) >>> 0; return this.r / 4294967296; }
    /** s: rpm, running, key, map, torque, mf[], comp[], leak, boostLeak, exLeak, pump, genBad, timing, cold, view */
    render(n, s) {
      const { q, fs, v } = this, out = new Float32Array(n), a = 1 - Math.exp(-1 / (0.035 * fs)), ear = EAR[s.view] || EAR.m, N = this.n;
      if (s.running && !this.was) this.flare = 1; this.was = s.running;
      const ar = 1 - Math.exp(-1 / (0.045 * fs)); const T = { rpm: s.rpm, fire: s.running ? 1 : 0, load: s.running ? Math.min(1.1, Math.max(0, s.torque / v.nm)) : 0, suck: s.running ? Math.min(1, s.map / P0) * Math.min(1, s.rpm / 3000) : 0, boost: v.boost && s.running ? Math.max(0, s.map - P0) / 100 : 0,
        hiss: s.running ? Math.sqrt(s.leak || 0) * Math.max(0, P0 - s.map) / 70 * 0.12 + (s.map > P0 + 3 ? Math.sqrt(s.boostLeak || 0) * Math.sqrt((s.map - P0) / 60) * 0.055 : 0) : 0, exl: s.running ? (s.exLeak || 0) * 9 : 0, crank: s.key === 2 && !s.running && s.rpm > 5 ? 1 : 0, pump: s.pump ? 1 : 0, gen: s.genBad && s.running ? 1 : 0 };
      const M = this.mk; M.setz(this.rpm); const kl = 1 - Math.exp(-TAU * 160 / fs), kh = 1 - Math.exp(-TAU * 2200 / fs), k1 = 1 - Math.exp(-TAU * 900 / fs), k2 = 1 - Math.exp(-TAU * 260 / fs), fd = Math.exp(-1 / (0.4 * fs)), kt = 1 - Math.exp(-TAU * (9000 - 4200 * Math.min(1, Math.max(0, (this.rpm - v.idle) / (v.rpmP - v.idle)))) / fs);
      for (let i = 0; i < n; i++) {
        /* ausgeschrieben statt als Schleife über Namen: das läuft 48000-mal je Sekunde */ this.fire += (T.fire - this.fire) * a; this.load += (T.load - this.load) * a; this.suck += (T.suck - this.suck) * a; this.boost += (T.boost - this.boost) * a; this.hiss += (T.hiss - this.hiss) * a; this.exl += (T.exl - this.exl) * a; this.crank += (T.crank - this.crank) * a; this.pump += (T.pump - this.pump) * a; this.gen += (T.gen - this.gen) * a; /* Drehzahl zweistufig glätten: Das Modell liefert sie nur alle 50 bis 100 ms, Stufen wären als Triller zu hören */ this.rg += (T.rpm - this.rg) * ar; this.rpm += (this.rg - this.rpm) * ar; { const E = this.ear; for (let k = 0; k < 7; k++) E[k] += (ear[k] - E[k]) * a * 0.3; }
        const nz = this.rnd() * 2 - 1; this.flare *= fd; this.drift += (nz * 0.15 - this.drift) * 0.0004;
        /* Kurbelwelle: Eine ausgefallene Verbrennung bremst, ein undichter Zylinder lässt den Anlasser durchrutschen */
        const slot = Math.round(this.P), d = this.P - slot, c = v.firing[((slot % N) + N) % N] - 1, w = Math.cos(Math.PI * d) ** 2, cp = s.comp ? s.comp[c] : 1;
        if (slot !== this.k) { this.k = slot; const m = s.mf ? s.mf[c] : 0; this.miss = this.fire > 0.5 && this.rnd() < m ? 1 : 0; this.wob += this.miss * -0.06; }
        this.wob *= 1 - 9 / fs; const rpm = this.rpm + 1100 * this.flare * (1 - this.flare) * 4 * this.fire * (0.6 + 0.4 * (s.cold || 0)), turn = rpm * (1 + this.wob + this.drift + this.crank * (1 - cp) * 0.9 * w); this.P += turn * N / 120 / fs;
        const E = this.ear, hit = 1 - 0.99 * this.miss * Math.min(1, 2.4 * w) - (this.fire > 0.5 ? 0.45 * (1 - cp) * w * (1 - this.miss) : 0);
        /* Motor läuft */
        let e = 0; if (this.rpm > 12) { M.takt(this.P); const lv = (this.fire * (0.42 + 0.1 * Math.min(1, rpm / 3000) + 0.5 * Math.min(1, this.load)) + (1 - this.fire) * (1 - this.crank) * 0.16) * Math.min(1, this.rpm / 260) * q.vol; e = (M.m * E[0] + M.u * E[1]) * lv * hit; }
        /* Klangfarbe: Bass, Höhen, unter Last heller */
        this.l1 += (e - this.l1) * kl; this.h1 += (e - this.h1) * kh; e += this.l1 * this.gl + (e - this.h1) * (this.gh + 0.45 * this.load - 0.15); /* Luftweg: nimmt Zischen über 5 kHz bei hoher Drehzahl weg */ this.t1 += (e - this.t1) * kt; this.t2 += (this.t1 - this.t2) * kt; e = this.t2;
        /* Anlasser: Aufnahme eines drehenden, nicht anspringenden Motors */
        let st = 0; if (this.crank > 0.004) { st = this.cr.read(this.P) * this.crank * Math.min(1, this.rpm / 90) * (0.55 + 0.45 * cp) * (0.62 + 0.62 * w * cp); this.l2 += (st - this.l2) * k2; this.h2 += (st - this.h2) * kh; st = st * 1.1 + this.l2 * 0.35 + (st - this.h2) * 1.3 * Math.min(1, 200 / Math.max(120, this.rpm)); }
        /* Ansaugung, Leck, Turbo, Pumpe, defekte Generatordiode */
        const ai = this.suck > 0.001 || this.boost > 0.001 ? this.tape('ai', 0.7 + rpm / 5000) * Kai : 0; this.n1 += (ai - this.n1) * k1; this.n2 += (this.n1 - this.n2) * k2; const inn = (this.n1 - this.n2) * this.suck * q.ein * (0.25 + this.load) * (0.7 + 0.3 * Math.cos(TAU * d)) * 0.05;
        const zi = this.hiss > 1e-4 || this.exl > 1e-4 ? this.tape('zi', 1) : 0, hi = zi * Kzi * this.hiss + this.exl * zi * w * w * 0.145;
        /* Lader: Strömungsrauschen, kein Sinuston */ const tu = this.boost > 0 ? Math.pow(Math.min(1.2, this.boost), 1.3) * (this.n1 - this.n2) * 0.05 : 0;
        const pu = this.pump > 0.001 ? this.pump * this.tape('pu', 1 + this.drift * 2) * Kpu : 0, ge = this.gen > 0.001 ? this.gen * this.tape('ma', 0.35 + this.rpm / 2200) * Kge : 0;
        let z = e + st * E[2] * 0.72 + (inn + ge) * E[0] + hi * E[3] + tu * E[4] + pu * E[5]; this.cab += (z - this.cab) * E[6]; this.cab2 += (this.cab - this.cab2) * E[6]; z = this.cab2;
        const o = 0.997 * (this.dc + z - this.dx); this.dx = z; this.dc = o; /* bis 0,66 unverändert, darüber weich begrenzt */ const g = o * 0.95, h = Math.abs(g); out[i] = h < 0.66 ? g : Math.sign(g) * (0.66 + 0.22 * Math.tanh((h - 0.66) / 0.22));
      }
      return out;
    }
  }
  K.Synth = Synth; K.TONE = TONE; K.bank = bank;

  /** Zustand des Fahrzeugmodells für die Klangrechnung */
  K.soundState = (c, view) => ({ rpm: c.rpm, running: c.running, key: c.key, map: c.map, torque: c.torque, mf: c.mf, comp: c.P.comp, leak: c.P.leak, boostLeak: c.P.boostLeak, exLeak: c.P.exLeak, pump: c.pumpHum(), genBad: c.P.genPhases < 1, timing: c.P.timing, cold: Math.max(0, Math.min(1, (60 - c.Tc) / 60)), view });

  K.Sound = {
    ctx: null, on: true, vol: 0.6, next: 0, syn: null, car: null, key: 0,
    /** Muss aus einer Bedienung heraus aufgerufen werden, sonst verweigert der Browser die Wiedergabe */
    unlock() { try { if (!this.ctx) { this.ctx = new (G.AudioContext || G.webkitAudioContext)(); this.gain = this.ctx.createGain(); this.gain.gain.value = this.on ? this.vol : 0; /* Begrenzer: viele laute Geräusche zusammen dürfen nicht übersteuern */ const q = this.ctx.createDynamicsCompressor(); q.threshold.value = -5; q.knee.value = 5; q.ratio.value = 6; q.attack.value = 0.02; q.release.value = 0.3; /* langsam, sonst verzerrt er den Tiefton des Motors */ this.gain.connect(q); q.connect(this.ctx.destination); } if (this.ctx.state === 'suspended' && !this.hp) this.ctx.resume(); } catch { this.ctx = null; } return this.ctx; },
    set(on, vol) { this.on = on; this.vol = vol; if (this.gain) this.gain.gain.setTargetAtTime(on ? vol : 0, this.ctx.currentTime, 0.03); },
    /** Pause: alles anhalten und an derselben Stelle weiterspielen */
    halt(an) { const c = this.ctx; if (!c || this.hp === an) return; this.hp = an; if (an) c.suspend(); else c.resume(); },
    /** Motor leiser, solange der Sprecher redet */
    duck(q) { if (this.gain) this.gain.gain.setTargetAtTime(this.on ? this.vol * (q ? 0.12 : 1) : 0, this.ctx.currentTime, 0.08); },
    /** Bausteine der Motorrechnung beim ersten Motorgeräusch laden. Bis dahin bleibt der Motor stumm */
    laden() { if (K.BANK || lad || !G.document) return; const s = document.createElement('script'); lad = s; s.src = 'js/sounds.js'; s.onerror = () => { s.remove(); setTimeout(() => { lad = null; }, 3000); }; document.head.append(s); },
    /** Einrücken des Anlassers, echte Aufnahme */
    engage() { if (!K.BANK) return; const c = this.ctx, z = bank('on', -1).z, b = c.createBuffer(1, z.length, FS), s = c.createBufferSource(); b.copyToChannel(z, 0); s.buffer = b; s.connect(this.gain); s.start(); },
    /** car = null: Stille */
    feed(car, view) {
      const c = this.ctx; if (!c || !this.on || c.state !== 'running') return; if (!car) { this.car = null; return; }
      if (!K.BANK) { this.laden(); K.tonLaden(car.V); return; }
      if (car !== this.car) { this.car = car; K.tonLaden(car.V); this.syn = new Synth(car.V, c.sampleRate); this.key = car.key; this.next = 0; }
      if (car.key !== this.key) { this.arm = car.key === 2 ? 12 : 0; this.key = car.key; } if (this.arm > 0 && this.arm-- && car.rpm > 4) { this.arm = 0; if (!car.running || car.runT < 0.3) this.engage(); }
      const s = K.soundState(car, view); if (s.rpm < 3 && this.syn.rpm < 3 && !s.pump) { this.next = 0; return; }
      if (this.next < c.currentTime + 0.01) this.next = c.currentTime + 0.04;
      /* Stücke zu 20 ms. Wer in jedem Bild aufruft, füllt den Vorrat in kleinen Schritten nach, statt alle 100 ms zu rucken; wer selten kommt, füllt ihn ganz */
      const jetzt = c.currentTime, selten = jetzt - this.zuletzt > 0.06, ziel = jetzt + (selten ? 0.24 : Math.min(0.24, Math.max(0.12, this.next - jetzt + 0.05))); this.zuletzt = jetzt;
      while (this.next < ziel) { const n = Math.round(c.sampleRate * 0.02), b = c.createBuffer(1, n, c.sampleRate); b.copyToChannel(this.syn.render(n, s), 0); const q = c.createBufferSource(); q.buffer = b; q.connect(this.gain); q.start(this.next); this.next += n / c.sampleRate; }
    },
  };
})(globalThis);
