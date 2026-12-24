/* Fahrwerk: Querdynamik mit vier Rädern, Schlupf, Radlastverlagerung, ABS, ASR und ESP. Ohne Grafik, in node prüfbar.
   Fahrzeugfest: v längs, u quer (rechts positiv), w Gierrate (rechts herum positiv), d Lenkwinkel am Rad (rechts positiv).
   Räder: vorn links, vorn rechts, hinten links, hinten rechts. Kräfte in N. Der Motor kommt aus car.js (road.drv), die Bremskräfte aus Car.brakes. */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), g = 9.81, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), { abs, sin, cos, atan, atan2, tan, sqrt, hypot, sign } = Math;
  const SUB = 1 / 240, DMAX = 0.58, C = 1.4, BP = tan(Math.PI / 2 / C); /* Magic Formula, Maximum beim Schräglaufwinkel ap */
  /* ABS nach Bauart. hz Regelspiele je Sekunde, hub Druckabbau je Spiel, vmin Abschaltung in m/s. Näherungen: frühe Anlagen mit wenigen Ventilstufen regeln grob, elektronisch geregelte mit Raddrehzahl ab Stillstand fein */
  const ABS = { passive: { hz: 5, hub: 0.34, vmin: 2.2 }, active: { hz: 11, hub: 0.14, vmin: 1.1 } };
  class Fahrwerk {
    /** V Fahrzeugdaten, q Maße: wb Radstand, tr halbe Spurweite, H Höhe */
    constructor(V, q) {
      const neu = V.y >= 2000, f = V.wf || { fwd: 0.61, rwd: 0.52, awd: 0.57 }[V.drive] || 0.55; this.V = V; this.L = q.wb; this.m = (V.mass || 1300) + 15; /* Leergewicht nach EG enthält den Fahrer */ this.f = f; this.a = q.wb * (1 - f); this.b = q.wb * f; this.t = q.tr; this.hs = 0.36 * (q.H || 1.45); this.e = this.a > 0 ? q.wb / 2 - this.a : 0; /* Schwerpunkt vor der Mitte */
      this.I = this.m * (this.a * this.b * 1.08); this.mu0 = V.mu0 || (neu ? 1.05 : 0.95); /* Luft: halbe Dichte mal Widerstandsfläche */ this.kL = 0.6 * (V.cwa || 0.65); this.ap = neu ? [0.125, 0.105] : [0.15, 0.125]; this.wank = neu ? 0.0052 : 0.0078; this.nick = neu ? 0.0042 : 0.0058; this.wv = 0.6; this.esp = neu && V.abs === 'active' && !V.esp0; this.ruhe();
    }
    ruhe() { this.v = this.u = this.w = this.s = this.d = this.ax = this.ay = 0; this.lock = [0, 0, 0, 0]; this.ph = [0, 0.3, 0.6, 0.6]; this.al = [0, 0, 0, 0]; this.fz = [0, 0, 0, 0]; this.ro = this.rv = this.ni = this.nv = this.he = this.hv = 0; this.spin = this.regel = this.stab = 0; this.weg = 0; }
    /** größter Lenkwinkel, den ein geübter Fahrer bei dieser Geschwindigkeit einschlägt: knapp unter der Haftgrenze */
    dmax(mu = 1) { const v = abs(this.v); if (this.frei) return DMAX * clamp(1.15 - v / 60, 0.45, 1); /* ohne Lenkhilfe: nur die Lenkübersetzung */ return clamp(this.L * 0.92 * this.mu0 * mu * g / Math.max(v * v, 1) + 0.03 + 0.022 / (1 + v * v / 160), 0.034, DMAX); }
    /** Lenkeingabe -1 bis 1. digital: Taste, sonst Schieber. winkel: fester Lenkwinkel in rad */
    lenke(dt, ein, digital, mu, winkel) {
      const v_ = abs(this.v), z = clamp(ein || 0, -1, 1), zur = abs(z) < abs(this.s) || z * this.s < 0, r = digital ? (zur ? 7 : 4.6) : 12; this.s += clamp(z - this.s, -r * dt, r * dt); const q = abs(this.s), ziel = winkel ?? sign(this.s) * (0.7 * q + 0.3 * q * q) * this.dmax(mu); const rr = (3 - Math.min(1.2, v_ / 25)) * dt; this.d += clamp(ziel - this.d, -rr, rr);
    }
    /** o: drv Antriebskraft gesamt (negativ: Motorbremse), dir 1 oder -1, fv Anteil Vorderachse, brk [4] Bremskraft, fuss Pedal getreten, mu [4], roll [4] zusätzlicher Rollwiderstand je Radlast, absOk; P Lage {x, z, h} */
    step(dt, o, P) { const n = Math.max(1, Math.ceil(dt / SUB - 1e-6)), h = dt / n; this.regel = this.stab = this.spin = 0; for (let i = 0; i < n; i++) this.sub(h, o, P); this.fed(dt, o); }
    sub(h, o, P) {
      const { m, L, a, b, t, hs } = this, W = m * g, dir = o.dir || 1, cd = cos(this.d), sd = sin(this.d), hoch = clamp(this.ax, -11, 9) * m * hs / L, quer = clamp(this.ay, -11, 11) * m * hs / (2 * t);
      const F = this.fz; F[0] = W * b / L / 2 - hoch / 2 + quer * this.wv; F[1] = W * b / L / 2 - hoch / 2 - quer * this.wv; F[2] = W * a / L / 2 + hoch / 2 + quer * (1 - this.wv); F[3] = W * a / L / 2 + hoch / 2 - quer * (1 - this.wv);
      const geber = o.absOk !== false, asr = this.esp && geber, R = ABS[this.V.abs], abv = !!R && geber && abs(this.v) > R.vmin; let Fl = 0, Fq = 0, Mz = 0, brems = 0, lim = [0, 0], G_ = [0, 0, 0, 0];
      for (let i = 0; i < 4; i++) { if (F[i] < 0) F[i] = 0; const F0 = W * (i < 2 ? b : a) / L / 2; G_[i] = this.mu0 * (o.mu ? o.mu[i] : 1) * F[i] * clamp(1.05 - 0.12 * (F[i] / F0 - 0.6), 0.8, 1.06); }
      lim[0] = Math.min(G_[0], G_[1]); lim[1] = Math.min(G_[2], G_[3]); const zug = Math.max(0, o.drv || 0), mot = Math.max(0, -(o.drv || 0)), fv = o.fv ?? { fwd: 1, rwd: 0 }[this.V.drive] ?? 0.5;
      /* Bremskraftregler oder elektronische Bremskraftverteilung: hinten nur so viel, dass die Vorderachse zuerst an die Haftgrenze kommt */
      const bk = o.brk || [0, 0, 0, 0], ha = bk[2] + bk[3], hg = o.fuss ? 0.88 * (bk[0] + bk[1]) * (F[2] + F[3]) / Math.max(1, F[0] + F[1]) : ha, hk = ha > hg ? hg / ha : 1;
      for (let i = 0; i < 4; i++) {
        const vo = i < 2, x = vo ? a : -b, y = i % 2 ? t : -t, vf = this.v - this.w * y, vr = this.u + this.w * x, c = vo ? cd : 1, s = vo ? sd : 0, vl = vf * c + vr * s, vs = -vf * s + vr * c, mu = G_[i], an = vo ? fv : 1 - fv;
        const al = atan2(vs, Math.max(abs(vl), 1.2)); this.al[i] = al / this.ap[vo ? 0 : 1]; let Fs = -mu * sin(C * atan(BP * this.al[i])), Fx = 0; const Bw = bk[i] * (vo ? 1 : hk) + mot * an / 2 + F[i] * (0.012 + (o.roll ? o.roll[i] : 0));
        /* Antrieb: offenes Differenzial, beide Räder einer Achse gleich, begrenzt durch das schlechtere */
        if (zug && an) { let z = zug * an / 2; const li = lim[vo ? 0 : 1]; if (asr) { const r = 0.95 * sqrt(Math.max(0, li * li - Math.min(Fs * Fs, li * li * 0.7))); if (z > r) { z = r; this.regel = Math.max(this.regel, 0.5); } } else if (z > li * 0.98) { z = li * 0.86; this.spin = 1; } Fx = z * dir; }
        if (Bw > 0) {
          const sp = hypot(vl, vs); if (this.lock[i] && (Bw < mu * 0.78 || sp < 0.4 || abv)) this.lock[i] = 0; if (!abv && o.fuss && Bw > mu && sp > 0.6) this.lock[i] = 1;
          if (this.lock[i]) { const k = mu * 0.78 / Math.max(sp, 0.5); Fx = -k * vl; Fs = -k * vs; }
          else { let B = Bw; /* hinten Select-low: das Rad mit der kleineren Haftung bestimmt den Druck beider */ const mr = vo ? mu : lim[1], frei = abv && o.fuss ? sqrt(Math.max(0.12 * mr * mr, mr * mr - Math.min(Fs * Fs, mr * mr) * 0.85)) : mu; if (B > frei * (abv && o.fuss ? 0.96 : 1)) { if (abv && o.fuss) { this.ph[i] = (this.ph[i] + h * R.hz) % 1; const q = this.ph[i]; B = frei * (0.99 - R.hub * (q < 0.25 ? q * 4 : (1 - q) / 0.75)); if (sp > 1) this.regel = 1; } else B = frei; } brems += B; Fx -= B * clamp(vl / 0.25, -1, 1); }
        } else this.lock[i] = 0;
        const rest = sqrt(Math.max(0, mu * mu - Fx * Fx)); if (!this.lock[i] && abs(Fs) > rest) Fs = sign(Fs) * Math.max(rest, 0.3 * mu * (abv ? 1 : 0.6));
        const kf = Fx * c - Fs * s, kr = Fx * s + Fs * c; Fl += kf; Fq += kr; Mz += x * kr - y * kf;
      }
      Fl -= this.kL * this.v * abs(this.v);
      /* ESP: Gierrate mit dem Lenkwunsch vergleichen und einzelne Räder bremsen */
      if (this.esp && geber && abs(this.v) > 5) { const v = this.v, gr = 0.98 * this.mu0 * (o.mu ? (o.mu[0] + o.mu[3]) / 2 : 1) * g / abs(v), ref = clamp(v * tan(this.d) / (L + 0.0032 * v * v), -gr, gr), er = this.w - ref; if (abs(er) > 0.07 && (abs(this.w) > abs(ref) || this.w * ref < 0)) { const M = clamp((abs(er) - 0.07) * this.I * 14, 0, 0.3 * W * t); Mz -= sign(er) * M; Fl -= sign(v) * M / t * 0.6; this.stab = 1; } }
      const v0 = this.v, dv = Fl / m, dq = Fq / m; this.v += (dv + this.u * this.w) * h; this.u += (dq - this.v * this.w) * h; this.w += Mz / this.I * h;
      /* im Schritttempo rollen die Räder ohne Schräglauf: gleitend auf die Geometrie übergehen */
      const k = clamp((3.2 - abs(this.v)) / 2.2, 0, 1); if (k && !(this.lock[0] || this.lock[2])) { const wk = this.v * tan(this.d) / L, r = Math.min(1, h * 30) * k; this.w += (wk - this.w) * r; this.u += (wk * b - this.u) * r; }
      if (abs(this.v) < 0.12 && !zug && (v0 * this.v <= 0 || brems > 0)) { this.v = 0; this.u *= 0.8; this.w *= 0.8; }
      const f = Math.min(1, h * 22); this.ax += (dv - this.ax) * f; this.ay += (dq - this.ay) * f;
      if (P) { const hm = P.h - this.w * h / 2, uc = this.u - this.w * this.e; P.x += (-sin(hm) * this.v + cos(hm) * uc) * h; P.z += (-cos(hm) * this.v - sin(hm) * uc) * h; P.h -= this.w * h; } this.weg += this.v * h;
    }
    /** Aufbau auf Federn: Wanken nach außen, Nicken beim Bremsen, Unebenheiten. y Höhe der Fahrbahn vorn und hinten */
    fed(dt, o) {
      const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, yv = o.y ? o.y[0] : 0, yh = o.y ? o.y[1] : 0, r = (o.rau || 0) * Math.min(1, abs(this.v) / 9), s = this.weg, un = (x) => (sin(x * 2.1) + 0.7 * sin(x * 3.7 + 1) + 0.5 * sin(x * 7.3 + 2)) * 0.0032 * r, zv = yv + un(s + this.L), zh = yh + un(s), zr = this.wank * this.ay, zn = this.nick * this.ax + atan((zv - zh) / this.L), zy = (zv + zh) / 2;
      for (let i = 0; i < n; i++) { this.rv += (100 * (zr - this.ro) - 9 * this.rv) * h; this.ro += this.rv * h; this.nv += (95 * (zn - this.ni) - 8 * this.nv) * h; this.ni += this.nv * h; this.hv += (120 * (zy - this.he) - 9 * this.hv) * h; this.he += this.hv * h; }
    }
    /** Bremstemperatur je Achse in Grad: Reibarbeit heizt, Fahrtwind kühlt. Faktor für die Bremskraft: Fading bei Scheiben ab 450, bei Trommeln ab 300 Grad.
        B Bremskräfte je Rad in N, trommel hinten. Wärmekapazität je Achse aus der Fahrzeugmasse geschätzt */
    waerme(dt, B, trommel) { const T = (this.bt = this.bt || [20, 20]), v = abs(this.v), C_ = this.m * 7.5, w = [0, 1].map((i) => { const P = (B[2 * i] + B[2 * i + 1]) * (v > 0.3 ? v : 0); T[i] += (P * 0.9 - (T[i] - 20) * this.m * (0.012 + 0.0018 * v)) * dt / (C_ * (i ? 0.7 : 1)); const a = i && trommel ? 300 : 450; return clamp(1 - (T[i] - a) / 520, 0.35, 1); }); return w; }
    /** Aufschwimmen: Restprofil 5 mm, Wasserfilm 2 mm. Haftung fällt oberhalb von etwa 85 km/h, bei schweren Fahrzeugen später */
    wasser() { const k = abs(this.v) * 3.6, g0 = 82 * (this.m > 3500 ? 1.25 : 1); return k < g0 ? 1 : clamp(1 - (k - g0) / 55, 0.18, 1); }
    /** Stoß gegen ein Hindernis: Normale (nx, nz), Berührpunkt relativ zur Fahrzeugmitte. Liefert die Aufprallgeschwindigkeit */
    stoss(nx, nz, rx, rz, P) {
      const fx = -sin(P.h), fz = -cos(P.h), qx = cos(P.h), qz = -sin(P.h), uc = this.u - this.w * this.e; let vx = fx * this.v + qx * uc, vz = fz * this.v + qz * uc; /* w rechts herum: Punkt r bewegt sich mit w * (-rz, rx) */ const px = vx - this.w * rz, pz = vz + this.w * rx, vn = px * nx + pz * nz; if (vn >= 0) return 0;
      const rn = rx * nz - rz * nx, tx = -nz, tz = nx, rt = rx * tz - rz * tx, vt = px * tx + pz * tz, J = -1.12 * vn / (1 / this.m + rn * rn / this.I), Jt = clamp(-vt / (1 / this.m + rt * rt / this.I), -0.35 * J, 0.35 * J);
      vx += (J * nx + Jt * tx) / this.m; vz += (J * nz + Jt * tz) / this.m; this.w = clamp(this.w + (J * rn + Jt * rt) / this.I, -2.5, 2.5); this.v = vx * fx + vz * fz; this.u = vx * qx + vz * qz + this.w * this.e; return -vn;
    }
    /** Anteil der Haftgrenze quer, für das Reifengeräusch */
    get gier() { return abs(this.v) < 2.5 ? 0 : Math.max(abs(this.al[0] + this.al[1]) / 2, abs(this.al[2] + this.al[3]) / 2); }
  }
  K.Fahrwerk = Fahrwerk;
})(globalThis);
