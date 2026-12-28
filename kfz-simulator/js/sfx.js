/* Geräusche außer dem Motor: Aufnahmen aus sfx_daten.js. Einzeltöne hängen an Zuständen des Fahrzeugs und der Prüfmittel,
   Dauergeräusche werden in jedem Takt neu angefordert (want) und sonst ausgeblendet. */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), LOOP = K.SFXLOOP || {};
  /** Lautstärke im Verhältnis zueinander; die Aufnahmen selbst sind auf gleichen Spitzenwert gebracht */
  const VOL = { tuer_auf: 0.4, tuer_zu: 0.6, tuer_innen: 0.6, zentral: 0.5, schluessel: 0.6, gurt: 0.35, handbremse: 0.7, handbremse_los: 0.4, haube_auf: 0.5, haube_zu: 0.6, relais: 0.3, blinker: 0.22, geblaese: 0.7, luefter: 0.7, luefter_an: 0.4, rollen: 1, rollen_stadt: 1, kies: 0.5, stoss: 0.5, stoss2: 0.5,
    bremse: 0.8, reifen: 0.9, quietsch: 0.5, schleifen: 0.8, knacken: 0.55, schlag: 0.8, ratsche: 0.5, ratsche4: 0.5, schlagschrauber: 0.9, schlagschrauber5: 0.8, buehne: 0.35, knack: 0.5, metall: 0.4, stecker_an: 0.45, stecker_ab: 0.5, dreh: 0.3, tipp: 0.14, piep: 0.2, stift: 0.25, funke: 0.9, freiton: 0.15,
    luft: 0.5, druck_ab: 0.4, messpumpe: 0.35, rollenstand: 0.4, halle: 0.11, werkzeug: 0.35, gluckern: 0.8, papier: 0.25, schrauben: 0.35, servo: 0.35, hupe: 0.5, regen: 0.35, stadt: 0.4 };
  const S = K.Sfx = {
    VOL, buf: {}, st: 0, L: {}, w: {}, wait: [],
    /** Daten beim ersten Ton laden und entpacken */
    load() {
      const c = K.Sound.ctx; if (this.st || !c || !G.document) return; this.st = 1; const s = document.createElement('script'); s.src = 'js/sfx_daten.js'; s.onerror = () => { this.st = 0; this.wait = []; };
      s.onload = () => Promise.all(Object.entries(K.SFXDATA).map(([n, b]) => { const q = atob(b), u = new Uint8Array(q.length); for (let i = 0; i < q.length; i++) u[i] = q.charCodeAt(i); return c.decodeAudioData(u.buffer).then((d) => { this.buf[n] = d; }).catch(() => {}); })).then(() => { this.st = 2; K.SFXDATA = null; const now = performance.now(); for (const [n, o, t] of this.wait) if (now - t < 900) this.play(n, o); this.wait = []; });
      document.head.append(s);
    },
    ok() { const s = K.Sound; return s && s.ctx && s.on && s.ctx.state === 'running'; },
    /** o: v Lautstärke, rate Tonhöhe, d Verzögerung in s, lp Tiefpass in Hz, len Dauer in s */
    play(n, o = {}) {
      if (!n || !this.ok()) return null; if (this.st < 2) { this.load(); if (this.wait.length < 6) this.wait.push([n, o, performance.now()]); return null; } const b = this.buf[n]; if (!b) return null; const c = K.Sound.ctx, s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + (o.d || 0), v = VOL[n] * (o.v ?? 1); let e = s;
      s.buffer = b; s.playbackRate.value = (o.rate || 1) * (0.97 + Math.random() * 0.06); if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; s.connect(f); e = f; } g.gain.value = v; e.connect(g); g.connect(K.Sound.gain); if (n in LOOP) { s.loop = true; s.loopStart = 0.05; s.loopEnd = 0.05 + LOOP[n]; }
      s.start(t); const end = o.len || (n in LOOP ? 2 : 0); if (end) { g.gain.setValueAtTime(v, t + end - 0.15); g.gain.linearRampToValueAtTime(0, t + end); s.stop(t + end + 0.02); } this.last = n; return s;
    },
    want(n, v, rate = 1, lp = 0) { if (v > 0.002) this.w[n] = [v, rate, lp]; },
    /** Angeforderte Dauergeräusche einblenden, alle übrigen ausblenden */
    flush() {
      const w = this.w; this.w = {}; if (!this.ok()) return; if (this.st < 2) { if (Object.keys(w).length) this.load(); return; } const c = K.Sound.ctx, t = c.currentTime;
      for (const n in w) if (!this.L[n] && this.buf[n]) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.buf[n]; s.loop = true; s.loopStart = 0.05; s.loopEnd = 0.05 + LOOP[n]; f.type = 'lowpass'; f.frequency.value = w[n][2] || 18000; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(K.Sound.gain); s.start(t, 0.05 + Math.random() * LOOP[n] * 0.9); this.L[n] = { s, f, g }; }
      for (const n in this.L) { const l = this.L[n], q = w[n]; if (q) { l.off = 0; l.g.gain.setTargetAtTime(q[0] * VOL[n], t, 0.09); l.s.playbackRate.setTargetAtTime(q[1], t, 0.12); l.f.frequency.setTargetAtTime(q[2] || 18000, t, 0.1); } else { l.off = l.off || t; l.g.gain.setTargetAtTime(0, t, 0.12); if (t - l.off > 1) { l.s.stop(); delete this.L[n]; } } }
    },
    /** Zustandswechsel von Fahrzeug, Prüfmittel und Ansicht vertonen */
    p: null, car: null,
    see(app, drv) {
      const A = app.S, c = A.car, V = c.V, q = (n, o) => this.play(n, o), bat = !c.batDisc && c.soc > 0.05, on = c.key > 0 && bat, d = A.dmm, hk = A.hk || {};
      const relay = V.pump === 'el' && on && c.P.pumpRelay < 100 && (c.running || c.key === 2 || c.primeT > 0) && c.fuseOk('F15'), hooks = JSON.stringify(Object.entries(hk).map(([k, v]) => [k, Object.values(v || {}).filter(Boolean)]));
      const n = { key: c.key, locked: c.locked, lights: c.lights, rear: c.rearWin, blow: c.blower, bat: c.batDisc, un: c.unplugged.size, fo: c.fuseOut.size, fb: c.fuseBlown.size, relay, glow: !!c.glowOn && bat, fan: !!c.fan, run: c.running, obd: !!A.obd?.on, view: drv ? 'road' : /^[mui]$/.test(A.view) ? A.view : this.p?.view || 'm', mode: d?.mode, jack: d?.jack, dfa: d?.fuseA, dfm: d?.fuseM, lead: Object.values(A.leads).join(), hooks, cont: !!d && d.mode === 'ohm' && d.val < 30 && d.jack === 'v' && !!A.leads.dr && A.leads.dr !== A.leads.db, ch: A.sc ? A.sc.ch.map((x) => x.on).join() : '' };
      const p = this.p; this.p = n; if (this.car !== c || !p) { this.car = c; this.t2 = 0; if (this.st < 2 && this.ok()) this.load(); return; }
      if (p.key !== n.key) { if (p.key === 0) { q(V.y > 2018 ? 'tipp' : 'schluessel', V.y > 2018 ? { v: 1.6 } : {}); if (on) q('relais', { d: 0.25, rate: 0.9 }); } else if (n.key === 0) { q(V.y > 2018 ? 'tipp' : 'dreh', { v: 1.4 }); q('relais', { d: 0.12, rate: 0.85, v: 0.8 }); } else if (n.key === 2) q('dreh', { v: 0.8 }); }
      if (p.locked !== n.locked && bat) q('zentral', n.locked ? {} : { rate: 1.08 }); if (p.lights !== n.lights || p.rear !== n.rear) { q('dreh', { v: 1.2 }); if (on) q('relais', { d: 0.05 }); } if (p.blow !== n.blow) q('dreh', { v: 1.2 });
      if (p.bat !== n.bat) { q('ratsche'); q('metall', { d: 0.9, v: 0.7, rate: 0.8 }); if (!n.bat) q('funke', { d: 1.05, v: 0.12, len: 0.12 }); }
      if (n.un > p.un) q('stecker_ab'); if (n.un < p.un) q('stecker_an'); if (n.fo > p.fo) q('stecker_ab', { rate: 1.35, v: 0.8 }); if (n.fo < p.fo || n.fb < p.fb) q('stecker_an', { rate: 1.25, v: 0.8 }); if (n.fb > p.fb) q('funke', { v: 0.35, len: 0.15 });
      if (p.relay !== n.relay) q('relais', { rate: n.relay ? 1 : 0.92 }); if (p.glow !== n.glow) q('relais', { rate: 0.7, v: 1.3 }); if (n.fan && !p.fan) { q('relais', { rate: 0.8 }); q('luefter_an'); }
      if (p.view !== n.view) { const up = n.view === 'u' || p.view === 'u'; if (p.view === 'road') { q('handbremse'); q('tuer_auf', { d: 1.2 }); q('tuer_zu', { d: 2.3 }); } else if (n.view === 'road') { q('tuer_innen'); q('gurt', { d: 0.7 }); q('handbremse_los', { d: 2.6 }); } else if (up) { q('buehne', { rate: n.view === 'u' ? 1 : 0.88 }); if (n.view === 'i') { q('tuer_auf', { d: 1.9 }); q('tuer_innen', { d: 2.9 }); } } else if (n.view === 'i') { q('tuer_auf'); q('tuer_innen', { d: 1 }); } else { q('tuer_auf', { v: 0.8 }); q('tuer_zu', { d: 0.9 }); } }
      if (d && p.mode && p.mode !== n.mode) { q('dreh'); if (p.mode === 'off') q('piep', { d: 0.25, v: 0.7 }); } if (d && p.jack && p.jack !== n.jack) { q('stecker_ab', { v: 0.6, rate: 1.1 }); q('stecker_an', { d: 0.3, v: 0.8, rate: 1.1 }); } if (p.dfa && !n.dfa || p.dfm && !n.dfm) q('funke'); if (n.cont && !p.cont) q('piep', { d: 0.1 }); if (p.ch && p.ch !== n.ch) q('stecker_an', { v: 0.7, rate: 0.9 });
      if (p.lead !== n.lead && n.un === p.un) q('metall', { v: 0.22, rate: 1.5 }); if (p.obd !== n.obd) { q(n.obd ? 'stecker_an' : 'stecker_ab', { rate: 0.85, v: 1.2 }); if (n.obd) q('piep', { d: 0.8 }); } else if (p.hooks !== n.hooks) q({ obd: 'stecker_an', clamp: 'knacken', bat: 'metall', strobe: 'knacken', fuel: 'schrauben', comp: 'ratsche', leak: 'ratsche', gas: 'metall', gauge: 'metall', ir: 'tipp' }[A.tool] || 'stecker_an', { v: 0.8 });
      /* Anlasser zieht an, dreht aber nicht: Magnetschalter klackt, bei schwacher Batterie rattert er */
      if (c.key === 2 && bat && c.rpm < 8) { const u = c.net.v('ST:50') - c.net.v('ENG'); this.t2 = (this.t2 || 0) + 1; if (u > 2.5 && (this.t2 === 1 || c.uBat < 9.6)) q('knack', { lp: 1500, rate: 0.7, v: 1.2 }); } else this.t2 = 0;
      const cab = n.view === 'i' || drv; if (c.blower && on && c.fuseOk('F20')) this.want('geblaese', cab ? 1 : 0.25, 1, cab ? 0 : 1200); if (c.fan) this.want('luefter', n.view === 'm' ? 1 : 0.35, 1, cab ? 500 : 0); if (!drv) this.want('halle', cab ? 0.4 : 1, 1, cab ? 900 : 0);
      if (A.tool === 'gas' && K.hooked?.(K.hookOf(app))) this.want('messpumpe', 0.5); if (A.tool === 'brake') this.want('rollenstand', 0.8, 1 - Math.min(0.16, (A.br?.foot || 0) / 2400), 5000);
    },
    /** Takt der Anwendung */
    tick(app, drv) { if (app && app.S?.car) this.see(app, drv); else this.p = null; this.flush(); },
    /** Anlasser dreht den Motor bei ausgebauten Kerzen oder zur Rücklaufmessung: gleiche Rechnung wie beim Start */
    crank(c, sec, open) { if (!this.ok()) return; if (!K.BANK) { K.Sound.laden(); return; } const x = K.Sound.ctx, sy = new K.Synth(c.V, x.sampleRate, 11), st = K.soundState(c, 'm'), n = Math.round(x.sampleRate * sec), b = x.createBuffer(1, n, x.sampleRate), z = sy.render(n, { ...st, rpm: open ? 300 : 230, running: false, key: 2, pump: false, comp: c.cyls.map((k, i) => open ? 0.15 : c.P.comp[i]) }), f = Math.round(x.sampleRate * 0.12); for (let i = 0; i < f; i++) z[n - 1 - i] *= i / f; b.copyToChannel(z, 0); K.Sound.engage(); const s = x.createBufferSource(); s.buffer = b; s.connect(K.Sound.gain); s.start(x.currentTime + 0.05); },
  };
  K.sfx = (n, o) => S.play(n, o);
  /** Passendes Geräusch zu einem Schritt der Arbeitskarte (deutscher Text) */
  const STEP = [[/Schlüssel abziehen|Motor starten/, 'schluessel'], [/Radschrauben lösen|Achsmutter lösen/, 'schlagschrauber5'], [/anheben/, 'buehne'], [/Druckluft|ausblasen|Strahlreinigung|Hochdruck.*abbauen|Kraftstoffdruck abbauen|Entlüftungsventil spülen/, 'druck_ab'], [/auffüllen|absaugen, frische|Öl ablassen|auffangen/, 'gluckern'], [/Stecker(verriegelung|.*abziehen)|Kabel einzeln|Kerzenstecker|Unterdruckschlauch abziehen|aus dem Sockel/, 'stecker_ab'], [/aufstecken|einstecken|rasten|Klammer schließen|Relais bis/, 'stecker_an'],
    [/Tester|Fehlerspeicher|codieren|anlernen|\bmessen|nachmessen|Ladeprogramm|registrieren/, 'piep'], [/klemm|Minusklemme|Ladegerät/, 'ratsche'], [/lösen(?! sich)|abschrauben|ausbauen|herausschrauben|herausdrehen|abnehmen|öffnen/, 'ratsche4'], [/vergleichen|markieren|zurückgeben/, 'papier'], [/reinigen|zurückschneiden|freilegen/, 'metall'], [/Einstellschraube|Gemischschraube|Leerlauf einstellen/, 'dreh'], [/Bremspedal/, 'stoss2'], [/einsetzen|montieren|einlegen|zusammenbauen|einpressen|anschließen|ansetzen|ersetzen|verwenden|auflegen|ausrichten|zurückdrücken|verbinden/, 'werkzeug']];
  /* Reine Sicht- und Wartearbeiten bleiben stumm */
  K.sfxStep = (x) => (STEP.find((q) => q[0].test(x)) || [0, ''])[1];
})(globalThis);
