/* Fahrzeuge. Hubraum, Leistung, Drehmoment, Antrieb und Abgasnorm entsprechen Herstellerangaben;
   Prüf- und Sollwerte (Drücke, Widerstände, Zündzeitpunkt) sind Übungswerte dieses Simulators. */
(function (G) {
  const K = (G.KFZ = G.KFZ || {});
  /** Tage mit richtiger Endung: noch 1 Tag, noch 3 Tage, mit dativ in 3 Tagen */
  /** Betrag mit Währung: im Englischen steht das Zeichen vorn */
  K.eur = (s) => (K.lang === 'en' ? String(s).replace(/^[−+-]?/, '$&€') : `${s} €`);
  K.days = (n) => `${n} day${n === 1 ? '' : 's'}`;
  K.tg = (n, dativ) => `${n} Tag${n === 1 ? '' : dativ ? 'en' : 'e'}`;
  const t = (de, ru, en) => ({ de, ru, en });
  const base = {
    fuel: 'otto', cyl: 4, firing: [1, 3, 4, 2], asp: 'na', pmax: 98, ign: 'cop', ckp: 'ind', cmp: true, load: 'maf', inj: 'cyl', injR: 12.4, injQ: 3.2,
    o2: 2, kat: 0.985, pump: 'el', pLow: 3.8, hp: 0, can: true, bcm: true, obd: 'obd2', abs: 'active', rear: 'disc', drive: 'fwd',
    gen: 180, ah: 60, cca: 680, starter: 1, idle: 780, comp: 13.6, dynoRpm: 3000, zzp: null, disc: [25, 22, 10, 8], limCO: [0.3, 0.2],
  };
  const V = {
    golf2: { n: 'VW Golf II 1.6', make: 'Volkswagen', y: 1988, ez: '03/1988', cc: 1595, kw: 55, nm: 125, rpmP: 5000, mass: 965, km: 214300, euro: t('ohne Kat, vor Euro 1', 'катализатора нет, старше Euro 1', 'no cat, before Euro 1'),
      mix: 'carb', sys: t('Registervergaser mit Startautomatik', 'Двухкамерный карбюратор, подсос сам открывается и закрывается', 'twin-barrel carburettor with automatic choke'), ign: 'dist', ckp: 'none', cmp: false, load: 'venturi', inj: 'none', o2: 0, kat: 0, pump: 'mech', pLow: 0.25, can: false, bcm: false, obd: 'none', abs: 'none', rear: 'drum',
      gen: 65, ah: 45, cca: 400, starter: 0.9, idle: 880, comp: 11.5, zzp: 18, disc: [12, 10, 180.2, 181], limCO: [3.5, null], color: '#9c1f1f', era: '80' },
    w124: { n: 'Mercedes-Benz 230 CE (C 124)', make: 'Mercedes-Benz', y: 1989, ez: '10/1989', cc: 2299, kw: 97, nm: 198, rpmP: 5100, mass: 1390, km: 287600, euro: t('geregelter 3-Wege-Kat, vor Euro 1', 'трёхкомпонентный катализатор с лямбдой, старше Euro 1', 'regulated three-way cat, before Euro 1'),
      mix: 'ke', sys: t('KE-Jetronic (mechanisch-elektronisch)', 'KE-Jetronic: механический впрыск, электроника подправляет', 'KE-Jetronic (mechanical with electronics)'), ign: 'dist', cmp: false, load: 'plate', inj: 'ke', o2: 1, pLow: 5.4, can: false, bcm: false, obd: 'none', abs: 'passive', drive: 'rwd', ovp: true,
      gen: 70, ah: 62, cca: 520, starter: 1.05, idle: 750, comp: 12.5, zzp: 12, disc: [12, 10, 9, 7.3], limCO: [0.5, 0.3], color: '#1d2b45', era: '80' },
    golf3: { n: 'VW Golf III 1.8', make: 'Volkswagen', y: 1993, ez: '05/1993', cc: 1781, kw: 66, nm: 145, rpmP: 5500, mass: 1090, km: 198400, euro: t('Euro 1', 'Euro 1', 'Euro 1'),
      mix: 'mono', sys: t('Zentraleinspritzung (Mono-Motronic)', 'Одна форсунка на весь мотор (Mono-Motronic)', 'single-point injection (Mono-Motronic)'), ign: 'dist', ckp: 'none', cmp: false, load: 'alphaN', inj: 'mono', injR: 1.4, injQ: 7, o2: 1, pLow: 1.0, can: false, bcm: false, obd: 'kline', abs: 'none', rear: 'drum',
      gen: 70, ah: 44, cca: 400, starter: 0.95, idle: 850, comp: 12, zzp: 6, disc: [12, 10, 180.3, 181], limCO: [0.5, 0.3], color: '#0e5a4a', era: '90' },
    e46: { n: 'BMW 320Ci (E46)', make: 'BMW', y: 2002, ez: '09/2002', cc: 2171, kw: 125, nm: 210, rpmP: 6100, mass: 1470, km: 176900, euro: t('Euro 4', 'Euro 4', 'Euro 4'),
      mix: 'mpi', sys: t('Sequenzielle Saugrohreinspritzung, Reihensechszylinder', 'Своя форсунка у каждого цилиндра, рядная шестёрка', 'sequential port injection, straight six'), cyl: 6, firing: [1, 5, 3, 6, 2, 4], ckp: 'hall', load: 'maf', pLow: 3.5, drive: 'rwd', gen: 120, ah: 70, cca: 640, starter: 1.2, idle: 700, comp: 13, disc: [22, 20.4, 19, 17.4], injQ: 2.8, color: '#aeb4b9', era: '00' },
    a4: { n: 'Audi A4 Avant 1.8 T quattro (B5)', make: 'Audi', y: 2001, ez: '03/2001', cc: 1781, kw: 110, nm: 210, rpmP: 5700, mass: 1410, km: 214300, euro: t('Euro 3', 'Euro 3', 'Euro 3'),
      mix: 'mpi', sys: t('Sequenzielle Saugrohreinspritzung, Turbolader, fünf Ventile je Zylinder', 'Своя форсунка у каждого цилиндра, турбо, по пять клапанов', 'sequential port injection, turbo, five valves per cylinder'), asp: 'turbo', pmax: 165, injQ: 4.4, pLow: 4, load: 'maf', drive: 'awd', awd: t('permanenter Allrad, selbstsperrendes Mitteldifferenzial', 'полный всегда, межосевой дифференциал сам блокируется', 'permanent 4WD, self-locking centre differential'), gen: 90, ah: 70, cca: 640, starter: 1.1, idle: 860, comp: 12.5, disc: [25, 23, 10, 8], color: '#1c2742', era: '00' },
    astra: { n: 'Opel Astra J 1.4 Turbo', make: 'Opel', y: 2012, ez: '06/2012', cc: 1364, kw: 103, nm: 200, rpmP: 4900, mass: 1395, km: 128400, euro: t('Euro 5', 'Euro 5', 'Euro 5'),
      mix: 'mpi', sys: t('Saugrohreinspritzung, Turbolader', 'Своя форсунка у каждого цилиндра, турбо', 'port injection, turbo'), asp: 'turbo', pmax: 180, disc: [25, 22, 10, 8], color: '#e7e9ea', era: '10' },
    focus: { n: 'Ford Focus 1.0 EcoBoost', make: 'Ford', y: 2016, ez: '03/2016', cc: 998, kw: 92, nm: 170, rpmP: 6000, mass: 1279, km: 91700, euro: t('Euro 6', 'Euro 6', 'Euro 6'),
      mix: 'di', sys: t('Benzin-Direkteinspritzung, Dreizylinder-Turbo', 'Впрыск прямо в цилиндр, турбо, три цилиндра', 'direct injection, three-cylinder turbo'), cyl: 3, firing: [1, 2, 3], ckp: 'hall', asp: 'turbo', pmax: 215, hp: 150, hpIdle: 60, injR: 1.5, injQ: 4.2, pLow: 4.5, load: 'map', gen: 150, ah: 60, cca: 590, starter: 0.9, idle: 850, comp: 12.5, disc: [23, 21, 11, 9], color: '#1557a8', era: '10' },
    octavia: { n: 'Škoda Octavia Combi 2.0 TDI 4x4', make: 'Škoda', y: 2016, ez: '11/2016', cc: 1968, kw: 110, nm: 340, rpmP: 3500, mass: 1458, km: 142800, euro: t('Euro 6', 'Euro 6', 'Euro 6'),
      fuel: 'diesel', mix: 'cr', sys: t('Common-Rail-Diesel, Turbolader, AGR, Partikelfilter', 'Дизель Common Rail, турбо, EGR и сажевый фильтр', 'common-rail diesel, turbo, EGR, particulate filter'), ign: 'glow', ckp: 'hall', asp: 'turbo', pmax: 235, hp: 1800, hpIdle: 280, injR: 0.4, injQ: 9, pLow: 5, o2: 1, kat: 0.97, dpf: true, drive: 'awd', awd: t('Allradantrieb mit elektronisch geregelter Lamellenkupplung', 'полный, задок подключает муфта', '4WD with an electronically controlled multi-plate clutch'), haldex: true,
      gen: 150, ah: 70, cca: 760, starter: 1.7, idle: 830, comp: 28, dynoRpm: 2500, disc: [25, 22, 10, 8], limCO: null, limPN: 250000, color: '#6b7378', era: '10' },
    golf8: { n: 'VW Golf 8 1.5 eTSI', make: 'Volkswagen', y: 2022, ez: '02/2022', cc: 1498, kw: 110, nm: 250, rpmP: 5000, mass: 1366, km: 38600, euro: t('Euro 6d-ISC-FCM', 'Euro 6d-ISC-FCM', 'Euro 6d-ISC-FCM'),
      mix: 'di', sys: t('Direkteinspritzung bis 350 bar, Turbo, 48-V-Mildhybrid, Ottopartikelfilter', 'Впрыск прямо в цилиндр до 350 бар, турбо, мягкий гибрид 48 В, сажевый фильтр', 'direct injection up to 350 bar, turbo, 48 V mild hybrid, petrol particulate filter'), ckp: 'hall', asp: 'turbo', pmax: 200, hp: 350, hpIdle: 100, injR: 1.3, injQ: 5, pLow: 4.5, load: 'map', gpf: true, mhev: true, gen: 190, ah: 59, cca: 640, starter: 1, idle: 760, comp: 12.5, disc: [25, 23, 10, 8], color: '#c9a21a', era: '20' },
  };
  for (const id in V) {
    const v = (V[id] = { ...base, ...V[id], id }); v.vd = v.cc / 1000; v.boost = v.asp === 'turbo';
    const y = +v.ez.slice(3), m = +v.ez.slice(0, 2);
    v.huB = y >= 2012 ? 58 : y >= 1991 ? 50 : 48; v.huF = y >= 1991 ? 16 : 15; // HU-Bremsenrichtlinie, Anlage 1
    v.pre2002 = y < 2002 || (y === 2002 && m < 7);
    v.last = v.cyl; v.stoich = v.fuel === 'diesel' ? 14.5 : 14.7;
  }
  /* Fahrleistung: nm liegt von mn[0] bis mn[1] 1/min an, danach fällt das Moment bis zur Nennleistung bei rpmP. nk Abregeldrehzahl, bis dahin bleibt die Leistung annähernd stehen. ig Gangstufen, ia Achsantrieb, u Abrollumfang in m,
     cwa Luftwiderstandsfläche in m², eta Wirkungsgrad des Antriebs, ts Schaltzeit der Automatik in s, t100 Werksangabe 0 bis 100 km/h zum Vergleich. Gangstufen teils typische Werte der Baureihe. */
  const F = {
    golf2: { nk: 5900, mn: [2500, 2500], ig: [3.45, 1.94, 1.29, 0.97, 0.8], ia: 3.67, u: 1.73, cwa: 0.65, ts: 0.4, t100: 13.2 }, w124: { nk: 6100, mn: [3500, 3500], ig: [3.91, 2.17, 1.37, 1, 0.78], ia: 3.46, u: 1.935, cwa: 0.62, ts: 0.4, t100: 10.4 },
    golf3: { nk: 6100, mn: [2500, 2500], ig: [3.45, 1.94, 1.29, 0.97, 0.8], ia: 3.67, u: 1.76, cwa: 0.66, ts: 0.4, t100: 12.1 }, e46: { nk: 6600, mn: [3500, 3500], ig: [4.23, 2.52, 1.66, 1.22, 1], ia: 3.45, u: 1.935, cwa: 0.6, ts: 0.2, t100: 8.3 },
    a4: { nk: 6500, mn: [1750, 4600], ig: [3.5, 1.89, 1.3, 0.94, 0.79], ia: 4.11, u: 1.93, cwa: 0.65, ts: 0.3, t100: 8.7 }, astra: { nk: 6200, mn: [1850, 4900], ig: [3.82, 2.16, 1.48, 1.07, 0.875, 0.744], ia: 3.94, u: 2.05, cwa: 0.71, ts: 0.25, t100: 9.7 },
    focus: { nk: 6500, mn: [1400, 4500], ig: [3.73, 2.05, 1.36, 1.03, 0.82, 0.69], ia: 4.07, u: 1.98, cwa: 0.67, ts: 0.25, t100: 10.9 }, octavia: { nk: 4500, mn: [1750, 3000], ig: [3.77, 1.96, 1.26, 0.88, 0.69, 0.58], ia: 3.45, u: 1.98, cwa: 0.66, ts: 0.12, t100: 8.7 },
    golf8: { nk: 6200, mn: [1500, 3500], ig: [3.77, 2.27, 1.53, 1.13, 0.9, 0.7], ia: 3.9, u: 1.98, cwa: 0.61, ts: 0.1, t100: 8.5 } };
  for (const v of Object.values(V)) { Object.assign(v, F[v.id] || { nk: v.rpmP * 1.1, mn: [2500, 3500], ig: [3.6, 2, 1.35, 1, 0.8], ia: 3.8, u: 1.95, cwa: 0.65, ts: 0.3, t100: 11 }); v.eta = v.drive === 'awd' ? 0.89 : v.drive === 'rwd' ? 0.91 : 0.93; v.J = 0.1 + v.nm * 0.0004; }
  /** Moment bei Volllast in Nm: Sauger als Parabel durch Höchstmoment und Nennleistung, Lader mit Anstieg, Plateau und fallendem Ast */
  K.vollast = (v, n) => {
    const [a, b] = v.mn, TP = v.kw * 9549 / v.rpmP, lader = v.boost || v.fuel === 'diesel'; if (n > v.rpmP) { const x = (n - v.rpmP) / Math.max(1, v.nk - v.rpmP); return v.kw * 9549 / n * (x < 1 ? 1 - (lader ? 0.03 : 0.07) * x * x : Math.max(0, 0.93 - (x - 1) * 1.5)); } if (n >= a && n <= b) return Math.min(v.nm, v.kw * 9549 / n);
    if (n > b) { const x = (n - b) / Math.max(1, v.rpmP - b); return lader ? Math.min(v.kw * 9549 / n, v.nm + (TP - v.nm) * x * x) : v.nm + (TP - v.nm) * x * x; } const y = Math.max(0, n) / a; return v.nm * (lader ? 0.5 + 0.5 * Math.min(1, Math.max(0, (n - 900) / (a - 900))) : 0.74 + 0.26 * (1 - (1 - y) ** 2)); };
  K.VEHICLES = V;
  /** Lampentyp des Abblendlichts: H7 gibt es seit 1993 */ K.lampe = (v) => (v.y < 1993 || v.id === 'golf3' ? 'H4' : 'H7');
  K.DRIVE = { fwd: t('Frontantrieb', 'передний', 'Front-wheel drive'), rwd: t('Heckantrieb', 'задний', 'Rear-wheel drive'), awd: t('Allradantrieb', 'полный', 'Four-wheel drive') };
})(globalThis);
