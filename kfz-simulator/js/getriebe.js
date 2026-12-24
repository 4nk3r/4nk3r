/* Schaltgetriebe mit Kupplung: Schwungmasse, Schleifpunkt, Abwürgen, Drehzahlabgleich. Ohne Oberfläche, in node prüfbar.
   g Gang (0 Leerlauf, -1 Rückwärts), n Motordrehzahl, ku Kupplungspedal (1 getreten), auto: Kupplung wird selbsttätig bedient. */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), { abs, max, min } = Math, RAD = Math.PI / 30, H = 1 / 240;
  class Schaltung {
    /** k: Motordrehzahl je km/h und Gang, wie Car.gears */
    constructor(V, k, auto = true) { this.V = V; this.k = k; this.kr = k[0] * 0.96; this.auto = auto; this.J = V.J || 0.1 + V.nm * 0.0004; this.rot = V.nk || V.rpmP * 1.1; /* neue Kupplung überträgt gut das Doppelte des Motormoments */ this.c0 = max(140, V.nm * 2.1); this.cmax = this.c0; this.greif = 0.72; this.n = V.idle; this.Ck = 2600 + 11 * V.nm; /* Wärmekapazität von Druckplatte und Schwungradfläche in J/K */ this.Eb = 1.5e7 * max(90, V.nm); /* Reibarbeit eines Belaglebens in J */ this.selbst = V.y >= 1998; this.rp = 0; this.z = { kup: 1, glas: 0, aus: 1, kT: 20 }; this.null_(); }
    /** übertragbares Moment und Schleifpunkt aus Belagdicke, Verglasung und Temperatur. Seilzug ohne Nachstellung: mit dünnem Belag greift die Kupplung immer später beim Loslassen, das Pedalspiel wird aufgezehrt */
    zustand() { const z = this.z, b = z.kup; this.cmax = this.c0 * (0.42 + 0.58 * clamp(b / 0.22, 0, 1)) * (1 - 0.4 * z.glas) * clamp(1 - (z.kT - 250) / 420, 0.42, 1); this.greif = 0.72 - (this.selbst ? 0.07 : 0.27) * (1 - b); }
    /** Reibarbeit E in J über die Zeit dt: Erwärmung, Abrieb, Verglasung. ab 300 Grad beginnt der Belag zu zerfallen */
    reiben(E, dt) { const z = this.z; z.kT += E / this.Ck - (z.kT - 45) * (0.0045 + this.n * 1.1e-6) * dt; if (z.kT < 20) z.kT = 20; const h = max(0, (z.kT - 220) / 50) ** 2.3; z.kup = max(0, z.kup - E / this.Eb * ((K.Zustand?.ZR || 20) + 40 * h)); z.glas = clamp(z.glas + (z.kT > 300 ? (z.kT - 300) * 1e-4 * dt : z.kT < 180 ? -E / 4e7 : 0), 0, 1); if (this.ku > 0.5 && this.n > 300) z.aus = max(0, z.aus - dt * 1.4e-5); }
    null_() { this.g = 0; this.ku = 0; this.cap = 0; this.ph = null; this.aus = 0; this.kratzt = 0; }
    /** Eingangsdrehzahl des Getriebes bei Tempo v (m/s, vorwärts positiv) */
    ein(v, g = this.g) { return !g ? null : g < 0 ? -v * 3.6 * this.kr : v * 3.6 * this.k[g - 1]; }
    /** Gang einlegen. Liefert '' oder den Grund, warum es nicht geht */
    schalte(g, v) {
      if (g === (this.ph ? this.ph.g : this.g)) return ''; if (g > this.k.length || g < -1) return 'gang'; if (g < 0 && v > 0.8 || g > 0 && v < -0.8) return 'richtung'; if (g && this.ein(v, g) > this.rot * 1.12) return 'drehzahl';
      if (this.auto) { this.ph = { g, t: 0, alt: this.g }; return ''; }
      if (g && this.ku < 0.62 && abs(this.n - this.ein(v, g)) > 180) { this.kratzt = 0.5; return 'kupplung'; } this.g = g; return '';
    }
    /** ein Bild: v Umfangsgeschwindigkeit der Antriebsräder, T Motormoment (Schleppmoment negativ), an Motor läuft, gas Pedal. jr: Motorträgheit als Masse am Rad. Liefert die Antriebskraft in Fahrtrichtung des Gangs */
    takt(dt, v, T, gas, an, idle = this.V.idle) {
      const m = max(1, Math.ceil(dt / H - 1e-6)), h = dt / m; let sum = 0, arbeit = 0; this.zustand(); this.fest = 0; this.rupf = 0; this.kratzt = max(0, this.kratzt - dt); this.wuerg = false; const kg = () => (!this.g ? 0 : this.g < 0 ? this.kr : this.k[this.g - 1]);
      for (let i = 0; i < m; i++) {
        let Tm = an ? T : -this.V.nm * 0.12 - 8; if (an && this.n < idle * 1.25) { const L = clamp((idle - this.n) * 0.4, -20, this.V.nm * 0.4); /* Leerlaufregler */ Tm = gas < 0.05 ? L : max(Tm, L); } if (an && this.n > this.rot) this.ab = true; if (this.n < this.rot - 150) this.ab = false; if (this.ab) Tm = min(Tm, -this.V.nm * 0.15);
        const p = this.ph; let ziel;
        if (this.auto) {
          if (p) { p.t += h; ziel = 0; if (p.t > 0.12 && this.g !== p.g) this.g = p.g; const ng = this.ein(v); if (p.t < 0.32 && ng !== null && an) Tm = clamp((max(ng, idle) - this.n) * 0.25, -this.V.nm * 0.7, this.V.nm * 0.6); if (p.t > 0.32) this.ph = null; }
          else { const ng = this.ein(v); if (ng === null || !an) ziel = 0; else if (ng < idle * 1.12) ziel = gas > 0.03 ? clamp(Tm + (this.n - (idle + 250 + Math.min(1500, (this.rot - idle) * 0.28) * gas)) * 0.35, 0, this.cmax) : ng > idle * 0.8 ? this.cmax * 0.2 : 0; else ziel = this.cmax; }
          const r = (ziel > this.cap ? this.cmax * 3.2 : this.cmax * 14) * h; this.cap += clamp(ziel - this.cap, -r, r); this.ku = 1 - clamp(this.cap / this.cmax, 0, 1);
        } else this.cap = this.cmax * clamp((this.greif - this.ku) / 0.44, 0, 1) ** 1.6;
        /* fester Motor hält über die geschlossene Kupplung die Antriebsräder auf */ if (this.blk) { const e = this.ein(v); this.n = 0; if (e !== null) { const T0 = -this.cap * clamp(e / 60, -1, 1); sum += T0; arbeit += abs(T0 * e * RAD) * h * 0.2; } continue; }
        /* Rupfen: verglaster oder verbrauchter Belag greift beim Schleifen stoßweise */ const z = this.z, ru = 0.4 * z.glas + 0.3 * clamp((0.2 - z.kup) / 0.2, 0, 1); this.rp += h * 2 * Math.PI * 11;
        const ng = this.ein(v), cap = ng === null ? 0 : this.cap * (ru && abs(this.n - ng) > 60 && abs(v) < 8 ? 1 + ru * Math.sin(this.rp) : 1), starr = cap > abs(Tm) * 1.02 && abs(this.n - ng) < 45, Tc = starr ? Tm : cap ? clamp(Tm + this.J * (this.n - ng) * RAD / h * 0.5, -cap, cap) : 0; this.schlupf = ng === null ? 0 : this.n - ng; /* starr: der Motor dreht mit den Rädern, seine Trägheit geht als jr ans Fahrwerk */ this.fest = starr ? 1 : 0; this.n = starr ? max(0, ng) : max(0, this.n + (Tm - Tc) / this.J * h / RAD); if (!an && this.n < 30) this.n = max(0, this.n - 600 * h); sum += Tc; if (!starr && cap) { const E = abs(Tc * (this.n - ng) * RAD) * h; arbeit += E; if (ru) this.rupf = max(this.rupf, ru * clamp(cap / this.cmax * 2, 0, 1)); }
        if (this.n > idle * 0.8) this.lief = true; if (an && !this.auto && this.lief && this.n < idle * 0.42) { this.wuerg = true; this.lief = an = false; }
      }
      this.reiben(arbeit, dt); this.Pk = arbeit / dt; this.jr = this.fest ? this.J * (kg() * 0.377) ** 2 : 0; this.Tc = sum / m; return this.Tc * (this.V.eta || 0.9) * kg() * 0.377;
    }
    /** Schaltempfehlung: 1 hoch, -1 herunter */
    rat(v, gas) { if (this.g < 1 || this.ph) return 0; const d = this.V.fuel === 'diesel', lk = this.V.kl === 'lkw' && this.rot < 3000, hoch = lk ? 1450 + gas * gas * (this.rot - 1700) : (d ? 2000 : 2300) + gas * gas * (this.rot - 2900); if (this.n > hoch && this.g < this.k.length && this.ein(v, this.g + 1) > this.V.idle * 1.35) return 1; return this.g > 1 && this.n < (lk ? 950 : d ? 1050 : 1200) + gas * (lk ? 200 : 500) && this.ein(v, this.g - 1) < this.rot * 0.75 ? -1 : 0; }
  }
  K.Schaltung = Schaltung;
})(globalThis);
