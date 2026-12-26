/* Fahrzeugansichten: gerenderte Bilder mit Trefferflächen (img/, hotspots.js) */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), { T, L } = K, t = (de, ru) => ({ de, ru });
  const cyl = (k) => t('Zyl. ' + k, 'Цил. ' + k);
  /* kurze Bildbeschriftung */
  const S = {
    battery: t('Batterie', 'АКБ'), engStrap: t('Masseband', 'Массовый шлейф'), starter: t('Starter', 'Стартер'), generator: (v) => v.mhev ? t('48-V-RSG', 'РСГ 48 В') : t('Generator', 'Генератор'), genCable: t('B+-Leitung', 'Провод B+'), CKP: t('KW-Sensor', 'Датчик КВ'), CMP: t('NW-Sensor', 'Датчик РВ'), CTS: t('Temperatursensor', 'Датчик ОЖ'), MAF: t('Luftmassenmesser', 'ДМРВ'), MAP: t('Drucksensor', 'Датчик давления'), O2A: t('Lambdasonde', 'Лямбда-зонд'), O2B: t('Sonde nach Kat', 'Зонд после кат.'),
    intakeGasket: (v) => ({ golf3: t('Zwischenflansch', 'Проставка'), e46: t('Ansaugtrakt / KGE', 'Впуск / КВКГ') }[v.basis || v.id] || t('Ansaugkrümmer', 'Впускной коллектор')), boostHose: t('Ladeluftschlauch', 'Патрубок наддува'), wastegate: t('Turbolader', 'Турбина'), thermostat: t('Thermostat', 'Термостат'), head: t('Zylinderkopf', 'ГБЦ'), pistons: t('Motorblock', 'Блок / поршни'), gpLight: t('Massepunkt', 'Точка массы'), plugLight: t('Scheinwerferstecker', 'Разъём фары'), LPR: (v) => t(K.lampe(v) + ' rechts', K.lampe(v) + ' правая'), LPL: (v) => t(K.lampe(v) + ' links', K.lampe(v) + ' левая'),
    carb: t('Vergaser', 'Карбюратор'), dist: t('Zündverteiler', 'Трамблёр'), DIST: t('Hallgeberstecker', 'Разъём Холла'), COIL: t('Zündspule', 'Катушка'), wires: t('Zündkabel', 'Провода ВН'), ovpRelay: t('Relais K1', 'Реле K1'), HPP: t('Hochdruckpumpe', 'ТНВД'), intake: t('Einlasskanäle', 'Впускные каналы'), GL: t('Glühkerzen', 'Свечи накала'), EGR: t('AGR-Ventil', 'Клапан EGR'), fluid: t('Bremsflüssigkeit', 'Торм. жидкость'),
    cat: t('Katalysator', 'Катализатор'), exhaust: t('Abgasanlage', 'Выпуск'), filter: t('Kraftstofffilter', 'Топл. фильтр'), FP: t('Kraftstoffpumpe', 'Топл. насос'), DPF: t('Partikelfilter', 'Сажевый фильтр'), HX: t('Allradkupplung', 'Муфта 4x4'), hardy: t('Gelenkwelle', 'Кардан'), cv: t('Antriebswelle', 'Приводной вал'), WHL: t('Drehzahlsensor HL', 'Датчик ABS ЗЛ'), bearing: t('Radlager HL', 'Подшипник ЗЛ'), caliper: t('Bremse HR', 'Тормоз ЗП'), padsFront: t('Bremsen VA', 'Тормоза ПО'),
    radio: t('Radio', 'Магнитола'), glovebox: t('Handschuhfach', 'Перчаточный ящик'), doorEcu: t('Türsteuergerät', 'Блок двери'), relay: t('Relais K17', 'Реле K17'), can: t('CAN-Leitungen', 'Провода CAN'), 'page:fuses': t('Sicherungen', 'Предохранители'), 'page:can': t('Diagnosebuchse', 'Разъём OBD'),
  };
  for (let k = 1; k <= 6; k++) { S['C' + k] = t('Spule ' + k, 'Катушка ' + k); S['INJ' + k] = (v) => v.inj === 'mono' ? t('Einspritzventil', 'Форсунка') : t('Ventil ' + k, 'Форсунка ' + k); }
  void cyl;
  K.SCENES = { m: { n: t('Motorraum', 'Моторный отсек') }, i: { n: t('Innenraum', 'Салон') }, u: { n: t('Unterboden und Räder', 'Днище и колёса') } };
  const file = (z, v) => (z === 'i' ? 'i_' + +v.era : `${z}_${v.bild?.[z] || v.id}`);
  const okPart = (id, v) => { if (id.startsWith('page:')) { const p = K.PAGES[id.slice(5)]; return !p.ok || p.ok(v); } const c = K.COMPONENTS[id]; return c && (!c.ok || c.ok(v)); };

  /** Beschriftungen ohne Überdeckung setzen */
  function labels(items, w, h, sc = 1) {
    if (K.quer?.matches) sc *= 1.2;
    const fs = 30 * sc, done = [], hit = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
    return items.sort((a, b) => a.y - b.y).map((q) => {
      const lw = q.n.length * fs * 0.54 + 22 * sc, lh = fs + 12 * sc; let best = null;
      for (const rad of [0, 34, 60, 90, 125, 165, 210]) { for (let k = 0; k < (rad ? 12 : 1); k++) { const a = -Math.PI / 2 + k * Math.PI / 6, cx = q.x + Math.cos(a) * rad * 1.5 * sc, cy = q.y + Math.sin(a) * rad * sc, b = [Math.min(w - lw - 6, Math.max(6, cx - lw / 2)), Math.min(h - lh - 6, Math.max(6, cy - lh / 2)), lw, lh]; if (rad === 0 && q.r < 26) continue; if (!done.some((o) => hit(b, o))) { best = b; break; } } if (best) break; }
      if (!best) return ''; done.push(best); const mx = best[0] + lw / 2, my = best[1] + lh / 2, far = Math.hypot(mx - q.x, my - q.y) > 26 * sc;
      return `<g class="lb">${far ? `<path d="M${q.x} ${q.y}L${mx.toFixed(0)} ${my.toFixed(0)}"/><circle cx="${q.x}" cy="${q.y}" r="${6 * sc}"/>` : ''}<rect x="${best[0].toFixed(0)}" y="${best[1].toFixed(0)}" width="${lw.toFixed(0)}" height="${lh}" rx="6"/><text x="${mx.toFixed(0)}" y="${(my + fs * 0.35).toFixed(0)}" style="font-size:${fs}px">${q.n}</text></g>`;
    }).join('');
  }
  /** Foto zum Fahrzeug, falls vorhanden: { f, w, h, by, lic, url, cap, s: [[Bauteil, x, y, Radius]] } */
  const carPhoto = (id, cls) => { const p = K.PHOTO['x_' + id]; return `<span class="cph ${cls}"><img src="img/${p.f}" alt="${id === 'ev' ? 'VW e-Golf' : K.VEHICLES[id].n}" width="${p.w}" height="${p.h}" ${cls ? '' : 'loading="lazy"'}>${cls === 'big' || cls === 'dlg' ? `<small>${p.cap ? T(p.cap) + '. ' : ''}${K.credit(p)}</small>` : ''}</span>`; };
  K.photoFor = (z, v = K.V) => K.PHOTO && K.PHOTO[`${z}_${v.id}`];
  const name = (id) => T(S[id] || K.COMPONENTS[id].n), attr = (id) => (id.startsWith('page:') ? `data-page="${id.slice(5)}"` : `data-comp="${id}"`);
  K.credit = (p) => `<a href="${p.url}" target="_blank" rel="noopener">${L('Foto', 'Фото')}: ${p.by}, ${p.lic}</a>`;
  K.fig = (k) => { const p = K.PHOTO && K.PHOTO[k]; return p ? `<figure class="fig"><img src="img/${p.f}" alt="${p.t}" width="${p.w}" height="${p.h}" loading="lazy"><figcaption>${p.cap ? T(p.cap) + '. ' : ''}${K.credit(p)}</figcaption></figure>` : ''; };
  K.drawPhoto = (z) => {
    const v = K.V, p = K.photoFor(z), sp = p.s.filter(([id]) => okPart(id, v)), seen = new Set(sp.map((q) => q[0]));
    const parts = sp.map(([id, x, y, r]) => `<g class="part ph" ${attr(id)} tabindex="0" role="button" aria-label="${name(id)}"><title>${name(id)}</title><circle cx="${x}" cy="${y}" r="${r}"/></g>`).join('');
    const items = [...new Map(sp.map((q) => [q[0], q])).values()].map(([id, x, y]) => ({ n: name(id), x, y, r: 8 })), sc = p.w / 1250;
    const rest = [...Object.keys(K.COMPONENTS).filter((id) => K.COMPONENTS[id].z === z), ...(z === 'i' ? ['page:fuses', 'page:can'] : [])].filter((id) => okPart(id, v) && !seen.has(id));
    return { svg: `<svg class="scene photo" viewBox="0 0 ${p.w} ${p.h}" role="group" aria-label="${T(K.SCENES[z].n)}, ${v.n}"><image href="img/${p.f}" width="${p.w}" height="${p.h}"/>${parts}<g class="lbs">${labels(items, p.w, p.h, sc)}</g></svg>`,
      chips: rest.map((id) => `<button type="button" ${attr(id)}>${name(id)}</button>`).join(''), cap: `${p.cap ? T(p.cap) + '. ' : ''}${K.credit(p)}` };
  };
  /** KI-Bild anstelle des Renderbildes, sobald es eingebunden ist. Gleicher Ausschnitt, daher gelten dieselben Trefferflächen. */
  K.genOf = (f) => (K.GEN && K.GEN[f] ? 'g_' + f : f);
  K.genNote = () => L('Bild mit KI erzeugt (Gemini)', 'Изображение создано ИИ (Gemini)');
  K.isGen = (z) => !!(K.GEN && K.GEN[file(z, K.V)]);
  K.findImg = (id) => (K.GEN && K.GEN['d_' + id] ? `<figure class="fig"><img src="img/g_d_${id}.webp" alt="" width="${K.GEN['d_' + id][0]}" height="${K.GEN['d_' + id][1]}"><figcaption>${K.genNote()}</figcaption></figure>` : '');
  K.drawScene = (z) => {
    const v = K.V, f = file(z, v), H = K.HOT[f]; if (!H) return '<p class="note">–</p>'; const P = Object.entries(H.p).filter(([id]) => okPart(id, v) && (S[id] || K.COMPONENTS[id]));
    const area = (r) => r[3]; P.sort((a, b) => area(b[1]) - area(a[1]));
    const parts = P.map(([id, [d, x, y, r]]) => { const pg = id.startsWith('page:'), n = pg ? T(S[id]) : T(K.COMPONENTS[id].n); return `<g class="part" ${pg ? `data-page="${id.slice(5)}"` : `data-comp="${id}"`} tabindex="0" role="button" aria-label="${n}"><title>${n}</title><path d="${d}"/></g>`; }).join('');
    // vergrößerte Tippflächen kleiner Teile liegen unter allen Bauteilflächen
    const big = P.filter(([, h]) => h[3] < 26).map(([id, [, x, y]]) => `<g class="part" ${id.startsWith('page:') ? `data-page="${id.slice(5)}"` : `data-comp="${id}"`}><circle cx="${x}" cy="${y}" r="34" class="sm"/></g>`).join('');
    return `<svg class="scene" viewBox="0 0 ${H.w} ${H.h}" role="group" aria-label="${T(K.SCENES[z].n)}, ${v.n}"><image href="img/${K.genOf(f)}.webp" width="${H.w}" height="${H.h}"/>${big}${parts}<g class="lbs">${labels(P.map(([id, [, x, y, r]]) => ({ n: T(S[id] || K.COMPONENTS[id].n), x, y, r })), H.w, H.h)}</g></svg>`;
  };
  K.carImg = (id, cls = '') => K.PHOTO && K.PHOTO['x_' + id] ? carPhoto(id, cls) : `<img class="car ${cls}" src="img/${K.genOf('x_' + id)}.webp" alt="${id === 'ev' ? 'K-E400' : K.VEHICLES[id].n}" width="1500" height="760" ${cls ? '' : 'loading="lazy"'}>`;
})(globalThis);
