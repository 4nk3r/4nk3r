/* Stromlaufpläne: jeder Kreis ist ein echter Knoten des Netzwerks */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), { T, L } = K;
  const W = 900;
  const w = (d, c = '') => `<path class="wire ${c}" d="${d}"/>`;
  const tx = (x, y, s, c = '', a = 'start') => `<text x="${x}" y="${y}" class="${c}" text-anchor="${a}">${s}</text>`;
  /** Messpunkt */
  const P = (x, y, node, label = '', side = 'r') => {
    const o = { r: [12, 4, 'start'], l: [-12, 4, 'end'], t: [0, -13, 'middle'], b: [0, 23, 'middle'] }[side];
    return `<g class="tp" data-node="${node}" transform="translate(${x} ${y})" tabindex="0" role="button" aria-label="${L('Messpunkt', 'Точка', 'Test point')} ${K.nodeName(node)}"><circle r="22" class="hit"/><circle r="6.5" class="pt"/>${label ? tx(o[0], o[1], label, 'pl', o[2]) : ''}</g>`;
  };
  const box = (x, y, bw, h, label, comp, sub = '') => `<g class="cmp" ${comp ? `data-comp="${comp}" tabindex="0" role="button"` : ''}><rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="3"/>${tx(x + bw / 2, y + h / 2 + (sub ? -3 : 5), label, 'cl', 'middle')}${sub ? tx(x + bw / 2, y + h / 2 + 13, sub, 'cs', 'middle') : ''}</g>`;
  const circ = (x, y, s, comp, r = 24) => `<g class="cmp" ${comp ? `data-comp="${comp}" tabindex="0" role="button"` : ''}><circle cx="${x}" cy="${y}" r="${r}"/>${tx(x, y + 6, s, 'cl big', 'middle')}</g>`;
  const lamp = (x, y, comp) => `<g class="cmp lamp" data-comp="${comp}" data-lamp="${comp}" tabindex="0" role="button"><circle cx="${x}" cy="${y}" r="22" class="glow"/><circle cx="${x}" cy="${y}" r="22"/><path d="M${x - 15} ${y - 15}l30 30M${x + 15} ${y - 15}l-30 30"/></g>`;
  const fuse = (x, y, f, car) => { const st = car.fuseBlown.has(f) ? 'blown' : car.fuseOut.has(f) ? 'out' : ''; return `<g class="cmp fuse ${st}" data-fuse="${f}" tabindex="0" role="button"><rect x="${x - 11}" y="${y - 20}" width="22" height="40" rx="3"/>${st ? '' : `<path d="M${x} ${y - 20}v40"/>`}${tx(x + 17, y - 2, f, 'cl')}${tx(x + 17, y + 13, K.Car.FUSES[f].a + ' A', 'cs')}</g>`; };
  const bus = (y, label, x1 = 60, x2 = W - 30, lx = 0) => w(`M${x1} ${y}H${x2}`, 'bus') + (lx ? tx(lx, y - 8, label, 'bl') : tx(x2, y - 8, label, 'bl', 'end'));
  const gnd = (x, y) => w(`M${x} ${y}v14M${x - 14} ${y + 14}h28M${x - 9} ${y + 19}h18M${x - 4} ${y + 24}h8`);
  const ref = () => tx(134, 57, L('Batteriepole', 'Полюса АКБ', 'Battery posts'), 'cs') + P(44, 52, 'BAT+', '+') + P(104, 52, 'BAT-', '−');
  const wrap = (s) => s.split(' ').reduce((a, q) => { const l = a.length - 1; if (l >= 0 && (a[l] + ' ' + q).length <= 15) a[l] += ' ' + q; else a.push(q); return a; }, []);
  /** Steckerstelle: gesteckt ein Punkt, getrennt zwei (Bauteilseite c, Kabelseite h). up = Bauteil liegt oberhalb */
  const pin = (car, x, y, c, n, label, up, side = 'r') => {
    if (car.plugged(c)) return P(x, y, `${c}:${n}h`, label, side);
    const d = up ? 16 : -16; return `<path class="gap" d="M${x - 9} ${y}h18"/>` + P(x, y - d, `${c}:${n}c`, '', side) + P(x, y + d, `${c}:${n}h`, label, side);
  };

  K.nodeName = (n) => {
    const m = n.match(/^(\w+):(\w+)$/); if (n === 'BAT+') return L('Batterie Plus', 'АКБ плюс', 'Battery plus'); if (n === 'BAT-') return L('Batterie Minus', 'АКБ минус', 'Battery minus');
    if (n === 'CHASSIS') return L('Karosseriemasse', 'Масса кузова', 'Body earth'); if (n === 'ENG') return L('Motorblock', 'Блок двигателя', 'Engine block'); if (n === 'BOX') return L('Sicherungsträger Kl. 30', 'Блок предохранителей кл. 30', 'Fuse box, terminal 30');
    if (!m) return n;
    const [, c, p] = m;
    if (c === 'ECU') return L('Steuergerät ', 'ЭБУ ', 'ECU ') + p.toUpperCase(); if (c === 'ST') return L('Starter Kl. ', 'Стартер кл. ', 'Starter terminal ') + p; if (c === 'GEN') return L('Generator B+', 'Генератор B+', 'Alternator B+');
    if (/^F\d/.test(c)) return `${c} ${p === 'a' ? L('Eingang', 'вход', 'In') : L('Ausgang', 'выход', 'Out')}`; if (c === 'OBD') return `OBD Pin ${p}`; if (c === 'CAN') return `CAN-${p} (ECU)`; if (c === 'KI') return `CAN-${p} (Kombi)`;
    if (c === 'COIL') return `${L('Zündspule Kl. ', 'Катушка кл. ', 'Ignition coil terminal ')}${p.slice(0, -1)}${p.slice(-1) === 'c' ? L(' Bauteil', ' деталь', ' at the part') : ''}`; if (c === 'K1') return 'K1 Kl. 87'; if (c === 'ABS') return L('ABS-Steuergerät ', 'Блок ABS ', 'ABS unit ') + p; if (/^GL/.test(c)) return L('Glühkerze ', 'Свеча накал. ', 'Glow plug ') + c.slice(2);
    if (p === 'gp') return L('Massepunkt ', 'Точка массы ', 'Earth point ') + c; if (c === 'K17') return 'K17 Kl. 87';
    const names = { LPL: L('Lampe li.', 'Лампа лев.', 'Lamp L'), LPR: L('Lampe re.', 'Лампа прав.', 'Lamp R'), HX: L('Kupplungspumpe', 'Насос муфты', 'Clutch pump'), COIL: L('Zündspule', 'Катушка', 'Ignition coil'), DIST: L('Hallgeber', 'Датчик Холла', 'Hall sensor'), K1: 'K1', ABS: 'ABS', FP: L('Pumpe', 'Насос', 'Pump'), WVL: 'ABS VL', WVR: 'ABS VR', WHL: 'ABS HL', WHR: 'ABS HR' };
    const side = p.slice(-1) === 'c' ? L(' Bauteil', ' деталь', ' at the part') : ''; return `${names[c] || c} Pin ${p.slice(0, -1)}${side}`;
  };

  /** Einzelspulen je Zylinder, Einspritzventile je Zylinder */
  function copPage(c) {
    const V = c.V, n = V.cyl, hp = V.hp > 0, st = n > 4 ? 78 : 118, si = n > 4 ? 60 : n === 3 ? 100 : 86, x0 = n > 4 ? 44 : 78, y0 = n > 4 ? 548 : 560, bw = n > 4 ? 64 : 92, dx = n > 4 ? 24 : 30;
    let s = ref() + bus(80, 'Kl. 87', 170) + bus(505, L('Motorblock (31)', 'Блок мотора (31)', 'Engine block (31)'), 60) + w(`M190 80V230H${x0 + (n - 1) * st}`) + P(190, 104, 'F16:a') + fuse(190, 142, 'F16', c) + P(190, 180, 'F16:b') + w(`M${x0} 230H190`);
    if (!hp) s += w(`M${y0} 80V230H${y0 + (n - 1) * si}`) + P(y0, 104, 'F17:a') + fuse(y0, 142, 'F17', c) + P(y0, 180, 'F17:b'); else s += box(y0 - 40, 206, (n - 1) * si + 80, 30, L('Steuergerät: 65-V-Endstufe', 'ЭБУ: каскад 65 В', 'ECU: 65 V driver'), '');
    for (const k of c.cyls) {
      const x = x0 + (k - 1) * st, y = y0 + (k - 1) * si;
      s += w(`M${x} 230V306M${x + dx} 346V430M${x + 2 * dx} 346V505`) + pin(c, x, 270, 'C' + k, 1, '1', false, 'l') + box(x - 14, 306, bw, 40, 'T' + k, 'C' + k, n > 4 ? '' : L('Zyl. ', 'Цил. ', 'Cyl. ') + k) + pin(c, x + dx, 382, 'C' + k, 3, '3', true, 'l') + pin(c, x + 2 * dx, 382, 'C' + k, 2, '2', true) + box(x + dx - 22, 430, 42, 30, L('ECU', 'ЭБУ', 'ECU'), '');
      s += w(`M${y} ${hp ? 236 : 230}V306M${y} 346V430`) + pin(c, y, 270, 'INJ' + k, 1, '1', false) + box(y - (n > 4 ? 25 : 34), 306, n > 4 ? 50 : 68, 40, 'Y' + k, 'INJ' + k, n > 4 ? '' : L('Zyl. ', 'Цил. ', 'Cyl. ') + k) + pin(c, y, 382, 'INJ' + k, 2, '2', true);
    }
    return s + box(y0 - 34, 430, (n - 1) * si + 68, 30, hp ? L('Steuergerät', 'ЭБУ', 'ECU') : L('Steuergerät schaltet Masse', 'ЭБУ замыкает на массу', 'The ECU switches the earth side'), '') + P(72, 505, 'ENG', L('Block', 'Блок', 'Block'), 'b');
  }
  /** Verteilerzündung: Spule Kl. 15 / 1 / 4, Hallgeber, Zentraleinspritzung */
  function distPage(c) {
    const V = c.V; let s = ref() + bus(80, 'Kl. 15 / 87', 170) + bus(505, L('Motorblock (31)', 'Блок мотора (31)', 'Engine block (31)'), 60, W - 30, 420) + w('M230 80V214') + P(230, 104, 'F16:a') + fuse(230, 142, 'F16', c) + P(230, 180, 'F16:b') + P(72, 505, 'ENG', L('Block', 'Блок', 'Block'), 'b');
    s += pin(c, 230, 214, 'COIL', 15, 'Kl. 15', false) + box(190, 250, 130, 56, L('Zündspule', 'Катушка', 'Ignition coil'), 'COIL', 'T1') + w('M230 214V250M230 306V400') + pin(c, 230, 340, 'COIL', 1, 'Kl. 1', true) + box(180, 400, 100, 40, L('Schaltgerät', 'Коммутатор', 'Ignition module'), '') + w('M230 440V505');
    s += w('M320 278H400') + tx(330, 270, 'Kl. 4', 'cs') + `<g class="cmp" data-comp="${V.ckp === 'none' ? 'dist' : 'wires'}" tabindex="0" role="button"><circle cx="430" cy="278" r="30"/><path d="M430 278l18 -18"/></g>` + tx(430, 238, L('Verteiler', 'Трамблёр', 'Distributor'), 'cl', 'middle');
    c.cyls.forEach((k, i) => { const y = 180 + i * 62; s += w(`M455 ${262 + i * 10}L540 ${y}H600`) + `<g class="cmp" data-comp="wires" tabindex="0" role="button"><rect x="520" y="${y - 9}" width="60" height="18" rx="9"/></g>` + w(`M600 ${y - 12}v24M612 ${y - 8}v16M612 ${y}h14v18`) + gnd(626, y + 4) + tx(590, y - 16, L('Zyl. ', 'Цил. ', 'Cyl. ') + k, 'cs'); });
    if (V.ckp === 'none') { s += box(690, 250, 150, 50, L('Hallgeber', 'Датчик Холла', 'Hall sensor'), 'dist', L('im Verteiler', 'в трамблёре', 'in the distributor')); [[1, 715, '+'], [2, 765, '0'], [3, 815, '−']].forEach(([n, x, l]) => { s += w(`M${x} 300V${n === 3 ? 505 : 400}`) + pin(c, x, 344, 'DIST', n, l, true); }); s += w('M230 197H350V140H668V400H715') + box(735, 400, 60, 34, L('ECU', 'ЭБУ', 'ECU'), ''); } else s += tx(690, 300, L('Zündauslösung über Kurbelwellensensor', 'Момент искры берётся от датчика коленвала', 'Spark timed by the crankshaft sensor'), 'cs');
    if (V.inj === 'mono') s += w('M690 80V214') + P(690, 104, 'F17:a') + fuse(690, 142, 'F17', c) + P(690, 180, 'F17:b') + w('M690 200H860V240') + pin(c, 860, 236, 'INJ1', 1, '1', false, 'l') + box(846, 262, 46, 34, 'Y1', 'INJ1') + w('M868 296V400') + pin(c, 868, 344, 'INJ1', 2, '2', true, 'l') + box(840, 400, 54, 34, L('ECU', 'ЭБУ', 'ECU'), '');
    return s;
  }
  /** Diesel: Glühkerzen über Steuergerät, Injektoren */
  function glowPage(c) {
    let s = ref() + bus(80, 'Kl. 30', 170) + bus(505, L('Motorblock (31)', 'Блок мотора (31)', 'Engine block (31)'), 60) + w('M190 80V206') + P(190, 104, 'F18:a') + fuse(190, 142, 'F18', c) + P(190, 180, 'F18:b') + box(90, 206, 330, 34, L('Glühzeitsteuergerät', 'Блок свечей накала', 'Glow plug controller'), '') + P(72, 505, 'ENG', L('Block', 'Блок', 'Block'), 'b');
    for (const k of c.cyls) { const x = 120 + (k - 1) * 90, y = 540 + (k - 1) * 90, u = c.plugged('GL'); s += w(`M${x} 240V505`) + (u ? P(x, 280, `GL${k}:1h`) : `<path class="gap" d="M${x - 9} 280h18"/>` + P(x, 264, `GL${k}:1h`) + P(x, 296, `GL${k}:1c`)) + box(x - 26, 330, 52, 60, 'G' + k, 'GL', L('Zyl. ', 'Цил. ', 'Cyl. ') + k); s += w(`M${y} 240V430`) + pin(c, y, 280, 'INJ' + k, 1, '1', false) + box(y - 32, 316, 64, 42, 'Y' + k, 'INJ' + k, L('Zyl. ', 'Цил. ', 'Cyl. ') + k) + pin(c, y, 394, 'INJ' + k, 2, '2', true); }
    return s + box(500, 206, 350, 34, L('Motorsteuergerät: 65-V-Endstufe', 'ЭБУ мотора: 65 В для форсунок', 'Engine ECU: 65 V driver'), '') + box(500, 430, 350, 34, L('Motorsteuergerät', 'ЭБУ мотора', 'Engine ECU'), '') + tx(160, 535, L('Kerzen liegen mit dem Gewinde an Masse', 'Свечи сидят в головке, это и есть их масса', 'The plugs are earthed through their thread'), 'cs');
  }

  K.PAGES = {
    power: { n: { de: 'Start und Laden', ru: 'Пуск и зарядка', en: 'Starting and charging' }, h: 500, draw: (c) => {
      let s = bus(425, L('Karosseriemasse (31)', 'Масса кузова (31)', 'Body earth (31)'), 60, 860) + bus(350, L('Motorblock', 'Блок двигателя', 'Engine block'), 330, 780);
      s += w('M90 170V110H700') + w('M90 170v20M90 262v30') + `<g class="cmp" data-comp="battery" tabindex="0" role="button"><rect x="52" y="190" width="76" height="72" rx="3"/><path d="M66 212h48M78 224h24M66 236h48M78 248h24"/></g>` + tx(136, 230, L('Batterie', 'АКБ', 'Battery'), 'cl') + tx(136, 246, `12 V ${c.V.ah} Ah`, 'cs');
      s += P(90, 170, 'BAT+', L('Pol +', 'Полюс +', 'Post +'), 'l');
      s += c.batDisc ? P(90, 292, 'BAT-', L('Pol − (frei)', 'Полюс − (снят)', 'Post − (free)')) + P(90, 340, 'CHASSIS', L('Massekabel (abgeklemmt)', 'Массовый провод (откручен)', 'Earth lead (off)')) + w('M90 340V425') : P(90, 292, 'BAT-', L('Pol −', 'Полюс −', 'Post −')) + w('M90 292V425');
      s += `<g class="cmp sw" data-act="batdisc" tabindex="0" role="button"><rect x="118" y="362" width="160" height="34" rx="17"/>${tx(198, 384, c.batDisc ? L('Masse anklemmen', 'Прикрутить массу', 'Reconnect the earth lead') : L('Masse abklemmen', 'Открутить массу', 'Disconnect the earth lead'), 'cl', 'middle')}</g>`;
      s += w('M420 110V170M420 170v36M420 254V350') + P(420, 170, 'ST:30', 'Kl. 30') + circ(420, 230, 'M', 'starter') + tx(452, 236, L('Starter', 'Стартер', 'Starter'), 'cl');
      s += w('M700 80H350V230H396') + P(350, 230, 'ST:50', 'Kl. 50', 'l') + tx(520, 72, L('vom Zündschloss', 'от замка зажигания', 'from the ignition switch'), 'cs');
      s += w('M600 110V170M600 170v36M600 254V350') + P(600, 170, 'GEN:B', 'B+') + circ(600, 230, 'G', 'generator') + tx(632, 236, c.V.mhev ? L('DC/DC 48 V → 12 V', 'DC/DC 48 В → 12 В', 'DC/DC 48 V → 12 V') : L('Generator', 'Генератор', 'Alternator'), 'cl') + tx(632, 252, c.V.gen + ' A', 'cs') + `<g class="cmp" data-comp="genCable" tabindex="0" role="button"><rect x="592" y="122" width="16" height="30" rx="2"/></g>` + tx(616, 142, L('B+-Leitung', 'Провод B+', 'B+ cable'), 'cs');
      s += box(700, 66, 150, 60, L('Sicherungsträger', 'Блок предохр.', 'Fuse box'), '', 'Kl. 30') + w('M775 126v24') + P(775, 150, 'BOX', 'Kl. 30');
      s += P(500, 350, 'ENG', L('Motormasse', 'Масса мотора', 'Engine earth'), 'b') + w('M730 350v14M730 398v27') + `<g class="cmp" data-comp="engStrap" tabindex="0" role="button"><rect x="721" y="364" width="18" height="34" rx="2"/></g>` + tx(748, 386, L('Motormasseband', 'Массовый шлейф', 'Engine earth strap'), 'cl') + P(400, 425, 'CHASSIS', L('Karosserie', 'Кузов', 'Body'), 'b') + gnd(830, 425);
      return s; } },
    light: { n: { de: 'Abblendlicht', ru: 'Ближний свет', en: 'Low beam' }, h: 560, draw: (c) => {
      let s = ref() + bus(80, 'Kl. 30', 170) + bus(505, L('Karosseriemasse (31)', 'Масса кузова (31)', 'Body earth (31)'), 170) + P(200, 505, 'CHASSIS', L('Karosserie', 'Кузов', 'Body'), 'b');
      for (const [x, f, l, gp] of [[330, 'F12', 'LPL', ''], [620, 'F13', 'LPR', 'gpLight']]) {
        s += w(`M${x} 80V505`) + P(x, 108, f + ':a', '') + fuse(x, 148, f, c) + P(x, 188, f + ':b', '') + (c.V.bcm ? box(x - 50, 212, 100, 34, 'BCM', '', L('Lichtausgang', 'к фарам', 'Lamp output')) : box(x - 60, 212, 120, 34, L('Lichtschalter', 'Выключатель', 'Light switch'), '')) + pin(c, x, 288, l, 1, 'Pin 1', false);
        s += lamp(x, 338, l) + tx(x + 32, 336, l === 'LPL' ? K.lampe(c.V) + L(' links', ' левая', ' left') : K.lampe(c.V) + L(' rechts', ' правая', ' right'), 'cl') + tx(x + 32, 352, '55 W', 'cs') + pin(c, x, 388, l, 2, 'Pin 2', true) + P(x, 436, l + ':gp', gp ? '' : L('Massepunkt', 'Точка массы', 'Earth point'));
        if (gp) s += `<g class="cmp" data-comp="gpLight" tabindex="0" role="button"><rect x="${x + 18}" y="421" width="150" height="30" rx="3"/>${tx(x + 93, 441, L('Massepunkt rechts', 'Точка массы прав.', 'Earth point right'), 'cl', 'middle')}</g><g class="cmp" data-comp="plugLight" tabindex="0" role="button"><rect x="${x + 70}" y="272" width="120" height="30" rx="3"/>${tx(x + 130, 292, L('Zuleitung/Stecker', 'Провод/разъём', 'Wire/plug'), 'cl', 'middle')}</g>`;
      } return s; } },
    fuel: { ok: (v) => v.pump === 'el', n: { de: 'Kraftstoffpumpe', ru: 'Топливный насос', en: 'Fuel pump' }, h: 540, draw: (c) => {
      const x = 400; return ref() + bus(80, 'Kl. 30', 170) + bus(490, L('Karosseriemasse (31)', 'Масса кузова (31)', 'Body earth (31)'), 170) + w(`M${x} 80V490`) + P(x, 108, 'F15:a') + fuse(x, 148, 'F15', c) + P(x, 188, 'F15:b')
        + `<g class="cmp" data-comp="relay" tabindex="0" role="button"><rect x="${x - 95}" y="212" width="125" height="54" rx="3"/><path d="M${x} 212v14l12 26M${x} 266v-10M${x - 75} 228h30v22h-30z"/></g>` + tx(x + 40, 236, 'K17', 'cl') + tx(x + 40, 252, L('Pumpenrelais', 'Реле насоса', 'Pump relay'), 'cs') + P(x, 290, 'K17:87', 'Kl. 87') + pin(c, x, 334, 'FP', 1, 'Pin 1', false) + circ(x, 380, 'M', 'FP') + tx(x + 34, 386, L('Pumpe im Tank', 'Насос в баке', 'Pump in the tank'), 'cl') + pin(c, x, 426, 'FP', 2, 'Pin 2', true) + P(x, 490, 'CHASSIS', L('Karosserie', 'Кузов', 'Body'), 'b')
        + tx(560, 300, L('Ansteuerung K17: Motorsteuergerät.', 'Реле K17 включает ЭБУ мотора.', 'K17 is switched by the engine ECU.'), 'cs') + tx(560, 318, L('Nach Zündung ein: ca. 2 s Vorlauf,', 'Зажигание включили: насос гудит 2 с,', 'Ignition on: runs for about 2 s,'), 'cs') + tx(560, 336, L('danach nur bei Drehzahl.', 'дальше только пока мотор крутится.', 'then only while the engine turns.'), 'cs'); } },
    ign: { n: (v) => v.ign === 'glow' ? { de: 'Glühanlage und Injektoren', ru: 'Свечи накала и форсунки', en: 'Glow plugs and injectors' } : v.ign === 'dist' ? { de: 'Zündanlage', ru: 'Система зажигания', en: 'Ignition system' } : { de: 'Zündung und Einspritzung', ru: 'Искра и топливо', en: 'Ignition and injection' }, h: 560, draw: (c) => (c.V.ign === 'dist' ? distPage(c) : c.V.ign === 'glow' ? glowPage(c) : copPage(c)) },
    sens: { ok: (v) => v.mix !== 'carb', n: { de: 'Motorsensoren', ru: 'Датчики мотора', en: 'Engine sensors' }, h: 470, draw: (c) => {
      let s = ref(), x = 30; const V = c.V, hall = [[1, '5v'], [2, 'ckp1'], [3, 'gnd']];
      const D = [V.ckp !== 'none' && ['CKP', V.ckp === 'hall' ? hall : [[1, 'ckp1'], [2, 'ckp2']], L('Kurbelw.', 'Коленвал', 'Crank')], V.cmp && ['CMP', [[1, '5v'], [2, 'cmp'], [3, 'gnd']], L('Nockenw.', 'Распред.', 'Cam')], ['CTS', [[1, 'cts'], [2, 'gnd']], L('Kühlm.', 'ОЖ', 'Coolant')], c.hasMaf && ['MAF', [[1, 'F16'], [2, 'gnd'], [3, 'maf']], L('Luftmasse', 'ДМРВ', 'Air flow')], c.hasMap && ['MAP', [[1, '5v'], [2, 'gnd'], [3, 'map']], L('Saugrohr', 'Впуск', 'Manifold')], V.fuel === 'otto' && V.o2 > 0 && ['O2A', [[1, '87'], [2, 'hz'], [3, 'sig'], [4, 'gnd']], L('Sonde vor Kat', 'Зонд до кат.', 'Lambda before cat')], V.fuel === 'otto' && V.o2 > 1 && ['O2B', [[1, '87'], [2, 'hz'], [3, 'sig'], [4, 'gnd']], L('Sonde nach Kat', 'Зонд после', 'Lambda after cat')]].filter(Boolean);
      s += box(30, 370, 840, 60, V.mix === 'ke' ? L('Steuergerät KE-Jetronic / Zündung', 'ЭБУ KE-Jetronic / зажигание', 'KE-Jetronic / ignition ECU') : L('Motorsteuergerät', 'ЭБУ мотора', 'Engine ECU'), '');
      for (const [id, ps, lab] of D) {
        const pw = 36, bw = Math.max(ps.length * pw - 4, 68), off = (bw - (ps.length - 1) * pw) / 2; s += box(x, 110, bw, 56, id, id, lab);
        ps.forEach(([n, to], i) => { const px = x + off + i * pw; s += w(`M${px} 166V370`) + pin(c, px, 212, id, n, String(n), true); const own = { ckp1: 1, ckp2: 1, cmp: 1, cts: 1, maf: 1, map: 1 }[to]; if (own) s += P(px, 340, 'ECU:' + to); else s += `<text class="cs" transform="translate(${px + 13} 330) rotate(-90)">${{ '5v': '5 V', gnd: L('Masse', 'масса', 'Earth'), F16: 'F16 +12 V', 87: '+12 V', hz: L('Heizung', 'нагрев', 'Heater'), sig: L('Signal', 'сигнал', 'Signal') }[to]}</text>`; });
        x += bw + 8;
      } s += P(850, 340, 'ECU:gnd', L('Masse', 'Масса', 'Earth'), 't'); if (V.ovp) s += w('M640 60H720M760 60H830V370') + `<g class="cmp" data-comp="ovpRelay" tabindex="0" role="button"><rect x="690" y="38" width="80" height="44" rx="3"/>${tx(730, 65, 'K1', 'cl', 'middle')}</g>` + tx(640, 50, 'Kl. 87', 'cs') + tx(690, 30, L('Überspannungsschutz', 'Защита от перенапр.', 'Surge protection'), 'cs') + P(800, 60, 'K1:87', '', 't'); return s; } },
    can: { ok: (v) => v.can, n: { de: 'CAN und OBD', ru: 'CAN и OBD', en: 'CAN and OBD' }, h: 500, draw: (c) => {
      let s = ref() + w('M150 190H790', 'canh') + w('M150 230H790', 'canl') + tx(155, 180, 'CAN-H', 'cl') + tx(155, 250, 'CAN-L', 'cl');
      s += box(180, 90, 150, 56, L('Motorsteuergerät', 'ЭБУ мотора', 'Engine ECU'), '', '120 Ω') + w('M230 146V190', 'canh') + w('M280 146V230', 'canl') + P(230, 190, 'CAN:H', '', 'l') + P(280, 230, 'CAN:L');
      s += box(430, 90, 120, 56, 'ABS/ESP', '') + w('M470 146V190', 'canh') + w('M510 146V230', 'canl') + box(660, 90, 160, 56, L('Kombiinstrument', 'Комб. приборов', 'Dashboard'), '', '120 Ω') + w('M710 146V190', 'canh') + w('M770 146V230', 'canl') + P(710, 166, 'KI:H', 'H', 'l') + P(770, 166, 'KI:L', 'L');
      s += `<g class="cmp" data-comp="can" tabindex="0" role="button"><rect x="585" y="180" width="54" height="60" rx="3" class="dash"/></g>` + tx(612, 262, L('Leitungsstrang', 'Проводка', 'Wiring loom'), 'cs', 'middle');
      s += `<path class="obd" d="M250 330h400l-26 130H276z"/>` + tx(450, 482, L('Diagnosebuchse (OBD-II, SAE J1962)', 'Разъём диагностики (OBD-II, SAE J1962)', 'OBD socket (OBD-II, SAE J1962)'), 'cs', 'middle');
      const q = { 4: ['OBD:4', L('Masse', 'масса', 'Earth')], 5: ['OBD:5', L('Signalmasse', 'сигн. масса', 'Signal earth')], 6: ['OBD:6', 'CAN-H'], 14: ['OBD:14', 'CAN-L'], 16: ['OBD:16', '+12 V'] };
      for (let i = 1; i <= 16; i++) { const px = 292 + ((i - 1) % 8) * 45, py = i < 9 ? 362 : 418; if (q[i]) s += P(px, py, q[i][0]) + tx(px, py + 25, i, 'cs', 'middle'); else s += `<rect class="nc" x="${px - 4}" y="${py - 8}" width="8" height="16"/>` + tx(px, py + 25, i, 'cs', 'middle'); }
      s += w('M517 362V280H350V190', 'canh') + w('M517 418H540V296H380V230', 'canl'); return s; } },
    abs: { ok: (v) => v.abs !== 'none', n: { de: 'Raddrehzahlsensoren', ru: 'Датчики ABS', en: 'Wheel speed sensors' }, h: 520, draw: (c) => {
      let s = ref() + bus(80, 'Kl. 30', 170) + bus(470, L('Karosseriemasse (31)', 'Масса кузова (31)', 'Body earth (31)'), 60) + w('M200 80V210H790') + P(200, 104, 'F24:a') + fuse(200, 142, 'F24', c) + P(200, 180, 'F24:b') + P(120, 470, 'CHASSIS', L('Karosserie', 'Кузов', 'Body'), 'b');
      const pas = c.V.abs === 'passive'; if (pas) s = ref() + bus(80, 'Kl. 30', 170) + bus(470, L('Karosseriemasse (31)', 'Масса кузова (31)', 'Body earth (31)'), 60, W - 30, 310) + w('M200 80V210H240') + P(200, 104, 'F24:a') + fuse(200, 142, 'F24', c) + P(200, 180, 'F24:b') + P(120, 470, 'CHASSIS', L('Karosserie', 'Кузов', 'Body'), 'b') + box(240, 190, 620, 40, L('ABS-Steuergerät', 'Блок ABS', 'ABS unit'), '');
      ['VL', 'VR', 'HL', 'HR'].forEach((q, i) => { const x = 260 + i * 160 + (pas ? 30 : 0), id = 'W' + q; if (pas) { s += w(`M${x} 230V470`) + P(x, 250, 'ABS:' + q) + pin(c, x, 300, id, 1, 'Pin 1', false) + box(x - 38, 334, 76, 40, 'B' + q, q === 'HL' ? 'WHL' : '', L('induktiv', 'индукт.', 'inductive')) + pin(c, x, 410, id, 2, 'Pin 2', true); return; } s += w(`M${x} 210V470`) + pin(c, x, 240, id, 1, 'Pin 1', false) + box(x - 38, 274, 76, 40, 'B' + q, q === 'HL' ? 'WHL' : '', L('aktiv 7/14 mA', 'акт. 7/14 мА', 'active 7/14 mA')) + pin(c, x, 350, id, 2, 'Pin 2', true) + `<rect class="rs" x="${x - 9}" y="388" width="18" height="44"/>` + tx(x + 15, 415, '115 Ω', 'cs'); });
      return s + (pas ? '' : tx(260, 497, L('Messwiderstände im ABS-Steuergerät', 'Резисторы внутри блока ABS, по ним видно ток', 'Sense resistors inside the ABS unit'), 'cs')); } },
    awd: { ok: (v) => v.haldex, n: { de: 'Allradkupplung', ru: 'Муфта полного привода', en: '4WD coupling' }, h: 460, draw: (c) => { const x = 400; return ref() + bus(80, 'Kl. 30', 170) + bus(410, L('Karosseriemasse (31)', 'Масса кузова (31)', 'Body earth (31)'), 170) + w(`M${x} 80V410`) + P(x, 108, 'F22:a') + fuse(x, 148, 'F22', c) + P(x, 188, 'F22:b') + pin(c, x, 236, 'HX', 1, 'Pin 1', false) + circ(x, 290, 'M', 'HX') + tx(x + 34, 296, L('Pumpe der Lamellenkupplung', 'Насос муфты полного привода', 'Clutch pump'), 'cl') + pin(c, x, 344, 'HX', 2, 'Pin 2', true) + P(x, 410, 'CHASSIS', L('Karosserie', 'Кузов', 'Body'), 'b'); } },
    fuses: { n: { de: 'Sicherungsträger', ru: 'Блок предохранителей', en: 'Fuse box' }, h: 500, draw: (c) => {
      let s = ref(); c.fuses().forEach((f, i) => { const x = 80 + (i % 7) * 120, y = 180 + Math.floor(i / 7) * 200; s += w(`M${x} ${y - 45}V${y + 45}`) + P(x, y - 45, f + ':a') + fuse(x, y, f, c) + P(x, y + 45, f + ':b') + wrap(T(K.Car.FUSES[f].n)).map((q, j) => tx(x, y + 78 + j * 15, q, 'cs', 'middle')).join(''); });
      return s + tx(80, 100, L('Oben Eingang (a), unten Ausgang (b). Klick auf die Sicherung: ziehen oder einsetzen.', 'Вверху вход (a), внизу выход (b). Нажмите на предохранитель, чтобы вынуть или вернуть.', 'Top is the input (a), bottom the output (b). Tap a fuse to pull it or put it back.'), 'cs'); } },
  };
  K.pages = (v) => Object.keys(K.PAGES).filter((k) => !K.PAGES[k].ok || K.PAGES[k].ok(v));
  K.drawPage = (id, car) => { const p = K.PAGES[id]; return `<svg class="plan" viewBox="0 0 ${W} ${p.h}" role="group" aria-label="${T(p.n)}">${p.draw(car)}<g class="probes"></g></svg>`; };
})(globalThis);
