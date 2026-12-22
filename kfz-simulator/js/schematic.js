/* Stromlaufpläne: jeder Kreis ist ein echter Knoten des Netzwerks */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), { T, L } = K;
  const W = 900;
  const w = (d, c = '') => `<path class="wire ${c}" d="${d}"/>`;
  const tx = (x, y, s, c = '', a = 'start') => `<text x="${x}" y="${y}" class="${c}" text-anchor="${a}">${s}</text>`;
  /** Messpunkt */
  const P = (x, y, node, label = '', side = 'r') => {
    const o = { r: [12, 4, 'start'], l: [-12, 4, 'end'], t: [0, -13, 'middle'], b: [0, 23, 'middle'] }[side];
    return `<g class="tp" data-node="${node}" transform="translate(${x} ${y})" tabindex="0" role="button" aria-label="${L('Messpunkt', 'Точка')} ${K.nodeName(node)}"><circle r="22" class="hit"/><circle r="6.5" class="pt"/>${label ? tx(o[0], o[1], label, 'pl', o[2]) : ''}</g>`;
  };
  const box = (x, y, bw, h, label, comp, sub = '') => `<g class="cmp" ${comp ? `data-comp="${comp}" tabindex="0" role="button"` : ''}><rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="3"/>${tx(x + bw / 2, y + h / 2 + (sub ? -3 : 5), label, 'cl', 'middle')}${sub ? tx(x + bw / 2, y + h / 2 + 13, sub, 'cs', 'middle') : ''}</g>`;
  const circ = (x, y, s, comp, r = 24) => `<g class="cmp" ${comp ? `data-comp="${comp}" tabindex="0" role="button"` : ''}><circle cx="${x}" cy="${y}" r="${r}"/>${tx(x, y + 6, s, 'cl big', 'middle')}</g>`;
  const lamp = (x, y, comp) => `<g class="cmp lamp" data-comp="${comp}" data-lamp="${comp}" tabindex="0" role="button"><circle cx="${x}" cy="${y}" r="22" class="glow"/><circle cx="${x}" cy="${y}" r="22"/><path d="M${x - 15} ${y - 15}l30 30M${x + 15} ${y - 15}l-30 30"/></g>`;
  const fuse = (x, y, f, car) => { const st = car.fuseBlown.has(f) ? 'blown' : car.fuseOut.has(f) ? 'out' : ''; return `<g class="cmp fuse ${st}" data-fuse="${f}" tabindex="0" role="button"><rect x="${x - 11}" y="${y - 20}" width="22" height="40" rx="3"/>${st ? '' : `<path d="M${x} ${y - 20}v40"/>`}${tx(x + 17, y - 2, f, 'cl')}${tx(x + 17, y + 13, K.Car.FUSES[f].a + ' A', 'cs')}</g>`; };
  const bus = (y, label, x1 = 60, x2 = W - 30) => w(`M${x1} ${y}H${x2}`, 'bus') + tx(x2, y - 8, label, 'bl', 'end');
  const gnd = (x, y) => w(`M${x} ${y}v14M${x - 14} ${y + 14}h28M${x - 9} ${y + 19}h18M${x - 4} ${y + 24}h8`);
  const ref = () => tx(134, 57, L('Batteriepole', 'Полюса АКБ'), 'cs') + P(44, 52, 'BAT+', '+') + P(104, 52, 'BAT-', '−');
  const wrap = (s) => s.split(' ').reduce((a, q) => { const l = a.length - 1; if (l >= 0 && (a[l] + ' ' + q).length <= 15) a[l] += ' ' + q; else a.push(q); return a; }, []);
  /** Steckerstelle: gesteckt ein Punkt, getrennt zwei (Bauteilseite c, Kabelseite h). up = Bauteil liegt oberhalb */
  const pin = (car, x, y, c, n, label, up, side = 'r') => {
    if (car.plugged(c)) return P(x, y, `${c}:${n}h`, label, side);
    const d = up ? 16 : -16; return `<path class="gap" d="M${x - 9} ${y}h18"/>` + P(x, y - d, `${c}:${n}c`, '', side) + P(x, y + d, `${c}:${n}h`, label, side);
  };

  K.nodeName = (n) => {
    const m = n.match(/^(\w+):(\w+)$/); if (n === 'BAT+') return L('Batterie Plus', 'АКБ плюс'); if (n === 'BAT-') return L('Batterie Minus', 'АКБ минус');
    if (n === 'CHASSIS') return L('Karosseriemasse', 'Масса кузова'); if (n === 'ENG') return L('Motorblock', 'Блок двигателя'); if (n === 'BOX') return L('Sicherungsträger Kl. 30', 'Блок предохранителей кл. 30');
    if (!m) return n;
    const [, c, p] = m;
    if (c === 'ECU') return L('Steuergerät ', 'ЭБУ ') + p.toUpperCase(); if (c === 'ST') return L('Starter Kl. ', 'Стартер кл. ') + p; if (c === 'GEN') return L('Generator B+', 'Генератор B+');
    if (/^F\d/.test(c)) return `${c} ${p === 'a' ? L('Eingang', 'вход') : L('Ausgang', 'выход')}`; if (c === 'OBD') return `OBD Pin ${p}`; if (c === 'CAN') return `CAN-${p} (ECU)`; if (c === 'KI') return `CAN-${p} (Kombi)`;
    if (p === 'gp') return L('Massepunkt ', 'Точка массы ') + c; if (c === 'K17') return 'K17 Kl. 87';
    const names = { LPL: L('Lampe li.', 'Лампа лев.'), LPR: L('Lampe re.', 'Лампа прав.'), FP: L('Pumpe', 'Насос'), WVL: 'ABS VL', WVR: 'ABS VR', WHL: 'ABS HL', WHR: 'ABS HR' };
    const side = p.slice(-1) === 'c' ? L(' Bauteil', ' деталь') : ''; return `${names[c] || c} Pin ${p.slice(0, -1)}${side}`;
  };

  K.PAGES = {
    power: { n: { de: 'Start und Laden', ru: 'Пуск и зарядка' }, h: 500, draw: (c) => {
      let s = bus(425, L('Karosseriemasse (31)', 'Масса кузова (31)'), 60, 860) + bus(350, L('Motorblock', 'Блок двигателя'), 330, 780);
      s += w('M90 170V110H700') + w('M90 170v20M90 262v30') + `<g class="cmp" data-comp="battery" tabindex="0" role="button"><rect x="52" y="190" width="76" height="72" rx="3"/><path d="M66 212h48M78 224h24M66 236h48M78 248h24"/></g>` + tx(136, 230, L('Batterie', 'АКБ'), 'cl') + tx(136, 246, '12 V 60 Ah', 'cs');
      s += P(90, 170, 'BAT+', L('Pol +', 'Полюс +'), 'l');
      s += c.batDisc ? P(90, 292, 'BAT-', L('Pol − (frei)', 'Полюс − (свободен)')) + P(90, 340, 'CHASSIS', L('Massekabel (abgeklemmt)', 'Массовый провод (снят)')) + w('M90 340V425') : P(90, 292, 'BAT-', L('Pol −', 'Полюс −')) + w('M90 292V425');
      s += `<g class="cmp sw" data-act="batdisc" tabindex="0" role="button"><rect x="118" y="362" width="160" height="34" rx="17"/>${tx(198, 384, c.batDisc ? L('Masse anklemmen', 'Подключить массу') : L('Masse abklemmen', 'Снять массу'), 'cl', 'middle')}</g>`;
      s += w('M420 110V170M420 170v36M420 254V350') + P(420, 170, 'ST:30', 'Kl. 30') + circ(420, 230, 'M', 'starter') + tx(452, 236, L('Starter', 'Стартер'), 'cl');
      s += w('M700 80H350V230H396') + P(350, 230, 'ST:50', 'Kl. 50', 'l') + tx(520, 72, L('vom Zündschloss', 'от замка зажигания'), 'cs');
      s += w('M600 110V170M600 170v36M600 254V350') + P(600, 170, 'GEN:B', 'B+') + circ(600, 230, 'G', 'generator') + tx(632, 236, L('Generator', 'Генератор'), 'cl') + `<g class="cmp" data-comp="genCable" tabindex="0" role="button"><rect x="592" y="122" width="16" height="30" rx="2"/></g>` + tx(616, 142, L('B+-Leitung', 'Провод B+'), 'cs');
      s += box(700, 66, 150, 60, L('Sicherungsträger', 'Блок предохр.'), '', 'Kl. 30') + w('M775 126v24') + P(775, 150, 'BOX', 'Kl. 30');
      s += P(500, 350, 'ENG', L('Motormasse', 'Масса двигателя'), 'b') + w('M730 350v14M730 398v27') + `<g class="cmp" data-comp="engStrap" tabindex="0" role="button"><rect x="721" y="364" width="18" height="34" rx="2"/></g>` + tx(748, 386, L('Motormasseband', 'Массовый шлейф'), 'cl') + P(400, 425, 'CHASSIS', L('Karosserie', 'Кузов'), 'b') + gnd(830, 425);
      return s; } },
    light: { n: { de: 'Abblendlicht', ru: 'Ближний свет' }, h: 560, draw: (c) => {
      let s = ref() + bus(80, 'Kl. 30', 170) + bus(505, L('Karosseriemasse (31)', 'Масса кузова (31)'), 170) + P(200, 505, 'CHASSIS', L('Karosserie', 'Кузов'), 'b');
      for (const [x, f, l, gp] of [[330, 'F12', 'LPL', ''], [620, 'F13', 'LPR', 'gpLight']]) {
        s += w(`M${x} 80V505`) + P(x, 108, f + ':a', '') + fuse(x, 148, f, c) + P(x, 188, f + ':b', '') + box(x - 50, 212, 100, 34, 'BCM', '', L('Lichtausgang', 'выход света')) + pin(c, x, 288, l, 1, 'Pin 1', false);
        s += lamp(x, 338, l) + tx(x + 32, 336, l === 'LPL' ? L('H7 links', 'H7 левая') : L('H7 rechts', 'H7 правая'), 'cl') + tx(x + 32, 352, '55 W', 'cs') + pin(c, x, 388, l, 2, 'Pin 2', true) + P(x, 436, l + ':gp', gp ? '' : L('Massepunkt', 'Точка массы'));
        if (gp) s += `<g class="cmp" data-comp="gpLight" tabindex="0" role="button"><rect x="${x + 18}" y="421" width="150" height="30" rx="3"/>${tx(x + 93, 441, L('Massepunkt rechts', 'Точка массы прав.'), 'cl', 'middle')}</g><g class="cmp" data-comp="plugLight" tabindex="0" role="button"><rect x="${x + 70}" y="272" width="120" height="30" rx="3"/>${tx(x + 130, 292, L('Zuleitung/Stecker', 'Провод/разъём'), 'cl', 'middle')}</g>`;
      } return s; } },
    fuel: { n: { de: 'Kraftstoffpumpe', ru: 'Топливный насос' }, h: 540, draw: (c) => {
      const x = 400; return ref() + bus(80, 'Kl. 30', 170) + bus(490, L('Karosseriemasse (31)', 'Масса кузова (31)'), 170) + w(`M${x} 80V490`) + P(x, 108, 'F15:a') + fuse(x, 148, 'F15', c) + P(x, 188, 'F15:b')
        + `<g class="cmp" data-comp="relay" tabindex="0" role="button"><rect x="${x - 95}" y="212" width="125" height="54" rx="3"/><path d="M${x} 212v14l12 26M${x} 266v-10M${x - 75} 228h30v22h-30z"/></g>` + tx(x + 40, 236, 'K17', 'cl') + tx(x + 40, 252, L('Pumpenrelais', 'Реле насоса'), 'cs') + P(x, 290, 'K17:87', 'Kl. 87') + pin(c, x, 334, 'FP', 1, 'Pin 1', false) + circ(x, 380, 'M', 'FP') + tx(x + 34, 386, L('Pumpe im Tank', 'Насос в баке'), 'cl') + pin(c, x, 426, 'FP', 2, 'Pin 2', true) + P(x, 490, 'CHASSIS', L('Karosserie', 'Кузов'), 'b')
        + tx(560, 300, L('Ansteuerung K17: Motorsteuergerät.', 'Управление K17: ЭБУ двигателя.'), 'cs') + tx(560, 318, L('Nach Zündung ein: ca. 2 s Vorlauf,', 'После включения зажигания: 2 с,'), 'cs') + tx(560, 336, L('danach nur bei Drehzahl.', 'затем только при вращении.'), 'cs'); } },
    ign: { n: { de: 'Zündung und Einspritzung', ru: 'Зажигание и впрыск' }, h: 560, draw: (c) => {
      let s = ref() + bus(80, 'Kl. 87', 170) + bus(505, L('Motorblock (31)', 'Блок двигателя (31)'), 60);
      s += w('M190 80V230H470') + P(190, 104, 'F16:a') + fuse(190, 142, 'F16', c) + P(190, 180, 'F16:b') + w('M560 80V230H860') + P(560, 104, 'F17:a') + fuse(560, 142, 'F17', c) + P(560, 180, 'F17:b');
      for (let k = 1; k <= 4; k++) {
        const x = 78 + (k - 1) * 118; s += w(`M${x} 230V306M${x + 30} 346V430M${x + 60} 346V505`) + (k === 1 ? w('M78 230H190') : '') + pin(c, x, 270, 'C' + k, 1, '1', false, 'l') + box(x - 16, 306, 92, 40, 'T' + k, 'C' + k, L('Zyl. ', 'Цил. ') + k)
          + pin(c, x + 30, 382, 'C' + k, 3, '3', true, 'l') + pin(c, x + 60, 382, 'C' + k, 2, '2', true) + box(x + 4, 430, 46, 30, L('ECU', 'ЭБУ'), '');
        const y = 560 + (k - 1) * 86; s += w(`M${y} 230V306M${y} 346V430`) + pin(c, y, 270, 'INJ' + k, 1, '1', false) + box(y - 34, 306, 68, 40, 'Y' + k, 'INJ' + k, L('Zyl. ', 'Цил. ') + k) + pin(c, y, 382, 'INJ' + k, 2, '2', true);
      }
      s += box(526, 430, 328, 30, L('Steuergerät schaltet Masse', 'ЭБУ коммутирует массу'), '') + P(72, 505, 'ENG', L('Block', 'Блок'), 'b'); return s; } },
    sens: { n: { de: 'Motorsensoren', ru: 'Датчики двигателя' }, h: 470, draw: (c) => {
      let s = ref(), x = 30;
      const D = [['CKP', [[1, 'ckp1'], [2, 'ckp2']], L('Kurbelw.', 'Коленвал')], ['CMP', [[1, '5v'], [2, 'cmp'], [3, 'gnd']], L('Nockenw.', 'Распред.')], ['CTS', [[1, 'cts'], [2, 'gnd']], L('Kühlm.', 'ОЖ')], ['MAF', [[1, 'F16'], [2, 'gnd'], [3, 'maf']], L('Luftmasse', 'ДМРВ')], ['MAP', [[1, '5v'], [2, 'gnd'], [3, 'map']], L('Saugrohr', 'Впуск')], ['O2A', [[1, '87'], [2, 'hz'], [3, 'sig'], [4, 'gnd']], L('Sonde vor Kat', 'Зонд до кат.')], ['O2B', [[1, '87'], [2, 'hz'], [3, 'sig'], [4, 'gnd']], L('Sonde nach Kat', 'Зонд после')]];
      s += box(30, 370, 840, 60, L('Motorsteuergerät', 'ЭБУ двигателя'), '');
      for (const [id, ps, lab] of D) {
        const pw = 36, bw = Math.max(ps.length * pw - 4, 68), off = (bw - (ps.length - 1) * pw) / 2; s += box(x, 110, bw, 56, id, id, lab);
        ps.forEach(([n, to], i) => { const px = x + off + i * pw; s += w(`M${px} 166V370`) + pin(c, px, 212, id, n, String(n), true); const own = { ckp1: 1, ckp2: 1, cmp: 1, cts: 1, maf: 1, map: 1 }[to]; if (own) s += P(px, 340, 'ECU:' + to); else s += `<text class="cs" transform="translate(${px + 13} 330) rotate(-90)">${{ '5v': '5 V', gnd: L('Masse', 'масса'), F16: 'F16 +12 V', 87: '+12 V', hz: L('Heizung', 'нагрев'), sig: L('Signal', 'сигнал') }[to]}</text>`; });
        x += bw + 8;
      } s += P(850, 340, 'ECU:gnd', L('Masse', 'Масса'), 't'); return s; } },
    can: { n: { de: 'CAN und OBD', ru: 'CAN и OBD' }, h: 500, draw: (c) => {
      let s = ref() + w('M150 190H790', 'canh') + w('M150 230H790', 'canl') + tx(155, 180, 'CAN-H', 'cl') + tx(155, 250, 'CAN-L', 'cl');
      s += box(180, 90, 150, 56, L('Motorsteuergerät', 'ЭБУ двигателя'), '', '120 Ω') + w('M230 146V190', 'canh') + w('M280 146V230', 'canl') + P(230, 190, 'CAN:H', '', 'l') + P(280, 230, 'CAN:L');
      s += box(430, 90, 120, 56, 'ABS/ESP', '') + w('M470 146V190', 'canh') + w('M510 146V230', 'canl') + box(660, 90, 160, 56, L('Kombiinstrument', 'Комб. приборов'), '', '120 Ω') + w('M710 146V190', 'canh') + w('M770 146V230', 'canl') + P(710, 166, 'KI:H', 'H', 'l') + P(770, 166, 'KI:L', 'L');
      s += `<g class="cmp" data-comp="can" tabindex="0" role="button"><rect x="585" y="180" width="54" height="60" rx="3" class="dash"/></g>` + tx(612, 262, L('Leitungsstrang', 'Жгут'), 'cs', 'middle');
      s += `<path class="obd" d="M250 330h400l-26 130H276z"/>` + tx(450, 482, L('Diagnosebuchse (OBD-II, SAE J1962)', 'Диагностический разъём (OBD-II, SAE J1962)'), 'cs', 'middle');
      const q = { 4: ['OBD:4', L('Masse', 'масса')], 5: ['OBD:5', L('Signalmasse', 'сигн. масса')], 6: ['OBD:6', 'CAN-H'], 14: ['OBD:14', 'CAN-L'], 16: ['OBD:16', '+12 V'] };
      for (let i = 1; i <= 16; i++) { const px = 292 + ((i - 1) % 8) * 45, py = i < 9 ? 362 : 418; if (q[i]) s += P(px, py, q[i][0]) + tx(px, py + 25, i, 'cs', 'middle'); else s += `<rect class="nc" x="${px - 4}" y="${py - 8}" width="8" height="16"/>` + tx(px, py + 25, i, 'cs', 'middle'); }
      s += w('M517 362V280H350V190', 'canh') + w('M517 418H540V296H380V230', 'canl'); return s; } },
    abs: { n: { de: 'Raddrehzahlsensoren', ru: 'Датчики ABS' }, h: 520, draw: (c) => {
      let s = ref() + bus(80, 'Kl. 30', 170) + bus(470, L('Karosseriemasse (31)', 'Масса кузова (31)'), 60) + w('M200 80V210H790') + P(200, 104, 'F24:a') + fuse(200, 142, 'F24', c) + P(200, 180, 'F24:b') + P(120, 470, 'CHASSIS', L('Karosserie', 'Кузов'), 'b');
      ['VL', 'VR', 'HL', 'HR'].forEach((q, i) => { const x = 260 + i * 160, id = 'W' + q; s += w(`M${x} 210V470`) + pin(c, x, 240, id, 1, 'Pin 1', false) + box(x - 38, 274, 76, 40, 'B' + q, q === 'HL' ? 'WHL' : '', L('aktiv 7/14 mA', 'акт. 7/14 мА')) + pin(c, x, 350, id, 2, 'Pin 2', true) + `<rect class="rs" x="${x - 9}" y="388" width="18" height="44"/>` + tx(x + 15, 415, '115 Ω', 'cs'); });
      return s + tx(260, 497, L('Messwiderstände im ABS-Steuergerät', 'Измерительные резисторы в блоке ABS'), 'cs'); } },
    fuses: { n: { de: 'Sicherungsträger', ru: 'Блок предохранителей' }, h: 500, draw: (c) => {
      let s = ref(); Object.keys(K.Car.FUSES).forEach((f, i) => { const x = 80 + (i % 7) * 120, y = 180 + Math.floor(i / 7) * 200; s += w(`M${x} ${y - 45}V${y + 45}`) + P(x, y - 45, f + ':a') + fuse(x, y, f, c) + P(x, y + 45, f + ':b') + wrap(T(K.Car.FUSES[f].n)).map((q, j) => tx(x, y + 78 + j * 15, q, 'cs', 'middle')).join(''); });
      return s + tx(80, 100, L('Oben Eingang (a), unten Ausgang (b). Klick auf die Sicherung: ziehen oder einsetzen.', 'Сверху вход (a), снизу выход (b). Нажатие на предохранитель: вынуть или вставить.'), 'cs'); } },
  };
  K.drawPage = (id, car) => { const p = K.PAGES[id]; return `<svg class="plan" viewBox="0 0 ${W} ${p.h}" role="group" aria-label="${T(p.n)}">${p.draw(car)}<g class="probes"></g></svg>`; };
})(globalThis);
