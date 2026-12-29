/* Messstelle in Nahaufnahme: Jeder Messpunkt liegt auf dem tatsächlichen Kontakt des Bauteils.
   Knoten des Stromlaufplans ↔ Bild (K.SITE, erzeugt aus den Renderszenen) ↔ Prüfmittel (K.GEAR). */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), { L, T } = K, W = 1200, H = 801, t = (de, ru) => ({ de, ru });
  const GEN = t('3D-Modell. Kontaktbelegung wie im Stromlaufplan dieses Simulators; am Fahrzeug gilt der Schaltplan des Herstellers.', 'Модель в 3D. Контакты такие, как на схеме тренажёра. У настоящей машины смотрите заводскую схему.');

  /* ---------- Zuordnung ---------- */
  /** Knoten → [Messstelle, Anker] */
  K.siteOf = (n) => {
    if (/^BAT/.test(n)) return ['bat', n]; if (n === 'ENG' || n === 'CHASSIS') return ['mass', n]; if (n === 'BOX') return ['fuse', n];
    const [c, p] = n.split(':'); if (/^F\d/.test(c)) return ['fuse', n]; if (c === 'ST') return ['start', p]; if (c === 'GEN') return ['gen', p]; if (c === 'ECU' || c === 'CAN') return ['ecu', p]; if (c === 'ABS') return ['abs', p]; if (c === 'KI') return ['kombi', p]; if (c === 'OBD') return ['obd', p];
    return [c, p];
  };
  const nodeOf = (s, a) => s === 'bat' || s === 'mass' || s === 'fuse' ? a : s === 'start' ? 'ST:' + a : s === 'gen' ? 'GEN:' + a : s === 'ecu' ? (a === 'H' || a === 'L' ? 'CAN:' : 'ECU:') + a : s === 'abs' ? 'ABS:' + a : s === 'kombi' ? 'KI:' + a : s === 'obd' ? 'OBD:' + a : s + ':' + a;
  /** Messstelle → Renderszene */
  K.sceneOf = (s, V) => {
    if (s === 'CKP') return V.ckp === 'hall' ? 'hall' : 'ckp'; if (s === 'CMP') return 'hall'; if (/^O2/.test(s)) return 'o2'; if (/^W(VL|VR|HL|HR)$/.test(s)) return 'wss'; if (/^C\d$/.test(s)) return 'cop'; if (/^INJ\d$/.test(s)) return V.hp ? 'injd' : 'inj'; if (/^GL\d$/.test(s)) return 'glow'; if (/^LP/.test(s)) return 'lamp';
    if (s === 'fuse') return (V.basis || V.id) === 'w124' ? 'torp' : 'fuse'; if (s === 'K17' || s === 'K1') return 'relay'; if (s === 'abs') return 'ecu'; if (s === 'glowhole') return 'glow'; return s.toLowerCase();
  };
  /** Bauteil des Simulators → Messstelle (nur wenn dort elektrisch gemessen werden kann) */
  K.compSite = (id, V) => { const s = { battery: 'bat', engStrap: 'mass', starter: 'start', generator: 'gen', genCable: 'gen', relay: 'K17', ovpRelay: 'K1', gpLight: 'LPR', plugLight: 'LPR', dist: 'DIST', DIST: 'DIST', GL: 'GL1', bearing: 'WHL', can: 'ecu' }[id] || id; return s === 'WHL' && V.abs === 'none' || !K.SITE[K.sceneOf(s, V)] || ['caliper', 'fluid'].includes(id) ? null : s; };
  const plugId = (s) => /^GL\d$/.test(s) ? 'GL' : s;
  const PLUGS = /^(CKP|CMP|CTS|MAF|MAP|O2A|O2B|FP|HX|W(VL|VR|HL|HR)|C\d|INJ\d|GL\d|COIL|DIST|LP[LR])$/;
  K.canUnplug = (s) => PLUGS.test(s); K.plugId = plugId;
  K.siteState = (s, c) => s === 'glowhole' ? 2 : s === 'bat' ? (c.batDisc ? 1 : 0) : PLUGS.test(s) ? (c.plugged(plugId(s)) ? 0 : 1) : 0;
  const anchors = (s, c) => { const a = K.SITE[K.sceneOf(s, c.V)]; return a[Math.min(K.siteState(s, c), a.length - 1)]; };
  K.anchor = (s, a, c) => anchors(s, c)[a];

  /* ---------- Bezeichnungen ---------- */
  const B12 = t('Kl. 15/87, 12 V', 'кл. 15/87, 12 В'), GND = t('Masse', 'масса'), SIG = t('Signal', 'сигнал'), U5 = t('5 V vom Steuergerät', '5 В от ЭБУ');
  const PIN = (s, V) => /^C\d$/.test(s) ? { 1: B12, 2: GND, 3: t('Ansteuerung', 'управляет ЭБУ') } : /^INJ/.test(s) ? { 1: V.hp ? t('Ansteuerung +', 'управление, плюс') : B12, 2: t('Steuergerät schaltet', 'замыкает ЭБУ') } : /^LP/.test(s) ? { 1: t('Kl. 56b, 12 V', 'кл. 56b, 12 В'), 2: t('Kl. 31, Masse', 'кл. 31, масса') } : /^O2/.test(s) ? { 1: t('Heizung +', 'нагрев, плюс'), 2: t('Heizung −', 'нагрев, минус'), 3: SIG, 4: t('Signalmasse', 'масса сигнала') } : /^W/.test(s) ? (V.abs === 'passive' ? { 1: SIG, 2: t('Signal −', 'сигнал, минус') } : { 1: B12, 2: SIG }) : ({
    CKP: V.ckp === 'hall' ? { 1: U5, 2: SIG, 3: GND } : { 1: t('Signal +', 'сигнал, плюс'), 2: t('Signal −', 'сигнал, минус') }, CMP: { 1: U5, 2: SIG, 3: GND }, CTS: { 1: t('Signal, 5 V über Vorwiderstand', 'сигнал, 5 В через резистор'), 2: GND }, MAF: { 1: B12, 2: GND, 3: SIG }, MAP: { 1: U5, 2: GND, 3: SIG }, FP: { 1: t('Kl. 87, 12 V', 'кл. 87, 12 В'), 2: GND }, HX: { 1: t('Versorgung 12 V', 'питание 12 В'), 2: GND }, DIST: { 1: t('+ 12 V', '+ 12 В'), 2: SIG, 3: GND }, COIL: { 15: t('Kl. 15, 12 V', 'кл. 15, 12 В'), 1: t('Kl. 1, Schaltgerät', 'кл. 1, к коммутатору') },
  }[s] || {});
  const OBD = { 4: t('Karosseriemasse', 'масса кузова'), 5: t('Signalmasse', 'масса сигнала'), 6: 'CAN-H', 14: 'CAN-L', 16: t('Kl. 30, 12 V', 'кл. 30, 12 В') };
  const ECUN = { ckp1: 'CKP +', ckp2: 'CKP −', cmp: 'CMP', cts: 'CTS', maf: 'MAF', map: 'MAP', gnd: t('Masse', 'масса'), H: 'CAN-H', L: 'CAN-L' };
  const lab = (s, a, V) => {
    const p = a.replace(/[hc]$/, ''); if (s === 'fuse') return a === 'BOX' ? 'Kl. 30' : ''; if (s === 'bat') return a === 'BAT+' ? L('Pol +', 'Полюс +') : L('Pol −', 'Полюс −'); if (s === 'mass') return a === 'ENG' ? L('Motorblock', 'Блок двигателя') : L('Karosserie', 'Кузов'); if (s === 'start') return 'Kl. ' + a; if (s === 'gen') return 'B+'; if (s === 'obd') return a; if (s === 'ecu') return T(ECUN[a] || a); if (s === 'abs') return a; if (s === 'kombi') return 'CAN-' + a; if (s === 'K17' || s === 'K1') return 'Kl. 87'; if (a === 'gp') return L('Massepunkt', 'Точка массы'); if (/^GL/.test(s)) return a === '1c' ? L('Glühkerze', 'Свеча') : L('Kerzenstecker', 'Наконечник'); return p;
  };
  K.siteName = (s, V) => {
    const C = K.COMPONENTS, n = (id) => { const x = C[id]?.n; return T(typeof x === 'function' ? x(V) : x); };
    const m = { bat: L('Starterbatterie', 'Аккумулятор'), mass: L('Motormasseband', 'Массовый шлейф мотора'), start: L('Starter, Magnetschalter', 'Стартер, реле сверху'), gen: L('Generator, Rückseite', 'Генератор сзади'), fuse: L('Sicherungsträger', 'Блок предохранителей'), ecu: L('Prüfbox am Motorsteuergerät', 'Переходник у ЭБУ мотора'), abs: L('Prüfbox am ABS-Steuergerät', 'Переходник у блока ABS'), kombi: L('Kombiinstrument, Stecker', 'Разъём щитка приборов'), obd: L('Diagnosebuchse', 'Диагностический разъём'), K17: L('Kraftstoffpumpenrelais K17', 'Реле насоса K17'), K1: L('Überspannungsschutzrelais K1', 'Реле защиты K1'), fuel: L('Kraftstoffleitung, Prüfanschluss', 'Топливная трубка с контрольным штуцером'), plug: L('Kerzenschacht, Kerze ausgebaut', 'Колодец, свеча выкручена'), glowhole: L('Glühkerzenbohrung, Kerze ausgebaut', 'Отверстие, свеча накала выкручена'), tail: L('Endrohr', 'Выхлопная труба'), disc: L('Bremsscheibe, Rad abgebaut', 'Диск, колесо снято'), DIST: L('Zündverteiler', 'Трамблёр'), fluid: L('Ausgleichsbehälter Bremsflüssigkeit', 'Бачок тормозной жидкости'), intake: L('Ansaugschlauch und Drosselklappe', 'Впускной патрубок с дросселем') }[s]; if (m) return m;
    if (/^W/.test(s)) return L('Raddrehzahlsensor ', 'Датчик колеса ') + (K.lang === 'ru' ? { VL: 'перед. лев.', VR: 'перед. прав.', HL: 'задн. лев.', HR: 'задн. прав.' }[s.slice(1)] : s.slice(1)); if (/^GL/.test(s)) return L('Glühkerze Zylinder ', 'Свеча накала, цилиндр ') + s.slice(2); return C[s] ? n(s) : s;
  };

  /* ---------- Prüfmittel im Bild ---------- */
  const uid = () => 'q' + Math.random().toString(36).slice(2, 8);
  /** Gerät mit Ankerspitze auf x,y; a = Drehung, len = Länge im Bild, Leitung läuft aus dem Bild */
  K.gearAt = (name, x, y, a, len, cab, tip = 'tip') => {
    const g = K.GEAR[name]; if (!g) return ''; const h = len, w = len * g.w / g.h, tx = g[tip][0] * w, ty = g[tip][1] * h, r = a * Math.PI / 180, cx = g.cab[0] * w - tx, cy = g.cab[1] * h - ty, X = x + cx * Math.cos(r) - cy * Math.sin(r), Y = y + cx * Math.sin(r) + cy * Math.cos(r), dx = Math.sin(r), dy = -Math.cos(r); let c = '';
    if (cab) { const ex = X + dx * 260 + (dx > 0 ? 90 : -90), ey = Y + dy * 200 + (Y + dy * 200 < 0 ? -40 : 60), d = `M${X.toFixed(0)} ${Y.toFixed(0)}C${(X + dx * 120).toFixed(0)} ${(Y + dy * 120).toFixed(0)} ${(ex - dx * 40).toFixed(0)} ${(ey - dy * 60).toFixed(0)} ${ex.toFixed(0)} ${ey.toFixed(0)}`; c = `<path d="${d}" stroke="#0008" stroke-width="19" fill="none"/><path d="${d}" stroke="${cab}" stroke-width="14" fill="none"/><path d="${d}" stroke="#ffffff38" stroke-width="4" fill="none" transform="translate(-3 -2)"/>`; }
    return `<g pointer-events="none">${c}<g transform="translate(${x} ${y}) rotate(${a})"><image href="img/s/g_${name}.webp" x="${(-tx).toFixed(1)}" y="${(-ty).toFixed(1)}" width="${w.toFixed(1)}" height="${h}" class="gear"/></g></g>`;
  };
  const LEAD = { dr: ['probe_r', '#b8140d'], db: ['probe_k', '#1b1c1f'], c1: ['probe_y', '#c79a0c'], c1n: ['probe_k', '#1b1c1f'], c2: ['probe_b', '#1f63b8'], c2n: ['probe_k', '#1b1c1f'] };
  /** Prüfspitzen: nebeneinanderliegende Spitzen spreizen sich, am oberen Rand kommt die Hand von unten */
  K.probesAt = (list) => {
    const s = list.slice().sort((a, b) => a.x - b.x), n = s.length;
    return s.map((p, i) => { const up = p.y > 330, sp = n === 1 ? (p.x < 600 ? 1 : -1) * 24 : -34 + 68 * i / (n - 1); return K.gearAt(LEAD[p.l][0], p.x, p.y, up ? sp : 180 - sp, 400, LEAD[p.l][1]); }).join('');
  };

  /* ---------- Nahaufnahme ---------- */
  const fusePatch = (scene, st, f, A) => { const p = A[f], id = uid(); return `<clipPath id="${id}"><path d="M${p[0] - 50} ${p[1] - 82}h100v164h-100z"/></clipPath><image href="img/s/${scene}_${st}.webp" width="${W}" height="${H}" clip-path="url(#${id})"/>`; };
  const pic = (s, c) => {
    const sc = K.sceneOf(s, c.V), st = Math.min(K.siteState(s, c), K.SITE[sc].length - 1), A = K.SITE[sc][st]; let h = `<image href="img/s/${sc}_${st}.webp" width="${W}" height="${H}"/>`;
    if (s === 'fuse') for (const f of Object.keys(A).filter((k) => /^F\d+$/.test(k))) { if (!c.hasFuse(f) || c.fuseOut.has(f)) h += fusePatch(sc, 1, f, A); else if (c.fuseBlown.has(f)) h += fusePatch(sc, 2, f, A); }
    return h;
  };
  K.sitePic = pic;
  /** elektrisch nutzbare Punkte einer Messstelle */
  K.siteNodes = (s, c) => {
    const A = anchors(s, c), pages = K.siteNodes.c && K.siteNodes.v === c.V.id ? K.siteNodes.c : (K.siteNodes.v = c.V.id, K.siteNodes.c = new Set(K.pages(c.V).flatMap((p) => [...K.drawPage(p, c).matchAll(/data-node="([^"]+)"/g)].map((m) => m[1].replace(/c$/, 'h')))));
    return Object.keys(A).filter((a) => s === 'fuse' ? a === 'BOX' || /:/.test(a) && c.hasFuse(a.split(':')[0]) : PLUGS.test(s) ? /^\d+[hc]$/.test(a) || a === 'gp' : pages.has(nodeOf(s, a))).map((a) => [nodeOf(s, a), a, A[a]]);
  };
  /** alle elektrischen Messstellen des Fahrzeugs */
  K.sitesFor = (c) => { const s = new Set(['bat', 'mass']); K.siteNodes('bat', c); for (const n of K.siteNodes.c) s.add(K.siteOf(n)[0]); return [...s].filter((q) => K.SITE[K.sceneOf(q, c.V)]); };
  const tag = (x, y, s, side = 1) => { const z = G.innerWidth < 700 || K.quer?.matches ? 1.5 : 1, w = (s.length * 13 + 20) * z, g = 26 * (z > 1 ? 1.2 : 1); return `<g class="tag" transform="translate(${Math.max(4, Math.min(W - w - 4, side > 0 ? x + g : x - g - w))} ${y - 17 * z})"><rect width="${w}" height="${34 * z}" rx="5"/><text x="${w / 2}" y="${24.5 * z}" style="font-size:${24 * z}px" text-anchor="middle">${s}</text></g>`; };
  /** Bild mit Messpunkten. hook = Anschlussaufgabe eines nicht elektrischen Prüfmittels, aim = hervorgehobener Anker */
  K.drawSite = (s, c, { hook, aim, plan } = {}) => {
    const V = c.V, A = anchors(s, c); let h = pic(s, c);
    if (s === 'fuse') for (const f of Object.keys(A).filter((k) => /^F\d+$/.test(k) && c.hasFuse(k))) { const up = A[f][1] < 330; h += `<g class="cmp tagb" data-fuse="${f}" tabindex="0" role="button" aria-label="${f}"><rect x="${A[f][0] - 34}" y="${up ? A[f][1] - 108 : A[f][1] + 72}" width="68" height="36" rx="5"/><text x="${A[f][0]}" y="${up ? A[f][1] - 82 : A[f][1] + 98}" text-anchor="middle">${f}</text></g>`; }
    if (hook && hook.site === s) {
      for (const [a, n, , ,] of hook.spots) { const p = A[a]; if (p) h += (Object.values(hook.get()).includes(a) ? '' : tag(p[0], p[1], T(n), /^kv\d$/.test(a) ? (p[0] < 600 ? -1 : 1) : p[0] < 760 ? 1 : -1)) + `<g class="tp" data-spot="${a}" data-node="${a}" transform="translate(${p[0]} ${p[1]})" tabindex="0" role="button" aria-label="${T(n)}">${aim === a ? '<circle r="34" class="aim"/>' : ''}<circle r="46" class="hit"/><circle r="13" class="pt"/></g>`; }
    } else if (plan !== false) {
      const N = K.siteNodes(s, c);
      N.forEach(([n, a, p]) => { const l = lab(s, a, V); if (l) h += PLUGS.test(s) && a !== 'gp' ? `<text class="pno" x="${p[0]}" y="${p[1] + (a.endsWith('c') ? 62 : K.siteState(s, c) ? 74 : 96)}" text-anchor="middle">${l}</text>` : tag(p[0], p[1], l, s === 'obd' || s === 'ecu' || s === 'abs' ? 1 : p[0] < 800 ? 1 : -1); });
      h += N.map(([n, a, p]) => `<g class="tp" data-node="${n}" transform="translate(${p[0]} ${p[1]})" tabindex="0" role="button" aria-label="${L('Messpunkt', 'Точка')} ${K.nodeName(n)}">${aim === a ? '<circle r="30" class="aim"/>' : ''}<circle r="${s === 'fuse' ? 24 : 40}" class="hit"/><circle r="${s === 'fuse' ? 8 : 11}" class="pt"/></g>`).join('');
    }
    const extra = hook && hook.site === s ? '' : PLUGS.test(s) ? Object.entries(PIN(s, V)).map(([k, n]) => `<b>${k}</b> ${T(n)}`).join(' · ') : s === 'obd' ? Object.entries(OBD).map(([k, n]) => `<b>${k}</b> ${T(n)}`).join(' · ') : '';
    return { svg: `<svg viewBox="0 0 ${W} ${H}" class="scene site" role="group" aria-label="${K.siteName(s, V)}">${h}<g class="probes"></g></svg>`, legend: extra, note: T(GEN) };
  };
  /** kleines Bild: wo die andere Messleitung sitzt */
  K.peek = (lead, node, c) => {
    const [s, a] = K.siteOf(node), A = anchors(s, c), p = A[a]; if (!p) return ''; const w = 520, h = 347, x = Math.max(0, Math.min(W - w, p[0] - w / 2)), y = Math.max(0, Math.min(H - h, p[1] - h * 0.62));
    return `<button type="button" class="peek" data-peek="${node}"><svg viewBox="${x} ${y} ${w} ${h}" aria-hidden="true">${pic(s, c)}${K.probesAt([{ l: lead, x: p[0], y: p[1] }])}</svg><span><i class="lead ${lead}"></i>${K.nodeName(node)}</span></button>`;
  };

  /** Bilder des Fahrzeugs im Leerlauf vorladen, damit der Wechsel zur Nahaufnahme ohne Lücke erfolgt */
  K.preloadSites = (V) => { if (typeof Image === 'undefined') return; const s = new Set(['bat', 'mass', 'start', 'gen', 'fuse', 'ecu', 'obd', 'K17', 'CKP', 'CMP', 'CTS', 'MAF', 'MAP', 'O2A', 'FP', 'WHL', 'C1', 'INJ1', 'GL1', 'COIL', 'DIST', 'LPR', 'plug', 'tail', 'disc', 'fuel', 'fluid', 'intake'].map((q) => K.sceneOf(q, V))), L0 = [...Object.keys(K.GEAR).map((g) => 'g_' + g), ...[...s].filter((q) => K.SITE[q]).flatMap((q) => K.SITE[q].map((_, i) => q + '_' + i))]; let i = 0; const go = () => { if (i < L0.length) { const m = new Image(); m.onload = m.onerror = go; m.src = `img/s/${L0[i++]}.webp`; } }; setTimeout(() => { go(); go(); }, 600); };

  /* ---------- Anschlussstellen der übrigen Prüfmittel ---------- */
  const say = (de, ru) => ({ de, ru });
  const AMP = {
    bat: ['bat', 'w1'], genCable: ['gen', 'w1'], gen: ['gen', 'w1'], st30: ['start', 'w1'], FP: ['FP', 'w1'], fp: ['FP', 'w1'], LPL: ['LPL', 'w1'], LPR: ['LPR', 'w1'], HX: ['HX', 'w1'], F18: ['fuse', 'F18'], glow: ['fuse', 'F18'], coil: ['COIL', 'w1'],
  };
  /** Stelle für Stromzange oder kV-Geber */
  K.ampSite = (id, V) => { let m; if ((m = id.match(/^KV(\d)$/))) return V.ign === 'dist' ? ['DIST', 'kv' + Math.min(4, m[1])] : ['C' + m[1], 'kv']; if (/^(C|INJ)\d$/.test(id)) return [id, 'w1']; if (/^F\d+$/.test(id)) return ['fuse', id]; return AMP[id]; };
  const wireN = t('Zange um eine Ader', 'Клещи на одном проводе'), allN = t('Zange um das ganze Kabelbündel', 'Клещи на всей косе');
  const allBad = say('Hin- und Rückstrom heben sich auf: Die Zange zeigt etwa 0 A. Immer nur eine Ader umschließen.', 'Туда и обратно ток одинаковый, вместе выходит ноль. В клещи берут один провод.');
  K.ampHook = (id, V, get, set) => {
    const [site, a] = K.ampSite(id, V), kv = /^KV/.test(id); const spots = kv ? (site === 'DIST' ? [1, 2, 3, 4].map((k) => ['kv' + k, t('Zündkabel ' + k, 'Провод ' + k), 'kv' + k === a, say('Das ist das Kabel eines anderen Zylinders.', 'Это провод другого цилиндра.')]).concat([['kvc', t('Kl. 4', 'Кл. 4'), false, say('Leitung Klemme 4 führt die Zündfunken aller Zylinder.', 'Здесь проходят искры сразу всех цилиндров.')]]) : [['kv', t('Geber auf Zündspule', 'Датчик на катушке'), true]])
      : site === 'fuse' ? [[a, t('Leitungsschleife ' + a, 'Петля вместо ' + a), true]] : [[a, wireN, true]].concat(['bat', 'gen', 'start', 'COIL'].includes(site) ? [] : [['all', allN, 'all', allBad]]);
    return { site, items: [{ id: 'z', gear: kv ? 'kvp' : 'amp', len: 330 }], spots, get, set, text: kv ? L('Kapazitiven Geber auf die Hochspannungsseite aufsetzen. Hochspannung nie mit der Tastspitze messen.', 'Датчик ставят снаружи, на высоковольтный провод. Щупом туда нельзя.') : site === 'fuse' ? L('Sicherung durch Leitungsschleife mit gleicher Sicherung ersetzen und die Schleife umschließen.', 'Вместо предохранителя ставим петлю с таким же предохранителем и берём её в клещи.') : L('Zange öffnen, eine Ader einlegen, Backen ganz schließen. Pfeil zeigt in Stromrichtung (von Plus nach Minus).', 'Раскройте клещи, вложите один провод и закройте до конца. Стрелка от плюса к минусу.') };
  };
  const one = (site, id, gear, len, spots, text) => (app) => { const S = app.S, v = S.car.V, r = (x) => typeof x === 'function' ? x(v, S) : x; return { site: r(site), items: [{ id, gear, len }], spots: r(spots), text: T(r(text)), get: () => S.hk[S.tool] || {}, set: (o) => { S.hk[S.tool] = o; } }; };
  const cyl = (v) => v.fuel === 'diesel' ? 'glowhole' : 'plug';
  const cylSp = (v) => v.fuel === 'diesel' ? [['well', t('Glühkerzenbohrung', 'Отверстие свечи накала'), true]] : [['well', t('Kerzengewinde', 'Отверстие свечи'), true], ['oil', t('Öleinfüllstutzen', 'Маслозаливная горловина'), false, say('Hier herrscht nur Kurbelgehäusedruck. Der Adapter gehört in das Kerzengewinde.', 'Тут только картерные газы. Прибор вкручивают вместо свечи.')]];
  K.HOOKS = {
    bat: (app) => ({ site: 'bat', items: [{ id: 'r', gear: 'croc_r', len: 360, n: t('rote Klemme', 'красный зажим') }, { id: 'k', gear: 'croc_k', len: 360, n: t('schwarze Klemme', 'чёрный зажим') }], spots: [['BAT+', t('Pol +', 'Полюс +'), 'r', say('Verpolt: Die rote Klemme gehört an Plus.', 'Наоборот: красный на плюс.')], ['BAT-', t('Pol −', 'Полюс −'), 'k', say('Verpolt: Die schwarze Klemme gehört an Minus.', 'Наоборот: чёрный на минус.')], ['case', t('Gehäuse', 'Корпус'), false, say('Kunststoff leitet nicht. Beide Backen müssen am Pol selbst Kontakt haben.', 'Пластик ток не проводит. Обе губки должны держать сам полюс.')]], text: L('Rote Klemme an Plus, schwarze an Minus, direkt am Pol. Beide Backenhälften müssen Kontakt haben (Vierleitermessung).', 'Красный на плюс, чёрный на минус, прямо на полюс. Касаться должны обе половинки каждого зажима: через одну идёт ток, через другую меряют.'), get: () => app.S.hk.bat || {}, set: (o) => { app.S.hk.bat = o; } }),
    fuel: one('fuel', 'h', 'hose', 360, [['port', t('Prüfanschluss Vorlauf', 'Штуцер на подаче'), true], ['ret', t('Rücklaufleitung', 'Обратка'), false, say('Der Rücklauf ist nahezu drucklos. Gemessen wird im Vorlauf vor dem Druckregler.', 'В обратке почти не давит. Подключайтесь на подаче, до регулятора.')]], t('Motor aus, Druck abbauen, Lappen unterlegen, Funken vermeiden. Dann das Manometer am Vorlauf anschließen.', 'Заглушить, сбросить давление, подложить тряпку, искр рядом быть не должно. Потом манометр на подачу.')),
    comp: one(cyl, 'h', 'hose', 360, cylSp, (v) => v.fuel === 'diesel' ? t('Alle Glühkerzen ausbauen, Adapter in die Glühkerzenbohrung eindrehen, Einspritzung stilllegen.', 'Выкрутите все свечи накала, вкрутите переходник, топливо отключите.') : t('Alle Zündkerzen ausbauen, Zündung und Einspritzung stilllegen, Schlauchadapter handfest in das Kerzengewinde drehen.', 'Выкрутите все свечи, отключите искру и топливо, переходник вкрутите рукой.')),
    leak: one(cyl, 'h', 'hose', 360, cylSp, t('Kolben auf Zünd-OT, Fahrzeug gegen Wegrollen sichern, Adapter eindrehen, dann Druckluft anschließen.', 'Поршень наверх в конце сжатия, машину закрепить, вкрутить переходник, подать воздух.')),
    gas: one('tail', 'g', 'gas', 640, [['in', t('Endrohr, mindestens 30 cm tief', 'В трубу, хотя бы на 30 см'), true], ['edge', t('Vor dem Endrohr', 'У самого среза'), 'dil', say('Die Sonde zieht Umgebungsluft: O₂ steigt, CO und CO₂ fallen, Lambda ist falsch.', 'Зонд хватает воздух с улицы: O₂ много, CO и CO₂ мало, лямбда врёт.')]], t('Entnahmesonde mindestens 30 cm tief in das Endrohr einführen und festklemmen. Absaugung anstellen.', 'Засуньте зонд в трубу сантиметров на 30 и закрепите. Вытяжку включить.')),
    smoke: one((v, S) => S.sm === 'ex' ? 'tail' : 'intake', 'h', 'hose', 360, (v, S) => S.sm === 'ex' ? [['in', t('Endrohr, mit Konus abdichten', 'Труба, заткнуть конусом'), true]] : [['hose', t('Ansaugschlauch, mit Konus abdichten', 'Впускной патрубок, заткнуть конусом'), true], ['vac', t('Unterdruckanschluss', 'Вакуумный штуцер'), S.sm !== 'bo', say('Hinter der Drosselklappe wird die Ladeluftstrecke nicht erreicht.', 'После дросселя дым в наддув уже не попадёт.')]], t('Übrige Öffnungen verschließen, Prüfdruck höchstens etwa 30 mbar, dann Nebel einleiten.', 'Остальные дырки закройте, давление не больше 30 мбар, и пускайте дым.')),
    fluid: one('fluid', 'p', 'pen', 420, [['res', t('Flüssigkeit im Behälter', 'Жидкость в бачке'), true], ['cap', t('Deckel', 'Крышка'), false, say('Am Deckel sitzt nur Kondenswasser. Die Sonde muss in die Flüssigkeit eintauchen.', 'На крышке просто капли воды. Опустите зонд в саму жидкость.')]], t('Behälterrand reinigen, Deckel ab, Messkopf vollständig eintauchen. Flüssigkeit nicht auf Lack bringen.', 'Протрите бачок, снимите крышку, окуните головку целиком. На краску не капать.')),
    strobe: one('DIST', 'i', 'ind', 330, [['kv1', t('Zündkabel 1', 'ВВ-провод 1'), true], ['kv2', t('Zündkabel 2', 'ВВ-провод 2'), 'cyl2', say('Blitz folgt Zylinder 2: Die OT-Marke gehört zu Zylinder 1 und erscheint nicht an der Skala.', 'Вспыхивает по второму цилиндру, а метка нарисована для первого. Её не увидеть.')], ['kvc', t('Kl. 4', 'Кл. 4'), 'all', say('Klemme 4 zündet für alle Zylinder: Die Marke erscheint mehrfach.', 'Через клемму 4 идут все искры: метка двоится и троится.')]], t('Induktivzange ganz schließen, Pfeil zur Zündkerze. Kabel von Riemen und Lüfter fernhalten.', 'Защёлкните датчик до конца, стрелкой к свече. Провода подальше от ремня и вентилятора.')),
    gauge: one('disc', 'm', 'mic', 420, [['disc', t('Reibfläche', 'Где трёт колодка'), true], ['edge', t('Rostrand außen', 'Ржавый бортик'), 'rim', say('Der Rand läuft nicht am Belag und verschleißt nicht: Messwert zu groß.', 'Колодка до бортика не достаёт, он не стирается. Цифра выйдет слишком хорошей.')], ['hub', t('Scheibentopf', 'Середина диска'), false, say('Der Topf trägt keine Reibfläche.', 'Колодка сюда не достаёт.')]], t('Scheibe reinigen, etwa 10 mm vom Außenrand messen, an mindestens vier Stellen über den Umfang.', 'Протрите диск и меряйте в сантиметре от края, по кругу хотя бы в четырёх местах.')),
    endo: one((v, S) => S.en === 'c' ? cyl(v) : 'intake', 'e', 'endo', 420, (v, S) => S.en === 'c' ? cylSp(v) : S.en === 'e' ? [['vac', t('Anschluss am Saugrohr', 'Дырка в коллекторе'), true], ['hose', t('Ansaugschlauch', 'Впускной патрубок'), false, say('Vor der Drosselklappe ist kein Ruß aus der Abgasrückführung zu sehen.', 'До дросселя сажи от EGR ещё нет.')]] : [['thr', t('Drosselklappe geöffnet', 'Открытый дроссель'), true], ['hose', t('Ansaugschlauch', 'Впускной патрубок'), false, say('Hier endet der Blick am Luftfilterschlauch. Weiter über die Drosselklappe.', 'Отсюда виден только патрубок фильтра. Заходите через дроссель.')]], t('Motor aus und abgekühlt, Kamera vorsichtig einführen, Zylinder in UT.', 'Мотор заглушен и остыл. Камеру вводите не спеша, поршень внизу.')),
    leakoff: one('INJ1', 'h', 'hose', 330, [['leak', t('Leckölanschluss', 'Штуцер обратки'), true], ['1h', t('Stecker', 'Разъём'), false, say('Das ist der elektrische Anschluss des Injektors.', 'Это электрический разъём, топливо не здесь.')]], t('Leckölschläuche an allen Injektoren abziehen, Messgläser anschließen, Anschlüsse nicht vertauschen.', 'Снимите обратку со всех форсунок, наденьте мензурки и не перепутайте.')),
    obd: (app) => app.S.car.V.obd === 'none' ? null : { site: 'obd', items: [{ id: 'd', gear: 'obdp', len: 560 }], spots: [['dlc', t('Stecker aufsetzen', 'Воткнуть сканер'), true]], text: L('Zündung aus, Stecker gerade aufsetzen, bis er rastet. Buchse meist unter der Instrumententafel im Fahrerfußraum.', 'Зажигание выключить, разъём вставить ровно до щелчка. Обычно он под щитком, у ног водителя.') + (app.S.car.V.obd === 'kline' ? ' ' + L('Baujahr vor OBD-II: Am echten Fahrzeug sitzt ein Herstellerstecker, dafür gibt es Adapter.', 'Машина старше OBD-II. На настоящей был бы заводской разъём и переходник.') : ''), get: () => app.S.obd?.on ? { d: 'dlc' } : {}, set: (o) => { app.S.obd.on = app.S.car.tester = !!o.d; app.S.obd.key = null; } },
    ir: (app) => { const p = { hose: ['CTS', 'hose'], eng: ['CTS', 'hous'], cat: ['O2B', 'pipe'], vl: ['disc', 'disc'], vr: ['disc', 'disc'], hl: ['disc', 'disc'], hr: ['disc', 'disc'] }[app.S.ir], V = app.S.car.V; if (!p || p[0] === 'CTS' && V.mix === 'carb' || p[0] === 'O2B' && !V.kat) return null;
      return { site: p[0], items: [{ id: 'i', gear: 'ir', len: 300 }], spots: p[0] === 'disc' ? [['disc', t('Reibfläche', 'Где трёт колодка'), true], ['hub', t('Nabe', 'Ступица'), 'hub', say('Die Nabe bleibt deutlich kühler als die Reibfläche.', 'Середина диска намного холоднее, чем там, где трёт колодка.')]] : [[p[1], t('Messfleck', 'Пятно'), true]], text: L('Abstand klein halten: Der Messfleck wächst mit der Entfernung. Blankes Metall zeigt zu niedrige Werte.', 'Держите ближе: чем дальше, тем больше пятно. Блестящий металл обманывает, покажет меньше.'), get: () => app.S.hk['ir' + app.S.ir] || {}, set: (o) => { app.S.hk['ir' + app.S.ir] = o; } }; },
    clamp: (app) => { const s = app.S.cl; return K.ampHook(s.at, app.S.car.V, () => app.S.hk['cl' + s.at] || {}, (o) => { app.S.hk['cl' + s.at] = o; }); },
  };
  K.hookOf = (app) => { const S = app.S; if (!S || !S.car || !S.tool) return null; S.hk = S.hk || {}; if (S.tool === 'scope') { const i = S.sc?.cur ?? 0, c = S.sc?.ch[i]; return c && c.on && c.src !== 'probe' ? K.ampHook(c.src, S.car.V, () => c.hk && c.hk.s === c.src ? { z: c.hk.z } : {}, (o) => { c.hk = { s: c.src, z: o.z }; }) : null; } const f = K.HOOKS[S.tool]; return f ? f(app) : null; };
  /** Wert des Anschlusses: true richtig, false fehlt/falsch, sonst Kennung der Fehlplatzierung */
  K.hooked = (hk) => { if (!hk) return true; const o = hk.get(); let r = true; for (const it of hk.items) { const s = hk.spots.find((q) => q[0] === o[it.id]); if (!s) return false; if (s[2] === true || s[2] === it.id) continue; if (!s[2]) return false; r = s[2]; } return r; };
  K.hookGear = (hk, s, c) => { if (!hk || hk.site !== s) return ''; const o = hk.get(), A = anchors(s, c); return hk.items.map((it) => { const p = A[o[it.id]]; if (!p) return ''; const g = it.gear, up = p[1] > (g === 'obdp' ? 0 : 300); return K.gearAt(g, p[0], p[1], g === 'mic' ? -30 : g === 'obdp' ? 0 : g === 'gas' ? 152 : up ? (p[0] < 600 ? 18 : -18) : 180 - (p[0] < 600 ? 28 : -28), it.len, { croc_r: '#b8140d' }[g] || '#1b1c1f'); }).join(''); };
})(globalThis);
