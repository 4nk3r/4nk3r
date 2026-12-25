/* Kleinmarkt: Inserate von Privatleuten und drei Plätzen. Einzige Quelle für Fahrzeuge in der Karriere. Ohne Oberfläche, in node prüfbar.
   Ein Inserat speichert nur Nummern; Fahrzeug, Wahrheit und Text entstehen daraus immer gleich (detail).
   Recht: §§ 433, 434 BGB Kauf und Sachmangel, § 444 BGB Ausschluss gilt nicht bei arglistigem Verschweigen, § 123 BGB Anfechtung, §§ 476, 477 BGB Verbraucherkauf beim Händler, § 22b StVG Wegstreckenzähler, § 15 FZV Halterwechsel. */
(function (G) {
  const K = G.KFZ, A = K.KAR, P = K.Kar.prototype, U = K.Leute, X = K.Zustand, B = K.BLECH, t = (de, ru) => ({ de, ru }), H = U.hash, MON = A.MON, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), { max, min, round, floor } = Math;
  /* Werte heiler Wagen für Modelle ohne Diagnoseaufträge */
  const MEHR = { felicia: 1100, bmw1: 6900, kiri10: 3900, sigil: 5600, ace: 3200, compact: 2700, urban: 7900, vwt3: 13500, lasley: 11500, asti: 14500, libeccio: 12500, sialia: 9500, negot: 9000, fairh: 9800, riverside: 4200, conquer: 6500, lightb: 7200, exterm: 6800, doutrive: 7400, frvan: 15500, mustang: 42000, eugene: 19000, shvan: 8900, ambulanz: 9900 }; for (const [id, w] of Object.entries(MEHR)) A.VALUE[id] ??= w;
  const TYPEN = Object.keys(A.VALUE).filter((id) => K.VEHICLES[id]), HAEUFIG = { golf2: 4, golf3: 5, milano: 5, felicia: 4, kiri86: 3, golf4: 2, e46: 4, astra: 4, focus: 4, ace: 4, compact: 3, kiri10: 3, sigil: 3, a4: 2, bmw1: 3, urban: 2, octavia: 3, w124: 2, sprinter: 2, ducato: 1, riverside: 1.5 };
  const folge = (s) => { let q = floor(s) % 2147483647 || 1; return () => (q = q * 16807 % 2147483647) / 2147483647; }, name = (id, l = K.lang) => K.vname(id, l).replace(/, \d{4}.*/, ''), mz = (d) => floor(d / MON);
  const diag = (id) => Object.prototype.propertyIsEnumerable.call(K.VEHICLES, id);

  /* ---------- Texte der Inserate ---------- */
  const Z = (s) => s.trim().split('\n').map((l) => { const [de, ru] = l.split('|').map((x) => x.trim()); return t(de, ru); });
  const PRAHL = Z(`
Fährt sich wie S-Klasse. | Едет как S-класс.
S-Klasse-Gefühl zum Polo-Preis!!! | Ощущения S-класса по цене Polo!!!
Zustand wie neu, sogar der Staub ist original. | Состояние как у новой, даже пыль заводская.
Rentnerfahrzeug, nur sonntags zur Kirche. | Дедушкина машина, только в церковь по воскресеньям.
Anschauen, verlieben, einsteigen. | Увидел, влюбился, поехал.
Technisch 1A, optisch 1A, preislich 1A. | Техника 1А, внешность 1А, цена 1А.
Neider vorhanden. | Завистники есть.
Keine Spinner, keine Träumer, nur echte Kenner. | Без чудаков и мечтателей, только знатоки.
Motor schnurrt wie ein Kätzchen. | Мотор мурлычет как котёнок.
Scheckheft fast gepflegt. | Сервисная книжка почти заполнена.
Geheimtipp unter Sammlern! | Тайная мечта коллекционеров!
Wer hier nicht zuschlägt, ist selbst schuld. | Кто не купит, сам виноват.
Mehr Auto braucht kein Mensch. | Больше машины не нужно никому.
Wertanlage! Wird nie wieder so günstig. | Инвестиция! Дешевле уже не будет.`), KLEIN = Z(`
Kleine Mängel altersbedingt. | Мелкие недостатки по возрасту.
Bastler haben hier ihre Freude. | Рукастым будет в радость.
Bei dem Preis darf man nicht zu viel erwarten. | За эту цену многого не ждите.
Müsste mal durchgesehen werden. | Стоило бы проверить на сервисе.
Verkauf wie besichtigt. | Продаётся как есть.
Fragen beantworte ich gern vor Ort. | На вопросы отвечу при встрече.`), GUT = Z(`
Regelmäßig gewartet, Rechnungen vorhanden. | Регулярное обслуживание, чеки есть.
Nichtraucher, Garagenwagen. | Некурящие, гаражное хранение.
Alle Mängel stehen unten, mehr ist mir nicht bekannt. | Все недостатки перечислены ниже, других не знаю.
Probefahrt gern, bitte Führerschein mitbringen. | Пробная поездка возможна, возьмите права.
Kein Notverkauf, faire Angebote willkommen. | Не срочно, разумные предложения приветствуются.
Zweitschlüssel und Handbuch dabei. | Второй ключ и инструкция в комплекте.`), KIES = Z(`
Bastlerfahrzeug, keine Garantie, Verkauf nur an Gewerbe oder Export! | Для умельцев, без гарантии, только фирмам или на экспорт!
Motor läuft, mehr sagen wir nicht. | Мотор работает, больше ничего не скажем.
Heute noch mitnehmen! | Забирайте сегодня!`), PLATZT = Z(`
Werkstattgeprüft, ein Jahr Gewährleistung. | Проверена в мастерской, год гарантии.
Inzahlungnahme möglich. | Возможен трейд-ин.
Weitere Fahrzeuge auf dem Platz. | Другие машины на площадке.`);
  const VORK = Z(`
Bin beruflich auf einer Bohrinsel. Auto steht in einer Spedition und wird geliefert. 300 € Anzahlung zur Reservierung. | Работаю на нефтяной платформе. Машина у перевозчика, привезут к вам. 300 € предоплаты за бронь.
Wagen steht im Ausland, Transportfirma bringt ihn bis vor die Tür. Nur Überweisung vorab. | Машина за границей, фирма доставит к двери. Только перевод вперёд.
Ich bin Pilot und nie zu Hause. Schlüssel kommt per Post nach Anzahlung. | Я пилот, дома не бываю. Ключ придёт почтой после предоплаты.`);

  /* ---------- Wahrheit über ein Fahrzeug ---------- */
  const EXTRA = ['zkd', 'kup', 'df', 'oel', 'wasser', 'motor', 'lager', 'spur', 'bremse', 'reifen', 'tacho', 'unfall', 'brief', 'fehler'], KAT = { zkd: 'technik', motor: 'technik', oel: 'technik', wanne: 'technik', kuehler: 'technik', kwauf: 'technik', oelauf: 'technik', kupp: 'technik', fehler: 'technik', df0: 'technik', df1: 'technik', bel0: 'technik', bel1: 'technik', reif0: 'technik', reif1: 'technik', tacho: 'km', unfall: 'unfall', blech: 'unfall', brief: 'papiere', hu: 'papiere' };
  /** Fundstelle bei der Besichtigung */
  const ORT = { zkd: 'motor', oel: 'motor', oelauf: 'motor', kuehler: 'motor', kwauf: 'motor', wanne: 'unten', kupp: 'fahrt', df0: 'unten', df1: 'unten', bel0: 'rad', bel1: 'rad', reif0: 'rad', reif1: 'rad', motor: 'fahrt', fehler: 'fahrt', tacho: 'papier', unfall: 'karo', blech: 'karo', brief: 'papier', hu: 'papier' };
  const cache = new Map();
  function detail(l) {
    const key = l.id + ':' + l.s; if (cache.has(key)) return cache.get(key); const r = folge(l.s), V = K.VEHICLES[l.veh], p = l.pl === undefined ? U.person(l.i) : U.haendler(l.pl, l.i, l.s), f = U.ART[p.art].f, D = { p, V, veh: l.veh };
    D.km = round(V.km * (0.5 + 0.95 * r()) / 100) * 100; const pf = clamp({ rentner: 0.97, familie: 0.6, sachlich: 0.9, tuner: 0.2, druck: 0.3, geizhals: 0.35, haendler: 0.6 }[p.art] ?? 0.35 + 0.5 * r(), 0, 1); const z = (D.z = X.neu(V, D.km, r, pf)); D.kmT = D.km; D.brief = 1; D.halter = 1 + floor(r() * 5); D.scheck = pf > 0.75 && p.ehr === 2; D.ang = p.gew ? 0 : r() < 0.78 ? 1 : 0;
    const schrott = l.sicher ? 0 : r() < [0.8, 0.5, 0.26][p.ehr] ? 1 + floor(r() * 2.6) : 0, E = new Set(); for (let i = 0; i < schrott; i++) E.add(EXTRA[floor(r() * EXTRA.length)]); if (p.ehr === 2) { E.delete('tacho'); } if (p.gew && p.platz !== 2) E.delete('brief'); if (!diag(l.veh)) E.delete('fehler');
    if (l.sicher) Object.assign(z, { kup: max(z.kup, 0.35), aus: 1, mot: min(z.mot, 0.68), reif: z.reif.map((x) => max(x, 3)), bel: z.bel.map((x) => max(x, 4)), df: z.df.map((x) => max(x, 0.58)), oel: max(z.oel, 0.88), kw: max(z.kw, 0.92), oelkm: min(z.oelkm, X.INTERVALL(V)) });
    if (E.has('zkd')) z.zkd = 1; if (E.has('kup')) { z.kup = 0.03 + 0.08 * r(); z.glas = 0.3; } if (E.has('df')) z.df = z.df.map(() => 0.18 + 0.14 * r()); if (E.has('oel')) { z.lko = 0.0004; z.oel = min(z.oel, 0.66); } if (E.has('wasser')) { z.lkw = 0.0012; z.kw = 0.7; } if (E.has('motor')) z.mot = 0.93; if (E.has('lager')) z.lag = 0.48; if (E.has('spur')) { const w = floor(r() * 4); z.spur[w] = (w % 2 ? 1 : -1) * 0.02; z.rad[w] = 0.35; } if (E.has('bremse')) z.bel = [0.8, 1.4]; if (E.has('reifen')) z.reif = [1.1, 1.2, 1.4, 1.3]; z.zkd = E.has('zkd') ? 1 : min(z.zkd, 0.4);
    if (E.has('tacho')) D.kmT = round(D.km * (0.42 + 0.2 * r()) / 1000) * 1000; if (E.has('brief')) D.brief = 0; D.unfall = E.has('unfall') ? 1 : 0; if (E.has('fehler')) { const J = K.JOBS.filter((j) => !j.hv && j.lvl < 3 && K.faultsFor(j, V).length), j = J[floor(r() * J.length)]; if (j) { D.job = j.id; const F = K.faultsFor(j, V); D.fault = F[floor(r() * F.length)]; } }
    D.bl = null; if (!l.sicher && B.profil(l.veh) && r() < 0.36) { const q = B.zufall(l.veh, r, r() < 0.65 ? 1 : 2); if (q.D.length && B.bild({ ...q, id: l.veh }, l.veh).length) D.bl = q; } const huM = l.sicher ? 7 + floor(r() * 14) : p.gew && p.platz < 2 ? 12 + floor(r() * 12) : r() < 0.2 ? -floor(r() * 9) - 1 : floor(r() * 24); D.hu = l.seit + huM * MON + 5;
    /* Mängelliste mit Kosten: das ist die Wahrheit */ const M = (D.M = []), kost = (b) => b.eur + b.aw * 7; for (const b of X.befund(z, V)) if (b.st > 1 && !['tank', 'motorg'].includes(b.id)) M.push({ id: b.id, n: b.n, w: b.w, eur: round(kost(b)), kat: KAT[b.id] || 'technik', wo: ORT[b.id] || (/^achse/.test(b.id) ? 'rad' : 'unten') });
    if (D.fault) { const j = K.JOBS.find((q) => q.id === D.job), c = A.fixCost(D.fault); M.push({ id: 'fehler', n: j.n, w: t('Ursache unbekannt', 'причина неизвестна'), eur: round(c.eur * 1.4 + 180), kat: 'technik', wo: 'fahrt' }); } if (D.bl) M.push({ id: 'blech', n: t('Blechschaden', 'Повреждение кузова'), w: t(B.bild({ ...D.bl, id: l.veh }, l.veh).map((q) => B.ZONEN[q.i].n.de).join(', '), B.bild({ ...D.bl, id: l.veh }, l.veh).map((q) => B.ZONEN[q.i].n.ru).join(', ')), eur: max(60, B.minder({ ...D.bl, id: l.veh }, l.veh)), kat: 'unfall', wo: 'karo' });
    const roh = A.VALUE[l.veh] * (0.93 + 0.14 * r()); if (D.unfall) M.push({ id: 'unfall', n: t('Reparierter Unfallschaden', 'Восстановлена после аварии'), w: t('Lackschicht seitlich dreimal so dick', 'слой краски сбоку втрое толще'), eur: round(roh * 0.12), kat: 'unfall', wo: 'karo' }); if (D.kmT !== D.km) M.push({ id: 'tacho', n: t('Kilometerstand gefälscht', 'Скручен пробег'), w: t(`laut HU-Berichten schon ${D.km.toLocaleString('de-DE')} km`, `по отчётам HU уже ${D.km.toLocaleString('de-DE')} км`), eur: round(roh * 0.18), kat: 'km', wo: 'papier' }); if (!D.brief) M.push({ id: 'brief', n: t('Zulassungsbescheinigung Teil II fehlt', 'Нет паспорта машины (ZB II)'), w: t('ohne sie keine Zulassung', 'без него не зарегистрировать'), eur: round(roh * 0.1 + 95), kat: 'papiere', wo: 'papier' }); if (huM < 1) M.push({ id: 'hu', n: t('HU abgelaufen', 'HU просрочен'), w: t(`seit ${max(1, -huM)} Monaten`, `уже ${max(1, -huM)} мес.`), eur: A.KOST.hu, kat: 'papiere', wo: 'papier' });
    /* Wert repariert, fairer Preis, verlangter Preis */ const kmf = (km) => clamp(1 + (V.km - km) / V.km * 0.35, 0.65, 1.3); D.val = round(roh * kmf(D.km) * (D.unfall ? 0.88 : 1) / 10) * 10; const schein = roh * kmf(D.kmT), abz = M.reduce((a, m) => a + m.eur * (m.id === 'tacho' || m.id === 'unfall' ? 0.4 : 0.85), 0); D.fair = max(D.val * 0.13, D.val * 0.86 - abz);
    let pr; if (l.sc) pr = schein * (0.28 + 0.12 * r()); else if (p.gew) { const Pl = U.PLATZ[p.platz]; pr = p.ehr === 2 ? D.fair * Pl.auf * (1 + 0.1 * r()) : max(D.fair * 1.15, schein * 0.62 * Pl.auf); } else pr = p.ehr === 2 ? D.fair * (0.86 + 0.2 * r()) : p.ehr === 1 ? min(schein, D.fair * (1.1 + 0.25 * r())) : max(D.fair * 1.2, schein * (0.6 + 0.3 * r())); if (f && !l.sc) pr *= 0.72 + 0.5 * r(); D.preis = max(150, round(pr / (pr > 3000 ? 50 : 10)) * (pr > 3000 ? 50 : 10) - (r() < 0.3 ? 1 : 0)); D.vb = r() < 0.8;
    /* offen: steht im Inserat oder wird gesagt */ for (const m of M) m.offen = p.ehr === 2 || m.id === 'hu' || m.id === 'blech' && p.ehr === 1; const zz = (L, n) => { const o = [], C = L.slice(); for (let i = 0; i < n && C.length; i++) o.push(C.splice(floor(r() * C.length), 1)[0]); return o; };
    const st = p.ehr === 0 && !p.gew ? zz(Z(`★★★ S-KLASSE GEFÜHL ★★★ | ★★★ КАК S-КЛАСС ★★★
TOP!!! Nur für Kenner | ТОП!!! Только для знатоков
wie NEU, muss man gesehen haben | как НОВАЯ, это надо видеть
Rarität, Sammlerstück!! | раритет, для коллекции!!`), 1)[0] : p.ehr === 1 ? zz(Z(`läuft | на ходу
günstig abzugeben | недорого
für Bastler oder Alltag | для умельца или на каждый день`), 1)[0] : p.gew ? t('geprüft', 'проверена') : t(huM > 0 ? `HU noch ${huM} Monate` : 'ohne HU', huM > 0 ? `HU ещё ${huM} мес.` : 'без HU'); D.titel = t(`${name(l.veh, 'de')}, ${V.y}, ${st.de}`, `${name(l.veh, 'ru')}, ${V.y}, ${st.ru}`);
    const off = M.filter((m) => m.offen), S = l.sc ? zz(VORK, 1) : [...(p.gew ? zz(p.platz === 2 ? KIES : PLATZT, 2) : zz(p.ehr === 0 ? PRAHL : p.ehr === 1 ? KLEIN : GUT.filter((_, i) => i !== 2 || off.length), p.ehr === 0 ? 3 : 2)), ...(p.gew ? [] : [U.grund(p)]), ...(off.length ? [t('Bekannte Mängel: ' + off.map((m) => m.n.de).join(', ') + '.', 'Известные недостатки: ' + off.map((m) => m.n.ru).join(', ') + '.')] : p.ehr === 2 && !p.gew ? [t('Mängel sind mir keine bekannt.', 'О недостатках мне неизвестно.')] : []), ...(f ? [U.marotte(p)] : r() < 0.3 ? [U.marotte(p)] : []), ...(p.gew ? [] : [U.spruch(p)])]; D.text = t(S.map((q) => q.de).join(' '), S.map((q) => q.ru).join(' '));
    /* Kunstgriff: Motor vorgewärmt, damit der Kaltstart nicht auffällt */ D.warm = p.ehr === 0 && M.some((m) => ['fehler', 'motor', 'zkd', 'oel'].includes(m.id)); if (cache.size > 400) cache.clear(); cache.set(key, D); return D;
  }

  /* ---------- Angebot ---------- */
  const ZAHL = 16;
  Object.assign(P, {
    markt() { const s = this.s; if (!s.mk) { s.mk = { L: [], n: 0, a: 1 + floor(this.rnd() * 5) * 2, id: 1, weg: 0 }; this.marktTag(1); } return s.mk; },
    /** Nächste noch nie gesehene Person: Reihenfolge je Karriere verschieden, aber ohne Wiederholung */
    naechster() { const m = this.s.mk, B0 = 1024; const i = floor(m.n / B0) * B0 + (m.n % B0 * (m.a * 26 + 1) + m.a * 131) % B0; m.n++; return i; },
    inserat(o = {}) {
      const s = this.s, m = s.mk, geld = max(1200, s.eur), r = () => this.rnd(), ziel = r() < 0.55 ? geld * (0.25 + 0.8 * r()) : geld * (1 + 2.2 * r() * r()), kand = o.veh ? [o.veh] : TYPEN; let best = null; for (let n = 0; n < 7; n++) { let x = r() * kand.reduce((a, id) => a + (HAEUFIG[id] || 0.6), 0); const veh = kand.find((id) => (x -= HAEUFIG[id] || 0.6) <= 0) || kand[0], q = { veh, s: 1 + floor(r() * 2e9) }, w = A.VALUE[veh] * 0.55, d = Math.abs(Math.log(w / ziel)) + m.L.filter((l) => l.veh === veh).length * 0.45 /* Vielfalt */; if (!best || d < best.d) best = { ...q, d }; if (d < 0.35) break; }
      delete best.d; const l = { id: m.id++, ...best, seit: s.day, bis: s.day + 3 + floor(r() * 8), ...o }; if (l.pl === undefined) l.i = this.naechster(); else l.i = floor(r() * 3); if (l.pl === undefined && !l.sicher && r() < 0.05) l.sc = 1; m.L.push(l); return l;
    },
    /** Täglicher Wechsel: Verkauftes verschwindet, Neues kommt. Wer noch keinen Wagen hat, findet immer etwas Brauchbares */
    marktTag(voll) {
      const s = this.s, m = s.mk; if (!m) return; m.L = m.L.filter((l) => l.bis > s.day && !l.weg); const pr = m.L.filter((l) => l.pl === undefined).length; for (let i = pr; i < ZAHL; i++) if (voll || this.rnd() < 0.5) this.inserat(); U.PLATZ.forEach((_, p) => { for (let i = m.L.filter((l) => l.pl === p).length; i < 4; i++) if (voll || this.rnd() < 0.35) { const l = this.inserat({ pl: p }); l.bis += 8; } });
      if (!s.cars.some((c) => !c.leih)) { const frei = s.eur - 90, gut = () => m.L.filter((l) => l.sicher && this.preis(l) < frei).length; for (let g = 0; g < 40 && gut() < 3; g++) { const l = this.inserat({ sicher: 1, veh: ['golf2', 'golf3', 'milano', 'felicia', 'kiri86'][floor(this.rnd() * 5)] }), q = detail(l).preis; if (q > frei) { /* Restgeld ab 600 €: die letzten Versuche werden Notverkäufe knapp unter dem Guthaben */ if (g > 25 && frei > 500) l.preis = round(frei * (0.72 + 0.24 * this.rnd()) / 10) * 10; else { m.L.pop(); continue; } } l.bis += 6; } }
    },
    detail,
    preis(l) { return l.preis ?? detail(l).preis; },
    /** Nachricht im Chat. was: da, mangel, letzt, termin, anzahlen, melden */
    schreib(l, was) {
      const s = this.s, D = detail(l), p = D.p, C = (l.chat ||= []), FR = { da: t('Hallo, ist der Wagen noch da?', 'Здравствуйте, машина ещё продаётся?'), mangel: t('Gibt es Mängel, die nicht in der Anzeige stehen?', 'Есть недостатки, которых нет в объявлении?'), letzt: t('Was letzte Preis?', 'Последняя цена?'), termin: t('Kann ich ihn mir ansehen?', 'Можно приехать посмотреть?'), anzahlen: t('Ich überweise die Anzahlung.', 'Перевожу предоплату.') }[was], sag = (x) => C.push({ v: 1, x }), n = C.filter((c) => c.w === was).length; if (FR) C.push({ v: 0, x: FR, w: was }); const r = H(l.s % 1e6, C.length + 3);
      if (l.sc) { if (was === 'anzahlen') { this.book(t('Anzahlung an Unbekannt', 'Предоплата неизвестному'), -min(300, max(0, s.eur)), 'kfz'); l.weg = 1; l.betrug = 1; sag(t('Danke! Spedition ist unterwegs.', 'Спасибо! Перевозчик выехал.')); C.push({ v: 2, x: t('Das Profil wurde gelöscht. Vorkasse an Unbekannte ist weg: Anzeige bei der Polizei erstatten, Bank anrufen.', 'Профиль удалён. Предоплату незнакомцам не вернуть: заявление в полицию, звонок в банк.') }); } else if (was === 'termin') sag(t('Besichtigung geht leider nicht. Erst Anzahlung, dann Lieferung.', 'Посмотреть нельзя. Сначала предоплата, потом доставка.')); else if (was === 'letzt') sag(t('Für Sie 100 € weniger, aber heute überweisen.', 'Для вас на 100 € меньше, но перевод сегодня.')); else sag(t('Ja mein Freund, Auto ist perfekt. 300 € Anzahlung, dann kommt Spedition.', 'Да мой друг, машина идеальна. 300 € предоплаты и приедет перевозчик.')); return l; }
      if (was === 'da') sag(n ? t('Ja. Immer noch.', 'Да. Всё ещё.') : (() => { const a = U.sag(p, 'pr', 1); return U.ART[p.art].f && !/[:,]$/.test(a.de) ? t(`${a.de} Ja, er ist noch da.`, `${a.ru} Да, ещё продаётся.`) : t('Ja, er ist noch da.', 'Да, ещё продаётся.'); })());
      else if (was === 'mangel') { const O = D.M.filter((m) => m.offen), v = D.M.filter((m) => !m.offen); if (p.ehr === 2) sag(O.length ? t('Ja: ' + O.map((m) => m.n.de).join(', ') + '.', 'Да: ' + O.map((m) => m.n.ru).join(', ') + '.') : t('Mir ist nichts bekannt.', 'Мне ничего не известно.')); else if (p.ehr === 1) sag(v.length ? t('Schauen Sie ihn sich lieber selbst an.', 'Лучше посмотрите сами.') : t('Nichts Wildes.', 'Ничего серьёзного.')); else { sag(t('Null Mängel. Steht da wie eine S-Klasse.', 'Ни одного. Стоит как S-класс.')); if (v.length) (l.lug ||= []).push(...v.map((m) => m.id)); } }
      else if (was === 'letzt') { const g = U.ART[p.art].ged; sag(U.sag(p, 'letzt')); if (n > 0 || r < 0.42 - g * 0.09) { l.block = 1; C.push({ v: 2, x: t(`${p.vn} hat Sie blockiert.`, `${p.vn}: вы заблокированы.`) }); } else if (r > 0.72 && !l.nl) { l.nl = 1; l.preis = round(this.preis(l) * (1 - U.ART[p.art].nl * 0.4) / 10) * 10; sag(t(`Na gut: ${l.preis} €. Aber nur weil Sie höflich gefragt haben. Haben Sie nicht.`, `Ну ладно: ${l.preis} €. Только потому, что вы вежливо спросили. Нет, не вежливо.`)); } }
      else if (was === 'termin') { l.termin = 1; sag(t('Passt, kommen Sie vorbei.', 'Подходит, приезжайте.')); C.push({ v: 2, x: t('Adresse freigegeben.', 'Адрес открыт.') }); }
      else if (was === 'melden') { l.weg = 1; } return l;
    },
    melden(l) { l.weg = 1; if (l.sc) { this.gain(5); this.check(); return true; } return false; },

    /* ---------- Besichtigung ---------- */
    treff(l) { const D = detail(l), A0 = U.ART[D.p.art]; return { l, D, p: D.p, preis: this.preis(l), ged: A0.ged, gef: [...(l.gef || [])], gesagt: {}, lug: [...(l.lug || [])], n: {}, gesehen: [], z: l.z || JSON.parse(JSON.stringify(D.z)), bl: l.bl || (D.bl ? JSON.parse(JSON.stringify(D.bl)) : B.neu()) }; },
    /** Einen Mangel als gefunden eintragen. Liefert neue */
    gefunden(T0, L) { const neu = L.filter((m) => !T0.gef.includes(m.id)); T0.gef.push(...neu.map((m) => m.id)); T0.l.gef = T0.gef; if (neu.some((m) => !m.offen)) T0.einig = 0; /* neuer, nicht genannter Mangel: neu verhandeln */ return neu; },
    /** Frage stellen: grund, unfall, technik, km, papiere. Liefert { x Text, neu gefundene Mängel, luege } */
    frage(T0, q) {
      const { D, p } = T0, n = (T0.n[q] = (T0.n[q] || 0) + 1), pr = U.sag(p, 'pr', T0.gesehen.length + n); T0.gesehen.push(q); const vor = (a) => t(`${pr.de} ${a.de}`, `${pr.ru} ${a.ru}`); if (q === 'grund') return { x: vor(U.grund(p)), neu: [] }; if (q === 'plausch') return { x: n % 2 ? U.marotte(p, n >> 1) : U.sag(p, 'fa', n), neu: [] };
      const M = D.M.filter((m) => m.kat === q), alles = { unfall: t('Unfallfrei.', 'Не битая.'), technik: t('Läuft einwandfrei.', 'Работает безупречно.'), km: t(`${D.kmT.toLocaleString('de-DE')} Kilometer, stimmt.`, `${D.kmT.toLocaleString('de-DE')} километров, всё верно.`), papiere: t('Alles da: Teil I, Teil II, HU-Bericht.', 'Всё есть: ZB I, ZB II, отчёт HU.') }[q], liste = (L) => t(L.map((m) => `${m.n.de}${m.w?.de ? ` (${m.w.de})` : ''}`).join(', ') + '.', L.map((m) => `${m.n.ru}${m.w?.ru ? ` (${m.w.ru})` : typeof m.w === 'string' ? ` (${m.w})` : ''}`).join(', ') + '.');
      if (!M.length) { T0.gesagt[q] = 'wahr'; return { x: vor(alles), neu: [] }; } if (p.ehr === 2) { T0.gesagt[q] = 'wahr'; return { x: vor(liste(M)), neu: this.gefunden(T0, M) }; }
      if (p.ehr === 1) { if (n > 1 || H(D.p.s, q.length) < 0.45) { T0.gesagt[q] = 'wahr'; const x = liste(M); return { x: t(`Na ja. Wenn Sie so direkt fragen: ${x.de}`, `Ну… Раз уж вы прямо спросили: ${x.ru}`), neu: this.gefunden(T0, M) }; } T0.gesagt[q] = 'offen'; return { x: vor(t('Da kann ich nichts Genaues sagen.', 'Точно сказать не могу.')), neu: [], hinweis: t('Weicht der Frage aus. Noch einmal nachfragen.', 'Уходит от ответа. Спросите ещё раз.') }; }
      T0.gesagt[q] = 'luege'; for (const m of M) if (!T0.lug.includes(m.id)) T0.lug.push(m.id); T0.l.lug = T0.lug; const zeichen = [t('Blickt dabei auf die eigenen Schuhe.', 'При этом смотрит на свои ботинки.'), t('Antwortet etwas zu schnell.', 'Отвечает слишком быстро.'), t('Stellt sich vor den Kotflügel.', 'Встаёт перед крылом, загораживая его.'), t('Lacht ohne Grund.', 'Смеётся без причины.')]; return { x: vor(alles), neu: [], luege: 1, hinweis: zeichen[floor(H(D.p.s, q.length * 7) * 4)] };
    },
    /** Besichtigung einer Stelle: karo, motor, rad, unten, innen, papier */
    schau(T0, wo) {
      const { D } = T0, M = D.M.filter((m) => m.wo === wo), H0 = []; T0.gesehen.push(wo); let L = M; if (wo === 'karo') { const u = M.find((m) => m.id === 'unfall'); if (u && !this.n('schicht')) { if (H(D.p.s, 41) < 0.4) { L = M.filter((m) => m !== u); H0.push(t('Ein Farbton passt nicht ganz. Mit einem Lackschichtmesser wäre es klar.', 'Оттенок местами не совпадает. Толщиномер дал бы ответ.')); } } }
      if (wo === 'motor' && D.warm) H0.push(t('Der Motor ist schon warm. Jemand hat ihn vor dem Termin laufen lassen: So fällt ein schlechter Kaltstart nicht auf.', 'Мотор уже тёплый. Его прогрели перед встречей, чтобы скрыть плохой холодный пуск.')); if (wo === 'innen') { if (D.kmT !== D.km) H0.push(t(`Pedalgummis und Lenkrad sind blank gewetzt. Zu ${D.kmT.toLocaleString('de-DE')} km passt das nicht. HU-Berichte zeigen lassen.`, `Накладки педалей и руль стёрты до блеска. Для ${D.kmT.toLocaleString('de-DE')} км это странно. Попросите отчёты HU.`)); if (D.fault && this.n('obd') && D.V.obd === 'obd2') { const f = D.M.find((m) => m.id === 'fehler'); if (f) L = [...L, f]; } else if (D.fault) H0.push(t('Zündung an: Eine Warnlampe bleibt verdächtig lange aus. Oder die Birne fehlt.', 'Зажигание включено: одна лампа подозрительно не горит. Или её вынули.')); }
      if (wo === 'unten' && D.z.kup < 0.14) H0.push(t('An der Getriebeglocke liegt schwarzer Abrieb.', 'На картере сцепления чёрная пыль от накладок.')); return { neu: this.gefunden(T0, L), alt: L.length, hinweis: H0 };
    },
    /** Nach der Probefahrt: was man gespürt hat. m gefahrene Meter */
    gefahren(T0, m) { const { D } = T0; if (m < 220) return { neu: [], kurz: 1 }; const L = D.M.filter((q) => q.wo === 'fahrt' || ['df0', 'df1', 'zkd', 'bel0'].includes(q.id) || /^achse/.test(q.id)); return { neu: this.gefunden(T0, L) }; },
    /** Untergrenze der Verkäuferseite: Verhandlungsspielraum und Abzug für belegte, nicht genannte Mängel */
    grenze(T0) { const N = U.ART[T0.p.art].nl * (0.5 + 0.8 * H(T0.D.p.s, 77)), arg = T0.D.M.filter((m) => T0.gef.includes(m.id) && (!m.offen || T0.p.gew)).reduce((a, m) => a + m.eur * 0.7, 0), p0 = this.preis(T0.l); return round(max(p0 * 0.45, p0 * (1 - N) - min(p0 * 0.4, arg))); },
    /** Angebot x Euro. Liefert { ja } oder { nein, neu Gegenangebot, aus Gespräch beendet } */
    biete(T0, x) { const g = this.grenze(T0); if (x >= T0.preis || T0.einig) { T0.einig = 1; return { ja: 1, x: U.sag(T0.p, 'ja') }; } if (x >= g) { T0.preis = x; T0.einig = 1; return { ja: 1, x: U.sag(T0.p, 'ja') }; } T0.ged -= x < g * 0.72 ? 2 : 1; const nx = U.sag(T0.p, 'nein', T0.ged + 5); if (T0.ged <= 0) { T0.l.block = 1; return { aus: 1, x: nx }; } T0.preis = max(g, round((T0.preis * 0.55 + g * 0.45) / 10) * 10); return { nein: 1, x: nx, preis: T0.preis }; },
    /** Kaufen. Liefert Fehlertext oder den Wagen */
    kaufe(T0) {
      const s = this.s, { l, D, p } = T0; if (s.cars.filter((c) => !c.leih).length >= this.places) return t('Kein freier Stellplatz.', 'Нет свободного места.'); if (T0.preis > s.eur) return t('Zu wenig Geld.', 'Не хватает денег.'); this.book(t('Ankauf ' + K.vname(l.veh, 'de'), 'Покупка: ' + K.vname(l.veh, 'ru')), -T0.preis, 'kfz'); const c = { id: s.id++, kind: 'eigen', veh: l.veh, st: D.fault ? 'def' : 'ready', job: D.job, fault: D.fault, eur: T0.preis, val: D.val, km: D.km, km0: D.km, kmT: D.kmT, z: T0.z, bl: T0.bl, hu: D.hu, kauf: s.day, vk: p.gew ? p.firma.de : p.n, brief: D.brief ? undefined : 0, halter: D.halter + 1 }; if (D.ang) c.kk = s.day + 7; /* auf den alten Halter zugelassen, unverzüglich umschreiben (§ 15 FZV) */ c.alt = D.ang ? 1 : undefined; const L = [...new Set(T0.lug)].filter((id) => D.M.some((m) => m.id === id) && !T0.gef.includes(id)); /* was beim Kauf bekannt war, begründet keine Rechte (§ 442 BGB) */ if (L.length) c.lug = L; if (p.gew) { c.gw = s.day + 12 * MON; c.gwL = D.M.map((m) => m.id).filter((id) => /^(motor|zkd|wanne|kuehler|kupp|df|achse|fehler)/.test(id)); } c.z._m = {}; s.cars.push(c); l.weg = 1; s.mk.weg++; s.startwagen ||= l.veh; this.check(); return c;
    },
    /** Schaden bei der Probefahrt: Minderwert nachher gegen vorher */
    probeschaden(T0, vor) { const V = T0.D.V, n = X.minder(T0.z, V) + B.minder({ ...T0.bl, id: T0.l.veh }, T0.l.veh); return max(0, round((n - vor) / 10) * 10); },
    zustandswert(T0) { return X.minder(T0.z, T0.D.V) + B.minder({ ...T0.bl, id: T0.l.veh }, T0.l.veh); },
    /** Anfechtung wegen arglistiger Täuschung: nur wenn die Unwahrheit gesagt wurde. Beweislast beim Käufer */
    anfechten(c) { if (!c.lug?.length) return null; const Q = min(0.92, 0.55 + 0.14 * c.lug.length), ok = H(c.id, 991) < Q; this.book(t('Anwalt, Kaufanfechtung', 'Адвокат, оспаривание сделки'), -140, 'kfz'); this.spend(4); delete c.lug; if (ok) { this.book(t('Kaufpreis zurück: ' + K.vname(c.veh, 'de'), 'Возврат цены: ' + K.vname(c.veh, 'ru')), c.eur, 'kfz'); this.s.cars = this.s.cars.filter((x) => x !== c); if (this.s.wag === c.id) this.s.wag = this.s.cars.find((x) => x.zul)?.id; } return { ok }; },
    /** Gewährleistung des Händlers: Mangel war beim Kauf vorhanden, zwölf Monate */
    gewaehr(c, id) { return !!(c.gw >= this.s.day && c.gwL?.includes(id)); },
    /** Der Händler behebt einen Fehler, der schon beim Kauf da war (§ 439 BGB) */
    nachbessern(c) { if (!this.gewaehr(c, 'fehler') || c.st !== 'def') return t('Keine Gewährleistung.', 'Гарантии нет.'); c.st = 'ready'; delete c.job; delete c.fault; c.gwL = c.gwL.filter((x) => x !== 'fehler'); this.spend(2); return null; },
    briefNeu(c) { if (c.brief !== 0 || c.briefDa) return null; if (this.s.eur < 95) return t('Zu wenig Geld.', 'Не хватает денег.'); this.book(t('Aufbietung und neue ZB II', 'Розыск и новый ZB II'), -95, 'kfz'); c.briefDa = this.s.day + 15; return null; },
  });
  const ws = P.wagenSichern; P.wagenSichern = function (v) { const s = this.s; if (!s.markt) return ws.call(this, v); s.bring ||= []; const w = s.cars.find((c) => c.id === s.wag); if (!w || w.st === 'sale') s.wag = (s.cars.find((c) => (c.zul || (c.kk ?? -1) >= s.day) && c.st !== 'sale') || s.cars.find((c) => c.st !== 'sale'))?.id; return this.wagen; };
  const zc = P.zulCan; P.zulCan = function (c) { if (c.brief === 0) { if (c.briefDa && this.s.day >= c.briefDa) { delete c.brief; delete c.briefDa; } else return c.briefDa ? t(`Neue ZB II in ${c.briefDa - this.s.day} Tagen.`, `Новый ZB II через ${c.briefDa - this.s.day} дн.`) : t('Zulassungsbescheinigung Teil II fehlt.', 'Нет ZB II.'); } return zc.call(this, c); };
  const ar = P.arbeit; P.arbeit = function (c, b) { const q = ar.call(this, c, b); return this.gewaehr(c, b.id) ? { eur: 0, aw: 1, fremd: 1, gw: 1 } : q; };
  const te = P.technik; P.technik = function (c, id) { const g = this.gewaehr(c, id), e = te.call(this, c, id); if (!e && g) c.gwL = c.gwL.filter((x) => x !== id); return e; };
  const nd = P.nextDay; P.nextDay = function () { nd.call(this); this.marktTag(); };
  const le = P.letzter; P.letzter = function (c) { return this.s.markt && !c.leih ? false : le.call(this, c); }; /* wer den letzten Wagen verkauft, sucht im Kleinmarkt einen neuen */
  /** Name eines Mangels aus seiner Kennung */
  const EIG = { fehler: t('technischer Defekt', 'неисправность'), blech: t('Blechschaden', 'повреждение кузова'), unfall: t('Unfallschaden', 'авария'), tacho: t('Kilometerstand', 'пробег'), brief: t('fehlende ZB II', 'отсутствие ZB II'), hu: t('abgelaufene HU', 'просроченный HU') }, mangel = (id) => EIG[id] || X.befund(X.neu(K.VEHICLES.golf2, 1e5), K.VEHICLES.golf2).find((b) => b.id === id)?.n || t('Mangel', 'недостаток');
  K.Markt = { mangel, detail, TYPEN, name, KAT, ORT, diag };
})(globalThis);
