/* Stimmen der Figuren: Kauderwelsch aus kurzen Aufnahmen (js/voice/brabbel.js, erzeugt mit voice/brabbel.py). Jede Person hat eine feste Stimme und Tonlage,
   Länge und Satzmelodie folgen dem Text. K.Stimme.sag(person, text, { tel }) liefert die Dauer in s, still() bricht ab. */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  /** Art der Person: r Tempo und Tonlage, v bevorzugte Stimme, p Pausen */
  const ART = { rentner: { r: 0.96, p: 1.4 }, familie: { r: 1.1, p: 0.6 }, student: { r: 1.03 }, muffel: { r: 0.94, p: 1.5, kurz: 0.6 }, nett: { r: 1.02 }, blender: { r: 1.05 }, druck: { r: 1.1, p: 0.5 }, eso: { r: 0.97, p: 1.5, w: 'w_schrill' }, philosoph: { r: 0.94, p: 1.7 }, dichter: { r: 1, p: 1.3, w: 'w_schrill' }, ritter: { r: 0.98, m: 'm_tief', w: 'w_schrill' }, coach: { r: 1.1, p: 0.5 }, influ: { r: 1.1, p: 0.5, w: 'w_schrill' }, agent: { r: 0.95, p: 1.3 }, geizhals: { r: 1.04, m: 'm_nase' }, schwoerer: { r: 1.06, p: 0.6, m: 'm_nase' }, prepper: { r: 0.98, m: 'm_tief' }, haendler: { r: 1.04 } };
  const wert = (p, k) => { let h = ((p.i || 0) + 1) * 2654435761 + k * 40503 >>> 0; h = Math.imul(h ^ h >>> 15, 2246822519) >>> 0; h = Math.imul(h ^ h >>> 13, 3266489917) >>> 0; return (h ^ h >>> 16) >>> 0; }, z = (p, k) => wert(p, k) / 4294967296;
  /** Anhebung je Aufnahme: tiefe Stimmen wirken in Kauderwelsch unheimlich, helle bleiben fast, wie sie sind */
  const HOCH = { m_tief: 1.2, m_mitte: 1.15, m_nase: 1.1, m_jung: 1.1, w_mitte: 1.12, w_alt: 1.1, w_jung: 1.08, w_schrill: 1.03 };
  /** Feste Stimme einer Person: { n Name, r Abspielrate, p Pausenfaktor, kurz } */
  function von(p) {
    if (p.stimme) return { p: 1, kurz: 1, ...p.stimme, r: p.stimme.r * HOCH[p.stimme.n] }; const a = ART[p.art] || {}, alt = p.alter || 40, x = z(p, 1); let n = p.w ? a.w : a.m;
    n ||= p.w ? (alt > 63 ? 'w_alt' : alt < 33 ? (x < 0.7 ? 'w_jung' : 'w_schrill') : x < 0.65 ? 'w_mitte' : x < 0.85 ? 'w_jung' : 'w_schrill') : alt > 60 ? (x < 0.6 ? 'm_tief' : 'm_nase') : alt < 33 ? (x < 0.75 ? 'm_jung' : 'm_nase') : x < 0.45 ? 'm_mitte' : x < 0.7 ? 'm_nase' : x < 0.88 ? 'm_tief' : 'm_jung';
    return { n, r: HOCH[n] * Math.max(0.98, a.r || 1) * (0.98 + 0.14 * z(p, 2)), p: a.p || 1, kurz: a.kurz || 1 };
  }
  /** Sprechplan zu einem Text: Liste { i Aufnahme, d Pause danach }. B: Aufnahmen { e Satzende, s Dauer in s }, zufall 0..1 */
  function plan(text, B, st, zufall = Math.random) {
    const S = (String(text).replace(/\s+/g, ' ').match(/[^.!?…]+[.!?…]*/g) || []).map((s) => s.trim()).filter((s) => /[\p{L}\d]/u.test(s)); if (!S.length) return []; const mitte = B.map((b, i) => [b, i]).filter(([b]) => !b.e), lang = S.reduce((a, s) => a + s.length, 0), soll = clamp(lang * 0.052, 0.7, 5.2) * st.kurz, P = []; let zuletzt = [], t = 0;
    const nimm = (L) => { const F = L.filter(([, i]) => !zuletzt.includes(i)), q = (F.length ? F : L)[Math.floor(zufall() * (F.length || L.length))]; zuletzt = [...zuletzt, q[1]].slice(-6); return q; };
    for (const s of S) { if (t > soll * 0.92 && P.length) break; const e = /\?/.test(s) ? '?' : /!/.test(s) ? '!' : '.', ende = B.map((b, i) => [b, i]).filter(([b]) => b.e === e), anteil = soll * s.length / lang; let u = 0; const E = nimm(ende.length ? ende : mitte); while (u + E[0].s / st.r < anteil * 0.8 && mitte.length) { const q = nimm(mitte); P.push({ i: q[1], d: 0.015 }); u += q[0].s / st.r; if (u > 5) break; } P.push({ i: E[1], d: 0.2 * st.p }); t += u + E[0].s / st.r + 0.2 * st.p; }
    P[P.length - 1].d = 0; return P;
  }
  let lad = null, lauf = null, nr = 0; const buf = {};
  const S = K.Stimme = {
    von, plan, an: () => K.store?.get('stimmen', true) !== false, VOL: 0.95,
    /** Aufnahmen laden, sobald ein Gespräch möglich ist */
    laden() { if (K.BRABBEL) return Promise.resolve(); return lad ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/voice/brabbel.js'; s.onload = ok; s.onerror = () => { lad = null; no(); }; document.head.append(s); }); },
    async stimme(n) { await this.laden(); const c = K.Sound.ctx; return buf[n] ||= Promise.all(K.BRABBEL[n].map(async (q) => { const a = atob(q.d), u = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) u[i] = a.charCodeAt(i); return { e: q.e, s: q.s, b: await c.decodeAudioData(u.buffer) }; })).catch((e) => { delete buf[n]; throw e; }); },
    still() { nr++; if (lauf) { const c = K.Sound.ctx, t = c.currentTime; lauf.g.gain.cancelScheduledValues(t); lauf.g.gain.setTargetAtTime(0, t, 0.02); for (const s of lauf.S) try { s.stop(t + 0.1); } catch { /* schon zu Ende */ } lauf = null; } mund(0); },
    /** o.tel: durch das Telefon. o.fertig(dauer) sobald der Ton beginnt */
    async sag(p, text, o = {}) {
      this.still(); if (!p || !text || !this.an() || !K.Sound) return 0; const c = K.Sound.ctx; if (!c || !K.Sound.on) return 0; const ich = ++nr, t0 = performance.now(), st = von(p); let B; try { B = await this.stimme(st.n); } catch { return 0; } if (ich !== nr || performance.now() - t0 > 9000 || c.state !== 'running') return 0;
      const g = c.createGain(), Q = []; g.gain.value = this.VOL * (o.v ?? 1); let e = g; if (o.tel) { const h = c.createBiquadFilter(), l = c.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = 380; l.type = 'lowpass'; l.frequency.value = 3100; g.connect(h); h.connect(l); e = l; } e.connect(K.Sound.gain); let t = c.currentTime + 0.05; const a = t;
      for (const { i, d } of plan(text, B, st)) { const s = c.createBufferSource(), r = st.r * (0.97 + Math.random() * 0.06); s.buffer = B[i].b; s.playbackRate.value = r; s.connect(g); s.start(t); t += B[i].b.duration / r + d; Q.push(s); } const m = lauf = { g, S: Q }, dauer = t - a; mund(dauer); o.fertig?.(dauer); if (Q.length) Q[Q.length - 1].onended = () => { if (lauf === m) { lauf = null; mund(0); } }; return dauer;
    },
    spricht: () => !!lauf,
  };
  /* Seite gewechselt: niemand redet weiter. In Werkstatt und Markt laden, sobald die Seite steht; in der Stadt ruft stadt_fahrt.js nach den Fahrzeugen */
  if (G.document) G.addEventListener('hashchange', () => { S.still(); if (S.an() && /^#(karriere|markt)/.test(location.hash)) setTimeout(() => S.laden().catch(() => {}), 1200); });
  /** Gezeichnetes Gesicht bewegt sich, solange gesprochen wird */
  let mu = 0; function mund(s) { if (!G.document) return; clearTimeout(mu); document.documentElement.classList.toggle('spricht', s > 0); if (s > 0) mu = setTimeout(() => document.documentElement.classList.remove('spricht'), s * 1000); }
})(globalThis);
