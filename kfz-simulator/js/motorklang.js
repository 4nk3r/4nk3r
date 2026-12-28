/* Motorklang aus echten Aufnahmen. Jede Klangfamilie besteht aus Schichten: lange, ununterbrochene Abschnitte einer Aufnahme bei fast gleicher Drehzahl (js/ton/*.js, Aufbereitung sound/motor).
   Eine Schicht läuft sekundenlang am Stück und springt danach an eine Stelle zurück, deren Wellenform am besten passt. Das natürliche Schwanken von Spiel zu Spiel bleibt erhalten, nur der Drehzahltrend ist herausgerechnet.
   Zwischen benachbarten Schichten wird nach der Zündfrequenz übergeblendet. Kürzere Stücke zu mischen klingt zerhackt und elektrisch, daher nicht. Reine Signalrechnung, läuft auch in node. */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  K.TON = K.TON || {}; K.tonStand = 0;
  /* mu-law über eine Tafel der 256 möglichen Werte */ const MU = Float32Array.from({ length: 256 }, (_, i) => { const y = i / 127.5 - 1; return Math.sign(y) * (Math.pow(256, Math.abs(y)) - 1) / 255; });
  const mu = (K.mulaw = (d) => { const b = atob(d), n = b.length, z = new Float32Array(n); for (let k = 0; k < n; k++) z[k] = MU[b.charCodeAt(k)]; return z; });
  /** Schicht auspacken: z Zündungen je Spiel, n Werte je Spiel, c Spiele, o Anfang, x Überblendung in Spielen, j Rücksprünge [von, nach, Ähnlichkeit], f Zündfrequenz der Aufnahme */
  const fertig = {}, schicht = (w) => { if (fertig[w]) return fertig[w]; const [k, r] = w.split('@'), t = K.TON[k]?.[r]; return t ? (fertig[w] = { ...t, w, a: mu(t.d), f: t.r * t.z / 120 }) : null; };
  /* Familien: Quelle@Drehzahl. u außen, m Motorraum, wo es eigene Aufnahmen gibt. *2: V12 aus einem Sechszylinder bei gleicher Drehzahl, ein Spiel deckt zwölf Zündungen */
  const FAM = {
    alt4: { u: 'lancer@743 escort@1098 escort@1629 auspuff4@1795 malibu@2216 mazda@2907 omega@3940 audi6@3870 mb16m@6661', m: 'lancer@743 escort@1098 escort@1629 mazda@2437 mazda@2907 omega@3940 audi6@3870 mb16m@6661' },
    ke: { u: 'lancer@743 omega@1076 omega@1413 malibu@2216 mazda@2907 omega@3940 audi6@3870 mb16m@6661' },
    n90: { u: 'lancer@743 omega@1076 auspuff4@1480 auspuff4@1795 auspuff4@2132 mazda@2907 omega@3940 audi6@3870 mb16m@6661' },
    neu4: { u: 'lancer@743 omega@1076 auspuff4@1480 auspuff4@1795 auspuff4@2132 mazda@2907 omega@3940 audi6@3870 mb16m@6661' },
    turbo4: { u: 'lancer@743 omega@1076 omega@1413 malibu@2216 mazda@2907 omega@3940 audi6@3870 mb16m@6661' },
    r3: { u: 'lancer@743 omega@1076 omega@1413 porsche1@1182 malibu@2216 mazda@2907 omega@3940 audi6@3870' },
    r6: { u: 'omega@1076 porscheLL@1205 aston@964 aston@1162 audi6@3870 audi6@4398 porsche2@6080 porsche4@7769' },
    vr6: { u: 'omega@1076 porscheLL@1205 aston@1162 audi6@3870 audi6@4398 porsche2@6080 porsche4@7769' },
    v8: { u: 'marquis@1037 corvette@1186 camaro@1343 mclaren@2517 gt500a@3051 camaro@4476 camaro@5019' },
    v8r: { u: 'corvette@1186 camaro@1343 mclaren@2517 gt500a@3051 camaro@4476 camaro@5019' },
    v8n: { u: 'marquis@1037 camaro@1343 gt500a@3051 camaro@4476 camaro@5019' },
    v12: { u: 'aston@964 aston@1162 audi6@3870 audi6@4398 porsche2@6080 porsche4@7769 porsche2@6080*2 porsche4@7769*2' },
    diesel: { u: 'bmwd0@849 dkonst@1379 bmwd1@2011 master@2646 master@3284 master@3807' },
    lkw4: { u: 'bmwd0@849 jcb@1532 zetor@1583 bmwd1@2011' },
    lkw6: { u: 'lkwus@729 jcb@1532 lkwrus@1680 lkwrus@2016' },
    dv8: { u: 'lkwus@729 jcb@1532 lkwrus@1680 lkwrus@2016 lkwrus@2244' },
  };
  const EIGEN = { mustang: 'v8r', exterm: 'v8n', shvan: 'v8n', negot: 'v8n', golf4: 'vr6', libeccio: 'vr6' };
  /** Klangbeschreibung aus den Fahrzeugdaten: Familie, kap Verschiebung der Klangfarbe über die Zylindergröße (über 1: größer, tiefer) */
  const profil = (v) => {
    const n = v.cyl, l = (v.cc || v.vd * 1000) / 1000, y = v.y || 2000, di = v.fuel === 'diesel', lkw = v.kl === 'lkw', id = v.id || v.n?.de || '';
    const fam = EIGEN[id] || (di ? (n === 8 ? 'dv8' : lkw || l / n > 0.95 ? (n === 4 ? 'lkw4' : 'lkw6') : 'diesel') : n === 12 ? 'v12' : n === 8 ? 'v8' : n === 6 ? 'r6' : n === 3 ? 'r3' : v.mix === 'ke' ? 'ke' : y < 1991 ? 'alt4' : v.boost ? 'turbo4' : y < 2000 ? 'n90' : 'neu4');
    const ref = { dv8: 1.2, lkw4: 1, lkw6: 1.6, diesel: 0.52, v8: 0.75, v8r: 0.8, v8n: 0.62, v12: 0.48, r6: 0.42, vr6: 0.5, r3: 0.35 }[fam] || 0.42; let h = 2166136261; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    return { id, n, fam, bau: v.bau || (n >= 8 ? 'V' : 'R'), kap: clamp((l / n / ref) ** 0.22, 0.9, 1.1) * (1 + 0.04 * ((h % 1000) / 500 - 1)) };
  };
  /** Alle Schichten eines Hörorts */
  class Stimme {
    constructor(liste, rnd) { this.rnd = rnd; this.S = liste.split(' ').map((w) => [schicht(w.replace('*2', '')), w.endsWith('*2') ? 2 : 1]).filter((q) => q[0]).map(([t, g]) => { return { t, z: t.z * g, f: t.f * g, w: 0, g: 0, b: 0, s: null, an: false }; }).sort((a, b) => a.f - b.f); }
    /** Gewichte nach Zündfrequenz: in der Mitte zwischen zwei Schichten überblenden, sonst klingt nur eine */
    waage(f) { const S = this.S; if (!S.length) return; let i = 0; while (i < S.length - 2 && f > S[i + 1].f) i++; const q = S[i + 1] || S[i], t = q === S[i] ? 0 : clamp((Math.log(f / S[i].f) / Math.log(q.f / S[i].f) - 0.5) / 0.55 + 0.5, 0, 1), e = t * t * (3 - 2 * t); for (const s of S) s.g = 0; q.g = Math.sqrt(e); S[i].g = Math.sqrt(1 - e); }
    lies(t, p) { const a = t.a, i = Math.floor(p), u = p - i, A = a[i - 1] || 0, B = a[i] || 0, C = a[i + 1] || 0, D = a[i + 2] || 0; return B + 0.5 * u * (C - A + u * (2 * A - 5 * B + 4 * C - D + u * (3 * (B - C) + D - A))); }
    takt(P, kw) {
      let y = 0; for (const s of this.S) {
        s.w += (s.g - s.w) * kw; if (s.w < 0.004) { s.an = false; continue; } const t = s.t, c = P / s.z; let q = c - s.b; if (!s.an || q < 0 || q > t.c + 0.29) { s.an = true; s.b = Math.floor(c) - Math.floor(this.rnd() * Math.max(1, t.j[0][0] * 0.6)); s.s = null; q = c - s.b; }
        if (!s.s) { if (!s.p || s.p.v !== s.b) { /* nächster Rücksprung: zufällig unter den guten */ const J = t.j.filter((x) => x[0] > q); s.p = { v: s.b, j: J.length ? J[Math.floor(this.rnd() * J.length)] : [Math.ceil(q), 0, 0] }; } if (q >= s.p.j[0]) s.s = { b: s.b + s.p.j[0] - s.p.j[1], c0: s.b + s.p.j[0], r: Math.max(0, s.p.j[2]) }; }
        let v = this.lies(t, t.o + q * t.n); if (s.s) { const x = (c - s.s.c0) / t.x, n = this.lies(t, t.o + (c - s.s.b) * t.n); if (x >= 1) { s.b = s.s.b; s.s = null; v = n; } else { const e = x * x * (3 - 2 * x), h = 1 - e; v = (v * h + n * e) / Math.sqrt(h * h + e * e + 2 * s.s.r * h * e); } }
        y += v * s.w; }
      return y;
    }
  }
  /** Motor mit einem oder zwei Hörorten */
  class Motorklang {
    constructor(v, fs, rnd) { this.p = profil(v); this.fs = fs; this.rnd = rnd; this.kw = 1 - Math.exp(-1 / (0.06 * fs)); this.bau(); }
    bau() { const F = FAM[this.p.fam], neu = (l) => { const s = new Stimme(l, this.rnd); s.neu = true; return s; }; this.stand = K.tonStand; this.U = neu(F.u); this.M = F.m ? neu(F.m) : null; }
    setz(rpm) { if (this.stand !== K.tonStand) this.bau(); const f = Math.max(6, rpm * this.p.n / 120) * this.p.kap; for (const s of [this.U, this.M]) if (s) { s.waage(f); if (s.neu) { s.neu = false; for (const q of s.S) q.w = q.g; } } }
    takt(P) { this.u = this.U.takt(P, this.kw); this.m = this.M ? this.M.takt(P, this.kw) : this.u; }
  }
  K.Motorklang = Motorklang; K.klangProfil = profil; K.TONFAM = FAM; K.tonSchicht = schicht;
  /** Aufnahmen einer Familie nachladen (Browser) */
  const laeuft = {}; K.tonLaden = (v) => {
    if (typeof document === 'undefined') return; const F = FAM[profil(v).fam], N = [...new Set((F.u + ' ' + (F.m || F.u)).split(' ').map((w) => w.split('@')[0]))].filter((n) => !K.TON[n]);
    const holen = (n) => laeuft[n] || (laeuft[n] = new Promise((ok) => { const s = document.createElement('script'); s.src = `js/ton/${n}.js`; s.onload = ok; s.onerror = () => { delete laeuft[n]; ok(); }; document.head.appendChild(s); })); if (N.length) Promise.all(N.map(holen)).then(() => { K.tonStand++; });
  };
})(globalThis);
