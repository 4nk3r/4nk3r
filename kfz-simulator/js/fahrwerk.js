/* Fahrwerk: Querdynamik mit vier Rädern, Schlupf, Radlastverlagerung, ABS, ASR und ESP. Ohne Grafik, in node prüfbar.
   Fahrzeugfest: v längs, u quer (rechts positiv), w Gierrate (rechts herum positiv), d Lenkwinkel am Rad (rechts positiv).
   Räder: vorn links, vorn rechts, hinten links, hinten rechts. Kräfte in N. Der Motor kommt aus car.js (road.drv), die Bremskräfte aus Car.brakes. */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), g = 9.81, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), { abs, sin, cos, atan, atan2, tan, sqrt, hypot, sign, min, max } = Math;
  const SUB = 1 / 240, DMAX = 0.58, CT = 1.4; /* Magic Formula: Kraft = mu Fz sin(C atan(B s)), Maximum beim bezogenen Schlupf s = 1, reines Gleiten 81 % */
  /* ABS nach Bauart. hz Regelspiele je Sekunde, hub Druckabbau je Spiel, vmin Abschaltung in m/s. Näherungen: frühe Anlagen mit wenigen Ventilstufen regeln grob, elektronisch geregelte mit Raddrehzahl ab Stillstand fein */
  const ABS = { passive: { hz: 5, hub: 0.34, vmin: 2.2 }, active: { hz: 11, hub: 0.14, vmin: 1.1 } };
  /** Reifen und Aufhängung nach Klasse und Baujahr. mu Kraftschluss auf trockenem Asphalt, ap Schräglauf und kp Längsschlupf am Kraftmaximum, ein Einlauflänge in m, hs Schwerpunkthöhe in m,
      wank und nick Neigung in Grad je g, hz Eigenfrequenz des Aufbaus, lehr Dämpfungsmaß, wv Anteil der Vorderachse an der Wankabstützung, lenk Lenkübersetzung. Angaben am Fahrzeug (V.fw) gehen vor. Typische Werte der Klasse, keine Herstellerangaben */
  const abstimmung = (V, q) => {
    const y = V.y || 2005, H = q.H || 1.45, kl = V.kl, alt = y < 1975, mittel = y < 2000, lkw = kl === 'lkw', bus = kl === 'bus', hoch = !lkw && !bus && H > 1.7;
    const D = { mu: lkw ? 0.78 : alt ? 0.82 : mittel ? 0.95 : 1.05, ap: lkw ? [0.17, 0.125] /* hinten Zwillingsreifen: steifer */ : alt ? [0.19, 0.165] : mittel ? [0.15, 0.125] : [0.125, 0.105], kp: lkw ? 0.16 : alt ? 0.15 : mittel ? 0.12 : 0.105, ein: lkw ? 0.75 : alt ? 0.6 : mittel ? 0.36 : 0.3, hs: 0.36 * H, wank: lkw ? 5 : alt ? 6.8 : mittel ? 4.4 : 2.9, nick: lkw ? 2.2 : alt ? 3.6 : mittel ? 3.3 : 2.4, hz: lkw ? 1.7 : alt ? 1.15 : mittel ? 1.35 : 1.55, lehr: lkw ? 0.3 : alt ? 0.2 : mittel ? 0.33 : 0.42, wv: 0.6, lenk: lkw ? 20 : alt ? 22 : mittel ? 18 : 15.5 };
    if (bus) Object.assign(D, { mu: mittel ? 0.85 : 0.95, wank: 5.4, hz: 1.4, lenk: 18, hs: 0.31 * H }); if (lkw) D.hs = 0.33 * H; if (hoch) Object.assign(D, { mu: D.mu * 0.95, wank: D.wank * 1.25, hs: 0.38 * H }); if (V.mu0) D.mu = V.mu0; return Object.assign(D, V.fw);
  };
  class Fahrwerk {
    /** V Fahrzeugdaten, q Maße: wb Radstand, tr halbe Spurweite, H Höhe */
    constructor(V, q) {
      const neu = V.y >= 2000, f = V.wf || { fwd: 0.61, rwd: 0.52, awd: 0.57 }[V.drive] || 0.55, D = (this.fw = abstimmung(V, q)); this.V = V; this.L = q.wb; this.m = (V.mass || 1300) + 15; /* Leergewicht nach EG enthält den Fahrer */ this.f = f; this.a = q.wb * (1 - f); this.b = q.wb * f; this.t = q.tr; this.hs = D.hs; this.e = this.a > 0 ? q.wb / 2 - this.a : 0; /* Schwerpunkt vor der Mitte */
      this.I = this.m * (this.a * this.b * 1.08); this.mu0 = D.mu; /* Luft: halbe Dichte mal Widerstandsfläche */ this.kL = 0.6 * (V.cwa || 0.65); this.ap = D.ap; this.kp = D.kp; this.wv = D.wv; this.esp = neu && V.abs === 'active' && !V.esp0;
      /* Aufbau: Wank- und Nickwinkel je m/s², Eigenkreisfrequenz und Dämpfung */ this.wank = D.wank * Math.PI / 180 / g; this.nick = D.nick * Math.PI / 180 / g; /* Serienfahrwerke untersteuern: Die Hinterachse behält Reserve, bei Frontantrieb am meisten, mit Sperrdifferenzial (Sportwagen) neutral */ this.hr = D.hr ?? { fwd: 1.08, awd: 1.06, rwd: V.sperr ? 1 : 1.04 }[V.drive] ?? 1.04; this.w0 = 2 * Math.PI * D.hz; this.dz = 2 * D.lehr * this.w0; /* Räder: Trägheit als Masse an der Lauffläche */ this.mw = this.m * 0.01; this.dw = 4; this.ruhe();
    }
    ruhe() { this.v = this.u = this.w = this.s = this.d = this.ax = this.ay = 0; this.om = [0, 0, 0, 0]; this.va = 0; this.lx = this.lv = this.qx = this.qv = 0; this.lock = [0, 0, 0, 0]; this.ph = [0, 0.3, 0.6, 0.6]; this.al = [0, 0, 0, 0]; this.sy = [0, 0, 0, 0]; this.gr = [0, 0, 0, 0]; this.fz = [0, 0, 0, 0]; this.ro = this.rv = this.ni = this.nv = this.he = this.hv = 0; this.spin = this.regel = this.stab = 0; this.weg = 0; }
    /** Umfangsgeschwindigkeit der angetriebenen Räder in m/s: bestimmt die Motordrehzahl, bei Schlupf größer als das Fahrtempo */
    get vrad() { const o = this.om, d = this.V.drive; return d === 'fwd' ? (o[0] + o[1]) / 2 : d === 'rwd' ? (o[2] + o[3]) / 2 : (o[0] + o[1] + o[2] + o[3]) / 4; }
    /** größter Lenkwinkel, den ein geübter Fahrer bei dieser Geschwindigkeit einschlägt: knapp unter der Haftgrenze */
    dmax(mu = 1) { const v = abs(this.v); if (this.frei) return DMAX * clamp(1.15 - v / 60, 0.45, 1); /* ohne Lenkhilfe: nur die Lenkübersetzung */ const A = this.achs, m = this.mu0 * mu * (A ? min(1, (A.mu[0] + A.mu[1]) / 2, (A.mu[2] + A.mu[3]) / 2) : 1) * g, /* Bremsen und Beschleunigen verbrauchen einen Teil der Haftung */ lg = sqrt(Math.max(0.2, 1 - 0.9 * min(1, (this.ax / m) ** 2))), /* kommt das Heck an seine Grenze, nimmt der Fahrer Lenkung heraus */ h = clamp(1 - (max(abs(this.al[2]), abs(this.al[3])) - 0.72) * 1.3, 0.3, 1);
      return clamp((this.L * 0.88 * m * lg / Math.max(v * v, 1) + 0.03 + 0.022 / (1 + v * v / 160)) * (1 - (1 - h) * clamp((v - 6) / 6, 0, 1)), 0.024, DMAX); }
    /** Drift 0 bis 1: Schräglauf der Hinterachse jenseits des Kraftmaximums */
    drift() { const v = abs(this.v); if (this.v < 4) return 0; const be = abs(atan2(this.u - this.w * this.b, v)), a0 = this.ap[1] * 0.75; const x = clamp((be - a0) / 0.13, 0, 1) * clamp((v - 4) / 3, 0, 1); return x * x * (3 - 2 * x); }
    /** Lenkeingabe -1 bis 1. digital: Taste, sonst Schieber. winkel: fester Lenkwinkel in rad */
    lenke(dt, ein, digital, mu, winkel) {
      const v_ = abs(this.v), z = clamp(ein || 0, -1, 1), zur = abs(z) < abs(this.s) || z * this.s < 0, r = digital ? (zur ? 7 : 4.6) : 12; this.s += clamp(z - this.s, -r * dt, r * dt); const q = abs(this.s), kr = sign(this.s) * (0.7 * q + 0.3 * q * q);
      /* Nachlauf: bricht das Heck aus, drehen sich die Vorderräder von selbst in die Bewegungsrichtung der Vorderachse, das Lenkrad läuft durch die Hände. Die Lenkeingabe wirkt um diese Lage herum: in die Kurve hält den Drift, dagegen fängt den Wagen ein */
      const k = winkel === undefined ? this.drift() : 0, nach = k ? atan2(this.u + this.w * this.a, v_) : 0, norm = kr * this.dmax(mu), be = k ? atan2(this.u, v_) : 0, rein = kr * be < 0, /* in die Kurve: bis zum Kraftmaximum der Vorderräder, bei großem Winkel weniger; dagegen: mehr */ zu = kr * (rein ? this.ap[0] * 1.1 * clamp(1.25 - (abs(be) - 0.5) * 2.4, 0, 1) : 0.3), z0 = norm + (nach * 0.96 + zu - norm) * k;
      /* Rutscht das Heck, stellt der Nachlauf die losgelassenen Vorderräder von selbst in die Rutschrichtung, auch schon bei kleinem Winkel. Wer dagegen lenkt, bekommt den ganzen Einschlag, nicht nur den der Kurvenfahrt */
      const nl = winkel === undefined && this.v > 3 ? atan2(this.u + this.w * this.a, v_) : 0, hr_ = atan2(this.u - this.w * this.b, v_), /* Vorder- und Hinterachse rutschen zur selben Seite */ gegen = nl * hr_ > 0 && abs(hr_) > 0.3 * this.ap[1] && abs(nl) > 0.008,
        /* dreht der Wagen schon schneller in die gelenkte Richtung als seine Bahn, zieht der Nachlauf das Lenkrad zurück: kein Aufschaukeln */ ueb = kr * this.w > 0 ? clamp((abs(this.w) - abs(this.ay) / max(v_, 4) - 0.3) / 0.45, 0, 1) * clamp((v_ - 6) / 4, 0, 1) : 0, los = gegen ? clamp(1 - q / 0.35, 0, 1) : 0, dag = gegen && kr * nl > 0 ? clamp(q / 0.3, 0, 1) : 0, z1 = z0 + (nl - z0) * los, z2 = z1 + (nl + 0.1 * kr - z1) * dag, ziel = winkel ?? clamp(z2 + (nl - z2) * ueb * (1 - k * (kr * hr_ < 0 ? 1 : 0)), -DMAX - 0.13 * max(k, dag), DMAX + 0.13 * max(k, dag));
      /* Handgeschwindigkeit 12 rad/s am Lenkrad durch die Übersetzung, selbsttätiges Rückstellen im Drift bis 36 rad/s */ const rr = (12 + 24 * max(k, los, dag, ueb)) / this.fw.lenk * dt; this.d += clamp(ziel - this.d, -rr, rr);
    }
    /** o: drv Antriebskraft gesamt (negativ: Motorbremse), dir 1 oder -1, fv Anteil Vorderachse, brk [4] Bremskraft, fuss Pedal getreten, mu [4], roll [4] zusätzlicher Rollwiderstand je Radlast, absOk; P Lage {x, z, h} */
    step(dt, o, P) { const n = Math.max(1, Math.ceil(dt / SUB - 1e-6)), h = dt / n; this.regel = this.stab = this.spin = 0; for (let i = 0; i < n; i++) this.sub(h, o, P); this.fed(dt, o); }
    sub(h, o, P) {
      const { m, L, a, b, t, hs, om } = this, W = m * g, dir = o.dir || 1, A = this.achs, toe = A && A.toe.some(Boolean) ? A.toe : null, cd = cos(this.d), sd = sin(this.d); if (abs(this.v - this.va) > 1) om.fill(this.v); /* Tempo von außen gesetzt */
      /* Radlast: 40 % der Verlagerung sofort über die Lenker, der Rest folgt dem Aufbau auf den Federn und schwingt nach */
      const la = 0.4 * this.ax + 0.6 * this.lx, qa = 0.4 * this.ay + 0.6 * this.qx, hoch = clamp(la, -11, 9) * m * hs / L, quer = clamp(qa, -11, 11) * m * hs / (2 * t);
      const F = this.fz; F[0] = W * b / L / 2 - hoch / 2 + quer * this.wv; F[1] = W * b / L / 2 - hoch / 2 - quer * this.wv; F[2] = W * a / L / 2 + hoch / 2 + quer * (1 - this.wv); F[3] = W * a / L / 2 + hoch / 2 - quer * (1 - this.wv);
      const geber = o.absOk !== false, asr = this.esp && geber && !this.espAus, R = ABS[this.V.abs], abv = !!R && geber && abs(this.v) > R.vmin; let Fl = 0, Fq = 0, Mz = 0, brems = 0, lim = [0, 0], G_ = [0, 0, 0, 0];
      for (let i = 0; i < 4; i++) { if (F[i] < 0) F[i] = 0; const F0 = W * (i < 2 ? b : a) / L / 2; G_[i] = this.mu0 * (i > 1 ? this.hr : 1) * (o.mu ? o.mu[i] : 1) * (A ? A.mu[i] * (1 - (o.rau || 0) * 0.1 * (1 - A.dv[i >> 1]) * min(1, abs(this.v) / 16)) : 1) * F[i] * clamp(1.05 - 0.12 * (F[i] / F0 - 0.6), 0.8, 1.06); }
      lim[0] = Math.min(G_[0], G_[1]); lim[1] = Math.min(G_[2], G_[3]); const zug = o.drv || 0, fv = o.fv ?? { fwd: 1, rwd: 0 }[this.V.drive] ?? 0.5, jr = o.jr || 0, sp0 = this.V.sperr || 0;
      /* Bremskraftregler oder elektronische Bremskraftverteilung: hinten nur so viel, dass die Vorderachse zuerst an die Haftgrenze kommt */
      const bk = o.brk || [0, 0, 0, 0], ha = bk[2] + bk[3], hg = o.fuss ? 0.86 * (1 - 0.45 * min(1, (this.ay / (this.mu0 * (o.mu ? o.mu[2] : 1) * g)) ** 2)) * (bk[0] + bk[1]) * (F[2] + F[3]) / Math.max(1, F[0] + F[1]) : ha, hk = ha > hg ? hg / ha : 1, om0 = [...om];
      for (let i = 0; i < 4; i++) {
        const vo = i < 2, x = vo ? a : -b, y = i % 2 ? t : -t, vf = this.v - this.w * y, vr = this.u + this.w * x, dt_ = toe ? toe[i] : 0, c = dt_ ? cos((vo ? this.d : 0) + dt_) : vo ? cd : 1, s = dt_ ? sin((vo ? this.d : 0) + dt_) : vo ? sd : 0, vl = vf * c + vr * s, vs = -vf * s + vr * c, mu = G_[i], an = vo ? fv : 1 - fv, ap = this.ap[vo ? 0 : 1], /* Nässe und loser Grund: Gleiten verliert mehr Haftung als trocken */ C = CT + 0.15 * clamp((1 - (o.mu ? o.mu[i] : 1)) / 0.28, 0, 1), BP = tan(Math.PI / 2 / C), den = Math.max(abs(vl), 2.5);
        /* Schräglauf baut sich über die Einlauflänge auf */ const zy = vs / den; this.sy[i] += (zy - this.sy[i]) * Math.min(1, h * (abs(vl) + 3) / this.fw.ein); const sy = this.sy[i] / ap; this.al[i] = sy;
        /* Antrieb je Rad: offenes Differenzial teilt das Moment gleich, eine Sperre verschiebt es zum langsameren Rad */
        let Td = an ? (zug > 0 ? zug * dir : zug * dir * clamp(om[i] * dir / 0.5, 0, 1)) * an / 2 : 0; if (an && sp0) { const j = i ^ 1; Td -= clamp((om0[i] - om0[j]) / 0.5, -1, 1) * (sp0 * abs(Td) + 0.04 * W * an / 2); }
        let Fx, Fs; const Bw = bk[i] * (vo ? 1 : hk), Rr = F[i] * (0.012 + (o.roll ? o.roll[i] : 0) + (A ? A.roll[i] : 0)); if (asr && zug > 0 && an) { const q = sin(C * atan(BP * min(abs(sy), 1.2))), li = lim[vo ? 0 : 1], r = 0.95 * li * sqrt(Math.max(0.12, 1 - q * q * 0.85)) + (this.mw + jr * an / 2) * Math.max(0, this.ax * dir) /* Anteil, der nur die Drehmassen beschleunigt */; if (abs(Td) > r) { Td = r * sign(Td); this.regel = Math.max(this.regel, 0.5); } }
        /* hinten Select-low: das Rad mit der kleineren Haftung bestimmt den Druck beider */ const mr = vo ? mu : lim[1], fq = mu * sin(C * atan(BP * sy)), frei = sqrt(Math.max(0.12 * mr * mr, mr * mr - Math.min(fq * fq, mr * mr) * 0.85));
        if (abv && o.fuss && Bw > frei * 0.96) { /* ABS regelt: Druck im Takt der Anlage abbauen und wieder aufbauen, das Rad rollt mit wenig Schlupf */
          this.ph[i] = (this.ph[i] + h * R.hz) % 1; const q = this.ph[i], B = frei * (0.99 - R.hub * (q < 0.25 ? q * 4 : (1 - q) / 0.75)); if (abs(vl) > 1) this.regel = 1; brems += B; Fx = -B * clamp(vl / 0.25, -1, 1); const rest = sqrt(Math.max(0, mu * mu - Fx * Fx)); Fs = -sign(fq) * Math.min(abs(fq), Math.max(rest, 0.3 * mu)); om[i] = vl * (1 - 0.7 * this.kp); this.lock[i] = 0; this.gr[i] = 0.9;
        } else {
          /* Rad mit eigener Drehzahl: Schlupf längs und quer teilen sich die Haftung, jenseits des Maximums fällt sie zum Gleiten ab */
          const sx = (om[i] - vl) / den / this.kp, q = hypot(sx, sy), f = q < 1e-6 ? mu * C * BP : mu * sin(C * atan(BP * q)) / q; Fx = f * sx; Fs = -f * sy; const me = this.mw + (an ? jr * an / 2 : 0), kx = f / (den * this.kp), N = me + h * kx, frei_ = om[i] + h * (Td - Fx) / N, br = h * Bw / N; om[i] = abs(frei_) <= br ? 0 : frei_ - sign(frei_) * br; if (Bw > 0) brems += Bw;
          Fx = f * (om[i] - vl) / den / this.kp; { const h2 = hypot(Fx, Fs); if (h2 > mu) { Fx *= mu / h2; Fs *= mu / h2; } } this.gr[i] = q; const dv_ = om[i] * dir - vl * dir; if (an && zug > 0 && dv_ > Math.max(0.8, 0.22 * abs(vl))) this.spin = Math.max(this.spin, Math.min(1, dv_ / 6)); this.lock[i] = o.fuss && Bw > 0 && abs(om[i]) < 0.35 * abs(vl) && hypot(vl, vs) > 0.6 ? 1 : 0;
        }
        Fx -= Rr * clamp(vl / 0.25, -1, 1);
        const kf = Fx * c - Fs * s, kr = Fx * s + Fs * c; Fl += kf; Fq += kr; Mz += x * kr - y * kf;
      }
      Fl -= this.kL * this.v * abs(this.v) + (o.steig ? W * o.steig : 0); /* Hangabtrieb */
      /* ESP: Gierrate mit dem Lenkwunsch vergleichen und einzelne Räder bremsen */
      if (asr && abs(this.v) > 5) { const v = this.v, gr = 0.98 * this.mu0 * (o.mu ? (o.mu[0] + o.mu[3]) / 2 : 1) * g / abs(v), ref = clamp(v * tan(this.d) / (L + 0.0032 * v * v), -gr, gr), er = this.w - ref; if (abs(er) > 0.07 && (abs(this.w) > abs(ref) || this.w * ref < 0)) { const M = clamp((abs(er) - 0.07) * this.I * 14, 0, 0.3 * W * t); Mz -= sign(er) * M; Fl -= sign(v) * M / t * 0.6; this.stab = 1; } }
      /* Drift: Rückstellmoment der Reifen und die kleinen Korrekturen des Fahrers bremsen die Drehung um die Hochachse, soweit sie schneller ist als die Kurve selbst. Der Schwimmwinkel wächst dadurch langsam genug, um ihn mit dem Gas zu führen: viel Zugkraft lässt einen großen Winkel stehen, wenig Gas richtet den Wagen auf */
      if (abs(this.v) > 4) { const k = this.drift(); if (k) { const be = atan2(this.u, abs(this.v)), h_ = this.frei ? 0.6 : 1, zq = clamp((zug > 0 ? zug * (1 - fv) : 0) / Math.max(1, 0.75 * (G_[2] + G_[3])), 0, 1), b0 = 0.07 + 0.13 * min(1, zq * 4) + 0.42 * zq; Mz += this.I * k * h_ * (sign(be) * 5 * Math.max(0, abs(be) - b0) - this.dw * clamp(this.w - clamp(this.ay / this.v, -2, 2), -3, 3)); } }
      const v0 = this.v, dv = Fl / m, dq = Fq / m; this.v += (dv + this.u * this.w) * h; this.u += (dq - this.v * this.w) * h; this.w += Mz / this.I * h;
      /* im Schritttempo rollen die Räder ohne Schräglauf: gleitend auf die Geometrie übergehen */
      const k = clamp((3.2 - abs(this.v)) / 2.2, 0, 1); if (k && !(this.lock[0] || this.lock[2] || this.spin)) { const wk = this.v * tan(this.d) / L, r = Math.min(1, h * 30) * k; this.w += (wk - this.w) * r; this.u += (wk * b - this.u) * r; }
      if (abs(this.v) < 0.12 && !(zug > 0) && (v0 * this.v <= 0 || brems > 0)) { this.v = 0; this.u *= 0.8; this.w *= 0.8; if (brems > 0) om.fill(0); } this.va = this.v;
      const f = Math.min(1, h * 22); this.ax += (dv - this.ax) * f; this.ay += (dq - this.ay) * f; const dz = this.dz * (A ? 0.15 + 0.85 * A.df : 1); this.lv += (this.w0 * this.w0 * (this.ax - this.lx) - dz * this.lv) * h; this.lx += this.lv * h; this.qv += (this.w0 * this.w0 * (this.ay - this.qx) - dz * this.qv) * h; this.qx += this.qv * h;
      if (P) { const hm = P.h - this.w * h / 2, uc = this.u - this.w * this.e; P.x += (-sin(hm) * this.v + cos(hm) * uc) * h; P.z += (-cos(hm) * this.v - sin(hm) * uc) * h; P.h -= this.w * h; } this.weg += this.v * h;
    }
    /** Aufbau auf Federn: Wanken nach außen, Nicken beim Bremsen, Unebenheiten. y Höhe der Fahrbahn vorn und hinten */
    fed(dt, o) {
      const K0 = this.w0 * this.w0, D0 = this.dz * (this.achs ? 0.15 + 0.85 * this.achs.df : 1), n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, yv = o.y ? o.y[0] : 0, yh = o.y ? o.y[1] : 0, r = (o.rau || 0) * Math.min(1, abs(this.v) / 9), s = this.weg, un = (x) => (sin(x * 2.1) + 0.7 * sin(x * 3.7 + 1) + 0.5 * sin(x * 7.3 + 2)) * 0.0032 * r, zv = yv + un(s + this.L), zh = yh + un(s), zr = this.wank * this.ay, zn = this.nick * this.ax + atan((zv - zh) / this.L), zy = (zv + zh) / 2;
      for (let i = 0; i < n; i++) { this.rv += (K0 * (zr - this.ro) - D0 * this.rv) * h; this.ro += this.rv * h; this.nv += (K0 * (zn - this.ni) - D0 * this.nv) * h; this.ni += this.nv * h; this.hv += (K0 * 1.2 * (zy - this.he) - D0 * this.hv) * h; this.he += this.hv * h; }
    }
    /** Bremstemperatur je Achse in Grad: Reibarbeit heizt, Fahrtwind kühlt. Faktor für die Bremskraft: Fading bei Scheiben ab 430, bei Trommeln ab 250 Grad.
        B Bremskräfte je Rad in N, trommel hinten. Wärmekapazität je Achse aus der Fahrzeugmasse geschätzt */
    waerme(dt, B, trommel) { const T = (this.bt = this.bt || [20, 20]), v = abs(this.v), C_ = this.m * 7.5, w = [0, 1].map((i) => { const P = (B[2 * i] + B[2 * i + 1]) * (v > 0.3 ? v : 0); T[i] += (P * 0.9 - (T[i] - 20) * this.m * (0.012 + 0.0018 * v)) * dt / (C_ * (i ? 0.7 : 1)); const a = i && trommel ? 250 : 430; return clamp(1 - (T[i] - a) / 520, 0.35, 1); }); return w; }
    /** Aufschwimmen: Restprofil 5 mm, Wasserfilm 2 mm. Haftung fällt oberhalb von etwa 85 km/h, bei schweren Fahrzeugen später */
    wasser() { const k = abs(this.v) * 3.6, g0 = 82 * (this.m > 3500 ? 1.25 : 1); return k < g0 ? 1 : clamp(1 - (k - g0) / 55, 0.18, 1); }
    /** Stoß gegen ein Hindernis: Normale (nx, nz), Berührpunkt relativ zur Fahrzeugmitte. o: anderes Fahrzeug mit vx, vz, m, sonst steht das Hindernis fest. Liefert die Aufprallgeschwindigkeit, bei o steht dessen Geschwindigkeitsänderung danach in o.dx, o.dz */
    stoss(nx, nz, rx, rz, P, o) {
      const fx = -sin(P.h), fz = -cos(P.h), qx = cos(P.h), qz = -sin(P.h), uc = this.u - this.w * this.e; let vx = fx * this.v + qx * uc, vz = fz * this.v + qz * uc; /* w rechts herum: Punkt r bewegt sich mit w * (-rz, rx) */ const m2 = o ? 1 / o.m : 0, px = vx - this.w * rz - (o ? o.vx : 0), pz = vz + this.w * rx - (o ? o.vz : 0), vn = px * nx + pz * nz; if (vn >= 0) return 0;
      const rn = rx * nz - rz * nx, tx = -nz, tz = nx, rt = rx * tz - rz * tx, vt = px * tx + pz * tz, J = -1.12 * vn / (1 / this.m + m2 + rn * rn / this.I), Jt = clamp(-vt / (1 / this.m + m2 + rt * rt / this.I), -0.35 * J, 0.35 * J); if (o) { o.dx = -(J * nx + Jt * tx) * m2; o.dz = -(J * nz + Jt * tz) * m2; }
      vx += (J * nx + Jt * tx) / this.m; vz += (J * nz + Jt * tz) / this.m; this.w = clamp(this.w + (J * rn + Jt * rt) / this.I, -2.5, 2.5); this.v = vx * fx + vz * fz; this.u = vx * qx + vz * qz + this.w * this.e; this.om.fill(this.v); this.va = this.v; return -vn;
    }
    /** Anteil der Haftgrenze quer, für das Reifengeräusch */
    get gier() { return abs(this.v) < 2.5 ? 0 : Math.max(abs(this.al[0] + this.al[1]) / 2, abs(this.al[2] + this.al[3]) / 2); }
  }
  /** Winkel auf -180 bis 180 Grad: der kurze Weg zurück, nie eine volle Umdrehung */
  K.kurz = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
  K.Fahrwerk = Fahrwerk;
})(globalThis);
