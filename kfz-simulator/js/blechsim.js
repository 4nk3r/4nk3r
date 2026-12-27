/* Ein Bauteil auf der Werkbank: Höhenfeld des Blechs mit allen Schichten. Hier steht nur das Rechnen, die Oberfläche ist karosserie.js.
   Einheiten: Ort in mm auf dem Bauteil (x nach rechts, y nach unten), z und Spachtel in mm (positiv = nach außen), Lackschichten in µm.
   Vorbilder: Schichtdicken nach DeKoLaKa-Merkblatt 2025 (Serie 80 bis 130 µm), Körnungen und Spachteldicke nach Prozessblättern der Hersteller. Geschwindigkeiten sind auf Spielzeit gerafft. */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), F32 = (n) => new Float32Array(n);
  /* Schleifen: Abtrag mm/s im Spachtel, Riefentiefe 0..1 */
  const KORN = { 80: [2.4, 1], 150: [1.2, 0.6], 240: [0.55, 0.36], 400: [0.17, 0.17], 500: [0.12, 0.12], 800: [0.06, 0.07], 2000: [0.016, 0.02] };
  class Tafel {
    /** o: w, h in mm; steht senkrecht; art blech oder plast; zu von innen unzugänglich; alt Altlack in µm; dichte Zelle in mm; r Zufall */
    constructor(o) {
      Object.assign(this, { art: 'blech', steht: true, zu: false, alt: 115, dichte: 10, r: Math.random, ...o }); this.nx = Math.max(24, Math.round(this.w / this.dichte)); this.ny = Math.max(16, Math.round(this.h / this.dichte)); this.dx = this.w / this.nx; const n = (this.n = this.nx * this.ny);
      /* z Blech, sp Spachtel fest, sn Spachtel frisch, ol Altlack, fu Füller, bl Basislack, kl Klarlack, na nasser Film, rau Riefen, pe Verlauf (Orangenhaut), st Staub, lf Läufer, ma Matt- und Haftschaden, pu Kontrollpulver, hi Hitze beim Polieren, dr Trockennebel */
      for (const k of ['z', 'sp', 'sn', 'ol', 'fu', 'bl', 'kl', 'na', 'rau', 'pe', 'st', 'lf', 'ma', 'pu', 'hi', 'dr', 'T']) this[k] = F32(n); this.ol.fill(this.alt); this.fett = 1; this.dehn = 0; this.topf = 0; this.haerter = 2.5; this.poren = 0; this.weich = 0; this.sek = 0; this.haft = 0; this.haftN = 0; this.gemischt = false; this.nassArt = null; this.min = 0; this.schlaege = 0; this.aus = null; this.n1 = n; if (o.loch) this.ausschneiden(...o.loch);
    }
    /** Radausschnitt: Kreis in mm, dort ist kein Blech. Diese Zellen werden weder bearbeitet noch gewertet */
    ausschneiden(x, y, R) { this.loch = [x, y, R]; const a = (this.aus = new Uint8Array(this.n)); this.n1 = 0; for (let k = 0; k < this.n; k++) { const d = Math.hypot((k % this.nx + 0.5) * this.dx - x, (Math.floor(k / this.nx) + 0.5) * this.dx - y); if (d < R) a[k] = 1; else this.n1++; } if (this.n1 < this.n * 0.25) { this.aus = null; this.loch = null; this.n1 = this.n; } }
    i(x, y) { return clamp(Math.floor(y / this.dx), 0, this.ny - 1) * this.nx + clamp(Math.floor(x / this.dx), 0, this.nx - 1); }
    /** Schaden eintragen: f(u, v) Tiefe in mm (u 0..1 rechts, v 0..1 unten). Rund um die Delle staut sich das Blech zum Wulst */
    delle(f) { const { nx, ny, z, ol, rau } = this, a = F32(this.n); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) a[j * nx + i] = f((i + 0.5) / nx, (j + 0.5) / ny); const b = this.weichz(a, Math.round(95 / this.dx)); let top = 0; for (const v of a) top = Math.max(top, v); for (let k = 0; k < this.n; k++) { if (this.aus?.[k]) continue; z[k] += -a[k] + Math.min(0.13 * top + 0.4, 1.5 * Math.max(0, b[k] - a[k] * 1.6)); if (a[k] > 6 && this.r() < clamp((a[k] - 5) / 60, 0, 0.42)) { ol[k] = 0; rau[k] = 0.8; } } this.lackriss(); }
    lackriss() { const { nx, ny, ol } = this, c = ol.slice(); for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i, m = (c[k - 1] + c[k + 1] + c[k - nx] + c[k + nx]) / 4; ol[k] = m < this.alt * 0.45 ? 0 : m > this.alt * 0.7 ? this.alt : c[k]; } }
    /** gleitendes Mittel, Radius in Zellen */
    weichz(a, r) { const { nx, ny } = this, h = F32(this.n), o = F32(this.n), n = 2 * r + 1; for (let j = 0; j < ny; j++) { let s = 0; for (let i = -r; i <= r; i++) s += a[j * nx + clamp(i, 0, nx - 1)]; for (let i = 0; i < nx; i++) { h[j * nx + i] = s / n; s += a[j * nx + Math.min(nx - 1, i + r + 1)] - a[j * nx + Math.max(0, i - r)]; } } for (let i = 0; i < nx; i++) { let s = 0; for (let j = -r; j <= r; j++) s += h[clamp(j, 0, ny - 1) * nx + i]; for (let j = 0; j < ny; j++) { o[j * nx + i] = s / n; s += h[Math.min(ny - 1, j + r + 1) * nx + i] - h[Math.max(0, j - r) * nx + i]; } } return o; }
    /** alle Zellen im Umkreis R mm: f(k, g 0..1, d mm) */
    um(x, y, R, f) { const { nx, ny, dx } = this, i0 = Math.max(0, Math.floor((x - R) / dx)), i1 = Math.min(nx - 1, Math.floor((x + R) / dx)), j0 = Math.max(0, Math.floor((y - R) / dx)), j1 = Math.min(ny - 1, Math.floor((y + R) / dx)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot((i + 0.5) * dx - x, (j + 0.5) * dx - y); if (d <= R && !this.aus?.[j * nx + i]) f(j * nx + i, 1 - (d / R) ** 2, d); } }
    hoehe(k) { return this.z[k] + this.sp[k] + this.sn[k] + (this.ol[k] + this.fu[k] + this.bl[k] + this.kl[k] + this.lf[k] - this.alt) / 1000; }
    /** Spannung im Rand: 0 frei, 1 der Wulst hält die Delle fest */
    spannung(x, y) { let m = 0, c = 0, n = 0; this.um(x, y, 270, (k, g, d) => { /* nur der Rand hält, nicht die gerade gehobene Stelle */ if (d > 75) m = Math.max(m, this.z[k]); if (d < 35) { c += this.z[k]; n++; } }); return c / (n || 1) > -1.2 ? 0 : clamp((m - 1) / 2.8, 0, 1); }

    /** Biegesteifigkeit: kurze Knicke gleicht das Blech unter dem Werkzeug von selbst aus */
    steif(x, y, R, f) { const { nx, ny, z, T } = this; this.um(x, y, R + 2 * this.dx, (k) => { T[k] = z[k]; }); this.um(x, y, R, (k, g) => { const i = k % nx, j = (k / nx) | 0; if (i < 1 || j < 1 || i > nx - 2 || j > ny - 2) return; z[k] += ((T[k - 1] + T[k + 1] + T[k - nx] + T[k + nx]) / 4 - T[k]) * f * Math.min(1, 2 * g); }); }

    /* ---------- Ausbeulen ---------- */
    /** Hammerschlag mit Gegenhalter. dolly 'neben': Hammer auf den Wulst, Handfaust drückt daneben die Delle. 'auf': Hammer genau auf die Handfaust, glättet, dehnt aber das Blech */
    hammer(x, y, p, dolly = 'neben') {
      if (this.art !== 'blech') return 'plast'; if (this.zu) dolly = 'ohne'; const { z } = this; /* Hohlraum: kein Gegenhalter möglich, der Wulst lässt sich nur von außen niederklopfen */ let c = 0, n = 0; this.um(x, y, 28, (k, g) => { c += z[k] * g; n += g; }); c /= n || 1; this.schlaege++; this.fett = 1;
      if (dolly === 'auf') { let m = 0, w = 0; this.um(x, y, 60, (k) => { m += z[k]; w++; }); m /= w; this.um(x, y, 42, (k, g) => { z[k] += (m - z[k]) * Math.min(1, 0.75 * p) * g + 0.05 * p * p * g; }); this.dehn += p > 0.7 ? (p - 0.7) * 0.02 : 0.0008; return 'ok'; }
      if (c > 0.12) { this.um(x, y, 46, (k, g) => { if (z[k] > 0) z[k] -= Math.min(z[k] * 1.1, 3.4 * p * g); else z[k] -= 0.35 * p * p * g; }); this.um(x, y, 120, (k, g, d) => { if (dolly !== 'ohne' && z[k] < -0.2 && d > 25) z[k] += Math.min(-z[k], 0.9 * p * g); }); this.steif(x, y, 90, 0.5); return 'ok'; }
      /* Schlag in die Tiefe statt auf den Wulst */ this.um(x, y, 36, (k, g) => { z[k] -= 1.5 * p * g; }); this.dehn += 0.004 * p; return 'tief';
    }
    /** Ausbeulhebel oder Haken von innen, solange gedrückt wird */
    hebel(x, y, p, dt) { if (this.zu) return 'zu'; return this.heben(x, y, p, dt, 50, 88); }
    /** Zughammer mit angeschweißter Scheibe: braucht blankes Blech */
    zug(x, y, p, dt) { if (this.art !== 'blech') return 'plast'; const k = this.i(x, y); if (this.ol[k] + this.fu[k] > 12 || this.sp[k] > 0.05) return 'lack'; this.um(x, y, 14, (q) => { this.rau[q] = 1; }); return this.heben(x, y, p, dt, 64, 115); }
    heben(x, y, p, dt, R, v) { const s = this.spannung(x, y), z = this.z, kraft = v * p * dt * (1 - 0.86 * s) * (this.art === 'plast' ? 1.4 : 1); let c = 0, n = 0; this.um(x, y, R * 0.4, (k) => { c += z[k]; n++; }); c /= n || 1; const f = c < 0 ? 1 : p > 0.35 ? 0.7 : 0.15; this.um(x, y, R, (k, g) => { z[k] += kraft * g * (0.45 + 0.55 * g) * f; }); this.steif(x, y, R * 1.7, 1 - Math.exp(-dt * 9)); if (c > 0.6 && p > 0.35) { this.dehn += 0.02 * dt * p; this.fett = 1; return 'beule'; } if (s > 0.5) { /* gegen die Spannung gezogen: Wulst wächst */ this.um(x, y, 160, (k, g, d) => { if (z[k] > 0.4 && d > 60) z[k] += 0.6 * kraft * 0.12; }); this.dehn += 0.008 * dt * p; this.fett = 1; return 'spannung'; } this.fett = 1; return 'ok'; }

    /* ---------- Schleifen ---------- */
    /** korn 80 bis 2000, block: langer Schleifklotz statt weichem Teller. Der Klotz liegt auf den hohen Stellen auf und trägt nur dort ab */
    schleif(x, y, p, dt, korn = 80, block = true) {
      if (this.nassArt) return 'nass'; const [v, ra] = KORN[korn], R = block ? 112 : 62, T = this.T; let m = 0, n = 0, hi = -1e9; this.um(x, y, R, (k) => { T[k] = this.hoehe(k); m += T[k]; n++; hi = Math.max(hi, T[k]); }); m /= n || 1; const auf = block ? m + (hi - m) * 0.42 : m; let weg = 0, zu = this.weich > 0 && this.r() < 0.3;
      this.um(x, y, R, (k, g) => { const c = korn >= 800 ? 1 : block ? clamp((T[k] - auf) / 0.08 + 0.25, 0, 1.7) : clamp(1 + (T[k] - m) / 0.6, 0.5, 1.6); if (c <= 0) return; let a = v * p * dt * c * Math.min(1, 0.4 + g) * (zu ? 0.4 : 1); const a0 = a; for (const [s, f, h] of [['lf', 1000, 0.5], ['kl', 1000, 0.42], ['bl', 1000, 0.5], ['fu', 1000, 0.6], ['sn', 1, 1], ['sp', 1, 1], ['ol', 1000, 0.42]]) { if (a <= 0) break; const q = this[s][k] / f; if (q <= 0) continue; const w = Math.min(q, a * h); this[s][k] -= w * f; if (this[s][k] < 1e-4) this[s][k] = 0; a -= w / h; } if (a > 0) this.z[k] -= Math.min(a, a0) * 0.012; weg += a0;
        const e = 1 - Math.exp(-a0 / (0.01 + 0.09 * this.rau[k] * ra)); this.rau[k] += (ra - this.rau[k]) * (ra > this.rau[k] ? Math.min(1, c * p * dt * 14) : e); this.pu[k] *= Math.exp(-a0 / 0.012); this.pe[k] *= Math.exp(-a0 / 0.0025); this.st[k] *= Math.exp(-a0 / 0.0012); this.dr[k] = 0; }); this.fett = 1; return 'ok';
    }
    pulver() { this.pu.fill(1); }

    /* ---------- Spachtel ---------- */
    /** Spachtelmasse anrühren; Härteranteil in Prozent, richtig sind 2 bis 3 */
    anruehren(h) { this.haerter = h; this.topf = h < 1.2 ? 900 : 300 * Math.pow(2.5 / h, 1.1); this.gemischt = true; this.poren += Math.max(0, h - 3.2) * 0.12; }
    /** Ziehspachtel: füllt bis knapp über die umliegende Höhe */
    spachtel(x, y, p, dt) {
      if (!this.gemischt) return 'leer'; if (this.nassArt) return 'nass'; this.topf -= dt * 9; const alt = this.topf < 0, R = 86, T = this.T; let L = []; this.um(x, y, R * 1.7, (k) => { T[k] = this.hoehe(k); L.push(T[k] - this.sn[k]); }); L.sort((a, b) => a - b); const ziel = L[Math.floor(L.length * 0.8)] + 0.3 - 0.22 * p; let dick = 0;
      this.um(x, y, R, (k, g) => { const s = this.sn[k], a = clamp(ziel - T[k], -0.6, 6 * dt * (0.5 + p)) * Math.min(1, g * 2.2); if (a > 0) { if (s + this.sp[k] < 0.02) { this.haftN++; if (this.ol[k] > 25 && this.rau[k] < 0.25 || this.fett > 1.5) this.haft++; } this.sn[k] += a * (alt ? 0.5 : 1); this.rau[k] = Math.max(this.rau[k], alt ? 1 : 0.45); if (alt && this.r() < 0.12) this.sn[k] += 0.5 * this.r(); } else if (s > 0) this.sn[k] = Math.max(0, s + a); dick = Math.max(dick, this.sn[k]); }); return alt ? 'alt' : dick > 3 ? 'dick' : 'ok';
    }
    /** Aushärten: 20 Minuten bei 20 °C, mit Infrarotstrahler 5 */
    haerten(ir) { const { sn, sp } = this, duenn = this.haerter < 1.4 && sn.some((v) => v > 0); for (let k = 0; k < this.n; k++) { if (sn[k] > 3) this.poren += 0.0004 * (sn[k] - 3); sp[k] += sn[k] * 0.985; sn[k] = 0; } if (duenn) { this.weich = Math.max(this.weich, 1.4 - this.haerter); this.haftN = Math.max(1, this.haftN); this.haft += this.haftN * 0.8 * this.weich; } this.gemischt = false; this.topf = 0; this.min += ir ? 6 : 22; }

    /* ---------- Spritzen ---------- */
    entfetten() { this.fett = 0; this.min += 4; }
    /** art grund, basis, klar; abst Abstand in cm; pist: Pistole statt Dose; staub Umgebung 0..1 */
    spruehe(x, y, dt, art, abst = 15, pist = true, staub = 0.6) {
      if (this.sn.some((v) => v > 0)) return 'weich'; if (this.nassArt && this.nassArt !== art) { if (this.nassSumme() > 5) for (let k = 0; k < this.n; k++) if (this.na[k] > 4 && this.r() < 0.45) this.ma[k] = 0.6; this.trockneArt(); } this.nassArt = art; this.staubU = staub;
      const opt = pist ? 16 : 25, S = (pist ? 7 : 3.9) * abst, eff = Math.exp(-Math.max(0, abst - opt) / 22), q = { grund: 580, basis: 262, klar: 498 }[art] * (pist ? 1 : 0.62) * eff * (pist ? 86 / S : 80 / S) ** 1.3, tr = clamp((abst - opt - 4) / 14, 0, 1), feld = { grund: 'fu', basis: 'bl', klar: 'kl' }[art], fest = { grund: 0.5, basis: 0.3, klar: 0.5 }[art], grenz = { grund: 125, basis: 50, klar: 92 }[art] * (this.steht ? 1 : 1.5); let lauf = 0; this.grenz = grenz;
      this.um(x, y, S * 1.5, (k, g, d) => { const a = q * Math.exp(-(d * d) / (0.42 * S * S)) * dt; if (a < 0.02) return; if (this[feld][k] < 1 && a > 0.05) { this.haftN++; const u = this.rau[k]; if (art === 'grund' && this.ol[k] > 25 && this.sp[k] < 0.02 && u < 0.12 || art !== 'grund' && this.fu[k] < 2 && this.ol[k] < 8 && !this.ktl) this.haft++; if (this.fett > 0 && this.r() < 0.05 * this.fett) this.ma[k] = Math.max(this.ma[k], 0.6); } this[feld][k] += a * fest; this.na[k] += a; this.dr[k] += a * tr; if (this.na[k] > grenz) { const ue = (this.na[k] - grenz) * 0.5; this.na[k] -= ue; lauf = Math.max(lauf, ue); if (this.steht) { this.lf[k] += ue * 0.35; this[feld][k] = Math.max(0, this[feld][k] - ue * 0.1); } else this.pe[k] = Math.min(1, this.pe[k] + ue * 0.004); } }); return lauf > 0.4 ? 'lauf' : 'ok';
    }
    nassSumme() { return this.mittel('na'); }
    /** läuft in Echtzeit: nasser Film verläuft, Läufer sacken nach unten, der Film trocknet an */
    takt(dt) { if (!this.nassArt) return; const { nx, ny, lf, na } = this; this.sek += dt * 12; if (this.steht && dt > 0) { const f = clamp(dt * 3.2, 0, 0.5); for (let j = ny - 2; j >= 0; j--) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (lf[k] > 3 && na[k] > 12) { const a = (lf[k] - 3) * f * (i % 5 === (j >> 4) % 5 ? 1 : 0.35); lf[k] -= a; lf[k + nx] += a; na[k + nx] += a * 0.4; } } } const e = Math.exp(-dt / 55); for (let k = 0; k < this.n; k++) na[k] *= e; }
    /** Ablüften in Minuten: danach ist die nächste Lage möglich */
    ablueften(m) { const e = Math.exp(-m / 2.6); for (let k = 0; k < this.n; k++) this.na[k] *= e; this.min += m; }
    trockneArt() { const f = { grund: 'fu', basis: 'bl', klar: 'kl' }[this.nassArt], a = this[f], s = this.staubU ?? 0.6; for (let k = 0; k < this.n; k++) { if (a[k] > 0.5) { const dr = clamp(this.dr[k] / (a[k] * 1.6 + 4), 0, 1); if (this.nassArt === 'klar') { this.pe[k] = clamp(0.1 + 0.9 * dr + clamp((34 - a[k]) / 34, 0, 1) * 0.55 + (this.dose ? 0.12 : 0), 0, 1); this.rau[k] = Math.min(this.rau[k], 0.02) + 0.5 * dr; if (this.r() < 0.012 * s) this.st[k] = 0.5 + 0.5 * this.r(); } else { this.rau[k] = this.rau[k] * Math.exp(-a[k] / (this.nassArt === 'grund' ? 38 : 45)) + 0.1 + 0.4 * dr; if (this.nassArt === 'grund') this.pe[k] = 0.15; } } this.dr[k] = 0; } this.na.fill(0); this.nassArt = null; }
    /** Trocknen: Kabine 60 °C 30 min, Infrarot 15 min, sonst über Nacht */
    trocknen(wie = 'luft') { this.trockneArt(); this.min += { kabine: 45, ir: 25, luft: 0 }[wie]; if (this.weich > 0) for (let k = 0; k < this.n; k++) if (this.sp[k] > 0.1) this.z[k] -= Math.min(0.9, this.sp[k] * 0.6) * this.weich * this.r(); this.weich = 0; }

    /* ---------- Finish ---------- */
    polier(x, y, p, dt) { if (this.nassArt) return 'nass'; let heiss = 0; this.um(x, y, 80, (k, g) => { this.hi[k] += p * dt * g; const w = Math.exp(-p * dt * g * 3); this.pe[k] *= Math.exp(-p * dt * g * 0.9); this.rau[k] *= w; this.st[k] *= Math.exp(-p * dt * g * 1.1); this.lf[k] *= Math.exp(-p * dt * g * 0.05); this.kl[k] = Math.max(0, this.kl[k] - p * dt * g * 0.9); if (this.hi[k] > 2.6) { this.kl[k] = Math.max(0, this.kl[k] - 14 * p * dt); this.ma[k] = Math.min(1, this.ma[k] + 0.9 * dt); heiss = 1; } }); return heiss ? 'heiss' : 'ok'; }
    kuehlen(dt) { const e = Math.exp(-dt / 1.7); for (let k = 0; k < this.n; k++) this.hi[k] *= e; }

    /* ---------- Messen und Bewerten ---------- */
    schicht(x, y) { const k = this.i(x, y); return this.ol[k] + this.fu[k] + this.bl[k] + this.kl[k] + this.lf[k] + 1000 * (this.sp[k] + this.sn[k]); }
    /** größte Abweichung des Blechs in mm: [tief, hoch] ohne Einzelspitzen */
    blech() { const a = this.weichz(this.z, 1); let t = 0, h = 0; for (let k = 0; k < this.n; k++) { if (this.aus?.[k]) continue; t = Math.min(t, a[k]); h = Math.max(h, a[k]); } return [-t, h]; }
    /** Abweichung der Oberfläche mit allen Schichten in mm: [tief, hoch] */
    ober() { const { T } = this; for (let k = 0; k < this.n; k++) T[k] = this.hoehe(k); const a = this.weichz(T, 1); let t = 0, h = 0; for (let k = 0; k < this.n; k++) { if (this.aus?.[k]) continue; t = Math.min(t, a[k]); h = Math.max(h, a[k]); } return [-t, h]; }
    /** Welligkeit der fertigen Fläche in mm: Abweichung vom Sollverlauf, kurze Wellen zählen stärker, weil man sie im Spiegelbild sieht */
    welle() { const T = this.T; for (let k = 0; k < this.n; k++) T[k] = this.z[k] + this.sp[k] + this.sn[k] + (this.ol[k] + this.fu[k]) / 1000; const a = this.weichz(T, Math.max(1, Math.round(16 / this.dx))), b = this.weichz(a, Math.round(75 / this.dx)); let s = 0, l = 0, m = 0; const N = this.n1, X = this.aus; for (let k = 0; k < this.n; k++) if (!X?.[k]) m += b[k]; m /= N; for (let k = 0; k < this.n; k++) { if (X?.[k]) continue; s += (a[k] - b[k]) ** 2; l += (b[k] - m) ** 2; } return Math.sqrt(s / N) * 3.2 + Math.sqrt(l / N) * 0.9; }
    /** Fleck, in dem Lack fehlt oder angeschliffen ist: Mitte in mm, Radius in mm, Dichte darin und Anteil am Bauteil */
    fleck() { const L = []; let x = 0, y = 0; for (let k = 0; k < this.n; k++) if (!this.aus?.[k] && (this.ol[k] < 60 && this.kl[k] < 10 || this.rau[k] > 0.25)) { const a = (k % this.nx + 0.5) * this.dx, b = (Math.floor(k / this.nx) + 0.5) * this.dx; L.push([a, b]); x += a; y += b; } if (!L.length) return null; x /= L.length; y /= L.length; const d = L.map((q) => Math.hypot(q[0] - x, q[1] - y)).sort((a, b) => a - b), r = d[Math.floor((d.length - 1) * 0.92)] + 45; let n = 0, m = 0; for (let k = 0; k < this.n; k++) { if (this.aus?.[k]) continue; if (Math.hypot((k % this.nx + 0.5) * this.dx - x, (Math.floor(k / this.nx) + 0.5) * this.dx - y) <= r) { n++; } } m = L.length; return { x, y, r, d: Math.min(1, m / (n || 1)), a: m / this.n1 }; }
    anteil(f) { let n = 0; for (let k = 0; k < this.n; k++) if (!this.aus?.[k] && f(k)) n++; return n / this.n1; }
    mittel(k) { let s = 0; const a = this[k]; for (let i = 0; i < this.n; i++) if (!this.aus?.[i]) s += a[i]; return s / this.n1; }
    /** Zeugnis von 0 bis 100 mit Einzelpunkten [Name, Punkte, von, Messwert] */
    zeugnis(ziel = {}) {
      const w = this.welle(), deck = this.anteil((k) => this.bl[k] >= 11), bm = this.mittel('bl'); let bs = 0; for (let k = 0; k < this.n; k++) if (!this.aus?.[k]) bs += (this.bl[k] - bm) ** 2; bs = Math.sqrt(bs / this.n1) / (bm || 1); const kd = this.anteil((k) => this.kl[k] >= 30 && this.kl[k] <= 125), lf = this.anteil((k) => this.lf[k] > 6), pe = this.mittel('pe') + this.mittel('rau') * 1.2, st = this.anteil((k) => this.st[k] > 0.25), ma = this.anteil((k) => this.ma[k] > 0.3 || this.kl[k] < 5), spm = this.weichz(this.sp, 1).reduce((a, b) => Math.max(a, b), 0), ha = this.haft / (this.haftN || 1), g = (x, gut, schlecht) => clamp((schlecht - x) / (schlecht - gut), 0, 1);
      const P = [['form', 28 * g(w, 0.1, 1.05), 28, w], ['spachtel', 10 * g(spm, 2.2, 5) * g(this.poren, 0.1, 0.8), 10, spm], ['deckung', 14 * g(1 - deck, 0.01, 0.22) * (ziel.m ? 0.5 + 0.5 * g(bs, 0.3, 0.75) : 1), 14, deck], ['klar', 12 * g(1 - kd, 0.12, 0.6), 12, this.mittel('kl')], ['verlauf', 14 * g(pe, 0.025, 0.45), 14, pe], ['laeufer', 8 * g(lf, 0.002, 0.05), 8, lf], ['staub', 6 * g(st, 0.0008, 0.009), 6, st], ['haftung', 8 * g(ha + ma * 2 + (this.fett > 0 && !this.kl.some((v) => v > 1) ? 0.2 : 0), 0.04, 0.45), 8, ha + ma]]; /* eine wellige Fläche rettet auch guter Lack nicht */ const q = Math.round(P.reduce((a, x) => a + x[1], 0) * (0.72 + 0.28 * Math.min(1, P[0][1] / 14))); return { q, P, w, pe, lf, st, deck, spm };
    }
    /** Zustand sichern und laden, Felder gerundet */
    sichern() { const o = { w: this.w, h: this.h, art: this.art, steht: this.steht, zu: this.zu, alt: this.alt, dichte: this.dichte, loch: this.loch, ktl: this.ktl, dose: this.dose, fett: this.fett, dehn: this.dehn, poren: this.poren, haft: this.haft, haftN: this.haftN, min: this.min, schlaege: this.schlaege, weich: this.weich, nassArt: this.nassArt, staubU: this.staubU, haerter: this.haerter, F: {} }; for (const k of ['z', 'sp', 'sn', 'na', 'dr', 'ol', 'fu', 'bl', 'kl', 'rau', 'pe', 'st', 'lf', 'ma']) { let m = 0; for (const v of this[k]) m = Math.max(m, Math.abs(v)); if (!m) continue; const a = new Int16Array(this.n); for (let i = 0; i < this.n; i++) a[i] = Math.round(this[k][i] / m * 32767); const u = new Uint8Array(a.buffer); let s = ''; for (let i = 0; i < u.length; i += 4096) s += String.fromCharCode(...u.subarray(i, i + 4096)); o.F[k] = [m, btoa(s)]; } return o; }
    static laden(o) { const t = new Tafel(o); t.ol.fill(0); for (const k of ['fett', 'dehn', 'poren', 'haft', 'haftN', 'min', 'schlaege', 'weich']) t[k] = o[k] || 0; t.nassArt = o.nassArt || null; if (o.staubU !== undefined) t.staubU = o.staubU; t.haerter = o.haerter ?? 2.5; /* angerührte Masse überlebt keine Pause */ t.gemischt = false; for (const [k, [m, s]] of Object.entries(o.F)) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); const a = new Int16Array(u.buffer); if (a.length === t.n) for (let i = 0; i < t.n; i++) t[k][i] = a[i] / 32767 * m; } return t; }
  }
  K.Tafel = Tafel; K.KORN = KORN;
})(globalThis);
