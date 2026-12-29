/* Automatikgetriebe: Übersetzungen der Seriengetriebe, Drehmomentwandler mit Überbrückungskupplung, Doppelkupplung, automatisiertes Schaltgetriebe, Schaltprogramm. Ohne Oberfläche, in node prüfbar.
   Nur Fahrzeuge, die ab Werk mit Automatik lieferbar waren, stehen in AUT. Fehlt ein Fahrzeug, gibt es dafür keine: es fährt mit Schaltgetriebe.
   art w Wandler, d Doppelkupplung, a automatisiertes Schaltgetriebe. ig Gänge, ir Rückwärtsgang, ia Achse. Doppelkupplungsgetriebe haben zwei Abtriebswellen: ib gilt ab Gang nb und, mit rb, im Rückwärtsgang.
   wk kleinster Gang mit Wandlerüberbrückung (0: keine), ts Schaltzeit in s, st Festbremsdrehzahl, mu Wandlerüberhöhung. Ohne ig gelten die Gänge des Schaltgetriebes, aus dem es abgeleitet ist. ~ im Kommentar: Achse typisch für die Baureihe, nicht belegt. */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), { abs, max, min } = Math, RAD = Math.PI / 30, H = 1 / 240;
  const T6 = { ig: [4.584, 2.964, 1.912, 1.446, 1, 0.746], ir: 2.943 }, T3 = { ig: [2.69, 1.55, 1], ir: 2.1 };
  const AUT = K.AUT = {
    golf2: { n: 'VW 010', art: 'w', ig: [2.714, 1.5, 1], ir: 2.43, ia: 3.41 /* ~ */ },
    golf3: { n: 'VW 096', art: 'w', ig: [2.714, 1.441, 1, 0.743], ir: 2.884, ia: 4.529, wk: 3 },
    libeccio: { n: 'VW 096', art: 'w', ig: [2.714, 1.441, 1, 0.743], ir: 2.884, ia: 3.7 /* ~ */, wk: 3 },
    w124: { n: 'Mercedes 722.4', art: 'w', ig: [4.249, 2.408, 1.487, 1], ir: 5.669, ia: 3.27 /* ~ */ }, ce124: { n: 'Mercedes 722.3', art: 'w', ig: [3.676, 2.412, 1.436, 1], ir: 5.139, ia: 3.07 },
    e46: { n: 'GM 5L40-E (A5S 360R)', art: 'w', ig: [3.42, 2.21, 1.6, 1, 0.75], ir: 3.03, ia: 3.38, wk: 3 },
    a4: { n: 'ZF 5HP19', art: 'w', ig: [3.665, 1.999, 1.407, 1, 0.742], ir: 4.096, ia: 3.73 /* ~ */, wk: 3 }, e36: { n: 'GM 4L30-E (A4S 270R)', art: 'w', ig: [2.86, 1.62, 1, 0.72], ir: 2, ia: 4.44 /* ~ */, wk: 3 },
    astra: { n: 'GM 6T40', art: 'w', ...T6, ia: 3.53 /* ~ */, wk: 2 }, focus: { n: 'Ford 6F15', art: 'w', ...T6, ia: 3.51, wk: 2 },
    octavia: { n: 'DSG DQ250', art: 'd', ig: [3.462, 2.05, 1.3, 0.902, 0.914, 0.756], ir: 3.987, ia: 4.118, ib: 3.043, nb: 5, rb: 1 },
    golf8: { n: 'DSG DQ200', art: 'd', ig: [3.765, 2.273, 1.531, 1.133, 1.176, 0.956, 0.795], ir: 4.167, ia: 4.438, ib: 3.227, nb: 5 },
    golf4: { n: 'DSG DQ250', art: 'd', ig: [3.46, 2.15, 1.46, 1.08, 1.09, 0.92], ir: 3.99, ia: 4.06, ib: 3.14, nb: 5, rb: 1, ts: 0.18 },
    bmw1: { n: 'ZF 6HP19', art: 'w', ig: [4.171, 2.34, 1.521, 1.143, 0.867, 0.691], ir: 3.403, ia: 3.64 /* ~ */, wk: 1 },
    m3: { n: 'SMG II', art: 'a', ts: 0.22 },
    kiri86: { n: '', art: 'w', ig: [2.81, 1.55, 1, 0.7], ir: 2.3, ia: 3.9 /* ~ */, wk: 3 }, kiri10: { n: 'Toyota U341E', art: 'w', ig: [2.847, 1.552, 1, 0.7], ir: 2.343, ia: 4.237, wk: 3 },
    sigil: { n: '', art: 'w', ig: [2.816, 1.498, 1, 0.726], ir: 2.649, ia: 4.2 /* ~ */, wk: 3 }, ace: { n: '', art: 'w', ig: [2.816, 1.498, 1, 0.726], ir: 2.649, ia: 4.2 /* ~ */, wk: 3 },
    sialia: { n: 'Borg-Warner 35', art: 'w', ig: [2.393, 1.45, 1], ir: 2.094, ia: 3.89 },
    compact: { n: 'softouch', art: 'a', ts: 0.75 },
    urban: { n: '', art: 'w', ig: [4.651, 2.831, 1.842, 1.386, 1, 0.772], ir: 3.393, ia: 3.65 /* ~ */, wk: 2 },
    phoenix: { n: 'GM TH400', art: 'w', ig: [2.48, 1.48, 1], ir: 2.07, ia: 3.42 }, mustang: { n: 'Ford C6', art: 'w', ig: [2.46, 1.46, 1], ir: 2.18, ia: 3.5 },
    exterm: { n: 'Ford 4R70W', art: 'w', ig: [2.84, 1.55, 1, 0.7], ir: 2.32, ia: 3.27, wk: 3 }, negot: { n: 'TorqueFlite', art: 'w', ig: [2.45, 1.45, 1], ir: 2.21, ia: 2.94 }, fairh: { n: 'Ford C4', art: 'w', ig: [2.46, 1.46, 1], ir: 2.18, ia: 3.08 },
    riverside: { n: 'TorqueFlite A413', art: 'w', ...T3, ia: 3.05, wk: 3 }, doutrive: { n: 'TorqueFlite A413', art: 'w', ...T3, ia: 3.05 },
    conquer: { n: '', art: 'w', ig: [2.804, 1.531, 1, 0.705], ir: 2.393, ia: 3.91, wk: 4 },
    sprinter: { n: 'Mercedes 722.6', art: 'w', ig: [3.595, 2.186, 1.405, 1, 0.831], ir: 3.167, ia: 3.92, wk: 3 }, ducato: { n: 'Comfort-Matic', art: 'a', ts: 0.7 }, vwt3: { n: 'VW 090', art: 'w', ig: [2.714, 1.5, 1], ir: 2.43, ia: 4.09 /* ~ */ },
    shvan: { n: 'GM 4L60', art: 'w', ig: [3.059, 1.625, 1, 0.696], ir: 2.294, ia: 3.42, wk: 3 }, ambulanz: { n: 'Ford E4OD', art: 'w', ig: [2.71, 1.54, 1, 0.71], ir: 2.18, ia: 4.1, wk: 3 },
    lct07: { n: '', art: 'a', ts: 0.9 }, abschlepp: { n: '', art: 'a', ts: 0.9 }, dafcf: { n: 'ZF AS Tronic', art: 'a', ts: 0.8, an: 3 }, scania: { n: 'Opticruise', art: 'a', ts: 0.8, an: 3 }, scania4: { n: 'Opticruise', art: 'a', ts: 1.1, an: 3 },
    md: { n: 'Allison AT545', art: 'w', ig: [3.45, 2.25, 1.41, 1], ir: 5.02, ia: 5.57 }, stadtbus: { n: 'ZF Ecomat 4 HP', art: 'w', ig: [3.43, 2.01, 1.42, 1], ir: 4.84, ia: 5.8, wk: 2 },
  };
  /** Kenndaten eines Fahrzeugs oder null, wenn es keine Automatik gab. k Motordrehzahl je km/h und Gang, kr rückwärts */
  K.automat = (V) => {
    const q = AUT[V.id]; if (!q) return null; const f = 1000 / 60 / V.u, ig = q.ig || V.ig, ia = q.ia || V.ia, ges = ig.map((i, k) => i * (q.nb && k + 1 >= q.nb ? q.ib : ia)), r = q.ir ? q.ir * (q.rb ? q.ib : ia) : ges[0] * 0.96, neu = V.y >= 1998, D = V.fuel === 'diesel', lk = V.kl === 'lkw' && V.nk < 3000;
    return { n: q.n, art: q.art, ges, k: ges.map((i) => i * f), kr: r * f, wk: q.wk || 0, neu, D, lk, an: q.an || 1, ts: q.ts || (q.art === 'd' ? 0.15 : V.y < 1985 ? 0.6 : neu ? 0.32 : 0.45), st: q.st || (D ? V.rpmP * 0.56 : clamp(V.rpmP * 0.4, 1700, 2350)), mu: q.mu || (ig.length < 4 || !ig[4] && !neu ? 2.2 : 1.9) };
  };
  class Automatik {
    constructor(V) { const d = K.automat(V); if (!d) throw new Error('keine Automatik: ' + V.id); this.V = V; this.d = d; this.k = d.k; this.kr = d.kr; this.rot = V.nk || V.rpmP * 1.1; this.J = V.J || 0.1 + V.nm * 0.0004; this.Tst = K.vollast(V, d.st); this.n = V.idle; this.eta = V.drive === 'awd' ? 0.89 : V.drive === 'rwd' ? 0.91 : 0.93; /* Pumpe und Planetensätze, frühe Getriebe verlieren mehr */ this.eta *= d.art === 'w' ? (d.k.length < 4 ? 0.87 : d.neu ? 0.92 : 0.89) : d.art === 'd' ? 0.97 : 0.98; this.wahl = 'D'; this.hand = 0; this.null_(); }
    /** Stillstand herstellen: Gang 1, nichts geschaltet */
    null_() { this.g = this.wahl === 'R' ? -1 : this.d.an; this.ph = null; this.cap = 0; this.sf = 0; this.zeit = 9; this.a = 0; this.W = 0; this.v0 = null; this.hang = 0; this.lupf = 0; this.gm = 0; this.durch = 0; this.kick = 0; this.wueNr = 0; this.fest = 0; this.jr = 0; this.Tt = 0; this.ab = false; }
    /** Wählhebel P R N D S. Liefert '' oder den Grund der Ablehnung: 'bremse' (Shift-Lock ab 1990), 'fahrt' */
    waehle(w, v = 0, brk = 1) { if (w === this.wahl) { if (this.hand) this.hand = 0; return ''; } if (w === 'P' && abs(v) > 0.8) return 'fahrt'; if (w === 'R' && v > 1 || (w === 'D' || w === 'S') && v < -1) return 'fahrt'; if (this.V.y >= 1990 && (this.wahl === 'P' || this.wahl === 'N' && abs(v) < 0.5) && brk < 0.05) return 'bremse'; const vor = 'DS'.includes(this.wahl) && 'DS'.includes(w); this.wahl = w; this.hand = 0; if (!vor) { this.ph = null; this.cap = 0; this.g = w === 'R' ? -1 : 1; if ('DS'.includes(w) && v > 2) this.g = this.passend(v); } return ''; }
    passend(v) { let g = this.k.length; while (g > 1 && v * 3.6 * this.k[g - 1] < this.runter(0.2) * 1.15) g--; return g; }
    /** von Hand (Tiptronic, Hebelstellungen 3 2 1): hält den Gang, bei alten Getrieben ist es die Obergrenze */
    stufe(s, v) { if (!'DS'.includes(this.wahl)) return 'gang'; const g0 = this.hand || this.g, g = g0 + s; if (g < 1 || g > this.k.length) return 'gang'; if (v * 3.6 * this.k[g - 1] > this.rot * 0.98) return 'drehzahl'; if (s > 0 && this.d.neu && v * 3.6 * this.k[g - 1] < this.V.idle) return 'untertourig'; this.hand = g; return ''; }
    /** Hochschaltdrehzahl: sparsam bei wenig Gas, mit Kickdown bis kurz vor die Höchstdrehzahl */
    hoch(gas) { const { D, lk, neu } = this.d, V = this.V, S = this.wahl === 'S', lo = lk ? 1250 : (D ? (V.y >= 2005 ? 1600 : 1750) : neu ? (V.boost ? 1700 : 1950) : 2150) * (S ? 1.35 : 1), hi = lk ? this.rot * 0.93 : min(this.rot * 0.97, V.boost && !D ? this.rot * 0.95 /* Lader: Nennleistung liegt bis zur Höchstdrehzahl an */ : V.rpmP * (neu ? 1.08 : 1.03)), x = this.kick ? 1 : S ? gas ** 0.65 : gas; return lo + (hi - lo) * (this.kick ? 1 : 0.06 * x + 0.72 * x ** 1.8); }
    /** Rückschaltdrehzahl */
    runter(gas, brk = 0) { const { D, lk, neu } = this.d, lo = lk ? 900 : (D ? 1080 : 1150) * (this.wahl === 'S' ? 1.35 : 1) + (neu && this.wahl !== 'N' ? brk * (lk ? 200 : 700) : 0), hi = lk ? this.rot * 0.6 : min(this.V.rpmP, this.rot) * 0.55; return max(lo, lo + (hi - lo) * gas ** 2.4); }
    /** untere Grenze eines Gangs mit Abstand zur Hochschaltkennlinie: kein Pendeln zwischen zwei Gängen */
    grenze(g, gas, brk) { return min(this.runter(gas, brk), this.hoch(gas) * 0.86 * this.k[g - 1] / this.k[g - 2]); }
    zug(n, g) { return K.vollast(this.V, n) * this.eta * this.k[g - 1] * 0.377; }
    schalte(g) { if (g === this.g) return; const k1 = this.k[g - 1]; this.ph = { t: 0, T: this.d.ts * (g < this.g ? 0.8 : 1), k0: this.kw || this.k[this.g - 1], k1, auf: g > this.g }; this.g = g; this.zeit = 0; this.fest = 0; }
    /** Schaltprogramm, ein Aufruf je Bild */
    denke(dt, v, vr, gas, o) {
      const d = this.d, N = this.k.length, ks = v * 3.6, brk = o.brk || 0; this.zeit += dt; if (this.v0 === null) this.v0 = v; this.a += ((v - this.v0) / max(dt, 1e-4) - this.a) * min(1, dt * 4); this.v0 = v; this.lupf = max(0, this.lupf - dt); this.durch = max(0, this.durch - dt);
      /* Fahrwiderstand aus Antriebskraft und Beschleunigung: erkennt Steigung und Last */ if (!this.ph && brk < 0.05 && v > 2) this.W += ((this.F || 0) - this.V.mass * 1.08 * this.a - this.W) * min(1, dt * 1.6);
      /* Fuß schnell vom Gas: neuere Getriebe halten den Gang, etwa vor Kurven */ if (this.gm - gas > 0.35 && gas < 0.1 && d.neu) this.lupf = this.wahl === 'S' ? 4 : 2; this.gm += (gas - this.gm) * min(1, dt * 3);
      const kd = gas > 0.93; if (kd && !this.kick) this.zeit = max(this.zeit, 5); this.kick = kd ? 1 : gas > 0.8 && this.kick ? 1 : 0;
      if (!'DS'.includes(this.wahl)) return; if (this.ph && !(kd && this.ph.auf && this.ph.t > this.ph.T * 0.8)) return;
      let g = this.g; const n = (q) => ks * this.k[q - 1], spin = vr > v * 1.15 + 0.8, hoch = this.hoch(gas);
      if (this.hand) { /* Hand: alte Hebelstellung begrenzt nach oben, Tiptronic hält. Schutz vor Überdrehen und Abwürgen bleibt */ if (g > this.hand) { if (n(g - 1) < this.rot * 0.97) this.schalte(g - 1); return; } if (d.neu) { if (g < this.hand) return this.schalte(this.hand); if (vr * 3.6 * this.k[g - 1] > this.rot * 0.985 && g < N && d.art === 'w') { this.hand = g + 1; return this.schalte(g + 1); } if (g > 1 && n(g) < this.V.idle * 1.05) { this.hand = g - 1; return this.schalte(g - 1); } return; } }
      const oben = this.hand && !d.neu ? this.hand : N;
      if (v < 1.2 && !spin) { const s = min(oben, gas > 0.85 && !d.lk ? 1 : d.an); if (g !== s && (g > s || v < 0.3) && this.zeit > 0.4) this.schalte(s); return; }
      /* durchdrehende Räder: erst an der Höchstdrehzahl hoch, danach nicht gleich zurück */ if (spin) { if (vr * 3.6 * this.k[g - 1] > this.rot * 0.985 && g < oben && this.zeit > 0.3) { this.durch = 2.5; this.schalte(g + 1); } return; }
      const warte = this.kick || kd ? 0.25 : d.art === 'd' ? 0.6 : 1;
      if (this.zeit > warte && g < oben && n(g) > hoch) {
        /* nicht hoch: Bremse, schnelle Kurve, Gas gelupft, Gefälle, Zugkraft im nächsten Gang zu klein */ const halt = n(g) < this.rot * 0.95 && d.neu && (brk > 0.05 || this.lupf || (o.quer || 0) > 3.4 || this.hang && gas < 0.08), n2 = n(g + 1), F2 = this.zug(n2, g + 1) * (gas > 0.8 ? 0.98 : 0.85), schwer = gas > 0.25 && this.W > F2 && n(g) < this.rot * 0.95;
        /* Gaspedal, das der nächste Gang voraussichtlich braucht */ const gv = this.kick ? gas : clamp(max(gas, 1.2 * this.W / this.zug(n2, g + 1)), 0, 1); if (!halt && !schwer && n2 > min(this.grenze(g + 1, gv, 0) * 1.05, this.rot * 0.9 * this.k[g] / this.k[g - 1])) { let q = g + 1; /* viele Gänge: überspringen, solange der Motor im Zug bleibt */ while (d.lk && q < oben && d.art === 'a' && n(q + 1) > 1020 + 230 * gas && this.W < this.zug(n(q + 1), q + 1) * 0.8) q++; return this.schalte(q); }
      }
      if (g > 1 && !this.durch) {
        const frei = (q) => n(q) < min(this.rot * 0.9, this.V.rpmP * 1.02); let q = g;
        if (this.kick && this.zeit > 0.25) { /* Kickdown: gleich in den kleinsten Gang, der noch Abstand zur Schaltdrehzahl hat */ while (q > 1 && n(q - 1) < hoch * 0.86) q--; }
        else if (this.zeit > (brk > 0.1 ? 0.35 : warte)) { while (q > (d.lk && gas > 0.03 && gas < 0.85 ? d.an : 1) && n(q) < this.grenze(q, gas, brk) && frei(q - 1)) { q--; if (!d.lk && d.art !== 'd') break; }
          /* Steigung: im jetzigen Gang reicht die Zugkraft nicht */ if (q === g && gas > 0.35 && this.zeit > 1.6 && this.W > this.zug(n(g), g) * 0.92 && this.a < 0.05 && n(g - 1) < hoch * 0.95) q--;
          /* Gefälle: Fuß vom Gas und der Wagen wird schneller */ if (q === g && d.neu && gas < 0.03 && this.a > 0.22 && v > 5 && this.zeit > 1.5 && n(g - 1) < this.rot * 0.62) { q--; this.hang = 1; } }
        if (q < g) return this.schalte(q);
      }
      if (gas > 0.12) this.hang = 0;
    }
    /** ein Bild: vr Umfangsgeschwindigkeit der Antriebsräder (vorwärts positiv), T Motormoment (Schleppmoment negativ). o: v Fahrtempo, brk Bremspedal, quer Querbeschleunigung, idle. Liefert die Antriebskraft in Fahrtrichtung des Gangs */
    takt(dt, vr, T, gas, an, o = {}) {
      const V = this.V, d = this.d, idle = o.idle || V.idle, brk = o.brk || 0, m = max(1, Math.ceil(dt / H - 1e-6)), h = dt / m; this.denke(dt, abs(o.v ?? vr), abs(vr), gas, o); /* schwere Fahrzeuge: Anfahrmoment begrenzt */ if (d.lk && abs(vr) < 3) T = min(T, V.nm * 0.5); const v = o.v ?? vr; /* Wandler: nur der Schlupfanteil der Räder wird geglättet, sonst schaukeln sich Turbine und leichte Räder auf */ if (d.art === 'w') { this.sf += (vr - v - this.sf) * min(1, dt * 9); vr = v + this.sf; } const rueck = this.wahl === 'R', los = this.wahl === 'N' || this.wahl === 'P'; let sum = 0;
      for (let i = 0; i < m; i++) {
        const p = this.ph; let kw = rueck ? this.kr : this.k[this.g - 1], Tm = an ? T : -V.nm * 0.12 - 8, x = 1; if (p && !rueck) { p.t += h; x = clamp(p.t / p.T, 0, 1); kw = d.art === 'a' ? (x < 0.35 ? p.k0 : p.k1) : p.k0 * (p.k1 / p.k0) ** (x * x * (3 - 2 * x)); if (x >= 1) this.ph = null; } this.kw = kw;
        if (an && this.n < idle * 1.25) { const L = clamp((idle - this.n) * 0.4 + (d.art === 'w' && !los ? max(0, this.Tp || 0) : 0), -20, V.nm * 0.5); /* Leerlaufregler mit Vorhalt für die eingelegte Fahrstufe */ Tm = gas < 0.05 ? L : max(Tm, L); } if (an && this.n > this.rot) this.ab = true; if (this.n < this.rot - 120) this.ab = false; if (this.ab) Tm = min(Tm, -V.nm * 0.15);
        /* Momenteneingriff der Motorsteuerung beim Hochschalten */ if (p && p.auf && d.neu && d.art !== 'a' && Tm > 0) Tm *= 1 - 0.35 * Math.sin(Math.PI * x);
        const nt = los ? null : (rueck ? -vr : vr) * 3.6 * kw; let Tt = 0, Tp = 0;
        if (nt === null) { this.cap = 0; this.fest = 0; this.n = max(0, this.n + (Tm - (d.art === 'w' ? 4 : 0)) / this.J * h / RAD); continue; }
        if (d.art === 'w') {
          /* Wandler: Pumpenmoment mit dem Quadrat der Drehzahl, Überhöhung bis zum Kupplungspunkt, im Schub kleine Rückwirkung */ const sr = this.n > 50 ? nt / this.n : 1; if (sr <= 1) { const s = max(0, sr); Tp = min(this.Tst * (this.n / d.st) ** 2 * (1 - s ** 6), this.Tst * 1.6); Tt = Tp * (1 + (d.mu - 1) * max(0, 1 - s / 0.87)); } else { Tp = -this.Tst * 0.7 * (nt / d.st) ** 2 * (1 - (1 / sr) ** 6); Tt = Tp; } this.Tp = Tp;
          const wk = d.wk && this.g >= d.wk && !rueck && !this.kick && nt > (d.D ? (d.lk ? 850 : 1150) : 1250) * (this.wueNr ? 0.92 : 1) && (d.neu || gas < 0.75) && !(p && !d.neu); this.wueNr = wk ? 1 : 0; const z = wk ? V.nm * 1.4 * (p ? 0.35 : 1) : 0; this.cap += clamp(z - this.cap, -V.nm * 14 * h, V.nm * 2.6 * h);
        } else {
          /* Kupplung: Anfahren mit Schlupf, Doppelkupplung kriecht, automatisiertes Getriebe öffnet beim Schalten */ const cmax = V.nm * 1.8; let z; if (p && d.art === 'a') { z = x < 0.3 || x < 0.6 ? 0 : cmax * (x - 0.6) / 0.4; if (an && x > 0.3) Tm = clamp((max(nt, idle) - this.n) * 0.3, -V.nm * 0.7, V.nm * 0.6); else if (Tm > 0) Tm *= max(0, 1 - x / 0.25); } else if (!an) z = 0; else if (nt < idle * 1.12) z = gas > 0.03 ? clamp(Tm + (this.n - (idle + 200 + min(1500, (this.rot - idle) * 0.28) * gas)) * 0.35, 0, cmax) : d.art === 'd' && brk < 0.05 && nt < idle ? V.nm * 0.13 : nt > idle * 0.95 ? cmax * 0.2 : 0; else z = cmax; this.cap += clamp(z - this.cap, -cmax * 14 * h, cmax * 5 * h);
        }
        const dn = this.n - nt, Tr = Tm - Tp, starr = this.cap > abs(Tr) * 1.02 && abs(dn) < (d.art === 'w' ? 25 : 45) && !(p && d.art === 'a' && x < 0.6), Tc = starr ? Tr : this.cap ? clamp(Tr + this.J * dn * RAD / h * 0.5, -this.cap, this.cap) : 0; this.fest = starr ? 1 : 0; this.n = starr ? max(0, nt) : max(0, this.n + (Tr - Tc) / this.J * h / RAD); if (!an && this.n < 30) this.n = max(0, this.n - 600 * h); this.Tt = Tt + Tc; sum += this.Tt * kw;
      }
      this.schlupf = los ? 0 : this.n - (rueck ? -vr : vr) * 3.6 * this.kw; this.jr = this.fest ? this.J * (this.kw * 0.377) ** 2 : 0; this.F = sum / m * this.eta * 0.377; return this.F;
    }
    /** Anzeige im Kombiinstrument: neuere Fahrzeuge zeigen Stufe und Gang, ältere nur die Hebelstellung */
    get anzeige() { return 'PRN'.includes(this.wahl) ? this.wahl : this.hand ? (this.d.neu ? 'M' : '') + this.hand : this.wahl + (this.d.neu ? this.g : ''); }
  }
  K.Automatik = Automatik;
})(globalThis);
