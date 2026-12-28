/* Karriere: eigene Fahrzeuge auf der Straße. Zulassung, HU, Steuer, Versicherung, Betriebsstoffe, Instandsetzung, Standorte der Kundenfahrzeuge. Ohne Oberfläche.
   Rechtsrahmen: FZV §§ 41, 42 (rote Kennzeichen, Kurzzeitkennzeichen), StVZO § 29 mit Anlage VIII (HU alle 24 Monate), KraftStG § 9. Gebühren sind Spielwerte üblicher Größenordnung. */
(function (G) {
  const K = G.KFZ, A = K.KAR, P = K.Kar.prototype, t = (de, ru) => ({ de, ru }), X = K.Zustand, MON = A.MON, r2 = (x) => Math.round(x * 100) / 100, hash = (n) => { const x = Math.sin(n * 12.9898 + 4.1414) * 43758.5453; return x - Math.floor(x); };
  const START = ['golf2', 'golf3', 'milano'], KOST = { kurz: 85, zul: 65, ab: 17, hu: 155, nach: 28, abschlepp: 165, leih: 24, otto: 1.79, diesel: 1.69, oel: 15, kw: 4.5, kanister: 25, notrad: 0 };
  A.KOST = KOST; A.START = START;
  /** Jahressteuer für Pkw. Bis 30.6.2009 nach Schadstoffklasse je angefangene 100 cm³, danach Sockel plus CO2 über 95 g/km (Ausstoß aus Leistung und Masse geschätzt). Ab 30 Jahren deckelt das H-Kennzeichen */
  function steuer(V, jahr = 2026) {
    const d = V.fuel === 'diesel', h = Math.ceil(V.cc / 100), e = +(/^Euro (\d)/.exec(V.euro?.de || '')?.[1] || 0), kat = /^gereg/.test(V.euro?.de || ''); let s;
    if (V.zul === 3500) s = Math.ceil(V.zul / 200) * 11.6; else if (V.y > 2009) { const co2 = 70 + V.kw * 0.35 + (V.mass || 1300) * 0.03; s = h * (d ? 9.5 : 2) + Math.max(0, co2 - 95) * 2; } else s = h * (e >= 3 ? (d ? 15.44 : 6.75) : e === 2 ? (d ? 16.05 : 7.36) : e === 1 || kat ? (d ? 27.35 : 15.13) : (d ? 37.58 : 25.36));
    return Math.floor(jahr - V.y >= 30 ? Math.min(s, 191.73) : s);
  }
  /** Haftpflicht mit Teilkasko je Monat, grob nach Leistung */
  const vers = (V) => Math.round(26 + V.kw * 0.28 + (V.zul >= 3500 ? 22 : 0));
  /** Anlassen: bis zu zwölf Sekunden, ab der Hälfte mit etwas Gas, falls die Leerlaufabschaltung klemmt. Liefert, ob der Motor läuft */
  K.starten = (c) => { const p = c.pedal; c.key = 2; for (let i = 0; i < 240 && !c.running; i++) { if (i === 120) c.pedal = 0.15; c.step(0.05); } c.key = 1; for (let i = 0; i < 20; i++) c.step(0.05); c.pedal = p; return c.running; };
  /** Steht der Wagen? Bei Startbeschwerden immer, sonst entscheidet das Modell: auch ein CAN-Kurzschluss lässt den Motor nicht anspringen. Ergebnis je Fehler und Fahrzeug gemerkt */
  const AN = new Map(), panne = (o) => { if (['nostart', 'start', 'drain'].includes(o.job)) return true; if (!o.fault || !K.FAULTS?.[o.fault] || !K.VEHICLES[o.veh]) return false; const k = o.fault + '|' + o.veh; if (!AN.has(k)) AN.set(k, K.starten(new K.Car([o.fault], { v: o.veh, Tc: 60 }))); return !AN.get(k); };
  Object.assign(P, {
    steuer, vers,
    /** Es gibt immer ein fahrbereites, zugelassenes Fahrzeug: alte Spielstände und Neuanfänge bekommen den Anfängerwagen */
    wagenSichern(veh) {
      const s = this.s; s.bring ||= []; if (!s.cars.some((c) => c.zul && !c.leih)) { const v = K.VEHICLES[veh] && START.includes(veh) ? veh : s.startwagen || 'golf2', V = K.VEHICLES[v]; s.startwagen = v; const c = { id: s.id++, kind: 'eigen', veh: v, st: 'ready', eur: 0, val: Math.round((A.VALUE[v] || 2000) * 0.55 / 10) * 10, zul: 1, hu: s.day + 260, start: 1, km: V.km, km0: V.km }; const Z = c.z = this.neuerZustand(c, 0.62); /* alt, aber ohne sofort fällige Reparatur */ Z.kup = Math.max(Z.kup, 0.4); Z.aus = Math.max(Z.aus, 0.4); Z.mot = Math.min(Z.mot, 0.66); Z.reif = Z.reif.map((x) => Math.max(x, 3.4)); Z.bel = Z.bel.map((x) => Math.max(x, 4.5)); Z.df = Z.df.map((x) => Math.max(x, 0.6)); Z.oel = Math.max(Z.oel, 0.9); Z.kw = Math.max(Z.kw, 0.93); Z.oelkm = Math.min(Z.oelkm, X.INTERVALL(V) * 0.8); s.cars.unshift(c); s.wag = c.id; }
      const w = s.cars.find((c) => c.id === s.wag); if (!w || w.st === 'sale') s.wag = (s.cars.find((c) => c.zul && c.st !== 'sale') || s.cars[0]).id; return this.wagen;
    },
    neuerZustand(c, pf = 0.5) { const V = K.VEHICLES[c.veh]; let q = Math.floor(hash(c.id + 11) * 2e9) + 1; return X.neu(V, c.km ?? V.km, () => (q = q * 16807 % 2147483647) / 2147483647, pf); },
    zustand(c) { if (!c.z) { const V = K.VEHICLES[c.veh]; c.km ??= Math.round(V.km * (0.8 + 0.4 * hash(c.id)) / 100) * 100; c.km0 ??= c.km; c.z = this.neuerZustand(c, 0.25 + 0.6 * hash(c.id + 3)); } return c.z; },
    /** Darf der Wagen auf die Straße? null oder Grund */
    darf(c) { return c.zul || (c.kk ?? -1) >= this.s.day || this.s.q.includes('rot') ? null : t('Nicht zugelassen: Kurzzeitkennzeichen oder Zulassung nötig.', 'Не зарегистрирована: нужны краткосрочные номера или регистрация.'); },
    /** Springt an? Fahrzeuge mit Startproblem müssen erst instand gesetzt werden */
    faehrt(c) { if (c.st === 'def' && panne(c)) return t('Springt nicht an: erst instand setzen.', 'Не заводится: сначала ремонт.'); const g = X.steht(this.zustand(c)); return g === 'leer' ? t('Der Tank ist leer.', 'Пустой бак.') : g ? t('Nicht fahrbereit: Motor oder Vorbau zerstört.', 'Не на ходу: разрушен мотор или передок.') : c.st === 'sale' ? t('Inseriert: erst aus dem Verkauf nehmen.', 'Выставлена на продажу: сначала снимите.') : null; },
    nimm(id) { const c = this.s.cars.find((x) => x.id === id); if (!c) return null; const e = this.faehrt(c) || this.darf(c); if (e) return e; this.s.wag = id; return null; },
    /** Leihwagen vom Teilehändler, solange kein eigener Wagen fährt. Kosten je Arbeitstag */
    leihen() { const s = this.s; if (s.cars.some((c) => c.leih)) return null; if (s.eur < KOST.leih) return t('Zu wenig Geld.', 'Не хватает денег.'); const V = K.VEHICLES.milano, c = { id: s.id++, kind: 'eigen', veh: 'milano', st: 'ready', eur: 0, val: 0, zul: 1, hu: s.day + 400, leih: 1, km: V.km, km0: V.km }; c.z = X.neu(V, 0); c.z.km = V.km; s.cars.push(c); s.wag = c.id; this.book(t('Leihwagen', 'Прокат машины'), -KOST.leih, 'kfz'); return null; },
    leihEnde() { const s = this.s; s.cars = s.cars.filter((c) => !c.leih); this.wagenSichern(); },
    /** Kurzzeitkennzeichen, § 42 FZV: gültig bis fünf Tage nach der Zuteilung. Ohne HU nur zur Werkstatt, zur Prüfstelle und zurück */
    kurz(c) { if (this.s.eur < KOST.kurz) return t('Zu wenig Geld.', 'Не хватает денег.'); this.book(t('Kurzzeitkennzeichen mit Versicherung', 'Краткосрочные номера со страховкой'), -KOST.kurz, 'kfz'); c.kk = this.s.day + 5; return null; },
    zulCan(c) { if (c.zul) return t('Bereits zugelassen.', 'Уже зарегистрирована.'); if (c.st === 'def') return t('Erst instand setzen.', 'Сначала ремонт.'); if ((c.hu ?? -1) <= this.s.day) return t('Gültige HU fehlt.', 'Нет действующего HU.'); return this.s.eur < KOST.zul ? t('Zu wenig Geld.', 'Не хватает денег.') : null; },
    zulassen(c) { const e = this.zulCan(c); if (e) return e; c.zul = 1; delete c.kk; this.book(t('Zulassung und Kennzeichen: ' + K.vname(c.veh, 'de'), 'Регистрация и номера: ' + K.vname(c.veh, 'ru')), -KOST.zul, 'kfz'); return null; },
    letzter(c) { return !!c.leih || !!c.zul && this.s.cars.filter((x) => x.zul && !x.leih).length < 2; },
    abmelden(c) { if (this.letzter(c)) return t('Das letzte zugelassene Fahrzeug wird gebraucht.', 'Это единственная машина на ходу, она нужна.'); if (c.zul) { delete c.zul; this.book(t('Außerbetriebsetzung', 'Снятие с учёта'), -KOST.ab, 'kfz'); } return null; },
    /** Ergebnis der HU am eigenen Wagen: Plakette 24 Monate oder Nachprüfung innerhalb eines Monats */
    huFertig(c, ok) { const nach = c.nach && c.nach >= this.s.day, p = nach ? KOST.nach : KOST.hu; this.book(t(nach ? 'HU-Nachprüfung' : 'HU mit AU', nach ? 'Повторная проверка HU' : 'HU вместе с AU'), -p, 'kfz'); if (ok) { c.hu = this.s.day + 24 * MON; delete c.nach; } else c.nach = this.s.day + MON; this.spend(4); return p; },
    /** Preis einer Arbeit am eigenen Wagen. Fehlt das Gerät, macht es ein Partnerbetrieb */
    arbeit(c, b) { const fremd = b.g && b.g !== 'tank' && !this.n(b.g); return { eur: fremd ? Math.round(b.eur * 1.15 + b.aw * 9.8) : b.eur, aw: fremd ? 2 : Math.max(1, Math.round(b.aw * this.tf)), fremd }; },
    /** An der Tankstelle. was: tank, oel, kw. Liefert Menge und Preis */
    tankPreis(Z, V, was) { const M = X.MENGE(V); if (was === 'tank') { const l = (1 - Z.tank) * M.tank; return { l, eur: r2(l * (V.fuel === 'diesel' ? KOST.diesel : KOST.otto)) }; } if (was === 'oel') { const l = Math.ceil((1 - Z.oel) * M.oel * 2) / 2; return { l, eur: r2(l * KOST.oel) }; } const l = Math.ceil((1 - Z.kw) * M.kw); return { l, eur: r2(l * KOST.kw) }; },
    tankstelle(Z, V, was) { const q = this.tankPreis(Z, V, was); let f = 1; if (q.eur > this.s.eur) { if (was !== 'tank' || this.s.eur < 5) return t('Zu wenig Geld.', 'Не хватает денег.'); f = this.s.eur / q.eur; } this.book({ tank: t('Kraftstoff', 'Топливо'), oel: t('Motoröl', 'Моторное масло'), kw: t('Kühlmittel', 'Антифриз') }[was], -r2(q.eur * f), 'kfz'); Z[was] += (1 - Z[was]) * f; Z._m = {}; return null; },
    /** Wo steht das Fahrzeug eines Kundenauftrags: hof, stadt (abholen) oder panne (springt nicht an, abschleppen) */
    wo(o) { if (o.kind !== 'kunde' || o.geholt || o.veh === 'ev' || o.lock) return 'hof'; if (panne(o)) return 'panne'; return hash(o.id * 3 + 1) < 0.55 ? 'stadt' : 'hof'; },
    gebracht(id, err = 0) { const s = this.s, i = s.bring.findIndex((x) => x.id === id); if (i < 0) return; s.bring.splice(i, 1); this.book(t('Fahrzeug zum Kunden gebracht', 'Машина возвращена клиенту'), 25, 'kunde'); s.ruf = Math.min(5, Math.max(1, s.ruf + (err ? -0.02 : 0.05))); this.gain(err ? 8 : 15); this.spend(3); this.check(); },
  });
  /* Laufende Kosten der zugelassenen Fahrzeuge im Monat */
  Object.defineProperty(P, 'wagen', { get() { return this.s.cars.find((c) => c.id === this.s.wag) || null; }, configurable: true }); Object.defineProperty(P, 'autokosten', { get() { return this.s.cars.filter((c) => c.zul && !c.leih).reduce((a, c) => { const V = K.VEHICLES[c.veh]; return a + steuer(V, this.date().y) / 12 + vers(V); }, 0); }, configurable: true });
  /* Marktwert mit Technik und gefahrenen Kilometern */ const w0 = P.wertVon; P.wertVon = function (c) { let w = w0.call(this, c); if (c.z) { const V = K.VEHICLES[c.veh]; const m = X.minder(c.z, V); w -= (K.BLECH ? K.BLECH.sanft(m, w * 0.6, w * 0.85) : Math.min(w * 0.6, m)) + Math.min(w * 0.3, w * 0.35 * Math.max(0, (c.km || 0) - (c.km0 ?? c.km ?? 0)) / 100000); } return Math.max(100, Math.round(w / 10) * 10); };
  const f0 = P.fixed; P.fixed = function () { const L = f0.call(this), a = Math.round(this.autokosten); if (a) L.push([t('Steuer und Versicherung der Fahrzeuge', 'Налог и страховка машин'), a, 'priv']); return L; };
  const s0 = P.settle; P.settle = function (r) { const o = this.s.cur, e = s0.call(this, r); if (e && o?.kind === 'kunde' && o.geholt && r.solved) (this.s.bring ||= []).push({ id: o.id, veh: o.veh }); return e; };
  const sc = P.scrap; P.scrap = function (id) { const c = this.s.cars.find((x) => x.id === id); if (c && this.letzter(c)) return t('Das letzte zugelassene Fahrzeug wird gebraucht.', 'Это единственная машина на ходу, она нужна.'); sc.call(this, id); return null; };
  const li = P.list; P.list = function (id, m) { const c = this.s.cars.find((x) => x.id === id); if (c && this.letzter(c)) return t('Das letzte zugelassene Fahrzeug wird gebraucht.', 'Это единственная машина на ходу, она нужна.'); if (c) delete c.zul; li.call(this, id, m); if (this.s.wag === id) this.s.wag = this.s.cars.find((x) => x.zul)?.id; return null; };
  const nd = P.nextDay; P.nextDay = function () { nd.call(this); if (this.s.cars.some((c) => c.leih)) this.book(t('Leihwagen', 'Прокат машины'), -KOST.leih, 'kfz'); };
  P.zurueck = function (id) { const c = this.s.cars.find((x) => x.id === id); if (c?.st === 'sale') { c.st = 'ready'; delete c.ask; delete c.p; delete c.mode; } };
})(globalThis);
