/* Protokoll für die Fehlersuche: was im Spiel passiert ist, auf welchem Gerät und wie flüssig es lief.
   Liegt auf dem Gerät und geht nach dem Spielstand in dasselbe private Lager, je Gerät eine Datei unter debug/.
   Ohne Konto verlässt nichts das Gerät. Zugangsschlüssel und Name der Werkstatt stehen nie darin. */
(function (G) {
  const K = G.KFZ, VERSION = '10.0.1', KEY = 'kfz.log', MAX = 2600, FEHL = 60, TAGE = 420, r1 = (x) => Math.round(x * 10) / 10; K.VERSION = VERSION;
  const sauber = (s) => String(s ?? '').replace(/(github_pat_|gh[pousr]_)\w+/g, '***').slice(0, 300);
  let D = null, uhr = 0, offen = false, an = true, seit = Date.now(), B = null; try { an = localStorage.getItem('kfz.logaus') !== '1'; D = JSON.parse(localStorage.getItem(KEY)); } catch { /* gesperrt oder beschädigt */ }
  if (!D || D.v !== 1 || !Array.isArray(D.ev)) D = { v: 1, id: Math.random().toString(36).slice(2, 8), n: 0, ev: [], fe: [], tage: [], sp: [] }; offen = !!D.offen;
  const lege = () => { clearTimeout(uhr); uhr = 0; for (let i = 0; i < 4; i++) try { localStorage.setItem(KEY, JSON.stringify(D)); return; } catch { /* Speicher knapp: Ältestes zuerst weg, der Spielstand geht vor */ D.ev.splice(0, Math.ceil(D.ev.length / 2)); D.tage.splice(0, Math.ceil(D.tage.length / 2)); } };
  const merk = () => { D.offen = offen = true; if (!uhr) { uhr = setTimeout(lege, 4000); uhr?.unref?.(); } };
  const jetzt = () => Math.round((Date.now() - seit) / 1000);
  /** Ereignis t mit Angaben. s Sitzung, z Sekunden seit dem Start */
  function add(t, o) { if (!an) return; try { D.ev.push({ t, s: D.n, z: jetzt(), ...o }); if (D.ev.length > MAX) D.ev.splice(0, D.ev.length - MAX); merk(); } catch { /* ein Protokoll darf nie stören */ } }
  /** Fehler: gleiche werden gezählt */
  function fehler(art, text, wo) { if (!an) return; text = sauber(text); const f = D.fe.find((x) => x.x === text && x.art === art); if (f) { f.n++; f.s = D.n; f.z = jetzt(); } else { D.fe.push({ art, x: text, wo: sauber(wo), h: G.location?.hash || '', n: 1, s: D.n, z: jetzt(), ver: VERSION }); if (D.fe.length > FEHL) D.fe.shift(); } merk(); }
  G.addEventListener?.('error', (e) => { if (e.message) fehler('js', e.message, e.error?.stack || `${e.filename}:${e.lineno}`); else if (e.target?.src || e.target?.href) fehler('datei', e.target.src || e.target.href); }, true); G.addEventListener?.('unhandledrejection', (e) => fehler('zusage', e.reason?.message || e.reason, e.reason?.stack)); G.document?.addEventListener?.('webglcontextlost', () => fehler('grafik', 'WebGL-Kontext verloren'), true);
  if (G.document) { const c0 = console.error; console.error = (...a) => { fehler('konsole', a.map((x) => x?.message || x).join(' '), a.find((x) => x?.stack)?.stack); c0.apply(console, a); }; }

  /* ================= Bildrate und Kamera in der Stadt ================= */
  let gier = null;
  /** Je Bild: dt Sekunden seit dem letzten, blick Richtung der Kamera, g Fahrzeug */
  function bild(dt, blick, g) {
    if (!an || !(dt > 0)) return; B ||= { n: 0, t: 0, max: 0, lang: 0 }; B.n++; B.t += dt; if (dt > B.max) B.max = dt; if (dt > 0.05) B.lang++;
    if (B.t > 60) { add('bild', { fps: r1(B.n / B.t), max: Math.round(B.max * 1000), lang: B.lang, veh: g?.id, q: K.store.get('stq', null) }); B = null; }
    if (blick && g) { const w = Math.atan2(blick.x, blick.z), d = gier === null ? 0 : K.kurz(w - gier[0]) - K.kurz((g.h || 0) - gier[1]); /* die Kamera springt, ohne dass das Auto sich dreht */ if (Math.abs(d) > 0.45 && g.cam === gier[2] && !g.steh) add('kamera', { grad: Math.round(d * 57.3), ox: r1(g.ox || 0), v: r1(g.v || 0), zug: g.dr ? 1 : 0, pult: K.Pult?.an ? 1 : 0, cam: g.cam, dt: Math.round(dt * 1000) }); gier = [w, g.h || 0, g.cam]; } else gier = null;
  }

  /* ================= Karriere ================= */
  const de = (x) => (x && typeof x === 'object' && 'de' in x ? x.de : x), huelle = (P, n, f) => { const a = P[n]; if (typeof a !== 'function') return; P[n] = function (...w) { const v = this.s ? { eur: this.s.eur, d: this.s.day, aw: this.s.aw } : null, e = a.apply(this, w); try { const o = f.call(this, e, w, v); if (o) { const { t, ...x } = o; add(t || n, { d: v?.d, ...x }); } } catch { /* nie stören */ } return e; }; };
  function karriere() {
    const P = K.Kar?.prototype; if (!P || P._log) return; P._log = 1; const ok = (e) => (e && typeof e === 'object' && 'de' in e ? { nein: e.de } : {});
    huelle(P, 'book', function (_, [n, eur, k]) { return { t: 'geld', n: sauber(de(n)).slice(0, 60), e: Math.round(eur * 100) / 100, k: k || '' }; });
    { const nd = P.nextDay; P.nextDay = function () { nd.call(this); try { const s = this.s; if (an) { D.tage.push({ d: s.day, eur: Math.round(s.eur), ruf: r1(s.ruf * 10) / 10, rang: s.rank, xp: s.xp, ort: s.site, satz: s.rate, rk: s.rk, autos: s.cars.length, kunden: s.an?.q.length, auf: (s.an?.A.length || 0) + s.offers.length, team: s.staff.length, z: jetzt(), s: D.n }); if (D.tage.length > TAGE) D.tage.shift(); merk(); } } catch { /* nie stören */ } }; }
    huelle(P, 'angebotK', (e, [T0, tag, f, bef], v) => (e || T0.ende ? { t: 'angebot', w: T0.c.w, job: T0.c.o?.job, tag, f, bef: bef ? 1 : 0, ja: e ? 1 : 0, aw: v.aw } : null)); huelle(P, 'absage', (_, [T0, art]) => ({ w: T0.c.w, job: T0.c.o?.job, art }));
    huelle(P, 'settle', (e) => e && { t: 'abrechnung', B: e.B.map((b) => [sauber(de(b[0])).slice(0, 50), b[1]]), xp: e.xp, aw: e.aw, st: e.stars, art: e.kind }); huelle(P, 'svFertig', (e, [o]) => e && { t: 'service', w: o.w, veh: o.veh, preis: o.preis, p: e.B.score, f: e.B.F.map((x) => x.st), aw: e.aw, st: e.stern });
    huelle(P, 'kaufe', function (e, [T0]) { const D0 = T0.D; return e?.veh ? { t: 'autokauf', veh: e.veh, eur: e.eur, verlangt: D0.preis, wert: this.wertVon(e), heil: D0.val, art: D0.haus ? 'haus' : D0.nurG ? 'gewerbe' : 'privat', ehr: D0.p.ehr, M: D0.M.map((m) => m.id + (T0.gef.includes(m.id) ? '' : '?')) } : { t: 'autokauf', ...ok(e) }; });
    huelle(P, 'sold', (_, [c]) => ({ t: 'autoverkauf', veh: c.veh, eur: c.ask, ek: c.eur, seit: c.kauf })); huelle(P, 'scrap', function (e, [id], v) { return { t: 'haendler', id, eur: Math.round(this.s.eur - v.eur), ...ok(e) }; }); huelle(P, 'biete', (e, [T0, x]) => ({ t: 'gebot', x, ja: e.ja ? 1 : 0, aus: e.aus ? 1 : 0, p: T0.preis }));
    for (const [n, t] of [['buy', 'geraet'], ['beziehe', 'umzug'], ['hire', 'personal'], ['borrow', 'kredit'], ['erwirb', 'hauskauf'], ['filAuf', 'filiale'], ['kursBuchen', 'kurs'], ['qualify', 'nachweis'], ['zulassen', 'zulassung'], ['weiterGeben', 'weiter'], ['bringenLassen', 'schlepper'], ['setEmp', 'anstellung']]) huelle(P, n, (e, w) => ({ t, a: w.map((x) => (x && typeof x === 'object' ? x.veh || x.id : x)), ...ok(e) }));
    huelle(P, 'terminFertig', (e, [i, pt]) => ({ t: 'schule', i, pt: Math.round(pt), note: e })); huelle(P, 'examPart', (e, [k, teil, pt]) => ({ t: 'pruefung', k, teil, pt, e })); huelle(P, 'faSchluss', (e) => ({ t: 'finanzamt', sum: e.sum, sauber: e.sauber ? 1 : 0, rate: e.rate })); huelle(P, 'broke', () => ({ t: 'pleite' })); huelle(P, 'event', function (_, [i], v) { return { t: 'ereignis', i, id: this.s.evLast, eur: Math.round(this.s.eur - v.eur) }; });
  }

  /* ================= Sitzung ================= */
  function geraet() { let gl = ''; try { const c = document.createElement('canvas').getContext('webgl2'), x = c.getExtension('WEBGL_debug_renderer_info'); gl = c.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : c.RENDERER); c.getExtension('WEBGL_lose_context')?.loseContext(); } catch { gl = 'keine'; } const n = navigator; return { ver: VERSION, art: G.KfzApp ? 'Android' : G.runtime?.Quit ? 'Windows' : 'Browser', ua: n.userAgent, bild: [innerWidth, innerHeight, devicePixelRatio], gl, kerne: n.hardwareConcurrency, ram: n.deviceMemory, sprache: K.lang, touch: n.maxTouchPoints }; }
  function start() {
    karriere(); if (!an) return; D.n++; D.sp.push({ s: D.n, zeit: new Date().toISOString(), ...geraet() }); if (D.sp.length > 30) D.sp.shift(); merk(); const app = K.app; add('start', { h: location.hash, modus: K.modus });
    addEventListener('hashchange', () => add('seite', { h: location.hash, modus: K.modus, ort: K.Werk?.ort })); document.addEventListener('visibilitychange', () => { if (document.hidden) { add('weg', {}); lege(); } else add('da', {}); }); addEventListener('pagehide', lege); addEventListener('gamepadconnected', (e) => add('pult', { id: e.gamepad.id, map: e.gamepad.mapping, a: e.gamepad.axes.length, b: e.gamepad.buttons.length }));
    if (app?.say) { const s0 = app.say; app.say = (m, bad) => { if (bad) add('hinweis', { x: sauber(m).slice(0, 120) }); return s0(m, bad); }; }
  }
  K.Log = {
    VERSION, add, fehler, bild, start, lege, get an() { return an; }, schalte(x) { an = !!x; try { if (an) localStorage.removeItem('kfz.logaus'); else { localStorage.setItem('kfz.logaus', '1'); localStorage.removeItem(KEY); } } catch { /* gesperrt */ } if (!an) { D = { v: 1, id: D.id, n: D.n, ev: [], fe: [], tage: [], sp: [] }; offen = false; } },
    /** Gibt es Neues für das Lager? */ get offen() { return an && offen; }, /** Name der Datei im Lager */ datei: (g) => `debug/${String(g || 'geraet').normalize('NFKD').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24) || 'geraet'}-${D.id}.json`,
    paket: () => ({ spiel: 'Kfz-Simulator', ver: VERSION, zeit: new Date().toISOString(), ...D, offen: undefined }), /** nach dem Hochladen; stand: Zahl der Ereignisse beim Packen */ fertig(stand) { if (D.ev.at(-1) === stand) { D.offen = offen = false; lege(); } }, letztes: () => D.ev.at(-1), get D() { return D; },
  };
})(globalThis);
