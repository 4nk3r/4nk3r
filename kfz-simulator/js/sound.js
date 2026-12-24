/* Motorgeräusch aus echten Aufnahmen (sounds.js), gesteuert vom Fahrzeugmodell. Die Aufnahmen sind an den Zündungen ausgerichtet
   und laufen starr mit der Kurbelwelle: Drehzahl, Last, Zylinderzahl, Aussetzer und Kompressionsverlust kommen aus dem Modell.
   KFZ.Synth ist reine Signalrechnung und läuft auch in node, KFZ.Sound spielt sie im Browser ab. */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), TAU = Math.PI * 2, P0 = 101.3, FS = 24000;
  /* m, u: Aufnahmen für Motorraum und Auspuff [Familie, Schicht]. bias > 1: tieferer, größerer Klang. lo, hi: Bass und Höhen in dB. ein: Ansauggeräusch */
  const bm = [0, 1, 2, 3, 4].map((i) => ['bm', i]), bx = [0, 1, 2, 3, 4].map((i) => ['bx', i]), up = bm.slice(2), mo = (i) => [['mm', i], ['mm', 2], ...up], mo2 = (i) => [['mm', i], ['mm', 3], ...up], di = [['dx', 0], ['dx', 1], ['dx', 2]];
  const TONE = {
    golf2: { m: bm, u: bx, bias: 1, lo: 0, hi: 1, ein: 1.4, vol: 1.05 }, w124: { m: bm, u: bx, bias: 1.18, lo: 2, hi: -2, ein: 0.7, vol: 0.95 }, golf3: { m: [['mm', 1], ...bm.slice(1)], u: bx, bias: 1.05, lo: 0, hi: 0, ein: 0.9, vol: 1 },
    e46: { m: bm, u: bx, bias: 0.9, lo: 1, hi: -1, ein: 0.7, vol: 0.9 }, a4: { m: mo2(0), u: bx, bias: 1.12, lo: 2, hi: -1, ein: 0.4, vol: 0.95 }, astra: { m: mo(1), u: bx, bias: 0.95, lo: 0, hi: 0, ein: 0.4, vol: 0.95 },
/* schwerer Vierzylinder-Diesel */ lkw: { m: di, u: di, bias: 1.75, lo: 6, hi: -3, ein: 0.3, vol: 1.2 },
    focus: { m: mo2(1), u: bx, bias: 1, lo: 3, hi: 0, ein: 0.5, vol: 1 }, octavia: { m: [['dm', 0], ['dx', 1], ['dx', 2]], u: di, bias: 1, lo: 0, hi: 1, ein: 0.3, vol: 1.05 }, golf8: { m: mo(0), u: bx, bias: 0.92, lo: -1, hi: -2, ein: 0.35, vol: 0.85 },
  };
  /* Hörort: Anteil Motorraum, Auspuff, Anlasser, Zischen, Turbo, Pumpe; lp Tiefpass der Karosserie */
  const EAR = { m: [0.95, 0.3, 1, 1, 1, 0.7, 1], u: [0.25, 1.15, 0.55, 0.5, 0.5, 1, 1], i: [0.6, 0.55, 0.6, 0.2, 0.3, 0.6, 0.16] };
  const clamp1 = (x) => Math.min(1, Math.max(0, x)), db = (x) => Math.pow(10, x / 20), dec = {}, Kai = 1.4, Kzi = 2.5, Kpu = 0.04, Kge = 0.07;
  /** Aufnahme entpacken: mu-law nach Gleitkomma */
  const bank = (f, i) => dec[f + i] || (dec[f + i] = (() => { const q = i < 0 ? { d: K.BANK[f] } : K.BANK[f][i], b = atob(q.d), z = new Float32Array(b.length); for (let k = 0; k < z.length; k++) { const y = b.charCodeAt(k) / 127.5 - 1; z[k] = Math.sign(y) * (Math.pow(256, Math.abs(y)) - 1) / 255; } return { ...q, z }; })());

  /** Rauschfreies Arbeitsspiel einer Aufnahme: Zerlegung in Ordnungen der Kurbelwelle über alle aufgenommenen Spiele. Jede Ordnung wird mit ihrer Kohärenz gewichtet, also dem Anteil, der von Spiel zu Spiel gleich bleibt;
      das Rauschen der Aufnahme hat keine und fällt heraus. Schnell abgespielt würde es sonst zu lautem Zischen. Drei Fassungen mit kleinen Unterschieden, damit kein starrer Summton entsteht */
  const NH = 56, NT = 256, CO = Float32Array.from({ length: NT }, (_, i) => Math.cos(TAU * i / NT)), SI = Float32Array.from({ length: NT }, (_, i) => Math.sin(TAU * i / NT)), ordnung = (l) => l.M || (l.M = (() => {
    const n = Math.max(2, Math.floor(l.z.length / l.s)), H = [], Y = []; let e0 = 0, e1 = 0, r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647 - 0.5; for (let c = 0; c < n; c++) { const o = new Float32Array(NT); for (let i = 0; i < NT; i++) { const x = (c + i / NT) * l.s, q = x | 0; o[i] = (l.z[q] || 0) + ((l.z[q + 1] || 0) - (l.z[q] || 0)) * (x - q); } Y.push(o); }
    for (let k = 1; k <= NH; k++) { let a = 0, b = 0, p = 0; for (const o of Y) { let x = 0, y = 0; for (let i = 0; i < NT; i++) { const w = (k * i) % NT; x += o[i] * CO[w]; y += o[i] * SI[w]; } x *= 2 / NT; y *= 2 / NT; a += x / n; b += y / n; p += (x * x + y * y) / n; }
      /* Betrag aus der mittleren Leistung, Phase aus dem Mittel: unkohärente Ordnungen werden leiser, bleiben aber als Ton erhalten, sonst klänge der Motor dumpf */ const m2 = Math.hypot(a, b) || 1e-9, koh = Math.max(0.004, (m2 * m2 / Math.max(p, 1e-12) - 1 / n) / (1 - 1 / n)), g = Math.sqrt(p) / m2 * koh ** 0.22 * (k > 40 ? (NH + 1 - k) / 17 : 1); H.push([a * g, b * g]); }
    const A = [0, 1, 2].map((q) => { const o = new Float32Array(NT); H.forEach(([a, b], k) => { const m = 1 + (q ? 0.3 * rnd() : 0), f = q ? 0.35 * rnd() : 0; const u = m * (a * Math.cos(f) + b * Math.sin(f)), v = m * (b * Math.cos(f) - a * Math.sin(f)); for (let i = 0; i < NT; i++) { const w = ((k + 1) * i) % NT; o[i] += u * CO[w] + v * SI[w]; } }); return o; });
    for (let i = 0; i < l.z.length; i++) e0 += l.z[i] ** 2 / l.z.length; for (const v of A[0]) e1 += v * v / NT; const g = Math.min(5, Math.sqrt(e0 / Math.max(e1, 1e-9))) * 0.82; for (const o of A) for (let i = 0; i < NT; i++) o[i] *= g; return A; })());
  /** Liest eine Schicht an der Kurbelwellenstellung P (in Zündungen). Springt in unregelmäßigen Abständen weich an eine andere Stelle, damit keine Schleife hörbar wird. */
  class Head {
    constructor(l, rnd) { this.l = l; this.rnd = rnd; this.o = this.o2 = 0; this.end = -1; this.x = 0; this.last = 0; }
    at(c) { const { z, s } = this.l, p = c * s, i = Math.floor(p), t = p - i, n = z.length, a = z[Math.max(0, i - 1)] || 0, b = z[i] || 0, d = z[Math.min(n - 1, i + 1)] || 0, e = z[Math.min(n - 1, i + 2)] || 0; return b + 0.5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a))); }
    /** Klang ohne Rauschen, langsam zwischen den Fassungen gleitend */
    rein(P) { const A = ordnung(this.l), c = P / 4, x = (c - Math.floor(c)) * NT, i = x | 0, t = x - i, j = i + 1 === NT ? 0 : i + 1, u = Math.max(0, c * 0.21), n = Math.floor(u), w = u - n, p = A[n % 3], q = A[(n + 1) % 3]; return (p[i] + (p[j] - p[i]) * t) * (1 - w) + (q[i] + (q[j] - q[i]) * t) * w; }
    read(P) {
      const c = P / 4, dc = c - this.last; this.last = c; let q = c - this.o;
      if (q >= this.end || q < 0 || dc < 0 || dc > 0.5) { const run = Math.max(2, Math.round((this.l.c - 2) * (0.45 + 0.5 * this.rnd()))), st = Math.floor(this.rnd() * (this.l.c - 1.01 - run)), first = this.end < 0; this.o2 = this.o; this.o = Math.floor(c) - Math.max(0, st); this.end = Math.max(0, st) + run; this.x = first || dc > 0.5 ? 0 : 1; q = c - this.o; }
      let v = this.at(q); if (this.x > 0) { v = v * (1 - this.x) + this.at(c - this.o2) * this.x; this.x -= dc; } return v;
    }
  }
  class Synth {
    constructor(v, fs = 48000, seed = 7) {
      const q = (this.q = TONE[v.klang || v.id] || TONE[v.kl === 'lkw' ? 'lkw' : v.fuel === 'diesel' ? 'octavia' : v.y < 1992 ? 'golf2' : 'astra']); this.v = v; this.fs = fs; this.r = seed; this.n = v.cyl; const rnd = () => this.rnd();
      const set = (L) => L.map(([f, i]) => ({ f: bank(f, i).f, h: new Head(bank(f, i), rnd), w: 0 })); this.mset = set(q.m); this.uset = set(q.u); this.cr = new Head(bank('cr', 0), rnd);
      this.mk = K.Motorklang ? new K.Motorklang(v, fs, rnd) : null; this.au = this.mk ? this.mk.p.auf : 1; /* Versatz: Der Druckstoß im Auspuff fällt wie bei den Aufnahmen auf die Zündmarke */ this.vs = this.mk ? this.mk.p.ausl * v.cyl / 720 : 0; this.vl = Math.ceil(this.vs); this.mq = new Uint8Array(32); this.pg = 0; this.P = 0; this.rpm = 0; this.fire = this.load = this.suck = this.boost = this.hiss = this.exl = this.crank = this.pump = this.gen = 0; this.ear = [...EAR.m]; this.flare = 0; this.was = false; this.k = 0; this.amp = 1; this.miss = 0; this.bump = 0; this.wob = 0; this.drift = 0;
      this.l1 = this.h1 = this.l2 = this.h2 = this.n1 = this.n2 = this.cab = this.cab2 = this.t1 = this.t2 = this.dc = this.dx = this.tn = this.lp = 0; this.gl = db(q.lo) - 1; this.gh = db(q.hi) - 1; this.air = { zi: 0, ai: 0, pu: 0, ma: 0 }; this.az = {}; for (const k in this.air) this.az[k] = bank(k, -1).z;
    }
    /** Nächster Wert einer Schleife: zi Zischen, ai Luftstrom, pu Pumpe, ma elektrische Maschine; v Abspielgeschwindigkeit */
    tape(k, v) { const z = this.az[k], p = this.air[k], i = p | 0, a = z[i], b = z[i + 1 === z.length ? 0 : i + 1]; let q = p + v * FS / this.fs; if (q >= z.length) q -= z.length; this.air[k] = q; return a + (b - a) * (p - i); }
    rnd() { this.r = (this.r * 1664525 + 1013904223) >>> 0; return this.r / 4294967296; }
    /* Zwei benachbarte Schichten nach Zündfrequenz überblenden */
    weigh(S, f) { let i = 0; while (i < S.length - 2 && f > S[i + 1].f) i++; const t = Math.min(1, Math.max(0, Math.log(f / S[i].f) / Math.log(S[i + 1].f / S[i].f))), e = t * t * (3 - 2 * t); S.forEach((l, k) => { l.g = k === i ? Math.sqrt(1 - e) : k === i + 1 ? Math.sqrt(e) : 0; }); }
    /** s: rpm, running, key, map, torque, mf[], comp[], leak, boostLeak, exLeak, pump, genBad, timing, cold, view */
    render(n, s) {
      const { q, fs, v } = this, out = new Float32Array(n), a = 1 - Math.exp(-1 / (0.035 * fs)), ear = EAR[s.view] || EAR.m, N = this.n;
      if (s.running && !this.was) this.flare = 1; this.was = s.running;
      const T = { rpm: s.rpm, fire: s.running ? 1 : 0, load: s.running ? Math.min(1.1, Math.max(0, s.torque / v.nm)) : 0, suck: s.running ? Math.min(1, s.map / P0) * Math.min(1, s.rpm / 3000) : 0, boost: v.boost && s.running ? Math.max(0, s.map - P0) / 100 : 0,
        hiss: s.running ? Math.sqrt(s.leak || 0) * Math.max(0, P0 - s.map) / 70 * 0.12 + (s.map > P0 + 3 ? Math.sqrt(s.boostLeak || 0) * Math.sqrt((s.map - P0) / 60) * 0.055 : 0) : 0, exl: s.running ? (s.exLeak || 0) * 9 : 0, crank: s.key === 2 && !s.running && s.rpm > 5 ? 1 : 0, pump: s.pump ? 1 : 0, gen: s.genBad && s.running ? 1 : 0 };
      /* hq: Anteil des rauschfreien Klangs, steigt mit der Drehzahl. kt: Tiefpass, im Leerlauf offen, bei hoher Drehzahl um 2 kHz */ const hq = 0.94 * Math.min(1, Math.max(0, (this.rpm - v.idle * 1.35) / (v.idle * 1.7))), kt = 1 - Math.exp(-TAU * (9000 - 6200 * Math.min(1, hq * 1.05)) / fs); const M = this.mk, au = this.au, sy = Math.sqrt(1 - au * au); if (M) M.setz(this.rpm, this.fire > 0.5 ? this.load : 0, s.running ? clamp1(s.map / P0) : 0.2); const f = Math.max(8, this.rpm * N / 120 * (N === 4 ? q.bias : 1)); this.weigh(this.mset, f); this.weigh(this.uset, f); const all = [...this.mset, ...this.uset], ka = 1 - Math.exp(-1 / (0.05 * fs)), kl = 1 - Math.exp(-TAU * 160 / fs), kh = 1 - Math.exp(-TAU * 2200 / fs), k1 = 1 - Math.exp(-TAU * 900 / fs), k2 = 1 - Math.exp(-TAU * 260 / fs), fd = Math.exp(-1 / (0.4 * fs)), kp = 1 - Math.exp(-1 / (0.12 * fs));
      for (let i = 0; i < n; i++) {
        for (const k in T) this[k] += (T[k] - this[k]) * a; for (let k = 0; k < 7; k++) this.ear[k] += (ear[k] - this.ear[k]) * a * 0.3;
        const nz = this.rnd() * 2 - 1; this.flare *= fd; this.drift += (nz * 0.35 - this.drift) * 0.0004;
        /* Kurbelwelle: Eine ausgefallene Verbrennung bremst, ein undichter Zylinder lässt den Anlasser durchrutschen */
        const slot = Math.round(this.P), d = this.P - slot, c = v.firing[((slot % N) + N) % N] - 1, w = Math.cos(Math.PI * d) ** 2, cp = s.comp ? s.comp[c] : 1;
        if (slot !== this.k) { this.k = slot; /* Aussetzer einige Zündungen im Voraus festlegen: Das Modell braucht ihn schon bei der Verbrennung, hörbar wird er beim Ausschieben */ const la = slot + this.vl, cl = v.firing[((la % N) + N) % N] - 1, ml = this.fire > 0.5 && this.rnd() < (s.mf ? s.mf[cl] : 0) ? 1 : 0; this.mq[((la % 32) + 32) % 32] = ml; this.miss = this.fire > 0.5 ? this.mq[((slot % 32) + 32) % 32] : 0; this.wob += this.miss * -0.06; if (M) M.zuend[cl] = this.fire > 0.5 && !ml ? 1 - 0.6 * (1 - (s.comp ? s.comp[cl] : 1)) : 0; this.amp = (1 + (this.rnd() - 0.5) * (0.16 * (1 - this.load) + 0.07 * hq)); }
        this.wob *= 1 - 9 / fs; const rpm = this.rpm + 1100 * this.flare * (1 - this.flare) * 4 * this.fire * (0.6 + 0.4 * (s.cold || 0)), turn = rpm * (1 + this.wob + this.drift + this.crank * (1 - cp) * 0.9 * w); this.P += turn * N / 120 / fs;
        const E = this.ear, hit = 1 - 0.95 * this.miss * Math.min(1, 1.9 * w) - (this.fire > 0.5 ? 0.45 * (1 - cp) * w * (1 - this.miss) : 0);
        /* Motor läuft */
        let e = 0, sm = 0; if (this.rpm > 12) { let m = 0, u = 0; if (au > 0) for (let k = 0; k < all.length; k++) { const l = all[k]; l.w += (l.g - l.w) * ka; if (l.w > 0.003) { const y = (hq > 0.005 ? l.h.read(this.P) * (1 - hq) + l.h.rein(this.P) * hq : l.h.read(this.P)) * l.w; if (k < this.mset.length) m += y; else u += y; } } const lv = (this.fire * (0.34 + 0.13 * Math.min(1, rpm / 3000) + 0.62 * Math.min(1, this.load)) + (1 - this.fire) * (1 - this.crank) * 0.16) * Math.min(1, this.rpm / 260) * q.vol; e = (m * E[0] + u * E[1]) * lv * hit * this.amp * au; if (M) { M.takt(this.P + this.vs); sm = (M.m * E[0] + M.u * E[1]) * lv * sy; /* Resonanzen bei einzelnen Drehzahlen nicht übersteuern lassen */ this.pg += (sm * sm - this.pg) * kp; if (this.pg > 0.045) sm *= Math.sqrt(0.045 / this.pg); } }
        /* Klangfarbe: Bass, Höhen, unter Last heller */
        this.l1 += (e - this.l1) * kl; this.h1 += (e - this.h1) * kh; e += this.l1 * this.gl + (e - this.h1) * (this.gh + (0.7 * this.load - 0.1) * (1 - hq)); this.t1 += (e - this.t1) * kt; this.t2 += (this.t1 - this.t2) * kt; e = this.t2 * (1 + 0.4 * hq * this.load) + sm;
        /* Anlasser: Aufnahme eines drehenden, nicht anspringenden Motors */
        let st = 0; if (this.crank > 0.004) { st = this.cr.read(this.P) * this.crank * Math.min(1, this.rpm / 90) * (0.55 + 0.45 * cp) * (0.62 + 0.62 * w * cp); this.l2 += (st - this.l2) * k2; this.h2 += (st - this.h2) * kh; st = st * 1.1 + this.l2 * 0.35 + (st - this.h2) * 1.3 * Math.min(1, 200 / Math.max(120, this.rpm)); }
        /* Ansaugung, Leck, Turbo, Pumpe, defekte Generatordiode */
        const ai = this.suck > 0.001 || this.boost > 0.001 ? this.tape('ai', 0.7 + rpm / 5000) * Kai : 0; this.n1 += (ai - this.n1) * k1; this.n2 += (this.n1 - this.n2) * k2; const inn = (this.n1 - this.n2) * this.suck * q.ein * (0.25 + this.load) * (0.7 + 0.3 * Math.cos(TAU * d)) * 0.11 * (1 - 0.7 * hq);
        const zi = this.hiss > 1e-4 || this.exl > 1e-4 ? this.tape('zi', 1) : 0, hi = zi * Kzi * this.hiss + this.exl * zi * w * w * 0.145;
        this.tn += (M?.p.turboF || 3400) * (1 + 1.2 * Math.min(1.2, this.boost)) / fs; if (this.tn > 1) this.tn -= 1; const tu = Math.pow(Math.min(1.2, this.boost), 1.3) * (Math.sin(this.tn * TAU) * 0.0035 * (0.4 + 5 * Math.abs(ai) / Kai) + (this.n1 - this.n2) * 0.05);
        const pu = this.pump > 0.001 ? this.pump * this.tape('pu', 1 + this.drift * 2) * Kpu : 0, ge = this.gen > 0.001 ? this.gen * this.tape('ma', 0.35 + this.rpm / 2200) * Kge : 0;
        let z = e + st * E[2] * 0.72 + (inn + ge) * E[0] + hi * E[3] + tu * E[4] + pu * E[5]; this.cab += (z - this.cab) * E[6]; this.cab2 += (this.cab - this.cab2) * E[6]; z = this.cab2;
        const o = 0.997 * (this.dc + z - this.dx); this.dx = z; this.dc = o; out[i] = Math.tanh(o * 1.5) * 0.9;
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
    unlock() { try { if (!this.ctx) { this.ctx = new (G.AudioContext || G.webkitAudioContext)(); this.gain = this.ctx.createGain(); this.gain.gain.value = this.on ? this.vol : 0; /* Begrenzer: viele laute Geräusche zusammen dürfen nicht übersteuern */ const q = this.ctx.createDynamicsCompressor(); q.threshold.value = -8; q.knee.value = 6; q.ratio.value = 14; q.attack.value = 0.002; q.release.value = 0.12; this.gain.connect(q); q.connect(this.ctx.destination); } if (this.ctx.state === 'suspended') this.ctx.resume(); } catch { this.ctx = null; } return this.ctx; },
    set(on, vol) { this.on = on; this.vol = vol; if (this.gain) this.gain.gain.setTargetAtTime(on ? vol : 0, this.ctx.currentTime, 0.03); },
    /** Motor leiser, solange der Sprecher redet */
    duck(q) { if (this.gain) this.gain.gain.setTargetAtTime(this.on ? this.vol * (q ? 0.12 : 1) : 0, this.ctx.currentTime, 0.08); },
    /** Einrücken des Anlassers, echte Aufnahme */
    engage() { const c = this.ctx, z = bank('on', -1).z, b = c.createBuffer(1, z.length, FS), s = c.createBufferSource(); b.copyToChannel(z, 0); s.buffer = b; s.connect(this.gain); s.start(); },
    /** car = null: Stille */
    feed(car, view) {
      const c = this.ctx; if (!c || !this.on || c.state !== 'running') return; if (!car) { this.car = null; return; }
      if (car !== this.car) { this.car = car; this.syn = new Synth(car.V, c.sampleRate); this.key = car.key; this.next = 0; }
      if (car.key !== this.key) { this.arm = car.key === 2 ? 12 : 0; this.key = car.key; } if (this.arm > 0 && this.arm-- && car.rpm > 4) { this.arm = 0; if (!car.running || car.runT < 0.3) this.engage(); }
      const s = K.soundState(car, view); if (s.rpm < 3 && this.syn.rpm < 3 && !s.pump) { this.next = 0; return; }
      if (this.next < c.currentTime + 0.01) this.next = c.currentTime + 0.04;
      while (this.next < c.currentTime + 0.24) { const n = Math.round(c.sampleRate * 0.05), b = c.createBuffer(1, n, c.sampleRate); b.copyToChannel(this.syn.render(n, s), 0); const q = c.createBufferSource(); q.buffer = b; q.connect(this.gain); q.start(this.next); this.next += n / c.sampleRate; }
    },
  };
})(globalThis);
