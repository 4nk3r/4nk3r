/* Motorklang aus echten Aufnahmen, Arbeitsspiel für Arbeitsspiel. Jede Quelle (js/ton/*.js, dazu die Leerläufe aus sounds.js) ist an der Kurbelwelle in Arbeitsspiele geschnitten.
   Zur gewünschten Drehzahl werden aufeinanderfolgende Spiele gewählt, die bei fast derselben Drehzahl aufgenommen wurden, und kurbelwellensynchron abgespielt. Tonhöhe und Rauschen bleiben so fast unverändert,
   und jedes Spiel klingt etwas anders, wie am echten Motor. Reine Signalrechnung, läuft auch in node. */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  K.TON = K.TON || {}; K.tonStand = 0;
  const mu = (d) => { const b = atob(d), z = new Float32Array(b.length); for (let k = 0; k < z.length; k++) { const y = b.charCodeAt(k) / 127.5 - 1; z[k] = Math.sign(y) * (Math.pow(256, Math.abs(y)) - 1) / 255; } return z; };
  const fertig = {};
  /** Quelle auspacken: z Zylinder, fs, a Töne, Spiele als Anfang, Ende, Zündfrequenz, Lastrichtung, Nachfolger */
  const quelle = (n) => {
    if (fertig[n]) return fertig[n]; const S = []; let q;
    if (n.includes(':')) { /* :d gedämpft, für den Hörort Auspuff: im Motorraum aufgenommen */ const [f, i, d] = n.split(':'), b = K.BANK?.[f]?.[i]; if (!b) return null; const s = b.s, z = mu(b.d); if (d) { let u = 0, w = 0; for (let k = 0; k < z.length; k++) { u += (z[k] - u) * 0.21; w += (u - w) * 0.21; z[k] = w * 1.25; } } q = { z: 4, fs: 24000, a: z, S, zug: 0 }; for (let k = 0; k < b.c - 1; k++) S.push({ a: k * s, b: (k + 1) * s, u: 0, n: k < b.c - 2 }); }
    else { const t = K.TON[n]; if (!t) return null; q = { z: t.z, fs: t.fs, a: mu(t.d), S, zug: t.zug }; for (const r of t.s) { let p = r.m[0]; for (let k = 1; k < r.m.length; k++) { S.push({ a: p, b: p + r.m[k], u: r.u[k - 1] === '+' ? 1 : r.u[k - 1] === '-' ? -1 : 0, n: k < r.m.length - 1 }); p += r.m[k]; } } }
    for (const s of S) s.f = q.fs * q.z / (s.b - s.a); return (fertig[n] = q);
  };
  /* Familien: Quelle und Nachrang. m Motorraum, u Auspuff und außen */
  const FAM = {
    alt4: { m: { mazda: 0, escort: 0.6, rover: 0.8, 'mm:1': 0.5 }, u: { escort: 0, chevette: 0.3, rover: 0.9 } },
    ke: { m: { mb16m: 0, 'bm:0': 0.2, 'mm:1': 0.5, rover: 0.9 }, u: { mb16u: 0, 'bx:0': 0.2, chevette: 0.6, escort: 0.8 } },
    n90: { m: { rover: 0, 'mm:1': 0.4, mazda: 0.8 }, u: { rover: 0.3, auspuff4: 0.2, chevette: 0.6 } },
    neu4: { m: { kangoo: 0, 'mm:1': 0.3, 'mm:2': 0.8 }, u: { auspuff4: 0, kangoo: 0.4, 'mm:1:d': 0.5 } },
    turbo4: { m: { kangoo: 0.2, mb16m: 0.3, 'mm:0': 0.4, 'mm:1': 0.4 }, u: { kangoo: 0, auspuff4: 0.4, mb16u: 0.5, 'mm:0:d': 0.5 } },
    r3: { m: { porsche1: 0, kangoo: 0.5, porscheLL: 0.4, 'mm:0': 0, 'mm:1': 0 }, u: { porsche1: 0, porscheLL: 0.2, kangoo: 0.5, 'mm:0:d': 0, 'mm:1:d': 0 } },
    r6: { m: { porscheLL: 0, porsche1: 0, porsche2: 0.3, audi6: 0.5, porsche4: 0.5 }, u: { porsche1: 0, porscheLL: 0.2, porsche2: 0.3, audi6: 0.5, porsche4: 0.4 } },
    vr6: { m: { audi6: 0, porscheLL: 0.2, porsche1: 0.4, porsche4: 0.9 }, u: { audi6: 0, porsche1: 0.3, porscheLL: 0.4, porsche4: 0.9 } },
    v8: { m: { corvette: 0, camaro: 0.2, mclaren: 0.5, marquis: 0.6 }, u: { corvette: 0, camaro: 0.1, mclaren: 0.4, marquis: 0.7 } }, v8r: { m: { mclaren: 0, corvette: 0.5, camaro: 0.7 }, u: { mclaren: 0, corvette: 0.4, camaro: 0.6 } }, v8n: { m: { marquis: 0, camaro: 0.1 }, u: { camaro: 0, marquis: 0.2 } },
    v12: { m: { aston: 0, porsche2: 0.4, audi6: 0.4, porsche4: 0.4, porsche1: 0.6 }, u: { aston: 0, porsche2: 0.3, audi6: 0.3, porsche4: 0.4, porsche1: 0.5 } },
    diesel: { m: { bmwd0: 0, bmwd1: 0.2, bmwd2: 0.2, 'dm:0': 0.3, master: 0.4, dheck: 0.8 }, u: { master: 0, bmwd0: 0.2, 'dx:1': 0.6, dheck: 0.7 } },
    lkw4: { m: { zetor: 0, jcb: 0.1, 'dm:0': 0.8 }, u: { zetor: 0, jcb: 0, lkwus: 0.8 } }, lkw6: { m: { lkwus: 0, lkwrus: 0.4 }, u: { lkwus: 0, lkwrus: 0.3 } }, dv8: { m: { lkwrus: 0, lkwus: 0.2 }, u: { lkwrus: 0, lkwus: 0.2 } },
  };
  const NOT = { 'mm:1': 0, 'bm:0': 0, 'bm:1': 0, 'bm:2': 0, 'bm:3': 0, 'bm:4': 0 };
  const EIGEN = { mustang: 'v8r', exterm: 'v8n', shvan: 'v8n', negot: 'v8n', golf4: 'vr6', libeccio: 'vr6' };
  /** Klangbeschreibung aus den Fahrzeugdaten: Familie, kap Verschiebung der Klangfarbe über die Zylindergröße (über 1: größer, tiefer) */
  const profil = (v) => {
    const n = v.cyl, l = (v.cc || v.vd * 1000) / 1000, y = v.y || 2000, di = v.fuel === 'diesel', lkw = v.kl === 'lkw', id = v.id || v.n?.de || '';
    const fam = EIGEN[id] || (di ? (n === 8 ? 'dv8' : lkw || l / n > 0.95 ? (n === 4 ? 'lkw4' : 'lkw6') : 'diesel') : n === 12 ? 'v12' : n === 8 ? 'v8' : n === 6 ? 'r6' : n === 3 ? 'r3' : v.mix === 'ke' ? 'ke' : y < 1991 ? 'alt4' : v.boost ? 'turbo4' : y < 2000 ? 'n90' : 'neu4');
    const ref = { dv8: 1.2, lkw4: 1, lkw6: 1.6, diesel: 0.52, v8: 0.75, v8r: 0.8, v8n: 0.62, v12: 0.48, r6: 0.42, vr6: 0.5, r3: 0.35 }[fam] || 0.42; let h = 2166136261; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    return { id, n, fam, bau: v.bau || (n >= 8 ? 'V' : 'R'), kap: clamp((l / n / ref) ** 0.22, 0.88, 1.13) * (1 + 0.045 * ((h % 1000) / 500 - 1)) };
  };
  /** Eine Stimme: läuft durch aufeinanderfolgende Spiele und springt weich weiter, wenn die Drehzahl nicht mehr passt */
  class Stimme {
    constructor(liste, n, rnd) { this.n = n; this.rnd = rnd; this.L = []; for (const [k, r] of Object.entries(liste)) { const q = quelle(k); /* V12: zwei Sechszylinder bei gleicher Drehzahl, ein Spiel der Quelle deckt zwölf Zündungen */ const g = n === 12 && q?.z === 6 ? 2 : 1; if (q) q.S.forEach((s, i) => this.L.push({ q, i, g, z: q.z * g, f: s.f * g, u: q.zug && s.u >= 0 ? 1 : s.u, r: r + (q.z === n || n === 3 || n === 12 && q.z === 6 ? 0 : 0.35), t: -1e9 })); } this.L.sort((a, b) => a.f - b.f); this.L = this.L.filter((s) => s.q.S[s.i].n);
      /* Vorschau: mittlere Zündfrequenz und Länge des Laufs, der hier beginnt. Ein Lauf aus dem Hochdrehen soll unter der Zieldrehzahl beginnen und darüber enden */ this.E = new Map(); for (const s of this.L) { if (!this.E.has(s.q)) this.E.set(s.q, []); this.E.get(s.q)[s.i] = s; let a = Math.log(s.f), n = 1, k = s.i + 1, m = a, lo = a, hi = a; while (n < 24 && s.q.S[k]?.n && s.q.S[k - 1].n) { const x = Math.log(s.q.S[k].f * s.g); if (Math.max(hi, x) - Math.min(lo, x) > 0.24) break; lo = Math.min(lo, x); hi = Math.max(hi, x); m += x; n++; k++; } s.m = Math.exp(m / n); s.len = n; } this.L.sort((a, b) => a.m - b.m); this.v = null; this.alt = null; this.x = 0; }
    /** Bestes Spiel zur Zündfrequenz f: passende Drehzahl und Last, lange nicht gespielt, langer Lauf */
    wahl(f, last, P) {
      const L = this.L; let lo = 0, hi = L.length; while (lo < hi) { const m = (lo + hi) >> 1; L[m].m < f ? (lo = m + 1) : (hi = m); } let a = lo, b = lo, w = 0.04; for (;;) { while (a > 0 && L[a - 1].m > f * (1 - w)) a--; while (b < L.length && L[b].m < f * (1 + w)) b++; if (b - a >= 60 || w > 3) break; w *= 1.4; }
      /* außerhalb des aufgenommenen Bereichs sind alle weit weg: nur der Abstand zum nächsten zählt */ const d0 = Math.min(Math.abs(Math.log(L[Math.min(lo, L.length - 1)].m / f)), Math.abs(Math.log(L[Math.max(0, lo - 1)].m / f))); let best = null, bk = 1e9; const n = Math.min(b - a, 90), st = Math.floor(this.rnd() * (b - a)), sch = (b - a) / n; for (let k = 0; k < n; k++) { const s = L[a + Math.floor(st + k * sch) % (b - a)], d = (Math.abs(Math.log(s.m / f)) - d0) / 0.085, c = d * d + 1.5 * s.r + (last > 0.45 ? (s.u > 0 ? 0 : s.u < 0 ? 0.6 : 0.3) : last < 0.05 ? (s.u > 0 ? 0.7 : 0) : 0.2 * Math.abs(s.u)) + 4 * Math.exp(-Math.max(0, P - s.t) / (f * 3)) + 2 * Math.exp(-s.len / 5) + (this.v && s.q !== this.v.q ? 0.5 : 0) + this.rnd() * 1.2; if (c < bk) { bk = c; best = s; } } return best;
    }
    neu(P0, f, last, P) { const s = this.wahl(f, last, P); if (!s) return null; return { q: s.q, i: s.i, z: s.z, g: s.g, P0, l: 0, /* am Rand des aufgenommenen Bereichs weiter tolerieren, sonst liefen wenige Spiele im Kreis */ tol: Math.max(0.15, Math.abs(Math.log(s.f / f)) + 0.08), max: 10 + Math.floor(this.rnd() * 30) }; }
    lies(v, P) { const s = v.q.S[v.i], a = v.q.a, p = s.a + (P - v.P0) / v.z * (s.b - s.a), i = Math.floor(p), t = p - i, A = a[i - 1] || 0, B = a[i] || 0, C = a[i + 1] || 0, D = a[i + 2] || 0; return B + 0.5 * t * (C - A + t * (2 * A - 5 * B + 4 * C - D + t * (3 * (B - C) + D - A))); }
    /** Abtastwert an der Kurbelstellung P (in Zündungen); f Zündfrequenz, dP Schritt */
    takt(P, f, last, dP) {
      let v = this.v; if (!v || P < v.P0 || P - v.P0 > 4 * v.z) { v = this.v = this.neu(Math.floor(P), f, last, P); this.alt = null; if (!v) return 0; }
      while (P - v.P0 >= v.z) { const s = v.q.S[v.i], w = v.q.S[v.i + 1], ab = w ? Math.abs(Math.log(w.f * v.g / f)) : 9; v.l++; const e = this.E.get(v.q)?.[v.i]; if (e) e.t = P; 
        if (w?.n && ab < v.tol && v.l < v.max) { v.P0 += v.z; v.i++; } else { /* Überblenden: das alte Spiel läuft höchstens 70 ms weiter */ const n = this.neu(v.P0 + v.z, f, last, P); if (s.n) { this.alt = { q: v.q, z: v.z, i: v.i + 1, P0: v.P0 + v.z }; this.x = 1; this.dx = dP / Math.min(v.z, Math.max(1, 0.07 * f)); } if (!n) { this.v = null; return 0; } v = this.v = n; } }
      let y = this.lies(v, P); if (this.alt) { const a = this.alt; if (P - a.P0 >= a.z || this.x <= 0) this.alt = null; else { const x = this.x * this.x * (3 - 2 * this.x); y = (y * (1 - x) + this.lies(a, P) * x) * (1 + 0.8 * x * (1 - x)); this.x -= this.dx; } } return y;
    }
  }
  /** Beide Hörorte eines Motors */
  class Motorklang {
    constructor(v, fs, rnd) { this.p = profil(v); this.fs = fs; this.rnd = rnd; this.bau(); }
    bau() { const F = FAM[this.p.fam]; this.stand = K.tonStand; const neu = (l) => { const s = new Stimme(l, this.p.n, this.rnd); /* solange die Aufnahmen noch laden */ return s.L.length ? s : new Stimme(NOT, this.p.n, this.rnd); }; this.M = neu(F.m); this.U = neu(F.u); }
    setz(rpm, last) { if (this.stand !== K.tonStand) this.bau(); this.last = last; this.f = Math.max(6, rpm * this.p.n / 120); }
    takt(P, dP) { const f = this.f * this.p.kap; this.m = this.M.takt(P, f, this.last, dP); this.u = this.U.takt(P, f, this.last, dP); }
  }
  K.Motorklang = Motorklang; K.klangProfil = profil; K.TONFAM = FAM;
  /** Aufnahmen einer Familie nachladen (Browser) */
  const laeuft = {}; K.tonLaden = (v) => {
    if (typeof document === 'undefined') return; const F = FAM[profil(v).fam], N = [...new Set([...Object.keys(F.m), ...Object.keys(F.u)])].filter((n) => !n.includes(':') && !K.TON[n]);
    const holen = (n) => laeuft[n] || (laeuft[n] = new Promise((ok) => { const s = document.createElement('script'); s.src = `js/ton/${n}.js`; s.onload = ok; s.onerror = () => { delete laeuft[n]; ok(); }; document.head.appendChild(s); })); if (N.length) Promise.all(N.map(holen)).then(() => { K.tonStand++; });
  };
})(globalThis);
