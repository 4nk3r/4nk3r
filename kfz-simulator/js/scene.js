/* Fahrzeugansichten: Motorraum, Innenraum, Unterboden, Fahrzeug auf Hebebühne */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), { T, L } = K;
  const g = (id, body, x, y, a = 'middle', lab) => `<g class="part" data-comp="${id}" tabindex="0" role="button" aria-label="${T(K.COMPONENTS[id].n)}">${body}<text x="${x}" y="${y}" text-anchor="${a}">${lab || T(K.COMPONENTS[id].n)}</text></g>`;
  const defs = `<defs><linearGradient id="al" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d5d9dc"/><stop offset="1" stop-color="#8f979e"/></linearGradient><linearGradient id="bk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b5259"/><stop offset="1" stop-color="#262b30"/></linearGradient><linearGradient id="rust" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b58b6c"/><stop offset="1" stop-color="#6e4c38"/></linearGradient><linearGradient id="body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#c9d4de"/></linearGradient></defs>`;
  const r = (x, y, w, h, f, q = 6, e = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}" ${e}/>`;
  const hose = (d, c = '#23282d', w = 20) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="${w / 4}" stroke-linecap="round" transform="translate(-${w / 6} -${w / 6})"/>`;

  K.SCENES = {
    m: { n: { de: 'Motorraum', ru: 'Моторный отсек' }, h: 600, draw: () => {
      let s = defs + r(0, 0, 900, 600, '#14497f', 0) + `<path d="M40 40Q450 -10 860 40V500Q450 620 40 500z" fill="#2b3138"/><path d="M60 56Q450 14 840 56V486Q450 596 60 486z" fill="#1c2126"/>`;
      s += `<circle cx="110" cy="190" r="46" fill="#3a4149"/><circle cx="110" cy="190" r="16" fill="#8f979e"/><circle cx="790" cy="190" r="46" fill="#3a4149"/><circle cx="790" cy="190" r="16" fill="#8f979e"/>`;
      s += r(230, 506, 440, 40, 'url(#al)', 4) + Array.from({ length: 27 }, (_, i) => `<path d="M${242 + i * 16} 510v32" stroke="#737b82" stroke-width="2"/>`).join('');
      s += hose('M250 520Q170 470 220 380Q240 350 290 345');
      s += r(286, 170, 330, 240, 'url(#al)', 12) + r(300, 184, 302, 132, 'url(#bk)', 10);
      for (let k = 1; k <= 4; k++) s += g('C' + k, r(316 + (k - 1) * 72, 200, 54, 70, '#1a1e22', 8) + `<circle cx="${343 + (k - 1) * 72}" cy="226" r="14" fill="#59626b"/>`, 343 + (k - 1) * 72, 262, 'middle', L('Spule ', 'Кат. ') + k);
      s += g('head', r(300, 284, 302, 26, '#6d757d', 4), 451, 302, 'middle');
      for (let k = 1; k <= 4; k++) s += g('INJ' + k, r(330 + (k - 1) * 72, 118, 26, 48, '#2c7a55', 5) + r(336 + (k - 1) * 72, 108, 14, 14, '#111', 2), 343 + (k - 1) * 72, 148, 'middle', L('EV', 'Ф') + k);
      s += g('intakeGasket', `<path d="M310 96Q450 58 600 96V118H310z" fill="url(#bk)"/>`, 455, 96, 'middle');
      s += g('MAP', r(604, 78, 40, 26, '#11161a', 4), 650, 95, 'start', 'MAP');
      s += r(690, 246, 150, 120, 'url(#bk)', 12) + `<text x="765" y="326" text-anchor="middle" class="d">${L('Luftfilter', 'Возд. фильтр')}</text>` + g('MAF', r(708, 376, 60, 34, '#11161a', 6) + r(724, 366, 28, 14, '#8f979e', 2), 776, 398, 'start', 'LMM');
      s += hose('M738 410Q738 470 640 462') + g('boostHose', hose('M560 470Q470 500 420 476Q380 450 330 470Q240 500 214 440Q180 330 250 210Q270 150 312 108', '#33393f', 24), 210, 330, 'end', L('Ladeluftschlauch', 'Патрубок наддува'));
      s += g('wastegate', `<circle cx="600" cy="450" r="40" fill="url(#rust)"/><circle cx="600" cy="450" r="17" fill="#3a2a20"/><circle cx="548" cy="428" r="15" fill="url(#al)"/><path d="M562 434l22 10" stroke="#ddd" stroke-width="4"/>`, 600, 505, 'middle', L('Turbolader', 'Турбина'));
      s += g('O2A', r(640, 420, 14, 34, '#c9b48f', 3) + `<path d="M647 420q10 -20 30 -18" stroke="#111" stroke-width="4" fill="none"/>`, 684, 432, 'start', L('Sonde', 'Зонд'));
      s += g('battery', r(690, 70, 130, 96, 'url(#bk)', 6) + r(704, 62, 20, 14, '#c43a2b', 3) + r(786, 62, 20, 14, '#38424b', 3), 755, 124, 'middle', L('Batterie', 'АКБ'));
      s += `<g class="part" data-page="fuses" tabindex="0" role="button">${r(110, 66, 120, 74, '#11161a', 6)}${r(118, 74, 104, 46, '#39424a', 3)}<text x="170" y="134" text-anchor="middle">${L('Sicherungen', 'Предохр.')}</text></g>`;
      s += g('thermostat', `<circle cx="292" cy="352" r="24" fill="url(#al)"/>`, 262, 372, 'end', L('Thermostat', 'Термостат')) + g('CTS', r(322, 330, 18, 36, '#2f6fae', 4), 346, 354, 'start', L('Temp.-Sensor', 'Датчик ОЖ'));
      s += g('generator', `<circle cx="330" cy="436" r="34" fill="url(#al)"/><circle cx="330" cy="436" r="14" fill="#444c54"/>`, 330, 442, 'middle', 'G') + g('genCable', `<path d="M352 420Q420 400 470 420" stroke="#c43a2b" stroke-width="7" fill="none"/>`, 412, 400, 'middle', 'B+');
      s += g('starter', r(462, 336, 104, 36, 'url(#al)', 14) + r(476, 322, 60, 16, '#8f979e', 6), 514, 359, 'middle', L('Starter', 'Стартер'));
      s += g('CKP', r(580, 344, 40, 20, '#11161a', 4) + `<circle cx="578" cy="354" r="7" fill="#8f979e"/>`, 626, 352, 'start', 'KW-Sensor') + g('CMP', r(606, 210, 34, 20, '#11161a', 4), 646, 225, 'start', 'NW-Sensor');
      s += g('engStrap', `<path d="M286 230Q200 260 172 300" stroke="#c98b4c" stroke-width="9" fill="none" stroke-dasharray="3 2"/><circle cx="172" cy="300" r="8" fill="#8f979e"/>`, 166, 282, 'end', L('Masseband', 'Масса'));
      s += g('pistons', r(400, 380, 160, 24, '#5b646c', 4), 480, 397, 'middle', L('Kurbeltrieb', 'Поршни'));
      s += g('LPR', `<path d="M52 440q-6 50 40 70l60 14q-10 -60 -50 -84z" fill="#e7eef4" stroke="#8f979e" stroke-width="3"/>`, 100, 486, 'middle', 'H7 R') + g('LPL', `<path d="M848 440q6 50 -40 70l-60 14q10 -60 50 -84z" fill="#e7eef4" stroke="#8f979e" stroke-width="3"/>`, 800, 486, 'middle', 'H7 L');
      s += g('gpLight', `<circle cx="70" cy="402" r="9" fill="#c98b4c"/>`, 84, 398, 'start', L('Massepunkt', 'Масса')) + g('plugLight', r(100, 420, 24, 16, '#11161a', 3), 130, 432, 'start', L('Stecker', 'Разъём')); return s; } },
    i: { n: { de: 'Innenraum', ru: 'Салон' }, h: 460, draw: () => {
      let s = defs + r(0, 0, 900, 460, '#14497f', 0) + `<path d="M0 190Q450 90 900 190V460H0z" fill="#22282e"/><path d="M0 190Q450 90 900 190V214Q450 116 0 214z" fill="#39424a"/>`;
      s += `<path d="M130 190Q250 140 370 176V236H130z" fill="#0f1316"/><circle cx="200" cy="206" r="24" fill="none" stroke="#9fb0bf" stroke-width="3"/><circle cx="300" cy="206" r="24" fill="none" stroke="#9fb0bf" stroke-width="3"/><circle cx="250" cy="300" r="92" fill="none" stroke="#11161a" stroke-width="20"/><path d="M168 300h164M250 300v88" stroke="#11161a" stroke-width="18"/>`;
      s += g('radio', r(420, 176, 170, 96, '#0c1013', 8) + r(432, 186, 146, 62, '#1c4f86', 3), 505, 224, 'middle', L('Infotainment', 'Мультимедиа'));
      s += g('glovebox', r(640, 230, 220, 96, '#2e353c', 10) + r(730, 246, 40, 8, '#8f979e', 4), 750, 294, 'middle', L('Handschuhfach', 'Перчаточный ящик'));
      s += g('doorEcu', `<path d="M0 230L74 250V430H0z" fill="#3a434b"/>` + r(16, 290, 44, 22, '#11161a', 4), 10, 340, 'start', L('Türsteuergerät', 'Блок двери'));
      s += g('relay', r(430, 320, 44, 44, '#5a3b8c', 4), 452, 384, 'middle', 'K17') + g('can', `<path d="M500 330q40 -16 80 4t80 -4" stroke="#e08a2c" stroke-width="5" fill="none"/><path d="M500 340q40 -16 80 4t80 -4" stroke="#9a5b2a" stroke-width="5" fill="none"/>`, 580, 368, 'middle', L('CAN-Leitungen', 'Провода CAN'));
      s += `<g class="part" data-page="can" tabindex="0" role="button"><path d="M96 384h110l-8 34H104z" fill="#11161a" stroke="#8f979e" stroke-width="2"/><text x="151" y="440" text-anchor="middle">${L('Diagnosebuchse', 'Разъём OBD')}</text></g>`; return s; } },
    u: { n: { de: 'Unterboden und Räder', ru: 'Днище и колёса' }, h: 460, draw: () => {
      const wheel = (x, y) => r(x - 48, y - 20, 96, 40, '#15191d', 9) + Array.from({ length: 11 }, (_, i) => `<path d="M${x - 40 + i * 8} ${y - 18}v36" stroke="#2c3339" stroke-width="2"/>`).join('');
      let s = defs + r(0, 0, 900, 460, '#14497f', 0) + `<path d="M70 110Q90 90 150 90H760Q840 96 846 230Q840 364 760 370H150Q90 370 70 350z" fill="#39424a"/><path d="M280 120H640V340H280z" fill="#2b3238"/>`;
      s += [[200, 84], [200, 376], [700, 84], [700, 376]].map(([x, y]) => wheel(x, y)).join('') + `<path d="M200 104v252M700 104v252" stroke="#6d757d" stroke-width="12"/>`;
      s += r(110, 150, 140, 160, 'url(#al)', 10) + `<text x="180" y="236" text-anchor="middle" class="k">${L('Motor', 'Двигатель')}</text>`;
      s += g('cat', `<path d="M250 236h50" stroke="#a98b74" stroke-width="16"/>` + r(296, 214, 96, 44, 'url(#rust)', 20), 344, 206, 'middle') + g('O2B', r(400, 206, 12, 30, '#c9b48f', 3), 418, 206, 'start', L('Sonde nach Kat', 'Зонд после кат.'));
      s += g('exhaust', `<path d="M392 236H600Q640 236 660 270L720 300H790" stroke="#a98b74" stroke-width="14" fill="none"/>` + r(740, 280, 84, 44, 'url(#al)', 18), 520, 262, 'middle');
      s += r(500, 120, 150, 78, '#1b2025', 12) + g('FP', `<circle cx="550" cy="158" r="22" fill="#5a636b"/>`, 552, 190, 'middle', L('Pumpe', 'Насос')) + g('filter', r(604, 144, 58, 26, 'url(#al)', 10), 632, 186, 'middle', L('Filter', 'Фильтр'));
      s += g('padsFront', `<circle cx="200" cy="122" r="17" fill="url(#al)"/><circle cx="200" cy="338" r="17" fill="url(#al)"/>` + r(212, 112, 18, 22, '#c43a2b', 3) + r(212, 328, 18, 22, '#c43a2b', 3), 200, 330, 'middle', ' ');
      s += `<text x="238" y="132" class="k">${L('Bremse VA', 'Тормоза ПО')}</text>`;
      s += g('caliper', `<circle cx="700" cy="122" r="15" fill="url(#al)"/>` + r(710, 112, 18, 22, '#c43a2b', 3), 734, 130, 'start', L('Sattel HR', 'Суппорт ЗП'));
      s += g('bearing', `<circle cx="700" cy="338" r="17" fill="#59626b"/>`, 684, 330, 'end', L('Radlager HL', 'Подшипник ЗЛ')) + g('WHL', r(712, 332, 34, 12, '#11161a', 3), 752, 344, 'start', L('Drehzahlsensor HL', 'Датчик ABS ЗЛ'));
      s += g('fluid', r(84, 174, 22, 40, '#f0e2a8', 4), 96, 232, 'middle', L('Bremsfl.', 'Торм. ж.'));
      s += `<text x="200" y="60" text-anchor="middle" class="d">VR</text><text x="700" y="60" text-anchor="middle" class="d">HR</text><text x="200" y="414" text-anchor="middle" class="d">VL</text><text x="700" y="414" text-anchor="middle" class="d">HL</text>`; return s; } },
  };
  K.drawScene = (z) => `<svg class="scene" viewBox="0 0 900 ${K.SCENES[z].h}" role="group" aria-label="${T(K.SCENES[z].n)}">${K.SCENES[z].draw()}</svg>`;

  /* Titelbild */
  K.heroCar = () => `<svg class="hero" viewBox="0 0 620 380" role="img" aria-label="${L('Fahrzeug auf einer Zweisäulen-Hebebühne', 'Автомобиль на двухстоечном подъёмнике')}">${defs}
  <path d="M0 336H620V380H0z" fill="#083a75"/><path d="M58 20h34v320H58zM528 20h34v320h-34z" fill="#ff6b00"/><path d="M80 20h12v320H80zM550 20h12v320h-12z" fill="#c94f00"/><path d="M40 332h70v12H40zM510 332h70v12h-70z" fill="#062c5a"/>
  <path d="M75 226H210v12H75zM545 226H430v12h115z" fill="#3a4149"/><path d="M196 208h16v24h-16zM424 208h16v24h-16z" fill="#22272c"/>
  <ellipse cx="312" cy="342" rx="210" ry="9" fill="#062c5a"/>
  <path d="M112 196Q104 160 140 146L214 134Q262 84 330 82H392Q440 84 480 134L512 146Q528 158 524 196Q520 206 508 206H128Q116 206 112 196z" fill="url(#body)"/><path d="M112 184H525L524 196Q520 206 508 206H128Q116 206 112 196z" fill="#9fb0bf"/>
  <path d="M232 136Q272 96 328 94H336V136zM348 94H388Q424 96 456 136H348z" fill="#12314f"/><path d="M250 136Q284 104 322 98L300 136z" fill="#3b6c9b"/>
  <path d="M342 88V200M230 140Q222 170 236 200M458 140Q470 166 452 200" stroke="#8496a6" stroke-width="2" fill="none"/><path d="M352 152h20M246 152h20" stroke="#6b7a88" stroke-width="4" stroke-linecap="round"/>
  <path d="M114 160l26 -8 4 14 -30 6z" fill="#fff6c9"/><path d="M512 150l12 10 -2 12 -14 -8z" fill="#d3301d"/>
  ${[182, 452].map((x) => `<path d="M${x - 44} 206a44 44 0 0 1 88 0z" fill="#1a1f24"/><circle cx="${x}" cy="222" r="37" fill="#14181c"/><circle cx="${x}" cy="222" r="24" fill="url(#al)"/>${[0, 72, 144, 216, 288].map((a) => `<path d="M${x} 222V202" stroke="#59626b" stroke-width="6" transform="rotate(${a} ${x} 222)"/>`).join('')}<circle cx="${x}" cy="222" r="5" fill="#2b3138"/>`).join('')}
  <g transform="translate(250 262)"><path d="M0 0h96v66H0z" fill="#c43a2b"/><path d="M0 0h96v8H0z" fill="#e2563f"/>${[14, 30, 46].map((y) => `<path d="M8 ${y}h80v11H8z" fill="#a02c20"/><path d="M36 ${y + 4}h24v3H36z" fill="#f0c9c1"/>`).join('')}<circle cx="16" cy="72" r="7" fill="#14181c"/><circle cx="80" cy="72" r="7" fill="#14181c"/><path d="M22 -34h52v34H22z" fill="#1c2126"/><path d="M27 -29h42v22H27z" fill="#0e3a2a"/><path d="M29 -18l6 -7 6 12 6 -12 6 12 6 -12 8 7" stroke="#7dffb8" stroke-width="2" fill="none"/></g></svg>`;
})(globalThis);
