/* Karriere: Rechenmodell ohne Oberfläche. Zeit in Arbeitswerten (1 AW = 6 min), Geld in Euro netto.
   Rechtsrahmen: HwO Anlage A Nr. 20 (Kfz-Techniker zulassungspflichtig), Hessischer Erlass zu einfachen Arbeiten, DGUV Information 209-093, StVZO Anlage VIIIc.
   Preise und Umsätze sind Spielwerte in realistischer Größenordnung. */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), t = (de, ru) => ({ de, ru }), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), MON = 21;

  /* ---------- Laufbahn ---------- */
  const RANKS = [
    { id: 'a1', xp: 0, n: t('Ausbildung, 1. Lehrjahr', 'Ученик, 1-й год'), pay: 1152 }, { id: 'a2', xp: 150, n: t('Ausbildung, 2. Lehrjahr', 'Ученик, 2-й год'), pay: 1210 },
    { id: 'a3', xp: 400, need: 'gp1', n: t('Ausbildung, 3. Lehrjahr', 'Ученик, 3-й год'), pay: 1323 }, { id: 'a4', xp: 700, n: t('Ausbildung, 4. Lehrjahr', 'Ученик, 4-й год'), pay: 1385 },
    { id: 'ges', xp: 1050, need: 'gp2', n: t('Kfz-Mechatroniker/in, Geselle', 'Kfz-Mechatroniker, подмастерье (Geselle)'), pay: 3241 }, { id: 'st', xp: 1800, need: 'st', n: t('Kfz-Servicetechniker/in', 'Сервис-техник (Servicetechniker)'), pay: 3864 },
    { id: 'mei', xp: 2700, need: 'mp', n: t('Kfz-Techniker-Meister/in', 'Мастер (Kfz-Techniker-Meister)'), pay: 4582 }, { id: 'inh', xp: 4300, need: 'r4', n: t('Inhaber/in Kfz-Meisterbetrieb', 'Владелец Kfz-Meisterbetrieb'), pay: 0 },
    { id: 'ob', xp: 6800, need: 'r5', n: t('Obermeister/in der Kfz-Innung', 'Старшина гильдии (Obermeister der Innung)'), pay: 0 },
  ];
  /* Prüfungen: q Fragen, praxis = Auftrag im Prüfungsmodus */
  const EXAMS = {
    gp1: { n: t('Gesellenprüfung Teil 1', 'Gesellenprüfung, часть 1'), xp: 400, rank: 1, q: 10, eur: 0, d: t('Vor dem Ende des zweiten Ausbildungsjahres. Die Kosten trägt der Ausbildungsbetrieb. 10 Fragen und ein Arbeitsauftrag im Prüfungsmodus.', 'До конца второго года. Расходы несёт предприятие. 10 вопросов и один заказ в режиме экзамена.') },
    gp2: { n: t('Gesellenprüfung Teil 2', 'Gesellenprüfung, часть 2'), xp: 1050, rank: 3, q: 15, eur: 0, d: t('Abschluss der Ausbildung. Enthält seit der Ausbildungsordnung 2013 die Fachkunde Hochvolt Stufe 2S. 15 Fragen und ein Arbeitsauftrag im Prüfungsmodus.', 'Завершение обучения. По программе 2013 года включает допуск Hochvolt 2S. 15 вопросов и один заказ в режиме экзамена.') },
    st: { n: t('Fortbildung Servicetechniker/in', 'Курс сервис-техника'), xp: 1800, rank: 4, q: 15, eur: 1950, d: t('Aufbau auf der Gesellenprüfung: Diagnose komplexer Systeme. 3.900 €, davon 50 % Zuschuss über das Aufstiegs-BAföG.', 'Надстройка над экзаменом подмастерья: диагностика сложных систем. 3.900 €, из них 50 % субсидия Aufstiegs-BAföG.') },
    mp: { n: t('Meisterprüfung, Teile I bis IV', 'Экзамен на мастера, части I–IV'), xp: 2700, rank: 5, q: 20, eur: 4500, back: 5750, d: t('Teil I Praxis, II Fachtheorie, III Betriebswirtschaft und Recht, IV Berufs- und Arbeitspädagogik. Lehrgang und Prüfung 9.000 €, davon 50 % Zuschuss über das Aufstiegs-BAföG. Nach dem Bestehen werden 2.250 € Darlehen erlassen, dazu kommen 3.500 € Aufstiegsprämie Hessen.', 'Часть I практика, II теория, III экономика и право, IV педагогика. Курс и экзамен 9.000 €, из них 50 % субсидия Aufstiegs-BAföG. После сдачи списывают 2.250 € займа и выплачивают премию земли Hessen 3.500 €.') },
  };

  /* ---------- Räume ---------- */
  const SITES = [
    { id: 'r1', n: t('Garagenwerkstatt im Gewerbehof', 'Гараж-мастерская в промзоне'), m2: 36, bays: 1, eur: 0, rent: 290, ref: 65, dispo: 500, d: t('Ein Stellplatz, Werkbank, Licht. Eigene Fahrzeuge und einfache Servicearbeiten.', 'Одно место, верстак, свет. Свои машины и простые сервисные работы.') },
    { id: 'r2', n: t('Kleine Halle', 'Небольшой цех'), m2: 90, bays: 2, eur: 2500, rent: 780, ref: 74, dispo: 3000, d: t('Zwei Stellplätze, 4,5 m Höhe: Platz für die erste Hebebühne und Druckluft.', 'Два места, высота 4,5 м: можно поставить первый подъёмник и сжатый воздух.') },
    { id: 'r3', n: t('Freie Werkstatt', 'Независимый сервис'), m2: 195, bays: 3, eur: 14000, rent: 1750, ref: 96, dispo: 10000, need: 'rolle', d: t('Drei Arbeitsplätze, Kundenannahme, Prüfstand. Setzt die Eintragung in die Handwerksrolle voraus.', 'Три поста, приёмка, тормозной стенд. Нужна запись в Handwerksrolle.') },
    { id: 'r4', n: t('Kfz-Meisterbetrieb', 'Kfz-Meisterbetrieb'), m2: 340, bays: 5, eur: 46000, rent: 3100, ref: 112, dispo: 25000, need: 'meister', d: t('Fünf Arbeitsplätze, Achsvermessung, AU und Prüfstützpunkt für die HU.', 'Пять постов, развал-схождение, AU и пункт для проведения HU.') },
    { id: 'r5', n: t('Eigenes Service-Zentrum', 'Собственный сервис-центр'), m2: 525, bays: 8, eur: 120000, rent: 5700, ref: 124, dispo: 50000, need: 'inh', own: true, d: t('Eigenes Gebäude für 690.000 €: 120.000 € Eigenkapital, Rest über 20 Jahre finanziert. Die Monatsrate ersetzt die Miete.', 'Собственное здание за 690.000 €: 120.000 € своих средств, остальное кредит на 20 лет. Платёж заменяет аренду.') },
  ];

  /* ---------- Ausrüstung: site = ab Raum, m = laufende Kosten im Monat ---------- */
  const g = (id, k, eur, site, n, d, o) => ({ id, k, eur, site, n, d, m: 0, max: 1, ...o });
  const GEAR = [
    g('dmm', 'mess', 129, 0, t('Multimeter CAT III 600 V', 'Мультиметр CAT III 600 В'), t('Spannung, Spannungsfall, Widerstand, Strom bis 10 A.', 'Напряжение, падение, сопротивление, ток до 10 А.')),
    g('gauge', 'mess', 85, 0, t('Messschieber und Bügelmessschraube', 'Штангенциркуль и микрометр'), t('Belag- und Scheibendicke.', 'Толщина колодок и дисков.')), g('ir', 'mess', 79, 0, t('Infrarotthermometer', 'ИК-термометр'), t('Thermostat, Katalysator, Bremsen vergleichen.', 'Сравнение термостата, катализатора, тормозов.')),
    g('strobe', 'mess', 95, 0, t('Zündzeitpunktpistole', 'Стробоскоп'), t('Zündzeitpunkt bei Verteilerzündung.', 'Момент зажигания на трамблёрных машинах.')), g('fluid', 'mess', 119, 0, t('Bremsflüssigkeitstester', 'Тестер тормозной жидкости'), t('Siedepunkt statt Farbe.', 'Точка кипения вместо цвета.')),
    g('comp', 'mess', 139, 0, t('Kompressionsprüfer', 'Компрессометр'), t('Verdichtungsdruck je Zylinder, Otto und Diesel.', 'Давление сжатия по цилиндрам, бензин и дизель.')), g('fuel', 'mess', 169, 0, t('Kraftstoffdruck-Messkoffer', 'Набор для давления топлива'), t('Vorförderdruck, Haltedruck.', 'Давление подкачки и удержание.')),
    g('clamp', 'mess', 189, 0, t('Stromzange AC/DC', 'Токовые клещи AC/DC'), t('Ruhestrom und Startstrom ohne Auftrennen.', 'Ток покоя и пусковой ток без разрыва цепи.')), g('leak', 'mess', 215, 0, t('Druckverlusttester', 'Тестер утечек'), t('Zeigt, wo die Verdichtung entweicht.', 'Показывает, куда уходит компрессия.')),
    g('leakoff', 'mess', 245, 0, t('Rücklaufmengen-Messset', 'Набор для слива форсунок'), t('Common-Rail-Injektoren vergleichen.', 'Сравнение форсунок Common Rail.')), g('endo', 'mess', 329, 0, t('Endoskop', 'Эндоскоп'), t('Ventile und Kanäle ohne Zerlegen.', 'Клапаны и каналы без разборки.')),
    g('bat', 'mess', 419, 0, t('Batterietester', 'Тестер АКБ'), t('Leitwert und Kaltstartstrom.', 'Проводимость и пусковой ток.')), g('smoke', 'mess', 1190, 0, t('Nebelmaschine', 'Дымогенератор'), t('Lecks in Ansaugung, Ladeluft und Abgas.', 'Утечки впуска, наддува и выпуска.')),
    g('scope', 'mess', 1690, 0, t('Zweikanal-Oszilloskop', 'Двухканальный осциллограф'), t('Sensoren, Zündung, Einspritzung, CAN.', 'Датчики, зажигание, впрыск, CAN.')), g('obd', 'mess', 2490, 0, t('Mehrmarken-Diagnosetablet', 'Мультимарочный диагностический планшет'), t('Fehlerspeicher, Messwerte, Stellgliedtests. Softwarepflege 75 € im Monat.', 'Ошибки, параметры, тесты. Обновления 75 € в месяц.'), { m: 75 }),
    g('gas', 'mess', 14800, 2, t('Abgasmessgerät mit Partikelzähler', 'Газоанализатор со счётчиком частиц'), t('Voraussetzung für die AU-Anerkennung. Kalibrierung 60 € im Monat.', 'Условие для признания AU. Калибровка 60 € в месяц.'), { m: 60 }), g('brake', 'mess', 17500, 2, t('Rollenbremsprüfstand', 'Роликовый тормозной стенд'), t('Bremskraft je Rad, Abbremsung in Prozent.', 'Тормозная сила по колёсам, коэффициент в процентах.')),
    g('hvset', 'mess', 2650, 1, t('Hochvolt-Ausrüstung', 'Набор для высокого напряжения'), t('Isolationsmessgerät, zweipoliger Spannungsprüfer, Handschuhe Klasse 0, Absperrung.', 'Мегаомметр, двухполюсный указатель, перчатки класса 0, ограждение.')),
    g('wagen', 'halle', 1350, 0, t('Werkstattwagen mit Drehmomentschlüsseln', 'Тележка с динамометрическими ключами'), t('Arbeitszeit −6 %.', 'Время работы −6 %.')), g('komp', 'halle', 3400, 1, t('Druckluftanlage mit Schlagschrauber', 'Компрессор и гайковёрт'), t('Arbeitszeit −8 %.', 'Время работы −8 %.')),
    g('lift', 'halle', 7500, 1, t('Zwei-Säulen-Hebebühne', 'Двухстоечный подъёмник'), t('Arbeitszeit −10 %, erlaubt Arbeiten an Motor, Katalysator und Partikelfilter. Jede weitere schafft einen Arbeitsplatz. Jährliche Prüfung enthalten.', 'Время −10 %, нужен для работ с мотором, катализатором и фильтром. Каждый следующий даёт рабочий пост. Ежегодная проверка включена.'), { max: 8, m: 10 }),
    g('oel', 'halle', 980, 0, t('Ölservice mit Altöllager', 'Пост замены масла и хранение отработки'), t('Öl- und Filterwechsel: in Hessen auch ohne Handwerksrolle erlaubt.', 'Замена масла и фильтров: в Hessen разрешено и без Handwerksrolle.')), g('reifen', 'halle', 6200, 1, t('Reifenmontier- und Wuchtmaschine', 'Шиномонтаж и балансировка'), t('Reifenwechsel, stark im April und Oktober.', 'Смена шин, пик в апреле и октябре.')),
    g('klima', 'halle', 4900, 1, t('Klimaservicegerät', 'Станция для кондиционеров'), t('Nur mit Sachkundenachweis. Saison Mai bis August.', 'Только с Sachkundenachweis. Сезон с мая по август.')), g('achs', 'halle', 29000, 3, t('3D-Achsmessstand', '3D-стенд развала'), t('Spur und Sturz, Kalibrierung von Assistenzsystemen.', 'Сход и развал, калибровка ассистентов.')),
    g('lager', 'halle', 5500, 2, t('Teilelager', 'Склад деталей'), t('Arbeitszeit −4 %, bessere Einkaufspreise.', 'Время −4 %, лучшие закупочные цены.')), g('tresen', 'kunde', 2800, 2, t('Kundenannahme', 'Стойка приёмки'), t('Nachfrage +12 %.', 'Спрос +12 %.')), g('sofa', 'kunde', 1600, 2, t('Wartebereich', 'Зона ожидания'), t('Zufriedenere Kunden: Bewertung steigt schneller.', 'Клиенты довольнее: рейтинг растёт быстрее.')),
    g('web', 'kunde', 900, 0, t('Website und Werbung', 'Сайт и реклама'), t('Nachfrage +15 %, 90 € im Monat.', 'Спрос +15 %, 90 € в месяц.'), { m: 90 }),
  ];
  const GI = Object.fromEntries(GEAR.map((q) => [q.id, q]));

  /* ---------- Nachweise und Personal ---------- */
  const QUAL = {
    rolle: { n: t('Eintragung in die Handwerksrolle', 'Запись в Handwerksrolle'), eur: 250, d: t('Kraftfahrzeugtechniker ist zulassungspflichtig (HwO Anlage A Nr. 20). Nötig ist eine Meisterprüfung oder ein angestellter Meister als Betriebsleiter.', 'Ремонт автомобилей требует допуска (HwO, Anlage A № 20). Нужен экзамен на мастера или нанятый мастер как Betriebsleiter.') },
    klima: { n: t('Sachkundenachweis Klimaanlagen', 'Sachkundenachweis по кондиционерам'), eur: 210, d: t('Pflicht für Arbeiten an Kältemittelkreisläufen im Fahrzeug.', 'Обязателен для работ с хладагентом в автомобиле.') },
    au: { n: t('Anerkennung als AU-Werkstatt', 'Признание AU-мастерской'), eur: 1900, d: t('StVZO Anlage VIIIc: Handwerksrolle, verantwortliche Person mit Meisterprüfung, Schulung alle 36 Monate, Abgasmessgerät. Die HU selbst nehmen nur Prüfingenieure ab.', 'StVZO, Anlage VIIIc: Handwerksrolle, ответственный мастер, обучение каждые 36 месяцев, газоанализатор. Саму HU проводят только эксперты.') },
  };
  const STAFF = {
    azubi: { n: t('Auszubildende/r', 'Ученик'), pay: 1152, cap: 16, hand: 1, d: t('Setzt eine Meisterin oder einen Meister als Ausbilder voraus.', 'Нужен мастер в роли наставника.') }, geselle: { n: t('Kfz-Mechatroniker/in', 'Механик (Geselle)'), pay: 3501, cap: 56, hand: 1, d: t('Arbeitet Service und Reparaturen selbständig ab.', 'Самостоятельно выполняет сервис и ремонт.') },
    meister: { n: t('Meister/in als Betriebsleiter', 'Мастер как Betriebsleiter'), pay: 5020, cap: 40, hand: 1, d: t('Ermöglicht die Eintragung in die Handwerksrolle ohne eigenen Meisterbrief.', 'Позволяет записаться в Handwerksrolle без своего диплома мастера.') }, berater: { n: t('Serviceberater/in', 'Приёмщик'), pay: 3552, cap: 0, hand: 0, d: t('Nachfrage +20 %.', 'Спрос +20 %.') },
  };
  const AG = 1.21; // Arbeitgeberanteile
  const LOANS = [{ eur: 5000, m: 36, z: 8.9, rank: 0 }, { eur: 25000, m: 60, z: 7.2, rank: 4 }, { eur: 60000, m: 84, z: 6.4, rank: 5 }, { eur: 125000, m: 120, z: 5.8, rank: 6 }];

  /* ---------- Aufträge ---------- */
  const VALUE = { golf2: 3900, w124: 7900, golf3: 2400, e46: 4800, a4: 9800, astra: 5900, focus: 7400, octavia: 13900, golf8: 19500, ce124: 12500, phoenix: 38000, milano: 1300, kiri86: 2600, sprinter: 7900, ducato: 14500, m3: 34000, golf4: 17500 };
  const HEAVY = ['head', 'pistons', 'cat', 'DPF'], MINOR = ['light', 'start'], DIAG = [0, 12, 18, 25], fixOf = (f) => { const F = K.FAULTS[f], [id, a] = F.fix.split(':'); return [/^(coil|inj)$/.test(id) ? { coil: 'C1', inj: 'INJ1' }[id] : id, /^(coil|inj)$/.test(id) ? 'replace' : a]; };
  const fixCost = (f) => { const [id, a] = fixOf(f), C = K.COMPONENTS[id], q = C && C.a.find((x) => x[0] === a); return q ? { eur: q[2], aw: q[3], id } : { eur: 280, aw: 16, id }; };

  class Kar {
    constructor(s) { this.s = s || Kar.fresh(''); }
    static fresh(name, seed = Math.floor(Math.random() * 1e9)) { return { v: 1, name, seed, day: 0, aw: 0, eur: 1800, xp: 0, rank: 0, ruf: 3, rn: 0, site: 0, own: { dmm: [{}] }, emp: true, q: [], ex: {}, retry: {}, loan: null, staff: [], rate: 65, offers: [], cars: [], cur: null, id: 1, led: [], m: { in: 0, out: 0 }, hist: [], yr: 0, stat: { n: 0, ok: 0, best: 0, sold: 0, seen: [] }, ach: [], ev: null, evDay: 3, news: [], rent: null }; }
    rnd() { const s = this.s; s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0; return s.seed / 4294967296; }
    pick(a) { return a[Math.floor(this.rnd() * a.length)]; }
    get site() { return SITES[this.s.site]; }
    get rank() { return RANKS[this.s.rank]; }
    get cap() { return this.s.emp ? 30 : 80; }
    /** Datum: 21 Arbeitstage je Monat, Beginn 1. September */
    date(d = this.s.day) { const m = Math.floor(d / MON); return { m: (8 + m) % 12, y: Math.floor((8 + m) / 12) + 1, d: d % MON + 1 }; }
    n(id) { return (this.s.own[id] || []).filter((x) => !x.def).length; }
    has(id) { if (['iso', 'hv'].includes(id)) id = 'hvset'; return this.n(id) > 0 || this.s.rent === id || !GI[id]; }
    staff(k) { return this.s.staff.filter((x) => x === k).length; }
    get meister() { return this.s.rank >= 6 || this.staff('meister') > 0; }
    get rolle() { return this.s.q.includes('rolle') && this.meister; }
    get yearly() { return this.s.yr; }
    book(n, eur, k = '') { const s = this.s; s.eur = Math.round((s.eur + eur) * 100) / 100; eur >= 0 ? s.m.in += eur : s.m.out -= eur; if (!['inv', 'fin', 'lohn', 'priv'].includes(k)) s.m.op = (s.m.op || 0) + eur;  s.led.unshift({ d: s.day, n, eur: Math.round(eur * 100) / 100, k }); if (s.led.length > 60) s.led.length = 60; }
    say(n, bad) { this.s.news.unshift({ d: this.s.day, n, bad: !!bad }); if (this.s.news.length > 25) this.s.news.length = 25; }

    /* ----- Kaufen und verkaufen ----- */
    can(id, used) {
      const q = GI[id], s = this.s, p = this.price(id, used); if (s.site < q.site) return t('Benötigt: ' + SITES[q.site].n.de, 'Нужно помещение: ' + SITES[q.site].n.ru); const n = (s.own[id] || []).length;
      if (id === 'lift' ? n >= this.site.bays : n >= q.max) return id === 'lift' ? t('Kein freier Stellplatz.', 'Нет свободного места.') : t('Vorhanden.', 'Уже есть.'); if (p > s.eur) return t('Zu wenig Geld.', 'Не хватает денег.'); return null;
    }
    price(id, used) { return Math.round(GI[id].eur * (used ? 0.55 : 1)); }
    buy(id, used) { const e = this.can(id, used); if (e) return e; (this.s.own[id] = this.s.own[id] || []).push(used ? { u: 1 } : {}); this.book(GI[id].n, -this.price(id, used), 'inv'); this.check(); return null; }
    sell(id) { const a = this.s.own[id]; if (!a || !a.length || id === 'dmm' && a.length < 2) return; const x = a.pop(); if (!a.length) delete this.s.own[id]; this.book(t('Verkauf: ' + GI[id].n.de, 'Продажа: ' + GI[id].n.ru), Math.round(GI[id].eur * (x.def ? 0.15 : x.u ? 0.35 : 0.45)), 'inv'); }
    fixPrice(id) { return Math.round(GI[id].eur * 0.14); }
    mend(id) { const x = (this.s.own[id] || []).find((q) => q.def), p = this.fixPrice(id); if (!x || p > this.s.eur) return false; delete x.def; this.book(t('Reparatur: ' + GI[id].n.de, 'Ремонт: ' + GI[id].n.ru), -p, 'inv'); return true; }
    lend(id) { return Math.max(15, Math.round(GI[id].eur * 0.05)); }

    siteCan(i) {
      const q = SITES[i], s = this.s; if (i !== s.site + 1) return i <= s.site ? t('Bereits erreicht.', 'Уже пройдено.') : t('Erst die vorherige Stufe.', 'Сначала предыдущая ступень.'); if (q.need === 'rolle' && !this.rolle) return t('Eintragung in die Handwerksrolle fehlt.', 'Нет записи в Handwerksrolle.');
      if (q.need === 'meister' && !(this.rolle && s.rank >= 6)) return t('Eigener Meisterbrief fehlt.', 'Нужен собственный диплом мастера.'); if (q.need === 'inh' && s.rank < 7) return t('Rang Inhaber/in fehlt.', 'Нужно звание владельца.'); if (q.eur > s.eur) return t('Zu wenig Geld.', 'Не хватает денег.'); return null;
    }
    move() { const i = this.s.site + 1, e = SITES[i] ? this.siteCan(i) : t('Höchste Stufe.', 'Высшая ступень.'); if (e) return e; this.s.site = i; this.book(SITES[i].n, -SITES[i].eur, 'inv'); this.s.rate = Math.max(this.s.rate, Math.round(SITES[i].ref * 0.95)); this.say(t('Umzug: ' + SITES[i].n.de, 'Переезд: ' + SITES[i].n.ru)); this.check(); return null; }
    qualCan(k) { const s = this.s; if (s.q.includes(k)) return t('Vorhanden.', 'Есть.'); if (k === 'rolle' && !this.meister) return t('Meisterbrief oder angestellter Meister fehlt.', 'Нет диплома мастера или нанятого мастера.'); if (k === 'klima' && s.rank < 1) return t('Ab dem 2. Lehrjahr.', 'Со 2-го года обучения.'); if (k === 'au') { if (!this.rolle) return t('Eintragung in die Handwerksrolle fehlt.', 'Нет записи в Handwerksrolle.'); if (!this.n('gas')) return t('Abgasmessgerät fehlt.', 'Нет газоанализатора.'); } if (QUAL[k].eur > s.eur) return t('Zu wenig Geld.', 'Не хватает денег.'); return null; }
    qualify(k) { const e = this.qualCan(k); if (e) return e; this.s.q.push(k); this.book(QUAL[k].n, -QUAL[k].eur); this.check(); return null; }

    /* ----- Personal, Anstellung, Kredit ----- */
    get hands() { return this.s.staff.filter((k) => STAFF[k].hand).length; }
    hireCan(k) { const s = this.s; if (s.emp) return t('Erst hauptberuflich selbständig machen.', 'Сначала уйти в собственное дело полностью.'); if (s.site < 1) return t('Zu klein: mindestens kleine Halle.', 'Слишком мало места: нужен хотя бы цех.'); if (k === 'azubi' && !this.meister) return t('Ausbildereignung fehlt (Meister/in).', 'Нет наставника с правом обучения (мастер).'); if (k === 'geselle' && !this.rolle) return t('Eintragung in die Handwerksrolle fehlt.', 'Нет записи в Handwerksrolle.'); if ((k === 'meister' || k === 'berater') && this.staff(k)) return t('Stelle ist besetzt.', 'Место занято.'); if (k === 'berater' && s.site < 2) return t('Ab freier Werkstatt.', 'Начиная с независимого сервиса.'); if (STAFF[k].hand && this.hands >= this.site.bays) return t('Kein freier Arbeitsplatz.', 'Нет свободного поста.'); return null; }
    hire(k) { const e = this.hireCan(k); if (e) return e; this.s.staff.push(k); this.say(t('Eingestellt: ' + STAFF[k].n.de, 'Принят: ' + STAFF[k].n.ru)); this.check(); return null; }
    fire(k) { const i = this.s.staff.indexOf(k); if (i < 0) return; this.s.staff.splice(i, 1); this.book(t('Abfindung und Restlohn', 'Расчёт при увольнении'), -Math.round(STAFF[k].pay * AG * 0.5)); }
    quitCan() { return this.s.rank < 4 ? t('Erst nach der Gesellenprüfung.', 'Только после экзамена подмастерья.') : null; }
    setEmp(on) { if (!on && this.quitCan()) return this.quitCan(); if (on && this.s.staff.length) return t('Mit Angestellten nicht möglich.', 'Невозможно, пока есть сотрудники.'); this.s.emp = on; this.s.aw = 0; this.say(on ? t('Wieder angestellt.', 'Снова работа по найму.') : t('Hauptberuflich selbständig.', 'Собственное дело как основное.')); return null; }
    loanCan(i) { const q = LOANS[i], s = this.s; return s.loan ? t('Laufender Kredit.', 'Кредит ещё не погашен.') : s.rank < q.rank ? t('Ab Rang ' + RANKS[q.rank].n.de, 'Со звания: ' + RANKS[q.rank].n.ru) : null; }
    loanRate(q) { const z = q.z / 1200; return q.eur * z / (1 - Math.pow(1 + z, -q.m)); }
    borrow(i) { const e = this.loanCan(i); if (e) return e; const q = LOANS[i]; this.s.loan = { rest: q.eur, z: q.z, r: Math.round(this.loanRate(q) * 100) / 100 }; this.book(t('Kreditauszahlung', 'Выдача кредита'), q.eur, 'fin'); return null; }
    repay() { const l = this.s.loan; if (!l || l.rest > this.s.eur) return false; this.book(t('Kredit abgelöst', 'Кредит погашен'), -Math.round(l.rest * 1.01 * 100) / 100, 'fin'); this.s.loan = null; return true; }

    /* ----- Nachfrage und laufender Betrieb ----- */
    get price4() { return clamp(Math.pow(this.site.ref / this.s.rate, 1.5), 0.3, 1.45); }
    get demand() { return clamp((this.s.ruf - 1.4) / 2.6, 0.12, 1.25) * this.price4 * (this.n('web') ? 1.15 : 1) * (this.n('tresen') ? 1.12 : 1) * (this.staff('berater') ? 1.2 : 1); }
    /** Verfügbare Servicearbeit je Tag in AW, nach Art */
    services() {
      const m = this.date().m, R = this.rolle, q = this.demand * (0.75 + 0.25 * this.s.site), L = []; const add = (id, n, aw) => { if (aw > 0) L.push({ id, n, aw: aw * q }); };
      add('oel', t('Ölwechsel und Inspektion', 'Масло и осмотр'), this.n('oel') ? (R ? 22 : 12) : 0); add('reifen', t('Reifenservice', 'Шиномонтаж'), this.n('reifen') ? 11 * ([3, 9].includes(m) ? 2.6 : [2, 10].includes(m) ? 1.7 : 0.6) : 0);
      add('klima', t('Klimaservice', 'Кондиционеры'), this.n('klima') && this.s.q.includes('klima') ? 9 * (m > 3 && m < 8 ? 1.9 : 0.35) : 0); add('au', t('AU und HU-Vorbereitung', 'AU и подготовка к HU'), this.n('gas') && this.s.q.includes('au') && R ? 16 : 0);
      add('achs', t('Achsvermessung', 'Развал-схождение'), this.n('achs') ? 15 : 0); add('rep', t('Reparaturen', 'Ремонт'), R ? 20 + 26 * Math.min(this.n('lift'), this.site.bays) : 0); return L;
    }
    /** Ergebnis eines Tages mit Personal; self = eigene Arbeitszeit für Service */
    yield(hands) { let L = this.services(), left = hands, aw = 0; for (const x of L) { const k = Math.min(left, x.aw); aw += k; left -= k; } return { aw, eur: aw * this.s.rate / 10 * (1 + this.margin) * 0.8 }; }
    get margin() { return this.n('lager') ? 0.28 : 0.2; }
    get buyF() { return this.n('lager') ? 0.68 : 0.74; }
    get tf() { return 1 - (this.n('wagen') ? 0.06 : 0) - (this.n('komp') ? 0.08 : 0) - (this.n('lift') ? 0.1 : 0) - (this.n('lager') ? 0.04 : 0); }
    get handAw() { return this.s.staff.reduce((a, k) => a + STAFF[k].cap, 0); }
    /** Eigener Servicetag */
    serviceDay() { const y = this.yield(this.cap); if (y.aw < 1) return null; const eur = Math.round(y.eur); this.book(t('Servicearbeiten', 'Сервисные работы'), eur, 'srv'); this.s.yr += eur; this.gain(Math.round(y.aw * 0.25)); this.spend(this.cap - this.s.aw); return { ...y, eur }; }
    spend(aw) { const s = this.s; s.aw += aw; while (s.aw >= this.cap - 1e-6) { s.aw -= this.cap; if (s.aw < 0) s.aw = 0; this.nextDay(); } }
    endDay() { this.s.aw = 0; this.nextDay(); }
    fixed() { const s = this.s, L = [[this.site.own ? t('Rate und Betriebskosten Gebäude', 'Платёж и содержание здания') : t('Miete mit Nebenkosten', 'Аренда с коммунальными'), this.site.rent], [t('Betriebshaftpflicht, BG, Kammerbeitrag', 'Страховки, BG, взнос палаты'), [35, 75, 190, 340, 520][s.site]]]; const m = Object.entries(s.own).reduce((a, [k, v]) => a + GI[k].m * v.length, 0); if (m) L.push([t('Software, Kalibrierung, Werbung', 'ПО, калибровка, реклама'), m]); if (s.staff.length) L.push([t('Löhne mit Arbeitgeberanteil', 'Зарплаты с отчислениями'), Math.round(s.staff.reduce((a, k) => a + STAFF[k].pay * AG, 0))]); if (s.loan) L.push([t('Kreditrate', 'Платёж по кредиту'), Math.min(s.loan.r, s.loan.rest)]); if (!s.emp) L.push([t('Privatentnahme', 'Личные расходы'), [1700, 1700, 2200, 2800, 3600][s.site], 'priv']); return L; }
    wage() { return Math.round(this.rank.pay * (this.s.rank < 4 ? 0.36 : 0.3)); }

    nextDay() {
      const s = this.s; s.day++; s.rent = s.cur ? s.rent : null; if (s.emp && this.rank.pay) this.book(t('Vom Lohn für die Werkstatt', 'Из зарплаты на мастерскую'), Math.round(this.wage() / MON * 100) / 100, 'lohn'); else if (!this.rank.pay) s.emp = false;
      if (s.staff.length) { const y = this.yield(this.handAw), e = Math.round(y.eur); if (e) { this.book(t('Umsatz Team', 'Выручка команды'), e, 'srv'); s.yr += e; } s.last = { aw: Math.round(y.aw), cap: this.handAw, eur: e }; }
      s.offers = s.offers.filter((o) => o.until > s.day); for (const c of s.cars) if (c.st === 'sale' && this.rnd() < c.p) this.sold(c); s.cars = s.cars.filter((c) => c.st !== 'gone');
      s.ruf += (3 - s.ruf) * 0.0015; if (s.day % MON === 0) this.month(); this.fill(); if (!s.ev && s.day >= s.evDay && this.rnd() < 0.2) { const E = EVENTS.filter((e) => e.id !== s.evLast && (!e.ok || e.ok(this))); if (E.length) { s.ev = this.pick(E).id; s.evLast = s.ev; s.evDay = s.day + 7; } } this.check();
    }
    month() {
      const s = this.s; for (const [n, e, k] of this.fixed()) if (e) this.book(n, -Math.round(e * 100) / 100, k || 'fix'); if (s.loan) { const z = s.loan.rest * s.loan.z / 1200; s.loan.rest = Math.max(0, Math.round((s.loan.rest + z - s.loan.r) * 100) / 100); if (s.loan.rest < 1) { s.loan = null; this.say(t('Kredit vollständig getilgt.', 'Кредит полностью погашен.')); } }
      for (const [k, v] of Object.entries(s.own)) for (const x of v) if (!x.def && k !== 'web' && k !== 'sofa' && k !== 'dmm' && this.rnd() < (x.u ? 0.05 : 0.008)) { x.def = 1; this.say(t(`Defekt: ${GI[k].n.de}. Reparatur ${this.fixPrice(k)} €.`, `Поломка: ${GI[k].n.ru}. Ремонт ${this.fixPrice(k)} €.`), 1); }
      const g0 = s.m.op || 0; /* Investitionen, Kredite, Lohn und Privates zählen nicht zum Betriebsergebnis */ if (g0 > 0 && !s.emp) this.book(t('Rücklage Steuern und Vorsorge', 'Резерв: налоги и страхование'), -Math.round(g0 * 0.27), 'priv');
      s.hist.push({ m: Math.floor(s.day / MON), in: Math.round(s.m.in), out: Math.round(s.m.out), eur: Math.round(s.eur) }); if (s.hist.length > 24) s.hist.shift(); s.m = { in: 0, out: 0 }; if (this.date().m === 0) s.yr = 0; if (s.eur < -this.site.dispo) this.broke();
    }
    broke() { const s = this.s; this.say(t('Zahlungsunfähig: Betrieb aufgelöst, Neubeginn in der Garage. Rang und Erfahrung bleiben.', 'Неплатёжеспособность: предприятие закрыто, новый старт в гараже. Звание и опыт сохранены.'), 1); Object.assign(s, { eur: 1200, site: 0, own: { dmm: [{}] }, staff: [], loan: null, cars: [], offers: [], cur: null, emp: s.rank < 7, rate: 65, ruf: Math.min(s.ruf, 3), rent: null, bust: (s.bust || 0) + 1 }); if (s.rank >= 7) { s.rank = 6; s.emp = true; } this.fill(); }

    /* ----- Angebote ----- */
    solvable(f, own = (k) => this.has(k), v) { const F = K.FAULTS[f]; if (F.hv) return own('hvset'); if (!K.evOf(f, v).some((e) => e === 'vis' || e === 'swap' || own(e))) return false; return !(HEAVY.includes(fixOf(f)[0]) && !this.n('lift')); }
    jobsFor(kind, open) {
      const s = this.s, top = s.rank < 1 ? 2 : 3, L = []; for (const j of K.JOBS) { if (j.lvl > top) continue; if (j.hv) { if (kind === 'kunde' && s.rank >= 4 && this.rolle) { const F = j.faults.filter((f) => this.solvable(f)); if (open ? F.length : !F.length) L.push([j, null, open ? F : j.faults]); } continue; }
        if (kind === 'kunde' && !this.rolle && !MINOR.includes(j.id)) continue; for (const v of Object.values(K.VEHICLES)) { const A = K.faultsFor(j, v); if (!A.length || kind === 'eigen' && VALUE[v.id] * 0.75 > Math.max(2600, s.eur * 1.6 + 800)) continue; const F = A.filter((f) => this.solvable(f, undefined, v)); if (open ? F.length : !F.length) L.push([j, v, open ? F : A]); } } return L;
    }
    lacks(j, v) { const A = j.hv ? j.faults : K.faultsFor(j, v), S = new Set(); for (const f of A) { if (this.solvable(f, undefined, v)) continue; const F = K.FAULTS[f], ev = K.evOf(f, v); if (F.hv) S.add('hvset'); else { if (!ev.some((e) => e === 'vis' || e === 'swap' || this.has(e))) ev.filter((e) => GI[e]).forEach((e) => S.add(e)); if (HEAVY.includes(fixOf(f)[0]) && !this.n('lift')) S.add('lift'); } } return [...S]; }
    offer(kind, open = true) {
      const s = this.s, L = this.jobsFor(kind, open); if (!L.length) return null; const byJob = [...new Set(L.map((q) => q[0].id))].filter((id) => !s.offers.some((o) => o.job === id && o.kind === kind)), jid = this.pick(byJob.length ? byJob : L.map((q) => q[0].id)), LL = L.filter((q) => q[0].id === jid), LN = LL.filter((q) => !s.offers.some((x) => x.veh === q[1]?.id)), [j, v, F] = this.pick(LN.length ? LN : LL); const fresh = F.filter((f) => !s.stat.seen.includes(f)), f = this.pick(fresh.length && this.rnd() < 0.7 ? fresh : F);
      const o = { id: s.id++, kind, job: j.id, veh: v ? v.id : 'ev', fault: f, until: s.day + 2 + Math.floor(this.rnd() * 4) }; if (!open) o.lock = this.lacks(j, v);
      if (kind === 'eigen') { const val = Math.round(VALUE[v.id] * (0.92 + this.rnd() * 0.16) / 10) * 10; o.val = val; o.eur = Math.round(val * ([0, 0.64, 0.56, 0.48][j.lvl] + (this.rnd() - 0.5) * 0.1) / 10) * 10; o.until += 3; } else o.vip = this.rnd() < 0.12 && s.ruf > 3.5; return o;
    }
    fill() {
      const s = this.s, K1 = s.offers.filter((o) => o.kind === 'kunde' && !o.lock).length, E1 = s.offers.filter((o) => o.kind === 'eigen').length, X = s.offers.filter((o) => o.lock).length, nK = clamp(Math.round((this.rolle ? 3 + s.site : 1.6) * this.demand), 2, 6), add = (o) => { if (o) s.offers.push(o); };
      for (let i = K1; i < nK; i++) if (i < 1 || this.rnd() < 0.75) add(this.offer('kunde')); for (let i = E1; i < 3; i++) { let o = null; for (let n = 0; n < 10; n++) { o = this.offer('eigen'); if (!o || o.eur <= s.eur || s.offers.some((x) => x.kind === 'eigen' && !x.lock && x.eur <= s.eur)) break; } add(o); } /* mindestens ein bezahlbares Fahrzeug */ if (X < 1 && s.rank > 0) add(this.offer(this.rolle ? 'kunde' : 'eigen', false));
    }
    /** Festpreisrahmen eines Kundenauftrags */
    plan(o) { const j = K.JOBS.find((x) => x.id === o.job), c = fixCost(o.fault); return { aw: DIAG[j.lvl] + c.aw, eur: c.eur }; }
    get places() { return this.site.bays + 2; }
    buyCar(id) { const s = this.s, o = s.offers.find((x) => x.id === id); if (!o || o.kind !== 'eigen') return null; if (s.cars.length >= this.places) return t('Kein freier Stellplatz.', 'Нет свободного места.'); if (o.eur > s.eur) return t('Zu wenig Geld.', 'Не хватает денег.'); this.book(t('Ankauf ' + K.VEHICLES[o.veh].n, 'Покупка: ' + K.VEHICLES[o.veh].n), -o.eur, 'kfz'); s.offers = s.offers.filter((x) => x !== o); s.cars.push({ ...o, st: 'def', lock: undefined }); return null; }
    /** Auftrag beginnen: o aus Angeboten oder eigener Bestand */
    start(id, loan) { const s = this.s; let o = s.cars.find((x) => x.id === id) || s.offers.find((x) => x.id === id); if (!o && s.cur && s.cur.id === id) o = s.cur; if (!o) return null; if (s.cur && s.cur.id !== id) this.drop(); if (loan) { this.book(t('Leihgebühr: ' + GI[loan].n.de, 'Прокат: ' + GI[loan].n.ru), -this.lend(loan)); s.rent = loan; } if (o.kind === 'kunde') s.offers = s.offers.filter((x) => x !== o); s.cur = { ...o, exam: undefined }; return s.cur; }
    /** Angefangenen Auftrag liegen lassen */
    drop() { const s = this.s, o = s.cur; if (!o) return; s.cur = null; s.rent = null; if (o.kind === 'kunde') { s.ruf = clamp(s.ruf - 0.12, 1, 5); this.say(t('Auftrag abgebrochen, Kunde verärgert.', 'Заказ брошен, клиент недоволен.'), 1); } this.spend(6); }

    /* ----- Abrechnung ----- */
    /** r: score, solved, aw, eur (Teile Verkaufspreis), wrong, exam */
    settle(r) {
      const s = this.s, o = s.cur; if (!o) return null; const j = K.JOBS.find((x) => x.id === o.job), p = this.plan(o), B = [], v = K.VEHICLES[o.veh], lvl = j.lvl, first = r.solved && !s.stat.seen.includes(o.fault), aw = Math.max(3, Math.round(r.aw * this.tf)); s.cur = null;
      const buy = Math.round(r.eur * this.buyF * 100) / 100; if (buy) { this.book(t('Teileeinkauf', 'Закупка деталей'), -buy, 'teile'); B.push([t('Teileeinkauf', 'Закупка деталей'), -buy]); }
      if (o.kind === 'kunde') {
        const lab = r.solved ? Math.round(Math.min(r.aw, p.aw * 1.2) * s.rate / 10) : 0, tl = r.solved ? p.eur : 0, tip = r.solved && r.score >= 95 ? (o.vip ? 40 : 15) : 0; if (lab) B.push([t(`Arbeit ${Math.min(r.aw, Math.round(p.aw * 1.2))} AW zu ${s.rate} €/h`, `Работа ${Math.min(r.aw, Math.round(p.aw * 1.2))} AW по ${s.rate} €/ч`), lab]); if (tl) B.push([t('Teile laut Auftrag', 'Детали по заказу'), tl]); if (tip) B.push([t('Trinkgeld', 'Чаевые'), tip]); if (!r.solved) B.push([t('Keine Rechnung: Werk mangelhaft (§ 633 BGB)', 'Счёта нет: работа с недостатком (§ 633 BGB)'), 0]);
        if (lab + tl + tip) this.book(t(T0(j.n).de + (v ? ', ' + v.n : ''), T0(j.n).ru + (v ? ', ' + v.n : '')), lab + tl + tip, 'kunde'); s.yr += lab + tl; const stars = r.solved ? clamp(1.5 + r.score / 100 * 3.6 - Math.max(0, r.aw / p.aw - 1.6) * 0.8, 1, 5) : 1, w = (0.16 / (1 + s.rn * 0.02) + 0.05) * (o.vip ? 1.8 : 1) * (this.n('sofa') && stars > s.ruf ? 1.3 : 1); s.ruf = clamp(s.ruf + (stars - s.ruf) * w, 1, 5); s.rn++; r.stars = Math.round(stars * 2) / 2;
      } else if (o.kind === 'eigen') { const c = s.cars.find((x) => x.id === o.id); if (c) { if (r.solved) { c.st = 'ready'; c.val = Math.round(c.val * (0.86 + 0.12 * r.score / 100) / 10) * 10; } B.push([r.solved ? t('Marktwert jetzt etwa', 'Рыночная цена теперь около') : t('Fahrzeug weiter defekt', 'Машина всё ещё неисправна'), r.solved ? c.val : 0, 1]); } }
      const base = [0, 80, 120, 170][lvl], xp = Math.round(base * r.score / 100 * (r.exam ? 1.4 : 1)) + (first ? 40 : 0); s.stat.n++; if (r.solved) { s.stat.ok++; if (first) s.stat.seen.push(o.fault); } if (r.score === 100) s.stat.best++; this.gain(xp); const d0 = s.day; this.spend(aw); this.check(); return { B, xp, first, aw, days: s.day - d0, stars: r.stars, kind: o.kind, car: o.id, sum: B.filter((b) => !b[2]).reduce((a, b) => a + b[1], 0) };
    }
    /** mode: -1 schnell, 0 normal, 1 teuer */
    list(id, mode) { const c = this.s.cars.find((x) => x.id === id); if (!c || c.st !== 'ready' && c.st !== 'sale') return; c.st = 'sale'; c.ask = Math.round(c.val * (1 + mode * 0.08) / 10) * 10; c.p = [0.6, 0.38, 0.16][mode + 1]; c.mode = mode; }
    scrap(id) { const c = this.s.cars.find((x) => x.id === id); if (!c) return; const e = Math.round((c.st === 'def' ? c.eur : c.val) * 0.6 / 10) * 10; this.book(t('Verkauf an Händler: ' + K.VEHICLES[c.veh].n, 'Продажа перекупу: ' + K.VEHICLES[c.veh].n), e, 'kfz'); this.s.cars = this.s.cars.filter((x) => x !== c); if (this.s.cur?.id === id) this.s.cur = null; }
    sold(c) { this.book(t('Verkauf ' + K.VEHICLES[c.veh].n, 'Продажа: ' + K.VEHICLES[c.veh].n), c.ask, 'kfz'); this.s.yr += c.ask; c.st = 'gone'; this.s.stat.sold++; this.say(t(`${K.VEHICLES[c.veh].n} verkauft für ${c.ask} €.`, `${K.VEHICLES[c.veh].n} продан за ${c.ask} €.`)); }

    /* ----- Fahrten in der Stadt ----- */
    holen(id, err = 0) { const o = this.s.offers.find((x) => x.id === id); if (!o) return; o.geholt = 1; o.until += 3; this.book(t('Hol- und Bringservice', 'Доставка машины клиента'), 25, 'kunde'); this.s.ruf = clamp(this.s.ruf + (err ? -0.02 : 0.04), 1, 5); this.gain(err ? 8 : 15); this.spend(3); this.check(); }
    kurier(err = 0) { this.book(t('Teilefahrt', 'Доставка запчастей'), 18, 'kunde'); this.gain(err ? 5 : 10); this.spend(4); this.check(); }

    /* ----- Erfahrung, Prüfungen, Auszeichnungen ----- */
    gain(xp) { this.s.xp += xp; }
    /** Was fehlt zum nächsten Rang */
    next() { const q = RANKS[this.s.rank + 1]; return q ? { ...q, miss: Math.max(0, q.xp - this.s.xp), ok: this.met(q.need) } : null; }
    met(n) { const s = this.s; return !n || (n === 'r4' ? s.site >= 3 : n === 'r5' ? s.site >= 4 && s.ruf >= 4.3 : !!s.ex[n]); }
    examCan(k) { const e = EXAMS[k], s = this.s; if (s.ex[k]) return t('Bestanden.', 'Сдан.'); if (s.rank < e.rank) return t('Rang fehlt: ' + RANKS[e.rank].n.de, 'Нужно звание: ' + RANKS[e.rank].n.ru); if (s.xp < e.xp) return t(`Noch ${e.xp - s.xp} EP.`, `Ещё ${e.xp - s.xp} опыта.`); if (s.day < (s.retry[k] || 0)) return t(`Wiederholung in ${s.retry[k] - s.day} Tagen.`, `Пересдача через ${s.retry[k] - s.day} дн.`); if (!s.paid?.[k] && e.eur > s.eur) return t('Zu wenig Geld.', 'Не хватает денег.'); return null; }
    examPay(k) { const e = EXAMS[k]; if (e.eur && !this.s.paid?.[k]) this.book(e.n, -e.eur); this.s.paid = { ...this.s.paid, [k]: 1 }; }
    /** teil: 't' Theorie, 'p' Praxis; Punkte 0 bis 100, bestanden ab 50 */
    examPart(k, teil, pt) { const s = this.s, x = (s.exr = s.exr || {})[k] = s.exr[k] || {}; if (pt < 50) { delete s.exr[k]; s.retry[k] = s.day + 10; this.say(t(`${EXAMS[k].n.de} nicht bestanden. Wiederholung nach 10 Arbeitstagen.`, `${EXAMS[k].n.ru}: не сдан. Пересдача через 10 рабочих дней.`), 1); return 'fail'; } x[teil] = pt; if (x.t === undefined || x.p === undefined) return 'part'; s.ex[k] = Math.round((x.t + x.p) / 2); delete s.exr[k]; if (EXAMS[k].back) this.book(t('Aufstiegs-BAföG und Prämie Hessen', 'Aufstiegs-BAföG и премия Hessen'), EXAMS[k].back); this.say(t(`${EXAMS[k].n.de} bestanden: ${s.ex[k]} Punkte.`, `${EXAMS[k].n.ru} сдан: ${s.ex[k]} баллов.`)); this.check(); return 'pass'; }
    check() {
      const s = this.s; for (;;) { const q = RANKS[s.rank + 1]; if (!q || s.xp < q.xp || !this.met(q.need)) break; s.rank++; this.say(t('Neuer Rang: ' + q.n.de, 'Новое звание: ' + q.n.ru)); (s.up = s.up || []).push(s.rank); if (!q.pay) s.emp = false; }
      for (const a of ACH) if (!s.ach.includes(a.id) && a.ok(s, this)) { s.ach.push(a.id); this.say(t('Auszeichnung: ' + a.n.de, 'Награда: ' + a.n.ru)); (s.upA = s.upA || []).push(a.id); }
    }
    event(i) { const s = this.s, e = EVENTS.find((x) => x.id === s.ev); if (!e) return null; const o = e.o[i], r = o.go(this); s.ev = null; this.check(); return r; }
  }
  const T0 = (x) => typeof x === 'function' ? x(K.V) : x;

  /* ---------- Auszeichnungen ---------- */
  const ACH = [
    { id: 'first', n: t('Erster Auftrag erledigt', 'Первый заказ выполнен'), ok: (s) => s.stat.ok > 0 }, { id: 'perf', n: t('Fünfmal 100 %', 'Пять раз 100 %'), ok: (s) => s.stat.best >= 5 }, { id: 'sold', n: t('Fünf Fahrzeuge verkauft', 'Продано пять машин'), ok: (s) => s.stat.sold >= 5 },
    { id: 'lift', n: t('Erste Hebebühne', 'Первый подъёмник'), ok: (s) => !!s.own.lift }, { id: 'kit', n: t('Alle Handprüfgeräte', 'Все ручные приборы'), ok: (s) => ['dmm', 'gauge', 'ir', 'strobe', 'fluid', 'comp', 'fuel', 'clamp', 'leak', 'leakoff', 'endo', 'bat', 'smoke', 'scope', 'obd'].every((k) => s.own[k]) }, { id: 'ten', n: t('10.000 € auf dem Konto', '10.000 € на счету'), ok: (s) => s.eur >= 10000 },
    { id: 'cat', n: t('30 verschiedene Ursachen gefunden', 'Найдено 30 разных причин'), ok: (s) => s.stat.seen.length >= 30 }, { id: 'all', n: t('Jede Ursache einmal gefunden', 'Каждая причина найдена хотя бы раз'), ok: (s) => s.stat.seen.length >= Object.keys(K.FAULTS).length }, { id: 'boss', n: t('Erste Einstellung', 'Первый сотрудник'), ok: (s) => s.staff.length > 0 },
    { id: 'star', n: t('Bewertung 4,8 nach 15 Kunden', 'Рейтинг 4,8 после 15 клиентов'), ok: (s) => s.ruf >= 4.8 && s.rn >= 15 }, { id: 'exam', n: t('Prüfung mit 92 Punkten oder mehr', 'Экзамен на 92 балла и выше'), ok: (s) => Object.values(s.ex).some((x) => x >= 92) }, { id: 'home', n: t('Eigenes Gebäude', 'Собственное здание'), ok: (s) => s.site >= 4 },
  ];

  /* ---------- Ereignisse: Entscheidungen aus dem Alltag ---------- */
  const eur = (k, n, x) => { k.book(n, x); return x; }, ruf = (k, x) => { k.s.ruf = clamp(k.s.ruf + x, 1, 5); };
  const EVENTS = [
    { id: 'schwarz', ok: (k) => k.s.rn > 1, n: t('„Geht das auch ohne Rechnung?“', '«А можно без счёта?»'), d: t('Eine Kundin bietet 350 € bar für eine Bremsenreparatur, aber ohne Rechnung.', 'Клиентка предлагает 350 € наличными за ремонт тормозов, но без счёта.'), o: [
      { n: t('Ablehnen, nur mit Rechnung', 'Отказать, только со счётом'), go: (k) => { ruf(k, 0.05); k.gain(25); return t('Richtig. Ohne-Rechnung-Abreden sind nach dem Schwarzarbeitsbekämpfungsgesetz verboten, der Vertrag ist nichtig (BGH VII ZR 6/13).', 'Верно. Работа без счёта запрещена законом SchwarzArbG, договор ничтожен (BGH VII ZR 6/13).'); } },
      { n: t('Annehmen', 'Согласиться'), go: (k) => { if (k.rnd() < 0.45) { eur(k, t('Bußgeld und Steuernachzahlung', 'Штраф и доначисление налога'), -1900); ruf(k, -0.3); return t('Der Zoll prüft: 1.900 € Bußgeld und Nachzahlung. Der Vertrag war nichtig, ein Anspruch auf Bezahlung bestand ohnehin nicht (BGH VII ZR 241/13).', 'Проверка таможни: 1.900 € штрафа и доплаты. Договор ничтожен, права на оплату и так не было (BGH VII ZR 241/13).'); } eur(k, t('Bareinnahme', 'Наличные'), 350); ruf(k, -0.1); return t('350 € erhalten. Zahlt der Kunde nicht oder gibt es einen Mangel, besteht für beide Seiten kein Anspruch (BGH VII ZR 241/13 und VII ZR 6/13).', 'Получено 350 €. Если бы клиент не заплатил или возник дефект, прав не было бы ни у кого (BGH VII ZR 241/13 и VII ZR 6/13).'); } }] },
    { id: 'pfand', ok: (k) => k.rolle, n: t('Kunde will ohne Zahlung wegfahren', 'Клиент хочет уехать без оплаты'), d: t('Rechnung über 480 €. Der Kunde verspricht Überweisung und verlangt den Schlüssel.', 'Счёт на 480 €. Клиент обещает перевести деньги и требует ключ.'), o: [
      { n: t('Fahrzeug bis zur Zahlung behalten', 'Оставить машину до оплаты'), go: (k) => { eur(k, t('Rechnung bezahlt', 'Счёт оплачен'), 480); k.gain(25); return t('Zulässig: Werkunternehmerpfandrecht (§ 647 BGB). Der Kunde zahlt mit Karte.', 'Законно: залоговое право подрядчика (§ 647 BGB). Клиент платит картой.'); } },
      { n: t('Schlüssel herausgeben', 'Отдать ключ'), go: (k) => { ruf(k, 0.05); if (k.rnd() < 0.5) { eur(k, t('Rechnung bezahlt', 'Счёт оплачен'), 480); return t('Die Überweisung kommt. Mit der Herausgabe war das Pfandrecht aber erloschen.', 'Перевод пришёл. Но с выдачей машины залоговое право прекратилось.'); } return t('Es kommt kein Geld. Mit der Herausgabe ist das Pfandrecht erloschen, nun bleibt nur Mahnung und Mahnverfahren.', 'Денег нет. С выдачей машины залоговое право прекратилось, остаются напоминание и судебный приказ.'); } }] },
    { id: 'dpf', ok: (k) => k.s.rank > 0, n: t('Partikelfilter „leer räumen“', 'Вырезать сажевый фильтр'), d: t('Ein Kunde möchte den Partikelfilter ausräumen und die Software anpassen lassen. Er zahlt 600 €.', 'Клиент просит удалить сажевый фильтр и изменить программу. Платит 600 €.'), o: [
      { n: t('Ablehnen und Alternativen erklären', 'Отказать и объяснить варианты'), go: (k) => { ruf(k, 0.04); k.gain(30); return t('Richtig. Die Betriebserlaubnis würde nach § 19 Abs. 2 StVZO erlöschen. Regeneration oder Reinigung sind zulässig.', 'Верно. Допуск к эксплуатации прекратился бы по § 19 Abs. 2 StVZO. Регенерация и очистка разрешены.'); } },
      { n: t('Durchführen', 'Сделать'), go: (k) => { eur(k, t('Umbau Abgasanlage', 'Переделка выпуска'), 600); if (k.rnd() < 0.6) { eur(k, t('Rückbau und Schadenersatz', 'Возврат и возмещение'), -2400); ruf(k, -0.4); return t('Die nächste AU deckt es auf: Rückbau und Schadenersatz 2.400 €. Die Betriebserlaubnis war erloschen (§ 19 Abs. 2 StVZO).', 'Следующая AU всё выявила: восстановление и возмещение 2.400 €. Допуск к эксплуатации был утрачен (§ 19 Abs. 2 StVZO).'); } ruf(k, -0.1); return t('600 € eingenommen, aber das Fahrzeug fährt ohne Betriebserlaubnis (§ 19 Abs. 2 StVZO).', '600 € получено, но машина ездит без допуска (§ 19 Abs. 2 StVZO).'); } }] },
    { id: 'mangel', ok: (k) => k.s.stat.n > 3 && k.s.rn > 1, n: t('Reklamation nach vier Wochen', 'Рекламация через четыре недели'), d: t('Nach einer Reparatur klappert ein Hitzeblech. Der Kunde verlangt Abhilfe.', 'После ремонта дребезжит теплозащита. Клиент требует устранить.'), o: [
      { n: t('Kostenlos nachbessern', 'Устранить бесплатно'), go: (k) => { k.spend(5); ruf(k, 0.12); k.gain(20); return t('Nacherfüllung nach § 635 BGB: Zeit kostet es, der Kunde bleibt.', 'Устранение недостатка по § 635 BGB: время потрачено, клиент остался.'); } },
      { n: t('Neuen Auftrag berechnen', 'Выставить новый счёт'), go: (k) => { ruf(k, -0.25); return t('Der Kunde schreibt eine schlechte Bewertung. Bei einem Mangel schuldet der Betrieb Nacherfüllung (§ 635 BGB).', 'Клиент пишет плохой отзыв. При недостатке мастерская обязана устранить его (§ 635 BGB).'); } }] },
    { id: 'altoel', ok: (k) => k.n('oel'), n: t('Altöl über dem Fassrand', 'Бочка отработки полна'), d: t('Das Altölfass ist voll. Die Abholung kostet 140 €.', 'Бочка с отработкой заполнена. Вывоз стоит 140 €.'), o: [
      { n: t('Entsorger beauftragen', 'Вызвать утилизатора'), go: (k) => { eur(k, t('Altölentsorgung', 'Утилизация масла'), -140); k.gain(15); return t('Mit Entsorgungsnachweis abgelegt. Altöle nicht mit Bremsflüssigkeit oder Kühlmittel mischen (AltölV).', 'Документ об утилизации подшит. Отработку нельзя смешивать с тормозной и охлаждающей жидкостью (AltölV).'); } },
      { n: t('Aufschieben', 'Отложить'), go: (k) => { if (k.rnd() < 0.4) { eur(k, t('Ölunfall, Bodenreinigung', 'Разлив масла, очистка'), -850); return t('Ein Fass läuft über: 850 € für Bindemittel und Bodenreinigung. Altöl ist wassergefährdend.', 'Бочка перелилась: 850 € на сорбент и очистку пола. Отработка опасна для воды.'); } return t('Diesmal ging es gut. Das Problem bleibt.', 'На этот раз обошлось. Проблема осталась.'); } }] },
    { id: 'teile', ok: (k) => k.s.rn > 0, n: t('Kunde bringt eigene Teile', 'Клиент привёз свои детали'), d: t('Bremsbeläge aus dem Internet, ohne erkennbare ECE-R90-Kennzeichnung.', 'Колодки из интернета, без видимой маркировки ECE-R90.'), o: [
      { n: t('Einbau ablehnen, geprüfte Teile anbieten', 'Отказать, предложить сертифицированные'), go: (k) => { eur(k, t('Bremsbeläge mit R90', 'Колодки с R90'), 70); k.gain(20); return t('Richtig: Ersatzbeläge brauchen eine Genehmigung nach UN-R 90. Der Kunde nimmt die geprüften Teile.', 'Верно: сменные колодки должны иметь одобрение UN-R 90. Клиент берёт сертифицированные.'); } },
      { n: t('Einbauen', 'Установить'), go: (k) => { if (k.rnd() < 0.5) { ruf(k, -0.25); return t('Bei der HU beanstandet. Der Kunde gibt der Werkstatt die Schuld.', 'Замечание на HU. Клиент винит мастерскую.'); } eur(k, t('Einbau Kundenteile', 'Установка деталей клиента'), 60); return t('Ohne Folgen, aber die Haftung für den Einbau bleibt bei der Werkstatt.', 'Без последствий, но ответственность за установку несёт мастерская.'); } }] },
    { id: 'uvv', ok: (k) => k.n('lift'), n: t('Prüfung der Hebebühne fällig', 'Пора проверять подъёмник'), d: t('Die jährliche Prüfung durch eine befähigte Person steht an.', 'Подошёл срок ежегодной проверки компетентным специалистом.'), o: [
      { n: t('Sofort prüfen lassen, 95 €', 'Проверить сразу, 95 €'), go: (k) => { eur(k, t('Prüfung Hebebühne', 'Проверка подъёмника'), -95); k.gain(15); return t('Plakette und Prüfbuch sind aktuell.', 'Наклейка и журнал в порядке.'); } },
      { n: t('Erst nächsten Monat', 'Только в следующем месяце'), go: (k) => { if (k.rnd() < 0.45) { k.spend(40); eur(k, t('Stillstand und Mängelbeseitigung', 'Простой и устранение'), -420); return t('Die Berufsgenossenschaft legt die Bühne still, bis geprüft ist: ein halber Tag und 420 €.', 'Berufsgenossenschaft закрыла подъёмник до проверки: полдня и 420 €.'); } return t('Nichts passiert, die Prüfung bleibt überfällig.', 'Ничего не случилось, но проверка просрочена.'); } }] },
    { id: 'azubi', ok: (k) => k.staff('azubi') > 0, n: t('Azubi soll bis 21 Uhr bleiben', 'Ученику предлагают остаться до 21 часа'), d: t('Ein eiliger Auftrag. Die Person ist 17 Jahre alt.', 'Срочный заказ. Ученику 17 лет.'), o: [
      { n: t('Nach acht Stunden nach Hause schicken', 'Отпустить после восьми часов'), go: (k) => { k.gain(20); return t('Richtig: Jugendliche dürfen nicht mehr als acht Stunden täglich und in der Regel nur bis 20 Uhr arbeiten (§§ 8, 14 JArbSchG).', 'Верно: несовершеннолетним нельзя работать более восьми часов в день и, как правило, позже 20 часов (§§ 8, 14 JArbSchG).'); } },
      { n: t('Ausnahmsweise länger arbeiten lassen', 'В порядке исключения оставить'), go: (k) => { eur(k, t('Auftrag Spätschicht', 'Заказ вечером'), 180); if (k.rnd() < 0.5) { eur(k, t('Bußgeld JArbSchG', 'Штраф JArbSchG'), -900); return t('Die Aufsicht erfährt davon: 900 € Bußgeld (§§ 8, 14 JArbSchG).', 'Надзор узнал: штраф 900 € (§§ 8, 14 JArbSchG).'); } return t('Der Auftrag ist fertig, erlaubt war es nicht (§§ 8, 14 JArbSchG).', 'Заказ готов, но это было незаконно (§§ 8, 14 JArbSchG).'); } }] },
    { id: 'flotte', ok: (k) => k.rolle && k.s.ruf > 3.8 && k.s.site > 1, n: t('Pflegedienst sucht feste Werkstatt', 'Служба ухода ищет постоянный сервис'), d: t('Zwölf Kleinwagen. Geforderter Nachlass: 10 % auf den Stundensatz für diesen Vertrag.', 'Двенадцать малолитражек. Просят скидку 10 % с часовой ставки по этому договору.'), o: [
      { n: t('Vertrag abschließen', 'Заключить договор'), go: (k) => { const x = Math.round(k.s.rate * 0.9 * 22); eur(k, t('Flottenservice, erste Runde', 'Обслуживание флота, первый круг'), x); k.spend(30); k.gain(30); ruf(k, 0.06); return t(`Erste Runde abgerechnet: ${x} €.`, `Первый круг оплачен: ${x} €.`); } },
      { n: t('Ablehnen', 'Отказать'), go: () => t('Keine Kapazität gebunden.', 'Мощности остались свободны.') }] },
    { id: 'einbruch', ok: (k) => k.s.site > 0, n: t('Einbruch am Wochenende', 'Взлом в выходные'), d: t('Tür beschädigt, Kleinteile fehlen. Schaden 700 €.', 'Повреждена дверь, пропала мелочь. Ущерб 700 €.'), o: [
      { n: t('Der Versicherung melden, 250 € Selbstbeteiligung', 'Сообщить страховой, франшиза 250 €'), go: (k) => { eur(k, t('Selbstbeteiligung Einbruch', 'Франшиза, взлом'), -250); return t('Anzeige bei der Polizei und Schadenliste liegen vor, die Versicherung übernimmt den Rest.', 'Заявление в полицию и список ущерба есть, остальное покрывает страховая.'); } },
      { n: t('Selbst reparieren', 'Починить самому'), go: (k) => { eur(k, t('Einbruchschaden', 'Ущерб от взлома'), -430); k.spend(20); return t('430 € Material und zweieinhalb Stunden Arbeit pro Tür und Schloss.', '430 € на материалы и потраченное время.'); } }] },
  ];

  Object.assign(K, { Kar, KAR: { RANKS, EXAMS, SITES, GEAR, GI, QUAL, STAFF, LOANS, VALUE, ACH, EVENTS, MON, AG, HEAVY, MINOR, fixOf, fixCost } });
})(globalThis);
