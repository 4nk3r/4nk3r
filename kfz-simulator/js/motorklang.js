/* Klang jedes Motors aus seinem Aufbau: Zylinderzahl, Zündfolge, Bankaufteilung, Krümmerlängen, Hubraum, Gemischbildung, Aufladung, Abgasanlage.
   Auspuff: Druckstoß je Zylinder beim Öffnen des Auslassventils, Laufzeit im Krümmer, Rohre mit Reflexion, Schalldämpfer. Rohre und Block klingen in festen Frequenzen, die Zündfolge wandert mit der Drehzahl;
   dadurch ändert sich der Klang über die Drehzahl und wird nicht bloß höher. Block: Verbrennungsstoß, Ventile und Einspritzventile regen Eigenschwingungen an. Ansaugung: Saughub je Zylinder am Sammler.
   Ordnungsspektren und Bandpegel sind an freien Aufnahmen abgeglichen (sound/abgleich.py). Reine Signalrechnung, läuft auch in node. */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), TAU = Math.PI * 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
  const streu = (id) => { let h = 2166136261; for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return () => (h = (Math.imul(h, 1664525) + 1013904223) >>> 0) / 4294967296 * 2 - 1; };
  /* Abweichungen einzelner Motoren von den Regeln in profil() */
  const EIGEN = {
    phoenix: { offen: 0.7, cov: 0.2, quer: 0.34, knall: 0.03 }, mustang: { offen: 0.9, cov: 0.3, quer: 0.2, knall: 0.05, ein: 1.1 }, exterm: { offen: 0.6, quer: 0.35 }, negot: { ein1: true }, fairh: { ein1: true }, bokaroo: { ein1: true, offen: 0.45 }, shvan: { ein1: true, offen: 0.3 },
    saba: { hell: 2, offen: 0.85, ein: 1.0, einF: [150, 520], knall: 0.03 }, m3: { hell: 1.3, offen: 0.55, ein: 1.25, einF: [185, 430], knall: 0.02, ventil: 0.5 }, golf4: { offen: 0.45, ein: 0.8 }, libeccio: { offen: 0.4, ein: 0.75 }, asti: { offen: 0.45 }, lasley: { offen: 0.5, ventil: 0.6 }, vwt3: { ventil: 0.6 },
  };
  /** Klangbeschreibung aus den Fahrzeugdaten. bau: R Reihe, V, VR, B Boxer */
  function profil(v) {
    const id = v.id || v.n?.de || 'x', r = streu(id), n = v.cyl, l = (v.cc || v.vd * 1000) / 1000, y = v.y || 2000, us = v.kl === 'us', lkw = v.kl === 'lkw', di = v.fuel === 'diesel', T = !!v.boost, mix = v.mix || 'mpi', e = EIGEN[v.klang && EIGEN[v.klang] ? v.klang : id] || {}, bau = v.bau || (n >= 8 ? 'V' : 'R'), p = { id, n, l, di, lkw, T, bau, mix };
    p.firing = v.firing;
    /* Bank je Zylinder: GM und Chrysler zählen je Seite ungerade und gerade, Ford und die meisten Europäer Seite für Seite */
    const gm = n === 8 && v.firing.join('') === '18436572', bank = (c) => (bau === 'V' ? (gm ? (c - 1) % 2 : c > n / 2 ? 1 : 0) : bau === 'B' ? (c > n / 2 ? 1 : 0) : 0), platz = (c) => (bau === 'V' ? (gm ? (c - 1) >> 1 : (c - 1) % (n / 2)) : bau === 'B' ? (c - 1) % 2 : c - 1);
    p.bank = []; p.lauf = []; p.stk = []; const je = bau === 'V' ? n / 2 : n, alt = clamp((2005 - y) / 35, 0, 1), d = lkw ? 0.17 : 0.088 + 0.012 * l / n * 4;
    for (let c = 1; c <= n; c++) { p.bank.push(bank(c)); /* Weg bis zum Sammelpunkt in m: Gusskrümmer mit Abgang hinten (V) oder in der Mitte (Reihe); VR: zwei verschieden lange Kanäle; Boxer: ein Paar läuft unter dem Motor durch */ const s = platz(c), w = bau === 'V' ? (je - 1 - s) * d * 1.15 + bank(c) * 0.09 : bau === 'B' ? 0.2 + 0.42 * (c % 2) + bank(c) * 0.35 : Math.abs(s - (n - 1) / 2) * d * (T ? 0.55 : 1) + (bau === 'VR' ? (c % 2) * 0.13 : 0); p.lauf.push(0.18 + w * (1 + 0.1 * r())); p.stk.push(1 + r() * ({ carb: n > 6 ? 0.09 : 0.15, mono: n > 6 ? 0.08 : 0.11, ke: 0.07 }[mix] ?? (di ? 0.07 : 0.045)) * (0.6 + alt * 0.6)); }
    p.offen = e.offen ?? (us && y < 1985 ? 0.42 : lkw ? 0.34 : T ? 0.16 : 0.2 + 0.14 * alt) + 0.04 * r(); p.quer = e.ein1 ? 1 : e.quer ?? (bau === 'V' ? 0.3 : 1); /* 1: beide Bänke münden in ein Rohr */
    p.zwei = p.quer < 1 && (bau === 'V'); p.L1 = (lkw ? 1.5 : us ? 1.55 : 1.15) * (1 + 0.12 * r()); p.L2 = (lkw ? 0.8 : us ? 1.5 : 1.75) * (1 + 0.15 * r()); p.L1b = p.L1 * (1.045 + 0.03 * r());
    p.fm = 420 + 2300 * p.offen ** 1.2; p.r1 = 0.5 - 0.14 * p.offen; p.r2 = 0.2; p.hell = e.hell ?? 1; p.td = (T ? 1.9 : 0.95) * (l / n / 0.5) ** 0.35 * clamp(5000 / (v.rpmP || 5000), 0.6, 1.5) ** 0.8 * 1e-3; p.ta = (T ? 0.4 : 0.18) * 1e-3; p.ausl = us && y < 1975 ? 118 : di ? 140 : 132;
    p.cov = e.cov ?? (di ? 0.03 : { carb: 0.14, mono: 0.1, ke: 0.08 }[mix] ?? 0.05); p.knall = e.knall ?? 0; p.rau = (0.011 + 0.02 * p.offen) * (T ? 0.8 : 1);
    /* Eigenschwingungen des Blocks: großer Guss tief, kleiner Motor hoch */ const g = (1.6 / l) ** 0.22 * (1 + 0.06 * r()); p.block = [[lkw ? 620 : 860, 7], [lkw ? 1150 : 1650, 9], [lkw ? 1900 : 2700, 10], ...(di ? [[lkw ? 3100 : 3900, 9]] : [])].map(([f, q]) => [f * g * (1 + 0.05 * r()), q]);
    /* Verbrennungsstoß: Diesel nagelt. Common Rail mit Voreinspritzung weicher, Einspritzpumpe und Vorkammer-Ära härter */ p.nagel = di ? (y < 1998 ? 1.5 : y < 2008 ? 1.05 : 0.8) * (lkw ? 0.6 : 1) : 0.16 + (mix === 'di' ? 0.08 : 0) + 0.06 * alt; p.vor = di && y >= 1998 ? 0.45 : 0;
    /* Ticken: Stößelspiel, Einspritzventile, Hochdruckpumpe (Nocken je Nockenwellenumdrehung) */ p.ventil = e.ventil ?? (0.12 + 0.3 * alt) * (di ? 0.7 : 1); p.duese = { di: 0.55, cr: 0.5, mpi: 0.2, mono: 0.1 }[mix] ?? 0; p.pumpe = mix === 'di' ? 4 : di && y >= 1998 ? 3 : 0;
    p.tick = [[3300 * (1 + 0.1 * r()), 6], [(mix === 'di' ? 6100 : 4700) * (1 + 0.08 * r()), 7]];
    p.ein = e.ein ?? ({ carb: us ? 0.75 : 0.6, mono: 0.4, ke: 0.35 }[mix] ?? 0.3) * (T ? 0.5 : 1) * (di ? 0.5 : 1); p.einF = e.einF || [(us ? 78 : 118) * (1.6 / l) ** 0.12 * (1 + 0.1 * r()), (us ? 235 : 330) * (1 + 0.12 * r())];
    p.rad = lkw ? 0.05 : 0; p.turboF = T ? 3600 * (1.6 / l) ** 0.28 : 0;
    /* Anteil der Aufnahmen: Sie stammen von Vierzylindern und passen nur dort */ p.auf = n === 4 ? (bau === 'B' ? 0.25 : lkw ? 0.3 : 0.5) : di ? 0.22 : 0; return p;
  }
  /** Rohr mit Reflexion am Ende: Verzögerung in Abtastwerten, gebrochen */
  class Rohr { constructor() { this.b = new Float32Array(2048); this.i = 0; this.y = 0; } takt(x, d, r, k) { const j = this.i - d, f = Math.floor(j), t = j - f, a = this.b[f & 2047], b = this.b[(f + 1) & 2047]; this.y += (a + (b - a) * t - this.y) * k; const o = x - r * this.y; this.b[this.i & 2047] = o; this.i = (this.i + 1) & 0xffffff; return o; } }
  class Schwinger { constructor(f, q, fs) { const w = TAU * Math.min(f, fs * 0.42) / fs, r = Math.exp(-w / (2 * q)); this.a = 2 * r * Math.cos(w); this.b = -r * r; this.g = Math.sin(w); this.u = this.v = 0; } takt(x) { const y = this.g * x + this.a * this.u + this.b * this.v; this.v = this.u; this.u = y; return y; } }
  const TB = 512;
  class Motorklang {
    constructor(v, fs, rnd) {
      const p = (this.p = profil(v)), n = p.n; this.fs = fs; this.rnd = rnd; this.amp = new Float32Array(n).fill(1); this.zuend = new Float32Array(n).fill(1); this.fz = 0; this.w = 0; this.C0 = 0; this.nz2 = 0;
      const ring = () => new Float32Array(4096); this.aus = [ring(), ring()]; this.stoss = ring(); this.tk = ring(); this.k1 = [0, 0]; this.k2 = [0, 0]; this.R1 = [new Rohr(), new Rohr()]; this.R2 = [new Rohr(), new Rohr()]; this.m1 = [0, 0]; this.hm = [0, 0]; this.m2 = [0, 0]; this.b1 = this.b2 = this.l1 = this.l2 = this.nf = this.hp = this.hx = this.ip = this.ix = 0; this.gm = this.gu = 1;
      this.z = new Float64Array(12); this.y = new Float64Array(12); this.kz = 1 - Math.exp(-1 / (0.07 * fs)); this.block = p.block.map(([f, q]) => new Schwinger(f, q, fs)); this.tick = p.tick.map(([f, q]) => new Schwinger(f, q, fs)); this.einR = p.einF.map((f, i) => new Schwinger(f, i ? 3.2 : 1.7, fs));
      /* Ausschiebetakt und Saughub als Verlauf über ein Arbeitsspiel, je Bank */ this.schub = [new Float32Array(TB + 1), new Float32Array(TB + 1)]; this.saug = new Float32Array(TB + 1);
      for (let s = 0; s < n; s++) { const c = p.firing[s] - 1, w0 = 720 * s / n; for (let i = 0; i <= TB; i++) { const w = (((i / TB * 720 - w0) % 720) + 720) % 720, h = w > p.ausl + 25 && w < 372 ? Math.sin(Math.PI * (w - p.ausl - 25) / (347 - p.ausl)) ** 2 : 0, q = w > 350 && w < 590 ? Math.sin(Math.PI * (w - 350) / 240) ** 1.5 : 0; this.schub[p.bank[c]][i] += h * p.stk[c]; this.saug[i] += q * (1 + (p.bau === 'VR' ? (c % 2 ? 0.16 : -0.16) : 0)) * (0.5 + 0.5 * p.stk[c]); } }
      for (const t of [...this.schub, this.saug]) { let m = 0; for (let i = 0; i < TB; i++) m += t[i] / TB; for (let i = 0; i <= TB; i++) t[i] -= m; }
      /* Ereignisse im Arbeitsspiel in Zündabständen nach der Zündung des Zylinders: Auslass öffnet, Voreinspritzung, Verbrennung, Ventile schließen, Einspritzung */ const g = n / 720, E = []; const add = (s, w, k, a) => E.push([(((s + w * g) % n) + n) % n, k, p.firing[s] - 1, a]);
      for (let s = 0; s < n; s++) { add(s, p.ausl, 'a', 1); if (p.vor) add(s, -9, 'v', p.vor); add(s, p.di ? 5 : 14, 'z', 1); add(s, 372, 't', p.ventil * 0.8); add(s, 588, 't', p.ventil); if (p.duese) { add(s, p.di ? -12 : p.mix === 'di' ? 440 : 300, 't', p.duese); add(s, p.di ? 12 : p.mix === 'di' ? 470 : 350, 't', p.duese * 0.7); } }
      for (let i = 0; i < p.pumpe; i++) E.push([n * (i + 0.3) / p.pumpe, 't', 0, p.duese * 1.1]); E.sort((a, b) => a[0] - b[0]); this.E = E; this.ei = 0; this.zyk = 0; this.anf = true; this.eichen(v);
    }
    /** Pegel wie bei den Aufnahmen: Effektivwert 0,16 im Leerlauf und bei Nennleistung */
    eichen(v) {
      const rnd = this.rnd, G0 = []; let r = 11; this.rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; const n0 = v.idle || 750, n1 = v.rpmP || 5000; for (const [rpm, last] of [[n0, 0.12], [n0 * 1.15, 1], [n0 + (n1 - n0) * 0.3, 1], [n0 + (n1 - n0) * 0.62, 1], [n1, 1]]) { let P = 0, a = 0, b = 0, k = 0; const N = Math.round(this.fs * Math.max(0.16, 240 / rpm)); this.setz(rpm, last, last < 0.2 ? 0.35 : 1); for (let i = 0; i < N; i++) { P += rpm * this.p.n / 120 / this.fs; this.takt(P); if (i > N * 0.4) { a += this.m * this.m; b += this.u * this.u; k++; } } G0.push([rpm, 0.16 / Math.sqrt(a / k + 1e-9), 0.16 / Math.sqrt(b / k + 1e-9)]); }
      this.G0 = G0; this.rnd = rnd; this.anf = true; this.y.fill(0); for (const q of [this.aus[0], this.aus[1], this.stoss, this.tk]) q.fill(0);
    }
    /** Je Block: Drehzahl, Last 0..1, Drosselöffnung 0..1 */
    setz(rpm, last, auf) {
      const p = this.p, fs = this.fs, c = 470 + 130 * clamp(last, 0, 1); this.rpm = rpm; this.last = clamp(last, 0, 1.1); this.auf = auf; this.jeS = Math.max(rpm, 40) * p.n / 120 / fs; this.lz = fs / c;
      this.d1 = [2 * p.L1 / c * fs, 2 * p.L1b / c * fs]; this.d2 = [2 * p.L2 / (c * 0.85) * fs, 2 * p.L2 * 1.06 / (c * 0.85) * fs]; this.kta = 1 - Math.exp(-1 / (p.ta * fs)); this.ktd = 1 - Math.exp(-1 / (p.td * fs)); this.kr = 1 - Math.exp(-TAU * 1900 / fs); this.km = 1 - Math.exp(-TAU * Math.min(p.fm * (0.75 + 0.45 * this.last), fs * 0.4) / fs); this.kh = Math.exp(-TAU * 70 / fs); this.sS = p.hell * (0.14 + 0.75 * p.offen) * (0.38 + 0.55 * this.last) * (0.75 + 0.5 * Math.min(1.4, rpm / 5000)) * fs / (TAU * 480); this.kl = 1 - Math.exp(-TAU * (2500 + 900 * p.offen * p.hell) / fs); this.kb = 1 - Math.exp(-TAU * 25 / fs); this.kn = 1 - Math.exp(-TAU * 1500 / fs);
      this.sB = (0.22 + 0.95 * this.last) * 1 / (p.td * fs) * 3.2; this.sD = (0.05 + 0.27 * this.last) * Math.min(1.6, rpm / 2500 + 0.25); this.sR = p.rau * (0.3 + this.last) * Math.min(1.3, 0.35 + rpm / 4500);
      this.sZ = p.nagel * (p.di ? 2.1 - 0.5 * this.last : 0.26 + 0.8 * this.last); this.sT = Math.min(0.85, 0.24 + rpm / 5500); this.sE = p.ein * auf * Math.min(1.5, rpm / 3200); if (this.G0) { const g = this.G0.slice(1), h = this.G0[0], l = clamp((this.last - 0.12) / 0.6, 0, 1); g[0] = [g[0][0], lerp(h[1], g[0][1], l), lerp(h[2], g[0][2], l)]; const i = rpm > g[2][0] ? 2 : rpm > g[1][0] ? 1 : 0, t = clamp((rpm - g[i][0]) / (g[i + 1][0] - g[i][0]), 0, 1); this.gm = lerp(g[i][1], g[i + 1][1], t); this.gu = lerp(g[i][2], g[i + 1][2], t); }
      /* Sprünge zwischen den Rechenblöcken würden knacken: laufende Werte gleiten zum Ziel */ const z = this.z; z[0] = this.d1[0]; z[1] = this.d1[1]; z[2] = this.d2[0]; z[3] = this.d2[1]; z[4] = this.sB; z[5] = this.sD; z[6] = this.sS; z[7] = this.sE; z[8] = this.gm; z[9] = this.gu; z[10] = this.sR; z[11] = this.km; if (this.anf) this.y.set(z);
    }
    legen(ring, d, a) { const x = this.w + 1 + Math.max(0, d), i = Math.floor(x), t = x - i; ring[i & 4095] += a * (1 - t); ring[(i + 1) & 4095] += a * t; }
    /** Ein Abtastwert an der Kurbelstellung P (in Zündungen). Ergebnis: m Motorraum, u Auspuff */
    takt(P) {
      const p = this.p, n = p.n, E = this.E, rnd = this.rnd, w = this.w & 4095, z = Math.floor(P / n), x = P - z * n, nz = rnd() * 2 - 1;
      const Y = this.y, Zi = this.z, kz = this.kz; for (let i = 0; i < 12; i++) Y[i] += (Zi[i] - Y[i]) * kz; this.nf += (nz * 2.6 - this.nf) * this.kn; if (this.anf) { this.anf = false; this.zyk = z; this.ei = E.findIndex((e) => e[0] > x); if (this.ei < 0) { this.ei = 0; this.zyk++; } }
      for (let s = 0; s < 4; s++) { const e = E[this.ei]; if (!(P >= this.zyk * n + e[0])) break; const c = e[2], a = this.zuend[c], v = (P - this.zyk * n - e[0]) / this.jeS;
        if (e[1] === 'a') { const o = p.knall && this.last < 0.06 && this.rpm > 2200 && rnd() < p.knall ? 3.2 : 1; this.amp[c] = p.stk[c] * (1 + (rnd() * 2 - 1) * p.cov * (1.5 - this.last)) * o; this.legen(this.aus[p.bank[c]], p.lauf[c] * this.lz - Math.min(1, v), this.amp[c] * (0.12 + 0.88 * a) * (o > 1 ? 1 : a > 0.5 ? 1 : 0.35)); }
        else if (e[1] === 't') this.legen(this.tk, 0, e[3] * (0.75 + 0.5 * rnd())); else this.legen(this.stoss, 0, (e[1] === 'v' ? e[3] : 1 - p.vor * 0.5) * a * p.stk[c] * (0.78 + 0.44 * rnd()));
        if (++this.ei >= E.length) { this.ei = 0; this.zyk++; } }
      /* Auspuff */ const ti = x / n * TB, i0 = ti | 0, tt = ti - i0, B = p.bau === 'V' || p.bau === 'B' ? 2 : 1, q = this.q || (this.q = [0, 0]); let u = 0;
      for (let b = 0; b < B; b++) { const r = this.aus[b], s = this.schub[b]; this.k1[b] += (r[w] / this.kta - this.k1[b]) * this.kta; r[w] = 0; this.k2[b] += (this.k1[b] - this.k2[b]) * this.ktd; const h = this.k2[b] / this.ktd * Y[4] + (s[i0] + (s[i0 + 1] - s[i0]) * tt) * Y[5]; this.hm[b] += (h - this.hm[b]) * 0.0008; q[b] = h + this.nf * Y[10] * Math.sqrt(Math.abs(h - this.hm[b]) + 0.005); }
      if (B === 2) { const a = q[0], b = q[1], k = p.quer * 0.5; q[0] = a * (1 - k) + b * k; q[1] = b * (1 - k) + a * k; }
      const R = B === 2 && p.quer < 1 ? 2 : 1; for (let b = 0; b < R; b++) { const y = this.R1[b].takt(q[b], Y[b], p.r1, this.kr); this.m1[b] += (y - this.m1[b]) * Y[11]; this.m2[b] += (this.m1[b] - this.m2[b]) * Y[11]; const f = this.m2[b] + (this.m1[b] - this.m2[b]) * p.offen * 0.8 + (y - this.m1[b]) * p.offen * 0.18; u += this.R2[b].takt(f, Y[2 + b], p.r2, this.kr); }
      /* Abstrahlung an der Mündung: Schalldruck folgt der Änderung des Volumenstroms, unter Last steilere Fronten */ this.hp = this.kh * (this.hp + u - this.hx); const ab = this.hp + (u - this.hx) * Y[6]; this.hx = u; this.l1 += (ab - this.l1) * this.kl; this.l2 += (this.l1 - this.l2) * this.kl; const v2 = this.l2 * Y[9] * 3.2; this.u = (v2 > 0 ? v2 / (1 + 0.22 * v2) : v2 / (1 - 0.1 * v2)) / 3.2;
      /* Block und Ticken */ const st = this.stoss[w], tk = this.tk[w]; this.stoss[w] = this.tk[w] = 0; const sx = st * this.sZ * (1 + nz * 0.25) * 9; let bl = 0; for (let i = 0; i < this.block.length; i++) bl += this.block[i].takt(sx) * (i === 1 ? 1 : 0.75); let tc = 0; for (const t of this.tick) tc += t.takt(tk * this.sT * 1.5);
      /* Ansaugung */ const s0 = this.saug, f = (s0[i0] + (s0[i0 + 1] - s0[i0]) * tt) * Y[7], sg = ((f - this.ix) * this.fs / (TAU * 260) + f * 0.12) * (1 + this.nf * 0.3), e1 = this.einR[0].takt(sg) * 0.9, e2 = this.einR[1].takt(sg) * 1.1; this.ix = f; this.w++;
      let rad = 0; if (p.rad) rad = Math.sin(P / n * TAU * 0.5 * 38) * p.rad * (0.5 + 0.5 * Math.sin(P / n * TAU)); this.m = (bl * 0.34 + tc * 0.3 + (e1 + e2) * 0.9 + this.l2 * 0.5 + rad * 0.4) * Y[8]; /* unter 25 Hz nicht hörbar, kostet nur Aussteuerung */ this.b1 += (this.m - this.b1) * this.kb; this.m -= this.b1; this.m /= Math.sqrt(1 + 5 * this.m * this.m); /* Stöße begrenzen wie Blech und Luftweg */ this.b2 += (this.u - this.b2) * this.kb; this.u -= this.b2;
    }
  }
  K.Motorklang = Motorklang; K.klangProfil = profil;
})(globalThis);
