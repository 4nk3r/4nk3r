/* Technischer Zustand eines Fahrzeugs: Betriebsstoffe, Verschleiß nach Laufleistung, Folgen von Stößen, Überhitzung und Ölmangel, Instandsetzung.
   Ohne Oberfläche, in node prüfbar. car.js liest die Wirkung auf den Motor, getriebe.js die Kupplung, fahrwerk.js Achsgeometrie und Dämpfer.
   Zahlen sind Näherungen üblicher Größenordnung, keine Herstellerangaben. Laufleistung zählt mit Zeitraffer ZR, Lecks und Hitze laufen in Echtzeit. */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), t = (de, ru, en) => ({ de, ru, en }), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), { abs, max, min, round, exp } = Math;
  const lkw = (V) => V.kl === 'lkw' || (V.mass || 0) > 3500, INTERVALL = (V) => (lkw(V) ? 60000 : V.y < 1980 ? 7500 : V.y < 1995 ? 10000 : 15000), LEBEN = (V) => (lkw(V) ? 900000 : V.y < 1975 ? 170000 : V.y < 1990 ? 260000 : 320000);
  /** Tankinhalt, Motoröl und Kühlmittel in Litern, aus Klasse und Hubraum geschätzt */
  const MENGE = (V) => ({ tank: V.tank || (lkw(V) ? 200 : V.kl === 'bus' ? 80 : V.vd > 4 ? 75 : 50), oel: lkw(V) ? 24 : round((2.6 + V.vd * 1.05) * 10) / 10, kw: lkw(V) ? 30 : round((3.6 + V.vd * 1.5) * 10) / 10 });
  const PROFIL = (V) => (lkw(V) ? 15 : 8), BELAG = (V) => (lkw(V) ? 21 : 12);
  const Z0 = () => ({ v: 1, km: 0, tank: 0.7, oel: 1, oelkm: 0, kw: 1, lkw: 0, lko: 0, mot: 0, lag: 0, fress: 0, zkd: 0, fest: 0, kup: 1, glas: 0, aus: 1, kT: 20, df: [1, 1], spur: [0, 0, 0, 0], rad: [0, 0, 0, 0], platt: [0, 0, 0, 0], reif: [8, 8, 8, 8], bel: [12, 12], lue: 0, front: 0 });
  /** Fahrzeug mit Laufleistung km: Verschleißteile stehen irgendwo in ihrem Wechselabstand, der Motor nach seinem Alter. r liefert Zufallszahlen, pf 0 vernachlässigt bis 1 gepflegt */
  function neu(V, km = V.km || 0, r = () => 0.5, pf = 0.7) {
    const Z = Z0(), rest = (leben) => clamp(1 - ((km * (0.85 + 0.3 * r()) + leben * 0.3 * r()) % leben) / leben, 0.06, 1); Z.km = km; if (km < 100) { Z.reif = Array(4).fill(PROFIL(V)); Z.bel = Array(2).fill(BELAG(V)); return Z; }
    Z.mot = clamp(km / LEBEN(V) * (1.25 - 0.4 * pf), 0, 0.92); Z.oelkm = round(INTERVALL(V) * (0.15 + 0.7 * r() + (1 - pf) * 0.6)); Z.oel = clamp(1 - 0.35 * r() * (1.4 - pf), 0.5, 1); Z.kw = clamp(1 - 0.2 * r() * (1.3 - pf), 0.7, 1); Z.tank = 0.25 + 0.5 * r();
    Z.kup = rest(lkw(V) ? 500000 : 190000); Z.aus = clamp(Z.kup + 0.2, 0.1, 1); Z.df = [0, 1].map(() => clamp(0.35 + 0.65 * rest(150000), 0.3, 1)); const P0 = PROFIL(V); Z.reif = [rest(42000), 0, rest(60000), 0]; Z.reif[1] = Z.reif[0]; Z.reif[3] = Z.reif[2]; Z.reif = Z.reif.map((x) => round((1.8 + (P0 - 1.8) * x) * 10) / 10); Z.bel = [rest(48000), rest(85000)].map((x) => round((3 + (BELAG(V) - 3) * x) * 10) / 10); return Z;
  }

  /* ---------- Verschleiß ---------- */
  /** m gefahrene Meter samt Zeitraffer. o: n Drehzahl, T Kühlmittel, gas, dreh Verhältnis zur Höchstdrehzahl, brems abgebremste Arbeit je Achse in J (Echtzeit mal Zeitraffer), schl Gleitweg je Rad in m */
  function fahrt(Z, V, m, o = {}) {
    const km = m / 1000; Z.km += km; Z.oelkm += km; const alt = max(0, Z.oelkm / INTERVALL(V) - 1), f = ((o.T ?? 90) < 60 ? 3 : 1) * (1 + 3 * max(0, (o.dreh || 0) - 0.75)) * (1 + 1.6 * alt); if (o.an !== false) Z.mot = min(1, Z.mot + km / LEBEN(V) * f * 0.85);
    /* Ölverbrauch: gesund etwa 0,05 l je 1000 km, verschlissen über 1 l */ Z.oel = max(0, Z.oel - km / 1000 * (0.05 + 1.4 * Z.mot ** 3) / MENGE(V).oel);
    Z.df = Z.df.map((d) => max(0.1, d - km / 230000 * (1 + (o.rau || 0)))); const an = V.drive === 'awd' ? [1, 1] : V.drive === 'rwd' ? [0.7, 1.3] : [1.35, 0.65];
    Z.reif = Z.reif.map((p, i) => max(0, p - km / 45000 * 6.4 * an[i >> 1] * (1 + 40 * abs(Z.spur[i]) + 1.2 * (1 - Z.df[i >> 1])) - (o.schl?.[i] || 0) / 2500));
    if (o.brems) Z.bel = Z.bel.map((b, i) => max(0, b - o.brems[i] / (V.mass || 1300) / (i ? 2.6e6 : 2e6) * 10));
  }
  /** Liter Kraftstoff abziehen. Liefert true, wenn der Tank leer ist */
  function tanken(Z, V, liter) { Z.tank = max(0, Z.tank - liter / MENGE(V).tank); return Z.tank <= 0; }

  /* ---------- Motor: Öldruck, Kühlung, Hitze ---------- */
  /** Öldruck in bar. quer: Querbeschleunigung in g, treibt das Öl vom Ansaugkorb weg */
  function oeldruck(Z, n, T, quer = 0) { if (n < 60) return 0; const visk = clamp(1.9 - T * 0.01, 0.55, 1.7), stand = Z.oel - 0.1 * abs(quer), voll = clamp((stand - 0.22) / 0.25, 0, 1); return min(5, (0.5 + n / 1000 * 1.05) * visk * (1 - 0.35 * Z.mot) * (1 - 0.75 * Z.lag)) * voll; }
  /** Anteil der Kühlleistung bei Füllstand kw: unter der Hälfte zieht die Wasserpumpe Luft */
  const kuehl = (Z) => { const x = clamp((Z.kw - 0.12) / 0.45, 0, 1); return 0.03 + 0.97 * x * x * (3 - 2 * x); };
  /** Wirkung auf das Motormoment */
  const kraft = (Z, T) => (Z.fest ? 0 : (1 - 0.16 * Z.mot ** 2) * clamp(1 - (T - 116) / 70, 0.45, 1) * (1 - 0.45 * max(0, Z.fress - 0.35)) * (Z.zkd >= 1 ? 0.6 : 1));
  /** Echtzeitschritt. c: { n, T, last 0..1, an, quer }. Liefert Ereignisse für Anzeige und Ton */
  function motor(Z, V, dt, c) {
    const E = [], { n, T } = c, warm = clamp((T - 20) / 70, 0.12, 1.25); const merk = (k, wenn) => { const m = (Z._m = Z._m || {}); if (wenn && !m[k]) { m[k] = 1; E.push(k); } else if (!wenn) m[k] = 0; };
    if (Z.lkw) Z.kw = max(0, Z.kw - Z.lkw * warm * dt); if (T > 117 && Z.kw > 0) Z.kw = max(0, Z.kw - (T - 117) * 0.0007 * dt); /* Überdruckventil bläst ab */ if (Z.zkd >= 1 && c.an) Z.kw = max(0, Z.kw - 0.0025 * dt);
    if (Z.lko) Z.oel = max(0, Z.oel - Z.lko * (c.an ? 1 : 0.25) * dt); Z.p = c.an ? oeldruck(Z, n, T, c.quer) : 0;
    if (c.an && !Z.fest) {
      if (T > 118) Z.zkd = min(1, Z.zkd + ((T - 118) / 14) ** 2 * 0.006 * dt); if (T > 126) { Z.fress = min(1, Z.fress + ((T - 126) / 12) ** 2 * 0.012 * (0.5 + c.last) * dt); Z.mot = min(1, Z.mot + ((T - 126) / 12) * 0.0006 * dt); }
      const soll = 0.25 + n / 1000 * 0.32; if (Z.p < soll) { const m = 1 - Z.p / soll; Z.lag = min(1, Z.lag + m * m * n / 3000 * (0.35 + c.last) * 0.012 * dt); Z.mot = min(1, Z.mot + m * 0.0002 * dt); }
      if (Z.fress >= 1 || Z.lag >= 1) { Z.fest = 1; E.push(Z.fress >= 1 ? 'fresser' : 'lager'); }
    }
    merk('kwlow', Z.kw < 0.62); merk('heiss', T > 112); merk('kocht', T > 118 && Z.kw > 0.02); merk('oelarm', Z.oel < 0.6); merk('druck', c.an && Z.p < 0.35); merk('klopft', Z.lag > 0.4 && !Z.fest); merk('klemmt', Z.fress > 0.5 && !Z.fest); merk('dichtung', Z.zkd >= 1); return E;
  }
  /** Kühlmittelanzeige: der Fühler ragt ohne Flüssigkeit in Dampf und Luft und zeigt zu wenig */
  const fuehler = (Z, T) => (Z.kw > 0.3 ? T : T - (T - 60) * 0.55 * clamp((0.3 - Z.kw) / 0.25, 0, 1));

  /* ---------- Stöße ---------- */
  const RADN = [t('vorn links', 'переднее левое', 'front left'), t('vorn rechts', 'переднее правое', 'front right'), t('hinten links', 'заднее левое', 'rear left'), t('hinten rechts', 'заднее правое', 'rear right')];
  /** q Maße {L, B, wb}, s { x, z Trefferpunkt, dx, dz Stoßrichtung, v eigener Anteil der Geschwindigkeitsänderung in m/s }. x rechts, -z vorn */
  function stoss(Z, V, q, s) {
    const E = [], v = s.v * clamp((1500 / (V.mass || 1500)) ** 0.3, 0.5, 1.15), ax = q.wb / 2, breit = q.B / 2, vorn = s.dz > 0.6 && s.z < -ax * 0.8; if (v < 3.2) return E;
    if (vorn) {
      if (v > 4.6 && abs(s.x) < breit * 0.8) { const h = v - 4.6; Z.lkw = min(0.12, Z.lkw + 0.0012 * h * h + 0.0006); if (v > 9) Z.kw = max(0, Z.kw - (v - 9) * 0.09); E.push('kuehler'); } if (v > 7.5) Z.lue = 1; if (v > 10.5) { Z.lko = min(0.05, Z.lko + 0.0016 * (v - 10)); E.push('oelwanne'); } if (v > 15) { Z.front = 1; E.push('front'); }
    }
    /* Räder: getroffen wird, was nahe am Stoßpunkt liegt; Lenker und Spurstange geben nach */
    for (let i = 0; i < 4; i++) { const rx = (i % 2 ? 1 : -1) * breit * 0.86, rz = (i < 2 ? -1 : 1) * ax, seit = abs(s.dx) > 0.6 && s.x * rx > 0, d = Math.hypot((s.x - rx) * (seit ? 0.4 : 1), (s.z - rz) * (seit ? 1 : 0.55)), nah = clamp(1.25 - d, 0, 1), k = nah * max(0, v - (seit ? 3.6 : 5)); if (k <= 0) continue;
      /* von vorn nach hinten geschoben: Vorspur geht auf; seitlich: Rad kippt nach innen */ Z.spur[i] = clamp(Z.spur[i] + (rx > 0 ? 1 : -1) * (seit ? -1 : 1) * 0.0075 * k, -0.2, 0.2); Z.rad[i] = min(1, Z.rad[i] + k * (seit ? 0.1 : 0.06)); if (Z.rad[i] > 0.55 && !Z.platt[i]) { Z.platt[i] = 1; E.push('platt' + i); } if (k > 1) E.push('achse' + i); if (k > 3) Z.df[i >> 1] = max(0.1, Z.df[i >> 1] - 0.08 * k); }
    return E;
  }
  /** Bordstein mit voller Höhe überfahren, i Rad, v m/s: Felge, Reifenflanke und Spurstange */
  function bord(Z, V, i, v) { const E = [], w = lkw(V) ? 9 : 6.5; if (v < w) return E; const k = v - w; Z.rad[i] = min(1, Z.rad[i] + 0.035 * k); Z.spur[i] = clamp(Z.spur[i] + (i % 2 ? 1 : -1) * 0.0011 * k, -0.2, 0.2); Z.df[i >> 1] = max(0.1, Z.df[i >> 1] - 0.006 * k); if (k > 6 && !Z.platt[i]) { Z.platt[i] = 1; E.push('platt' + i); } if (k > 9 && i < 2 && !Z.lko && !lkw(V)) { Z.lko = 0.0025; E.push('oelwanne'); } return E; }
  /** Werte für fahrwerk.js: Spur je Rad, Haftung, Rollwiderstand als Anteil der Radlast, Dämpfung */
  function achsen(Z, V, nass) { const P0 = PROFIL(V); return { toe: Z.spur, mu: Z.reif.map((p, i) => (Z.platt[i] ? 0.55 : nass ? clamp(0.72 + 0.28 * (p - 1.6) / (P0 * 0.55 - 1.6), 0.62, 1) : p < 0.6 ? 0.9 : 1)), roll: Z.reif.map((_, i) => (Z.platt[i] ? 0.055 : 0) + 0.02 * Z.rad[i] + (Z.rad[i] >= 0.95 ? 0.28 : 0)), df: (Z.df[0] + Z.df[1]) / 2, dv: Z.df, unw: Z.rad.map((r, i) => r * 0.6 + Z.platt[i]) }; }

  /* ---------- Befund, Preise, Instandsetzung ---------- */
  const klasse = (V) => (lkw(V) ? 3.6 : V.kl === 'bus' ? 1.35 : (V.kw > 170 ? 1.7 : 1) * (V.y > 2014 ? 1.25 : 1));
  /** Mängel und fällige Arbeiten: id, Name, Messwert, st 0 gut, 1 bald, 2 mangelhaft, 3 nicht fahrbereit; eur Teile, aw Arbeit, g nötiges Gerät */
  function befund(Z, V) {
    const f = klasse(V), M = MENGE(V), L = [], add = (id, n, w, st, eur, aw, g) => L.push({ id, n, w, st, eur: round(eur * f / 5) * 5, aw, g }), pz = (x) => round(x * 100) + ' %', mm = (x) => String(round(x * 10) / 10).replace('.', K.lang === 'en' ? '.' : ',') + ' mm', km = (x) => round(x).toLocaleString(K.ORT || 'de-DE') + ' km', ge = V.fuel !== 'el';
    if (ge) {
      const mz = Z.fest ? 3 : Z.lag > 0.4 || Z.fress > 0.5 || Z.mot > 0.92 ? 2 : Z.mot > 0.7 ? 1 : 0; add('motor', t('Motor', 'Двигатель', 'Engine'), Z.fest ? t(Z.fress >= 1 ? 'fest, Kolbenfresser' : 'fest, Lagerschaden', Z.fress >= 1 ? 'заклинил, на поршнях задиры' : 'заклинил, провернуло вкладыши', Z.fress >= 1 ? 'seized, pistons stuck' : 'seized, bearings gone') : t(`Verschleiß ${pz(Z.mot)}${Z.lag > 0.4 ? ', Lager klopfen' : ''}`, `изношен на ${pz(Z.mot)}${Z.lag > 0.4 ? ', вкладыши стучат' : ''}`, `Wear ${pz(Z.mot)}${Z.lag > 0.4 ? ', bearings knocking' : ''}`), mz, 2400 + V.kw * 9, 130, 'lift'); if (mz > 1) add('motorg', t('Gebrauchtmotor vom Verwerter', 'Мотор с разборки', 'Used engine from the breaker'), t('etwa halbe Restlaufzeit, ein Jahr Gewährleistung', 'полжизни уже прошёл, продавец отвечает год', 'about half its life left, one year warranty'), mz, 520 + V.kw * 4, 110, 'lift');
      add('zkd', t('Zylinderkopfdichtung', 'Прокладка головки', 'Head gasket'), Z.zkd >= 1 ? t('durchgebrannt', 'пробита', 'blown') : t(Z.zkd > 0.5 ? 'thermisch geschädigt' : 'dicht', Z.zkd > 0.5 ? 'пострадала от перегрева' : 'держит', Z.zkd > 0.5 ? 'cooked' : 'holds'), Z.zkd >= 1 ? 3 : Z.zkd > 0.5 ? 1 : 0, 190 + V.cyl * 18, 70, '');
      add('oel', t('Motoröl und Filter', 'Масло с фильтром', 'Engine oil and filter'), t(`${km(Z.oelkm)} seit dem Wechsel, Intervall ${km(INTERVALL(V))}`, `пробег после замены ${km(Z.oelkm)}, менять каждые ${km(INTERVALL(V))}`, `${km(Z.oelkm)} since the last change, due every ${km(INTERVALL(V))}`), Z.oelkm > INTERVALL(V) * 1.5 ? 2 : Z.oelkm > INTERVALL(V) ? 1 : 0, M.oel * 9 + 14, 5, '');
      add('oelauf', t('Ölstand', 'Масла в моторе', 'Oil level'), pz(Z.oel), Z.oel < 0.4 ? 3 : Z.oel < 0.72 ? 2 : Z.oel < 0.86 ? 1 : 0, max(5, (1 - Z.oel) * M.oel * 10 / f), 1, '');
      add('wanne', t('Ölwanne und Dichtungen', 'Поддон и сальники', 'Sump and seals'), Z.lko ? t('undicht', 'течёт', 'leaking') : t('dicht', 'сухо', 'holds'), Z.lko ? 3 : 0, 110, 16, '');
      add('kuehler', t('Kühler, Schläuche, Lüfter', 'Радиатор, патрубки, вентилятор', 'Radiator, hoses, fan'), Z.lkw ? t('undicht', 'течёт', 'leaking') : Z.lue ? t('Lüfter zerstört', 'вентилятор разбит', 'fan smashed') : t('dicht', 'не течёт', 'holds'), Z.lkw > 0.004 ? 3 : Z.lkw || Z.lue ? 2 : 0, 165 + (Z.lue ? 95 : 0), 18, '');
      add('kwauf', t('Kühlmittelstand', 'Антифриза в системе', 'Coolant level'), pz(Z.kw), Z.kw < 0.4 ? 3 : Z.kw < 0.75 ? 2 : Z.kw < 0.9 ? 1 : 0, max(5, (1 - Z.kw) * M.kw * 5 / f), 2, '');
    }
    if (Z.front) { /* Heckmotor: Motorlager und Riementrieb liegen hinten */ const hk = !!V.heck; add('front', hk ? t('Vorbau, Längsträger', 'Передок и лонжероны', 'Front end, chassis legs') : t('Vorbau, Motorlager, Riementrieb', 'Передок, опоры мотора, ремни', 'Front end, engine mounts, belts'), t('vom Aufprall zerstört', 'смято ударом', 'wrecked in the crash'), 3, hk ? 690 : 780, hk ? 52 : 60, 'lift'); }
    add('kupp', t('Kupplung', 'Сцепление', 'Clutch'), t(`Belag ${pz(Z.kup)}${Z.glas > 0.25 ? ', verglast' : ''}${Z.aus < 0.15 ? ', Ausrücklager rau' : ''}`, `диск стёрт на ${pz(Z.kup)}${Z.glas > 0.25 ? ', замаслен и перегрет' : ''}${Z.aus < 0.15 ? ', выжимной шумит' : ''}`, `Lining ${pz(Z.kup)}${Z.glas > 0.25 ? ', glazed' : ''}${Z.aus < 0.15 ? ', release bearing rough' : ''}`), Z.kup < 0.04 ? 3 : Z.kup < 0.14 || Z.glas > 0.6 ? 2 : Z.kup < 0.3 || Z.glas > 0.25 || Z.aus < 0.15 ? 1 : 0, 170 + V.nm * 0.35, 52, 'lift');
    [t('Stoßdämpfer vorn', 'Передние амортизаторы', 'Front dampers'), t('Stoßdämpfer hinten', 'Задние амортизаторы', 'Rear dampers')].forEach((n, i) => add('df' + i, n, t(`Wirkung ${pz(Z.df[i])}`, `держат на ${pz(Z.df[i])}`, `${pz(Z.df[i])} left in them`), Z.df[i] < 0.35 ? 2 : Z.df[i] < 0.55 ? 1 : 0, i ? 130 : 190, i ? 12 : 24, ''));
    for (let i = 0; i < 4; i++) { const s = abs(Z.spur[i]) * 57.3; if (Z.rad[i] > 0.12 || s > 0.35) add('achse' + i, achsname(V, i), t(`Spur ${String(round(s * 10) / 10).replace('.', ',')}° verstellt, Felge ${pz(Z.rad[i])} verformt`, `сход ушёл на ${String(round(s * 10) / 10).replace('.', ',')}°, диск погнут на ${pz(Z.rad[i])}`, `${String(round(s * 10) / 10)}° out of line, rim bent by ${pz(Z.rad[i])}`), Z.rad[i] >= 0.95 ? 3 : s > 0.8 || Z.rad[i] > 0.4 ? 2 : 1, 95 + 130 * Z.rad[i], 16, ''); }
    [0, 1].forEach((a) => { const p = min(Z.reif[2 * a], Z.reif[2 * a + 1]), pl = Z.platt[2 * a] || Z.platt[2 * a + 1], g = lkw(V) ? 3 : 3; add('reif' + a, t(a ? 'Reifen hinten' : 'Reifen vorn', a ? 'Задние шины' : 'Передние шины', a ? 'Rear tyres' : 'Front tyres'), pl ? t('platt', 'спустило', 'flat') : t(`Profil ${mm(p)}, Mindestmaß 1,6 mm`, `протектор ${mm(p)}, а меньше 1,6 мм нельзя`, `Tread ${mm(p)}, legal minimum 1.6 mm`), pl ? 3 : p < 1.6 ? 2 : p < g ? 1 : 0, 150 + V.kw * 0.4, 8, 'reifen'); });
    [0, 1].forEach((a) => add('bel' + a, t(a ? 'Bremsbeläge hinten' : 'Bremsbeläge vorn', a ? 'Задние колодки' : 'Передние колодки', a ? 'Rear brake pads' : 'Front brake pads'), mm(Z.bel[a]), Z.bel[a] < 1 ? 3 : Z.bel[a] < 2 ? 2 : Z.bel[a] < 3.5 ? 1 : 0, a ? 42 : 55, 9, ''));
    if (ge) add('tank', t('Kraftstoff', 'Топливо', 'Fuel'), t(`${round(Z.tank * M.tank)} von ${M.tank} l`, `${round(Z.tank * M.tank)} л, бак на ${M.tank} л`, `${round(Z.tank * M.tank)} of ${M.tank} l`), Z.tank < 0.01 ? 3 : Z.tank < 0.12 ? 1 : 0, 0, 0, 'tank'); return L.sort((a, b) => b.st - a.st);
  }
  /* Bauart der Radaufhängung, vorn/hinten. Vorn: mcp Federbein, dbein Dämpferbein mit Schraubenfeder auf dem Querlenker, quer Dämpferbein mit Querblattfeder, doppel Doppelquerlenker mit Feder unten,
     doppelo Feder über dem oberen Lenker, doppelb Doppelquerlenker oder Mehrlenker mit Federbein, dreh Drehstab, gummi Gummifeder, blatt Starrachse.
     Hinten: mehr Mehrlenker, verbund Verbundlenker mit getrennter Feder, verbundb mit Federbein, blatt Starrachse mit Blattfedern, starr mit Schraubenfedern, dion De-Dion, schraeg Schräglenker, laengs Längslenker, mcp Federbein */
  const BAUART = { golf2: 'mcp/verbundb', golf3: 'mcp/verbundb', felicia: 'mcp/verbundb', libeccio: 'mcp/verbundb', w124: 'dbein/mehr', ce124: 'dbein/mehr', e46: 'mcp/mehr', m3: 'mcp/mehr', e36: 'mcp/mehr', bmw1: 'mcp/mehr', a4: 'doppelb/mehr', astra: 'mcp/verbund', milano: 'mcp/verbund', ace: 'mcp/verbund', kiri10: 'mcp/verbund', riverside: 'mcp/verbund', focus: 'mcp/mehr', octavia: 'mcp/mehr', golf8: 'mcp/mehr', golf4: 'mcp/mehr', sigil: 'mcp/mehr', urban: 'mcp/mehr', kiri86: 'mcp/mcp', asti: 'mcp/mcp', sprinter: 'quer/blatt', ducato: 'mcp/blatt', doutrive: 'mcp/blatt', sialia: 'mcp/blatt', phoenix: 'doppel/blatt', mustang: 'doppelo/blatt', negot: 'doppel/starr', shvan: 'doppel/blatt', ambulanz: 'doppel/blatt', fairh: 'dbein/starr', exterm: 'dbein/starr', conquer: 'dreh/blatt', lightb: 'dreh/blatt', eugene: 'blatt/blatt', frvan: 'dreh/laengs', lasley: 'gummi/laengs', vwt3: 'doppel/schraeg', compact: 'mcp/dion' };
  /** Bauart einer Achse. bein: Feder und Dämpfer als Federbein; spst: Spurstange oder Spurlenker; halt: was vor dem Lösen des Lenkers unter Spannung steht (feder, stab, gummi, achse) */
  function achsart(V, h) {
    const art = (BAUART[V.id] || (lkw(V) ? 'blatt/blatt' : V.kl === 'bus' ? 'mcp/blatt' : (V.drive || 'fwd') === 'fwd' ? 'mcp/verbund' : 'mcp/mehr')).split('/')[h ? 1 : 0], starr = /^(blatt|starr|dion|verbund)/.test(art);
    return { art, h: h ? 1 : 0, bein: /^(mcp|doppelb|verbundb)$/.test(art), spst: !h || /^(mehr|mcp)$/.test(art), starr, halt: art === 'mcp' || art === 'doppelb' ? null : starr || art === 'quer' || art === 'laengs' ? 'achse' : art === 'dreh' ? 'stab' : art === 'gummi' ? 'gummi' : 'feder' };
  }
  /** Radbefestigung: n Löcher. bolzen: Stehbolzen in der Nabe mit Radmuttern (USA, Japan, Ford, ältere Wagen), sonst Gewinde in der Nabe, Radschrauben und Zentrierschraube für die Bremsscheibe */
  const radflansch = (V) => ({ n: V.mass < 1100 ? 4 : /^(us|bus|lkw)$/.test(V.kl) ? 5 : V.mass < 1150 || V.y < 1986 ? 4 : 5, bolzen: V.kl === 'us' || V.y < 1970 || /^(focus|kiri|urban|sialia|negot|fairh|phoenix|mustang|exterm|shvan|ambulanz|riverside|conquer|lightb|doutrive|eugene)/.test(V.id) });
  /** Name des tragenden Lenkers */
  const lenkername = (a) => ({ mehr: t('Federlenker', 'Нижний рычаг', 'Spring arm'), blatt: t('Blattfeder', 'Рессора', 'Leaf spring'), starr: t('Längslenker', 'Продольный рычаг', 'Trailing arm'), dion: t('Längslenker', 'Продольный рычаг', 'Trailing arm'), schraeg: t('Schräglenker', 'Косой рычаг', 'Semi-trailing arm'), laengs: t('Längslenker', 'Продольный рычаг', 'Trailing arm'), verbund: t('Verbundlenkerachse', 'Балка задней подвески', 'Twist-beam axle'), verbundb: t('Verbundlenkerachse', 'Балка задней подвески', 'Twist-beam axle') }[a.art] || t('Querlenker', 'Поперечный рычаг', 'Lower arm'));
  /** Bezeichnung der Arbeit an einem Rad, i 0 bis 3 */
  const achsname = (V, i) => { const a = achsart(V, i > 1), n = lenkername(a); return t(`${n.de}, ${a.spst ? (a.h ? 'Spurlenker, ' : 'Spurstange, ') : ''}Felge ${RADN[i].de}`, `${n.ru}, ${a.spst ? 'тяга, ' : ''}диск: ${RADN[i].ru}`, `${n.en}, ${a.spst ? (a.h ? 'Toe link, ' : 'Track rod, ') : ''}rim ${RADN[i].en}`); };
  function behebe(Z, V, id) {
    const i = +id.slice(-1), P0 = PROFIL(V); if (id === 'motor') Object.assign(Z, { mot: 0, lag: 0, fress: 0, fest: 0, zkd: 0, oel: 1, oelkm: 0, kw: Z.lkw ? Z.kw : 1, lko: 0 }); else if (id === 'motorg') { behebe(Z, V, 'motor'); Z.mot = 0.45; } else if (id === 'zkd') Object.assign(Z, { zkd: 0, oel: 1, oelkm: 0, kw: Z.lkw ? Z.kw : 1 }); else if (id === 'oel') Object.assign(Z, { oel: 1, oelkm: 0 }); else if (id === 'oelauf') Z.oel = 1; else if (id === 'wanne') Object.assign(Z, { lko: 0, oel: 1, oelkm: 0 });
    else if (id === 'kuehler') Object.assign(Z, { lkw: 0, lue: 0, kw: 1 }); else if (id === 'kwauf') Z.kw = 1; else if (id === 'front') Z.front = 0; else if (id === 'kupp') Object.assign(Z, { kup: 1, glas: 0, aus: 1 }); else if (/^df/.test(id)) Z.df[i] = 1; else if (/^achse/.test(id)) { Z.spur[i] = 0; Z.rad[i] = 0; } else if (/^reif/.test(id)) for (const q of [2 * i, 2 * i + 1]) { Z.reif[q] = P0; Z.platt[q] = 0; } else if (/^bel/.test(id)) Z.bel[i] = BELAG(V); else if (id === 'tank') Z.tank = 1; else return false; Z._m = {}; return true;
  }
  /** Fahrbereit: Grund oder null */
  const steht = (Z) => (Z.fest ? 'fest' : Z.front ? 'front' : Z.tank <= 0 ? 'leer' : null);
  /** Abzug vom Marktwert in Euro: ein Teil der Instandsetzung mangelhafter Punkte */
  const minder = (Z, V) => befund(Z, V).filter((b) => b.st > 1 && !['tank', 'motorg'].includes(b.id)).reduce((a, b) => a + b.eur + b.aw * 7, 0) * 0.8;
  K.Zustand = { neu, Z0, fahrt, tanken, motor, oeldruck, kuehl, kraft, fuehler, stoss, bord, achsen, achsart, achsname, lenkername, radflansch, befund, behebe, steht, minder, MENGE, INTERVALL, LEBEN, PROFIL, BELAG, RADN, ZR: 20 };
  void exp;
})(globalThis);
