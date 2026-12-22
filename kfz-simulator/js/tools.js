/* Prüfmittel. Jedes Gerät liest das Fahrzeugmodell über dieselben Wege wie in der Werkstatt:
   Messpunkte, Stromzange, Diagnosebuchse, Druckanschluss. */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), { T, L, fmt, $, $$, lcd, dial, clamp } = K;
  const Car = K.Car;
  const btn = (id, txt, c = '') => `<button type="button" id="${id}" class="${c}">${txt}</button>`;
  const seg = (name, opts, val) => `<div class="seg" role="radiogroup">${opts.map(([v, t]) => `<button type="button" role="radio" aria-checked="${v === val}" data-seg="${name}" data-v="${v}">${t}</button>`).join('')}</div>`;
  const bindSeg = (el, name, f) => $$(`[data-seg=${name}]`, el).forEach((b) => b.onclick = () => { $$(`[data-seg=${name}]`, el).forEach((x) => x.setAttribute('aria-checked', x === b)); f(b.dataset.v); });
  const leads = (app, list) => `<div class="leads">${list.map(([id, t]) => `<button type="button" data-lead="${id}" class="lead ${id}" aria-pressed="${app.S.lead === id}"><i></i><span>${t}</span><b>${app.S.leads[id] ? K.nodeName(app.S.leads[id]) : '–'}</b></button>`).join('')}</div>`;
  const bindLeads = (app, el) => $$('[data-lead]', el).forEach((b) => b.onclick = () => { app.S.lead = b.dataset.lead; app.refreshLeads(); });
  const row = (a, b, c = '') => `<tr class="${c}"><td>${a}</td><td>${b}</td></tr>`;
  const engOff = (app) => { if (app.S.car.running || app.S.car.key === 2) { app.say(L('Motor zuerst abstellen.', 'Сначала заглушить двигатель.'), 1); return false; } return true; };
  const need = (cond, app, msg) => { if (!cond) app.say(msg, 1); return cond; };

  /* ================= Multimeter ================= */
  const MODES = [['off', 'OFF'], ['vdc', 'V⎓'], ['vac', 'V~'], ['ohm', 'Ω'], ['ma', 'mA'], ['a', '10 A']];
  const dmm = {
    n: { de: 'Multimeter', ru: 'Мультиметр' }, aw: 1, plan: true, leads: ['dr', 'db'],
    init: (app) => { app.S.dmm = app.S.dmm || { mode: 'vdc', hold: null, min: null, max: null, fuseA: true, fuseM: true, val: 0 }; dmm.attach(app); },
    attach(app) {
      const { S } = app, d = S.dmm;
      S.car.meters[0] = d.mode === 'off' || d.mode === 'ohm' || !S.leads.dr || !S.leads.db || S.leads.dr === S.leads.db ? null : (N) => {
        const Ri = d.mode === 'a' ? (d.fuseA ? 0.02 : 1e9) : d.mode === 'ma' ? (d.fuseM ? 1.2 : 1e9) : 1e7; N.R(S.leads.dr, S.leads.db, Ri, 'dmm');
      };
    },
    html: (app) => { const d = app.S.dmm; return `<div class="dmm"><div class="screen"><span id="dm-mode"></span><div id="dm-lcd"></div><span id="dm-unit"></span><small id="dm-sub"></small></div>${seg('dm', MODES, d.mode)}<div class="row">${btn('dm-hold', 'HOLD')}${btn('dm-mm', 'MIN/MAX')}${btn('dm-log', L('Wert notieren', 'Записать значение'), 'pri')}</div></div>${leads(app, [['dr', 'VΩA'], ['db', 'COM']])}<p class="note" id="dm-note"></p>`; },
    bind(app, el) {
      const d = app.S.dmm; bindSeg(el, 'dm', (v) => { d.mode = v; d.hold = null; d.min = d.max = null; dmm.attach(app); }); bindLeads(app, el);
      $('#dm-hold', el).onclick = () => { d.hold = d.hold === null ? d.txt : null; }; $('#dm-mm', el).onclick = () => { d.min = d.min === null ? d.val : null; d.max = d.min; };
      $('#dm-log', el).onclick = () => { if (!app.S.leads.dr) return; app.log('dmm', `${K.nodeName(app.S.leads.dr)} → ${K.nodeName(app.S.leads.db)}`, `${d.txt} ${d.unit}${d.min !== null ? ` (min ${fmt(d.min, 2)} / max ${fmt(d.max, 2)})` : ''}`); };
    },
    fast(app) { // MIN/MAX erfasst jeden Rechenschritt
      const d = app.S.dmm, c = app.S.car; if (!d || d.mode !== 'vdc' || d.min === null || !app.S.leads.dr) return; const u = c.net.v(app.S.leads.dr) - c.net.v(app.S.leads.db); d.min = Math.min(d.min, u); d.max = Math.max(d.max, u);
    },
    tick(app, el) {
      const { S } = app, d = S.dmm, c = S.car, a = S.leads.dr, b = S.leads.db; let txt = '', unit = '', note = '', sub = '';
      const auto = (v, u) => { const x = Math.abs(v); if (u === 'V') return x < 0.6 ? [(v * 1000).toFixed(1), 'mV'] : x < 60 ? [v.toFixed(2), 'V'] : [v.toFixed(1), 'V']; return x < 600 ? [v.toFixed(1), 'Ω'] : x < 6e3 ? [(v / 1e3).toFixed(3), 'kΩ'] : x < 6e5 ? [(v / 1e3).toFixed(1), 'kΩ'] : [(v / 1e6).toFixed(2), 'MΩ']; };
      if (d.mode !== 'off') {
        if (!a || !b || a === b) { txt = d.mode === 'ohm' ? (a && a === b ? '0.1' : 'OL') : '0.00'; unit = { vdc: 'V', vac: 'V', ohm: 'Ω', ma: 'mA', a: 'A' }[d.mode]; note = L('Messpunkt im Stromlaufplan antippen. Die markierte Leitung wird gesetzt.', 'Нажмите точку на схеме. Будет установлен отмеченный щуп.'); }
        else {
          app.use('dmm');
          if (d.mode === 'vdc') { d.val = c.net.v(a) - c.net.v(b) + (Math.random() - 0.5) * 0.0006; [txt, unit] = auto(d.val, 'V'); if (d.min !== null) sub = `MIN ${fmt(d.min, 2)}  MAX ${fmt(d.max, 2)}`; }
          else if (d.mode === 'vac') { let s = 0, m = 0; const v = [], w = c.rpm > 30 ? 240 / c.rpm : 0.1; for (let i = 0; i < 400; i++) v.push(K.nodeU(c, a, c.t + i * w / 400) - K.nodeU(c, b, c.t + i * w / 400)); m = v.reduce((x, y) => x + y) / 400; s = Math.sqrt(v.reduce((x, y) => x + (y - m) ** 2, 0) / 400); d.val = s; [txt, unit] = auto(s, 'V'); }
          else if (d.mode === 'ohm') {
            const u0 = c.net.v(a) - c.net.v(b), n = c.solve((N) => N.I(b, a, 1e-3)), r = (n.v(a) - n.v(b)) / 1e-3; d.val = r;
            if (Math.abs(u0) > 0.02) { note = L('Fremdspannung im Messkreis: Der angezeigte Widerstand ist unbrauchbar. Stromkreis spannungsfrei machen.', 'В цепи есть напряжение: показание сопротивления недостоверно. Обесточьте цепь.'); [txt, unit] = Math.abs(u0) > 1 ? ['OL', 'MΩ'] : auto(r, 'O'); if (Math.abs(u0) > 5) app.fault('ohmLive', L('Widerstandsmessung unter Spannung', 'Измерение сопротивления под напряжением')); }
            else if (r > 4e7) { txt = 'OL'; unit = 'MΩ'; } else [txt, unit] = auto(Math.max(0, r) + 0.1, 'O'); if (r < 30 && Math.abs(u0) < 0.02) sub = L('Durchgang', 'Прозвонка: есть контакт');
          } else {
            const i = c.net.i('dmm'), lim = d.mode === 'a' ? 11 : 0.44, ok = d.mode === 'a' ? d.fuseA : d.fuseM; d.val = i;
            if (Math.abs(i) > lim) { d[d.mode === 'a' ? 'fuseA' : 'fuseM'] = false; dmm.attach(app); app.say(L('Sicherung im Multimeter durchgebrannt. Strombereich nie parallel zur Quelle anschließen.', 'Сгорел предохранитель мультиметра. Режим тока нельзя подключать параллельно источнику.'), 1); app.fault('dmmFuse', L('Multimetersicherung ausgelöst', 'Сгорел предохранитель мультиметра')); }
            [txt, unit] = d.mode === 'a' ? [i.toFixed(3), 'A'] : [(i * 1000).toFixed(1), 'mA']; if (!ok) { txt = '0.000'; note = `${L('Messgerätesicherung defekt.', 'Предохранитель прибора сгорел.')} <button type="button" id="dm-fuse">${L('Ersetzen (3 €)', 'Заменить (3 €)')}</button>`; }
          }
        }
      }
      txt = txt.replace('-', '−'); d.txt = txt.replace('.', ','); d.unit = unit; const shown = d.hold ?? d.txt;
      const put = (id, h) => { const e = $(id, el); if (e._h !== h) { e._h = h; e.innerHTML = h; } };
      put('#dm-lcd', lcd(d.mode === 'off' ? '' : shown)); put('#dm-unit', unit); put('#dm-mode', d.hold !== null ? 'HOLD' : { vdc: 'DC', vac: 'AC TRMS', ohm: 'Ω', ma: 'DC mA', a: 'DC 10 A' }[d.mode] || ''); put('#dm-sub', sub); put('#dm-note', note);
      const f = $('#dm-fuse', el); if (f) f.onclick = () => { d.fuseA = d.fuseM = true; app.pay(3, 1); dmm.attach(app); };
    },
    off(app) { app.S.car.meters[0] = null; },
  };

  /* ================= Oszilloskop ================= */
  const TB = [2e-6, 5e-6, 1e-5, 2e-5, 5e-5, 1e-4, 2e-4, 5e-4, 1e-3, 2e-3, 5e-3, 1e-2, 2e-2, 5e-2, 0.1, 0.2, 0.5, 1];
  const VD = [0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50];
  const tbT = (s) => s >= 1 ? s + ' s' : s >= 1e-3 ? +(s * 1e3).toPrecision(2) + ' ms' : +(s * 1e6).toPrecision(2) + ' µs';
  const PRE = [['ckp', { de: 'Kurbelwellensensor', ru: 'Датчик коленвала' }, 11, [6, 6], [0, 0]], ['can', { de: 'CAN 500 kbit/s', ru: 'CAN 500 кбит/с' }, 3, [5, 5], [-3, -3]], ['crank', { de: 'Startstrom (relative Kompression)', ru: 'Ток стартера (относит. компрессия)' }, 14, [7, 6], [-3, 0], 'A'], ['coil', { de: 'Zündspule Primärstrom', ru: 'Первичный ток катушки' }, 8, [6, 6], [-3, -3]], ['inj', { de: 'Einspritzventil', ru: 'Форсунка' }, 8, [8, 5], [-3, -3]], ['o2', { de: 'Lambdasonden', ru: 'Лямбда-зонды' }, 16, [3, 3], [-3, -3]], ['abs', { de: 'Raddrehzahl', ru: 'Датчик скорости' }, 11, [4, 4], [0, -3]], ['rip', { de: 'Generatorwelligkeit (AC)', ru: 'Пульсации генератора (AC)' }, 9, [3, 3], [0, 0], 'AC']];
  const scope = {
    n: { de: 'Oszilloskop', ru: 'Осциллограф' }, aw: 2, plan: true, leads: ['c1', 'c1n', 'c2', 'c2n'], wide: true,
    init: (app) => { app.S.sc = app.S.sc || { tb: 10, run: true, trig: 1, lvl: 0.5, ch: [{ src: 'probe', vd: 6, off: 0, ac: false, on: true }, { src: 'probe', vd: 6, off: 0, ac: false, on: false }] }; },
    html(app) {
      const s = app.S.sc, ch = (i) => { const c = s.ch[i]; return `<fieldset class="ch ch${i + 1}"><legend><label><input type="checkbox" id="sc-on${i}" ${c.on ? 'checked' : ''}> CH${i + 1}</label></legend><label>${L('Quelle', 'Источник')}<select id="sc-src${i}"><option value="probe">${L('Tastspitzen', 'Щупы')}</option>${K.CLAMPS.map((q) => `<option value="${q.id}" ${c.src === q.id ? 'selected' : ''}>${L('Zange: ', 'Клещи: ')}${T(q.n)}</option>`).join('')}</select></label><div class="step"><button type="button" id="sc-vm${i}" aria-label="V/div −">−</button><output id="sc-vd${i}"></output><button type="button" id="sc-vp${i}" aria-label="V/div +">+</button></div><div class="step"><button type="button" id="sc-dn${i}" aria-label="${L('nach unten', 'вниз')}">▼</button><output>${L('Lage', 'Положение')}</output><button type="button" id="sc-up${i}" aria-label="${L('nach oben', 'вверх')}">▲</button></div><label class="ck"><input type="checkbox" id="sc-ac${i}" ${c.ac ? 'checked' : ''}> AC</label></fieldset>`; };
      return `<div class="scope"><canvas id="sc-cv" width="1600" height="960"></canvas><div class="row"><div class="step"><button type="button" id="sc-tm" aria-label="${L('Zeitbasis kleiner', 'Развёртка меньше')}">−</button><output id="sc-tb"></output><button type="button" id="sc-tp" aria-label="${L('Zeitbasis größer', 'Развёртка больше')}">+</button></div>${btn('sc-run', 'Run/Stop')}<label>Trigger<select id="sc-tr"><option value="1">CH1 ↑</option><option value="-1">CH1 ↓</option><option value="2">CH2 ↑</option><option value="-2">CH2 ↓</option><option value="0">${L('Auto', 'Авто')}</option></select></label><label>${L('Voreinstellung', 'Настройка')}<select id="sc-pre"><option value="">–</option>${PRE.map((p) => `<option value="${p[0]}">${T(p[1])}</option>`).join('')}</select></label>${btn('sc-log', L('Oszillogramm notieren', 'Записать осциллограмму'), 'pri')}</div><div class="chs">${ch(0)}${ch(1)}</div></div>${leads(app, [['c1', 'CH1 +'], ['c1n', 'CH1 −'], ['c2', 'CH2 +'], ['c2n', 'CH2 −']])}`;
    },
    bind(app, el) {
      const s = app.S.sc; bindLeads(app, el); $('#sc-tr', el).value = s.trig * (s.edge || 1);
      const st = (id, f) => { $(id, el).onclick = f; };
      st('#sc-tm', () => { s.tb = Math.max(0, s.tb - 1); }); st('#sc-tp', () => { s.tb = Math.min(TB.length - 1, s.tb + 1); }); st('#sc-run', () => { s.run = !s.run; }); $('#sc-tr', el).onchange = (e) => { s.trig = Math.abs(+e.target.value); s.edge = +e.target.value < 0 ? -1 : 1; };
      $('#sc-pre', el).onchange = (e) => { const p = PRE.find((x) => x[0] === e.target.value); if (!p) return; s.tb = p[2]; s.ch.forEach((c, i) => { c.vd = p[3][i]; c.off = p[4][i]; c.ac = p[5] === 'AC'; $('#sc-ac' + i, el).checked = c.ac; }); if (p[5] === 'A') { s.ch[0].src = 'bat'; $('#sc-src0', el).value = 'bat'; } };
      s.ch.forEach((c, i) => { $('#sc-on' + i, el).onchange = (e) => { c.on = e.target.checked; }; $('#sc-src' + i, el).onchange = (e) => { c.src = e.target.value; c.on = true; $('#sc-on' + i, el).checked = true; }; st('#sc-vm' + i, () => { c.vd = Math.max(0, c.vd - 1); }); st('#sc-vp' + i, () => { c.vd = Math.min(VD.length - 1, c.vd + 1); }); st('#sc-dn' + i, () => { c.off = Math.max(-4, c.off - 1); }); st('#sc-up' + i, () => { c.off = Math.min(4, c.off + 1); }); $('#sc-ac' + i, el).onchange = (e) => { c.ac = e.target.checked; }; });
      st('#sc-log', () => { const m = s.meas || []; app.log('scope', s.ch.map((c, i) => c.on ? `CH${i + 1}: ${scope.label(app, i)}` : '').filter(Boolean).join('; '), m.filter(Boolean).join(' | ') || '–'); });
    },
    label(app, i) { const c = app.S.sc.ch[i]; if (c.src !== 'probe') return T(K.CLAMPS.find((q) => q.id === c.src).n); const a = app.S.leads[i ? 'c2' : 'c1']; return a ? `${K.nodeName(a)} → ${K.nodeName(app.S.leads[i ? 'c2n' : 'c1n'])}` : '–'; },
    fn(app, i) {
      const { S } = app, c = S.sc.ch[i], car = S.car; if (!c.on) return null; if (c.src !== 'probe') { const q = K.CLAMPS.find((x) => x.id === c.src); return (t) => q.f(car, t); }
      const a = S.leads[i ? 'c2' : 'c1'], b = S.leads[i ? 'c2n' : 'c1n']; if (!a) return null; const ref = b || 'BAT-'; return (t) => K.nodeU(car, a, t) - K.nodeU(car, ref, t);
    },
    tick(app, el) {
      const s = app.S.sc, car = app.S.car, cv = $('#sc-cv', el), x = cv.getContext('2d'), W = 800, H = 480, tb = TB[s.tb], win = tb * 10, N = 800;
      $('#sc-tb', el).textContent = tbT(tb) + '/div'; s.ch.forEach((c, i) => { $('#sc-vd' + i, el).textContent = c.src === 'probe' ? VD[c.vd] + ' V/div' : VD[c.vd] * (c.src === 'bat' ? 10 : 1) + ' A/div'; }); $('#sc-run', el).classList.toggle('stop', !s.run);
      if (!s.run && s.drawn) return; s.drawn = true;
      x.setTransform(2, 0, 0, 2, 0, 0);      x.fillStyle = '#06130f'; x.fillRect(0, 0, W, H); x.strokeStyle = '#1f3d34'; x.lineWidth = 1; x.beginPath(); for (let i = 0; i <= 10; i++) { x.moveTo(i * 80 + 0.5, 0); x.lineTo(i * 80 + 0.5, H); } for (let i = 0; i <= 8; i++) { x.moveTo(0, i * 60 + 0.5); x.lineTo(W, i * 60 + 0.5); } x.stroke(); x.strokeStyle = '#356152'; x.beginPath(); x.moveTo(400.5, 0); x.lineTo(400.5, H); x.moveTo(0, 240.5); x.lineTo(W, 240.5); x.stroke();
      const f = [scope.fn(app, 0), scope.fn(app, 1)]; if (f[0] || f[1]) app.use(s.ch.some((c, i) => f[i] && c.src === 'bat') && !f[1] ? 'scope' : 'scope');
      let t0 = car.t - win; const tf = f[s.trig - 1];
      if (tf && tb <= 0.05) { // Trigger auf Mitte des Signals, steigende Flanke
        // erst im Fenster suchen, sonst über einen ganzen Motorzyklus (seltene Impulse wie Einspritzung)
        const dir = s.edge || 1, b0 = car.t, M = 1500, cyc = car.rpm > 40 ? 125 / car.rpm : 0; t0 = b0;
        for (const span of [win * 1.6, cyc]) {
          if (!span) continue; const y = new Float64Array(M); let lo = 1e9, hi = -1e9; for (let i = 0; i < M; i++) { y[i] = tf(b0 + i * span / M); lo = Math.min(lo, y[i]); hi = Math.max(hi, y[i]); }
          if (hi - lo < 0.05) continue; const lv = lo + (hi - lo) * 0.5, i = y.findIndex((v, k) => k && (v - lv) * dir >= 0 && (y[k - 1] - lv) * dir < 0); if (i < 0) continue;
          let k = 0; for (; k < 60; k++) if ((tf(b0 + (i - 1 + k / 60) * span / M) - lv) * dir >= 0) break; t0 = b0 + (i - 1 + k / 60) * span / M - win * 0.35; break;
        }
      }
      s.meas = [];
      s.ch.forEach((c, i) => {
        const g = f[i]; if (!g) { s.meas[i] = ''; return; } const y = new Float64Array(N); let m = 0, lo = 1e9, hi = -1e9; for (let k = 0; k < N; k++) { y[k] = g(t0 + k * win / N); m += y[k]; lo = Math.min(lo, y[k]); hi = Math.max(hi, y[k]); } m /= N; const dc = c.ac ? m : 0, un = c.src === 'probe' ? 'V' : 'A', q = VD[c.vd] * (c.src === 'bat' ? 10 : 1);
        x.strokeStyle = i ? '#6cc4ff' : '#ffd84a'; x.lineWidth = 2; x.beginPath(); for (let k = 0; k < N; k++) { const Y = clamp(240 - c.off * 60 - (y[k] - dc) / q * 60, -5, H + 5); k ? x.lineTo(k, Y) : x.moveTo(k, Y); } x.stroke();
        const z = 240 - c.off * 60; x.fillStyle = x.strokeStyle; x.beginPath(); x.moveTo(0, z - 7); x.lineTo(11, z); x.lineTo(0, z + 7); x.fill();
        let cr = 0, first = -1, last = -1; const lv = (lo + hi) / 2, hy = (hi - lo) * 0.15; let st = y[0] > lv; for (let k = 1; k < N; k++) { if (!st && y[k] > lv + hy) { st = true; cr++; if (first < 0) first = k; last = k; } else if (st && y[k] < lv - hy) st = false; } const fr = cr > 1 && hi - lo > 0.04 ? (cr - 1) / ((last - first) * win / N) : 0;
        s.meas[i] = `CH${i + 1} max ${fmt(hi, 2)} min ${fmt(lo, 2)} ss ${fmt(hi - lo, 2)} ${un}${fr ? ` f ${fr > 1e3 ? fmt(fr / 1e3, 1) + ' kHz' : fmt(fr, 1) + ' Hz'}` : ''}`; x.font = '19px Barlow, sans-serif'; x.fillText(s.meas[i], 18, i ? 464 : 26);
      });
      if (!f[0] && !f[1]) { x.fillStyle = '#9fd8c4'; x.font = '20px Barlow, sans-serif'; x.fillText(L('Tastspitze CH1 im Stromlaufplan setzen oder Stromzange als Quelle wählen.', 'Установите щуп CH1 на схеме или выберите клещи.'), 60, 230); }
    },
  };

  /* ================= Diagnosetester ================= */
  const obd = {
    n: { de: 'Diagnosetester', ru: 'Диагностический тестер' }, aw: 2,
    init: (app) => { app.S.obd = app.S.obd || { on: false, tab: 'dtc' }; },
    html(app) { const o = app.S.obd; return `<div class="tablet"><div class="row">${btn('ob-con', o.on ? L('Tester abziehen', 'Отключить тестер') : L('An Diagnosebuchse anschließen', 'Подключить к разъёму'), o.on ? '' : 'pri')}</div>${seg('ob', [['dtc', L('Fehlerspeicher', 'Ошибки')], ['live', L('Messwerte', 'Параметры')], ['act', L('Stellglieder', 'Тест исполнит.')]], o.tab)}<div id="ob-body"></div></div>`; },
    bind(app, el) { const o = app.S.obd; bindSeg(el, 'ob', (v) => { o.tab = v; o.key = null; }); $('#ob-con', el).onclick = () => { o.on = !o.on; app.S.car.tester = o.on; o.key = null; app.renderTool(); }; },
    tick(app, el) {
      const o = app.S.obd, c = app.S.car, B = $('#ob-body', el); let h = '';
      if (!o.on) h = `<p>${L('Kein Fahrzeug verbunden.', 'Автомобиль не подключён.')}</p>`;
      else if (c.batDisc || !c.fuseOk('F7')) h = `<p class="bad">${L('Keine Versorgung an Pin 16.', 'Нет питания на контакте 16.')}</p>`;
      else if (c.key === 0) h = `<p>${L('Zündung einschalten.', 'Включите зажигание.')}</p><p class="note">${L('Hinweis: Der angeschlossene Tester hält Gateway, Kombi und ABS wach.', 'Внимание: подключённый тестер не даёт уснуть шлюзу, приборам и ABS.')}</p>`;
      else if (!c.canOk()) h = `<p class="bad">${L('Keine Kommunikation mit den Steuergeräten. Datenbus prüfen.', 'Нет связи с блоками управления. Проверьте шину данных.')}</p>`;
      else {
        app.use('obd');
        if (o.tab === 'dtc') {
          h = [...c.dtc.values()].map((e) => `<li><b>${e.code}</b> <span>${T(K.DTC[e.code])}</span><small>${e.active ? L('aktiv', 'активна') : L('sporadisch', 'спорадическая')} · ${L('Umgebung', 'условия')}: ${e.ff.rpm} 1/min, ${e.ff.tc} °C, ${e.ff.map} kPa, ${fmt(e.ff.u)} V, ${L('Korrektur', 'коррекция')} ${e.ff.trim} %</small></li>`).join('');
          h = `<ul class="dtc">${h || `<li>${L('Kein Fehler gespeichert.', 'Ошибок нет.')}</li>`}</ul>${!c.P.canKombi ? `<p class="bad">${L('Kombiinstrument antwortet nicht.', 'Комбинация приборов не отвечает.')}</p>` : ''}<div class="row">${btn('ob-log', L('Protokollieren', 'Записать'))}${btn('ob-clr', L('Fehler löschen', 'Стереть ошибки'))}</div>`;
        } else if (o.tab === 'live') {
          const w = (q) => c.P.absBad[q] ? 0 : c.P.absRing[q] && c.wheel ? c.wheel * (0.7 + 0.25 * Math.random()) : c.wheel, R = [];
          R.push([L('Motordrehzahl', 'Обороты'), fmt(c.ckpOk() ? c.rpm : 0, 0) + ' 1/min'], [L('Kühlmittel', 'ОЖ'), fmt(c.ctsRead(), 0) + ' °C'], [L('Bordspannung', 'Напряжение'), fmt(c.uBat, 1) + ' V'], [L('Luftmasse', 'Расход воздуха'), fmt(c.mafMeas, 1) + ' g/s'], [L('Saugrohr-/Ladedruck ist', 'Давление впуска факт.'), fmt(c.map, 0) + ' kPa'], [L('Ladedruck soll', 'Наддув заданный'), c.boostSet ? fmt(c.boostSet, 0) + ' kPa' : '–'], [L('Wastegate Tastverhältnis', 'Вестгейт, скважность'), fmt(c.wgDuty, 0) + ' %'], [L('Kraftstoffdruck', 'Давление топлива'), fmt(c.pRail, 2) + ' bar'], [L('Einspritzzeit', 'Время впрыска'), fmt(c.inj, 2) + ' ms'], [L('Lambda', 'Лямбда'), c.running ? fmt(c.lamSens + (c.closed ? 0.012 * c.o2Osc() : 0), 3) : '–'], [L('Gemischkorrektur kurz', 'Коррекция краткоср.'), fmt((c.stft + (c.closed ? 0.012 * c.o2Osc() : 0)) * 100, 1) + ' %'], [L('Gemischadaption Leerlauf', 'Адаптация холостого'), fmt(c.lt.idle * 100, 1) + ' %'], [L('Gemischadaption Teillast', 'Адаптация частичной'), fmt(c.lt.part * 100, 1) + ' %'], [L('Sonde vor / nach Kat', 'Зонд до / после кат.'), `${fmt(K.nodeU(c, 'O2A:3h', c.t) - c.net.v('ECU:gnd'), 2)} / ${fmt(K.nodeU(c, 'O2B:3h', c.t) - c.net.v('ECU:gnd'), 2)} V`], [L('Aussetzer Zyl. 1–4', 'Пропуски, цил. 1–4'), c.mfc.map((q) => Math.round(q)).join(' / ')], [L('Rad VL / VR / HL / HR', 'Колёса ПЛ/ПП/ЗЛ/ЗП'), ['VL', 'VR', 'HL', 'HR'].map((q) => Math.round(w(q))).join(' / ') + ' km/h']);
          h = `<table class="live">${R.map((r) => row(r[0], r[1])).join('')}</table>`; o.live = R;
          h += `<div class="row">${btn('ob-log', L('Messwerte notieren', 'Записать параметры'), 'pri')}</div>`;
        } else h = `<p>${L('Zündung ein, Motor aus.', 'Зажигание включено, двигатель заглушен.')}</p><div class="row">${btn('ob-fp', L('Kraftstoffpumpe 10 s', 'Топливный насос 10 с'))}${btn('ob-fan', L('Lüfter', 'Вентилятор'))}</div><p class="note">${c.primeT > 0 ? L('Pumpe wird angesteuert.', 'Насос включён.') : ''}</p>`;
      }
      if (o.key !== h) { o.key = h; B.innerHTML = h; const q = (id, fn) => { const e = $(id, B); if (e) e.onclick = fn; };
        q('#ob-clr', () => { if (c.running) return app.say(L('Zum Löschen Motor abstellen, Zündung ein.', 'Для стирания заглушите двигатель, зажигание включено.'), 1); c.clearDtc(); app.S.cleared = true; o.key = null; app.log('obd', L('Fehlerspeicher', 'Память ошибок'), L('gelöscht', 'стёрта')); });
        q('#ob-log', () => { if (o.tab === 'dtc') app.log('obd', L('Fehlerspeicher', 'Память ошибок'), [...c.dtc.keys()].join(', ') || L('leer', 'пусто')); else app.log('obd', L('Messwerte', 'Параметры') + ` (${app.cond()})`, o.live.filter((_, i) => [1, 3, 4, 7, 9, 10, 11, 12].includes(i)).map((r) => `${r[0]} ${r[1]}`).join('; ')); });
        q('#ob-fp', () => { if (c.running) return; c.primeT = 10; }); q('#ob-fan', () => app.say(L('Lüfter läuft an: Ansteuerung in Ordnung.', 'Вентилятор включился: управление исправно.'))); }
    },
  };

  /* ================= Stromzange ================= */
  const clampT = {
    n: { de: 'Stromzange', ru: 'Токовые клещи' }, aw: 1,
    init: (app) => { app.S.cl = app.S.cl || { at: 'bat', zero: false, off: 0.18 }; },
    pts: () => [['bat', L('Batteriemassekabel', 'Массовый провод АКБ')], ['genCable', L('Generator B+', 'Генератор B+')], ['st30', L('Starterleitung Kl. 30', 'Провод стартера кл. 30')], ['FP', L('Kraftstoffpumpe', 'Топливный насос')], ['LPL', L('Lampe links', 'Лампа левая')], ['LPR', L('Lampe rechts', 'Лампа правая')], ...['F1', 'F2', 'F3', 'F4', 'F5', 'F24'].map((f) => [f, `${L('Leitung', 'Провод')} ${f}: ${T(Car.FUSES[f].n)}`])],
    html(app) { return `<div class="clampm"><label>${L('Zange umschließt', 'Клещи охватывают')}<select id="cl-at">${clampT.pts().map(([v, t]) => `<option value="${v}" ${v === app.S.cl.at ? 'selected' : ''}>${t}</option>`).join('')}</select></label><div class="screen"><span>DC A</span><div id="cl-lcd"></div><span>A</span></div><div class="row">${btn('cl-zero', L('Nullabgleich', 'Обнулить'))}${btn('cl-log', L('Wert notieren', 'Записать значение'), 'pri')}</div><p class="note">${L('Gleichstromzangen driften. Vor der Ruhestrommessung mit geöffneter Umgebung nullen.', 'Клещи постоянного тока имеют дрейф. Перед измерением тока покоя обнулить.')}</p></div>`; },
    bind(app, el) { const s = app.S.cl; $('#cl-at', el).onchange = (e) => { s.at = e.target.value; }; $('#cl-zero', el).onclick = () => { s.zero = true; s.off = 0; }; $('#cl-log', el).onclick = () => app.log('clamp', clampT.pts().find((p) => p[0] === s.at)[1], fmt(s.val, 2) + ' A' + (s.zero ? '' : L(' (ohne Nullabgleich)', ' (без обнуления)'))); },
    tick(app, el) { const s = app.S.cl, c = app.S.car; app.use('clamp'); let i = s.at === 'bat' ? (c.batDisc ? 0 : -c.net.i('bat')) : c.net.i(s.at); s.val = i + s.off + (Math.random() - 0.5) * 0.012; $('#cl-lcd', el).innerHTML = lcd(Math.abs(s.val) < 40 ? fmt(s.val, 2) : fmt(s.val, 1)); },
  };

  /* ================= einfache Prüfgeräte ================= */
  const bat = {
    n: { de: 'Batterietester', ru: 'Тестер АКБ' }, aw: 2,
    html: () => `<p>${L('Leitwertprüfung nach EN, Nennwert 680 A. Zündung aus, Klemmen direkt an die Pole.', 'Проверка проводимости по EN, номинал 680 А. Зажигание выключено, зажимы прямо на полюса.')}</p><div class="row">${btn('ba-go', L('Prüfen', 'Проверить'), 'pri')}</div><div id="ba-r"></div>`,
    bind(app, el) { $('#ba-go', el).onclick = () => { const c = app.S.car; if (!need(c.key === 0, app, L('Zündung ausschalten.', 'Выключите зажигание.'))) return; app.use('bat'); const cca = Math.round(680 * c.P.batCcaF * (0.82 + 0.18 * c.soc) / 5) * 5, soc = Math.round(c.soc * 100), v = cca < 450 ? L('Batterie ersetzen', 'Заменить АКБ') : soc < 65 ? L('Gut, nachladen', 'Исправна, зарядить') : L('Batterie gut', 'АКБ исправна'); $('#ba-r', el).innerHTML = `<table class="live">${row(L('Spannung', 'Напряжение'), fmt(c.net.v('BAT+'), 2) + ' V')}${row(L('Kaltstartstrom gemessen', 'Ток холодной прокрутки'), cca + ' A (EN)')}${row(L('Ladezustand', 'Заряд'), soc + ' %')}${row(L('Ergebnis', 'Результат'), `<b>${v}</b>`)}</table>`; app.spend(2); app.log('bat', L('Batterie', 'АКБ'), `${cca} A, ${soc} %, ${v}`); }; },
  };
  const fuel = {
    n: { de: 'Kraftstoffmanometer', ru: 'Манометр топлива' }, aw: 5,
    html: () => `<div class="gauge" id="fu-g"></div><p>${L('Anschluss am Verteilerrohr. Soll 3,8 ± 0,2 bar, auch unter Last. Haltedruck nach 10 min über 2,5 bar.', 'Подключён к рампе. Норма 3,8 ± 0,2 бар, также под нагрузкой. Остаточное давление через 10 мин выше 2,5 бар.')}</p><div class="row">${btn('fu-log', L('Wert notieren', 'Записать значение'), 'pri')}</div>`,
    bind(app, el) { $('#fu-log', el).onclick = () => app.log('fuel', L('Kraftstoffdruck', 'Давление топлива') + ` (${app.cond()})`, fmt(app.S.car.pRail, 2) + ' bar'); },
    tick(app, el) { app.use('fuel'); const e = $('#fu-g', el), h = dial(Math.round(app.S.car.pRail * 25) / 25, 6, 'bar', { n: 6, d: 1 }); if (e._h !== h) e.innerHTML = e._h = h; },
  };
  const comp = {
    n: { de: 'Kompressionsprüfer', ru: 'Компрессометр' }, aw: 8,
    init: (app) => { app.S.co = app.S.co || { cyl: 1, wot: true, wet: false, r: {} }; },
    html(app) { const s = app.S.co; return `${seg('co', [1, 2, 3, 4].map((k) => [String(k), L('Zyl. ', 'Цил. ') + k]), String(s.cyl))}<div class="gauge" id="co-g">${dial(0, 20, 'bar', { n: 5 })}</div><label class="ck"><input type="checkbox" id="co-wot" ${s.wot ? 'checked' : ''}> ${L('Drosselklappe voll geöffnet', 'Дроссель полностью открыт')}</label><label class="ck"><input type="checkbox" id="co-wet" ${s.wet ? 'checked' : ''}> ${L('Nassprüfung (ca. 10 ml Öl)', 'С маслом (около 10 мл)')}</label><div class="row">${btn('co-go', L('5 s durchdrehen', 'Прокрутить 5 с'), 'pri')}</div><table class="live" id="co-t"></table><p class="note">${L('Soll 12 bis 15 bar, höchstens 3 bar Unterschied. Zündung und Einspritzung sind für die Prüfung stillgelegt.', 'Норма 12–15 бар, разница не более 3 бар. Зажигание и впрыск на время проверки отключены.')}</p>`; },
    bind(app, el) {
      const s = app.S.co, tab = () => { $('#co-t', el).innerHTML = Object.entries(s.r).map(([k, v]) => row(k, fmt(v) + ' bar')).join(''); }; tab();
      bindSeg(el, 'co', (v) => { s.cyl = +v; }); $('#co-wot', el).onchange = (e) => { s.wot = e.target.checked; }; $('#co-wet', el).onchange = (e) => { s.wet = e.target.checked; };
      $('#co-go', el).onclick = () => { const c = app.S.car; if (!engOff(app) || s.busy) return; if (!need(!c.batDisc && c.soc > 0.2, app, L('Batterie fehlt oder ist leer.', 'АКБ отключена или разряжена.'))) return; app.use('comp'); s.busy = true; const p = c.compression(s.cyl, s), lab = `${L('Zyl. ', 'Цил. ')}${s.cyl}${s.wet ? L(' nass', ' с маслом') : ''}${s.wot ? '' : L(' (Drossel zu)', ' (дроссель закрыт)')}`; let n = 0; const iv = setInterval(() => { n++; const e = $('#co-g', el); if (e) e.innerHTML = dial(p * (1 - Math.exp(-n / 2)), 20, 'bar', { n: 5 }); if (n >= 10) { clearInterval(iv); s.busy = false; s.r[lab] = p; if (e) tab(); app.spend(3); app.log('comp', lab, fmt(p) + ' bar'); } }, 220); };
    },
  };
  const leak = {
    n: { de: 'Druckverlusttester', ru: 'Тестер утечек' }, aw: 8,
    init: (app) => { app.S.le = app.S.le || { cyl: 1 }; },
    html: (app) => `${seg('le', [1, 2, 3, 4].map((k) => [String(k), L('Zyl. ', 'Цил. ') + k]), String(app.S.le.cyl))}<div class="gauge" id="le-g">${dial(0, 100, '%', { n: 5, d: 0 })}</div><div class="row">${btn('le-go', L('Kolben auf Zünd-OT, Druck aufgeben', 'Поршень в ВМТ, подать давление'), 'pri')}</div><p id="le-r"></p><p class="note">${L('Bis etwa 20 % gilt als unauffällig. Danach auf Strömungsgeräusche hören.', 'До 20 % считается нормой. Далее слушать, где выходит воздух.')}</p>`,
    bind(app, el) { bindSeg(el, 'le', (v) => { app.S.le.cyl = +v; }); $('#le-go', el).onclick = () => { if (!engOff(app)) return; app.use('leak'); const k = app.S.le.cyl, r = app.S.car.leakdown(k); $('#le-g', el).innerHTML = dial(r.pct, 100, '%', { n: 5, d: 0 }); const w = { rings: L('Zischen am Öleinfüllstutzen (Kolbenringe).', 'Шипение в маслозаливной горловине (кольца).'), exhaust: L('Zischen am Auspuff (Auslassventil).', 'Шипение в выхлопе (выпускной клапан).') }[r.cause] || L('Kein auffälliges Geräusch.', 'Характерного шума нет.'); $('#le-r', el).textContent = w; app.spend(4); app.log('leak', L('Zyl. ', 'Цил. ') + k, `${fmt(r.pct, 0)} %, ${w}`); }; },
  };
  const gas = {
    n: { de: 'Abgastester (AU)', ru: 'Газоанализатор (AU)' }, aw: 4,
    init: (app) => { app.S.ga = app.S.ga || { v: { co: 0, co2: 0, hc: 0, o2: 20.9 } }; },
    html: () => `<table class="live big" id="ga-t"></table><div class="row">${btn('ga-log', L('Werte notieren', 'Записать значения'), 'pri')}</div><p id="ga-v"></p><p class="note">${L('Bewertung bei erhöhtem Leerlauf 2500 bis 3000 1/min, Motor betriebswarm. Orientierung ohne Herstellerangabe: CO ≤ 0,2 Vol.-%, Lambda 0,97 bis 1,03. Herstellerwerte haben Vorrang.', 'Оценка на повышенных холостых 2500–3000 об/мин, двигатель прогрет. Ориентир без данных производителя: CO ≤ 0,2 об.%, лямбда 0,97–1,03. Данные производителя имеют приоритет.')}</p>`,
    bind(app, el) { $('#ga-log', el).onclick = () => { const v = app.S.ga.v; app.log('gas', app.cond(), `CO ${fmt(v.co, 2)} %, CO₂ ${fmt(v.co2)} %, HC ${fmt(v.hc, 0)} ppm, O₂ ${fmt(v.o2, 2)} %, λ ${v.lam ? fmt(v.lam, 3) : '–'}`); }; },
    tick(app, el) {
      app.use('gas'); const c = app.S.car, g = c.gas(), v = app.S.ga.v; for (const k of ['co', 'co2', 'hc', 'o2']) v[k] += (g[k] - v[k]) * 0.12; // Laufzeit der Messgasstrecke
      v.lam = v.co2 > 3 ? Car.brettschneider(v.co, v.co2, v.hc, v.o2) : null;
      $('#ga-t', el).innerHTML = row('CO', fmt(v.co, 2) + ' Vol.-%') + row('CO₂', fmt(v.co2) + ' Vol.-%') + row('HC', fmt(v.hc, 0) + ' ppm') + row('O₂', fmt(v.o2, 2) + ' Vol.-%') + row('λ (Brettschneider)', v.lam ? fmt(v.lam, 3) : '–') + row(L('Drehzahl', 'Обороты'), fmt(c.rpm, 0) + ' 1/min');
      const ok = c.rpm >= 2400 && c.rpm <= 3100 && c.Tc > 78 && c.Tcat > 330; $('#ga-v', el).innerHTML = !ok ? L('Prüfbedingung nicht erfüllt (Drehzahl, Motor- oder Kattemperatur).', 'Условия проверки не выполнены (обороты, температура двигателя или катализатора).') : v.lam && v.co <= 0.2 && v.lam >= 0.97 && v.lam <= 1.03 ? `<b class="good">${L('Werte in Ordnung', 'Значения в норме')}</b>` : `<b class="bad">${L('Werte außerhalb der Grenzen', 'Значения вне пределов')}</b>`;
    },
  };
  const smoke = {
    n: { de: 'Nebelmaschine', ru: 'Дымогенератор' }, aw: 6,
    html: () => `<p>${L('Prüfnebel mit geringem Überdruck einleiten in:', 'Подать дым с небольшим давлением в:')}</p><div class="row">${btn('sm-in', L('Saugrohr', 'Впуск'))}${btn('sm-bo', L('Ladeluftstrecke', 'Тракт наддува'))}${btn('sm-ex', L('Abgasanlage', 'Выпуск'))}</div><div id="sm-r"></div>`,
    bind(app, el) { const go = (z, f, a, b) => { if (!engOff(app)) return; app.use('smoke'); app.spend(5); const r = f ? a : b; $('#sm-r', el).innerHTML = `<div class="smoke ${f ? 'on' : ''}"><i></i><i></i><i></i></div><p class="${f ? 'bad' : 'good'}">${r}</p>`; app.log('smoke', z, r); }, P = () => app.S.car.P, dicht = () => L('Kein Nebelaustritt, System dicht.', 'Дым не выходит, система герметична.');
      $('#sm-in', el).onclick = () => go(L('Saugrohr', 'Впуск'), P().leak > 1, L('Nebel tritt an der Ansaugkrümmerdichtung aus.', 'Дым выходит у прокладки впускного коллектора.'), dicht()); $('#sm-bo', el).onclick = () => go(L('Ladeluftstrecke', 'Тракт наддува'), P().boostLeak > 5, L('Nebel tritt am Ladeluftschlauch aus.', 'Дым выходит из патрубка наддува.'), dicht()); $('#sm-ex', el).onclick = () => go(L('Abgasanlage', 'Выпуск'), P().exLeak > 0.02, L('Nebel tritt hinter dem Katalysator aus.', 'Дым выходит за катализатором.'), dicht()); },
  };
  const ir = {
    n: { de: 'Infrarotthermometer', ru: 'ИК-термометр' }, aw: 1,
    init: (app) => { app.S.ir = app.S.ir || 'eng'; },
    pts: (app) => { const c = app.S.car, drag = app.S.rolled || 0; return { eng: [L('Zylinderkopf', 'Головка блока'), c.Tc - 2], hose: [L('Kühlerschlauch oben', 'Верхний патрубок'), c.Those], cat: [L('Katalysatorgehäuse', 'Корпус катализатора'), c.amb + (c.Tcat - c.amb) * 0.55], glove: [L('Handschuhfachlampe', 'Лампа перчаточного ящика'), c.P.sleep.F4 ? 58 : c.amb], vr: [L('Bremsscheibe VR', 'Диск ПП'), c.amb + 34 * drag + c.P.drag[1] * 300 * drag], vl: [L('Bremsscheibe VL', 'Диск ПЛ'), c.amb + 35 * drag], hl: [L('Bremsscheibe HL', 'Диск ЗЛ'), c.amb + 26 * drag], hr: [L('Bremsscheibe HR', 'Диск ЗП'), c.amb + 27 * drag + c.P.drag[3] * 420 * drag] }; },
    html: (app) => `<label>${L('Messfleck', 'Точка измерения')}<select id="ir-p">${Object.entries(ir.pts(app)).map(([k, v]) => `<option value="${k}" ${k === app.S.ir ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></label><div class="screen"><span>ε 0,95</span><div id="ir-l"></div><span>°C</span></div><div class="row">${btn('ir-log', L('Wert notieren', 'Записать значение'), 'pri')}</div><p class="note">${L('Bremsscheiben werden erst nach einer Probefahrt aussagekräftig (Rollenprüfstand mit Last).', 'Диски показательны только после пробной поездки (роликовый стенд с нагрузкой).')}</p>`,
    bind(app, el) { $('#ir-p', el).onchange = (e) => { app.S.ir = e.target.value; }; $('#ir-log', el).onclick = () => { const p = ir.pts(app)[app.S.ir]; app.log('ir', p[0], fmt(p[1], 0) + ' °C'); }; },
    tick(app, el) { app.use('ir'); $('#ir-l', el).innerHTML = lcd(fmt(ir.pts(app)[app.S.ir][1] + Math.random() * 0.6, 1)); },
  };
  const brake = {
    n: { de: 'Rollenbremsprüfstand', ru: 'Тормозной стенд' }, aw: 6,
    init: (app) => { app.S.br = app.S.br || { ax: 'v', foot: 0, hand: 0, pk: {} }; },
    html: (app) => `${seg('br', [['v', L('Vorderachse', 'Передняя ось')], ['h', L('Hinterachse', 'Задняя ось')]], app.S.br.ax)}<div class="two" id="br-g"></div><label>${L('Pedalkraft', 'Усилие на педали')} <output id="br-fo"></output><input type="range" id="br-f" min="0" max="350" step="5" value="${app.S.br.foot}"></label><label>${L('Feststellbremse', 'Стояночный тормоз')}<input type="range" id="br-h" min="0" max="100" value="${app.S.br.hand}"></label><div class="row">${btn('br-log', L('Achse übernehmen', 'Сохранить ось'), 'pri')}</div><table class="live" id="br-t"></table><p class="note">${L('HU-Bremsenrichtlinie, Pkw M1 ab Erstzulassung 01.01.2012: Betriebsbremse ≥ 58 %, davor ≥ 50 %. Feststellbremse ≥ 16 %. Unterschied je Achse ≤ 25 %. Vereinfachung: Abbremsung mit Prüfgewicht 1395 kg gerechnet.', 'HU-Bremsenrichtlinie, M1 с первой регистрацией от 01.01.2012: рабочий тормоз ≥ 58 %, ранее ≥ 50 %. Стояночный ≥ 16 %. Разница по оси ≤ 25 %. Упрощение: расчёт на массу 1395 кг.')}</p>`,
    bind(app, el) { const s = app.S.br; bindSeg(el, 'br', (v) => { s.ax = v; }); $('#br-f', el).oninput = (e) => { s.foot = +e.target.value; }; $('#br-h', el).oninput = (e) => { s.hand = +e.target.value; };
      $('#br-log', el).onclick = () => { const F = app.S.car.brakes(s.foot, s.hand / 100), p = s.ax === 'v' ? [F[0], F[1]] : [F[2], F[3]]; const kind = s.foot > 20 ? 'B' : s.hand > 5 ? 'F' : 'R'; s.pk[kind + s.ax] = [...p, s.foot]; app.spend(1); const un = Math.abs(p[0] - p[1]) / Math.max(...p) * 100; app.log('brake', `${s.ax === 'v' ? L('VA', 'ПО') : L('HA', 'ЗО')} ${{ B: L('Betriebsbremse', 'рабочий'), F: L('Feststellbremse', 'стояночный'), R: L('Rollwiderstand', 'сопротивление качению') }[kind]}`, `L ${fmt(p[0], 2)} kN, R ${fmt(p[1], 2)} kN, Δ ${fmt(un, 0)} %`); }; },
    tick(app, el) { const s = app.S.br, c = app.S.car; app.use('brake'); const F = c.brakes(s.foot, s.hand / 100).map((x) => x * (1 + 0.015 * Math.sin(c.t * 9))), p = s.ax === 'v' ? [F[0], F[1]] : [F[2], F[3]]; $('#br-g', el).innerHTML = dial(p[0], 5, 'kN L', { n: 5, d: 2 }) + dial(p[1], 5, 'kN R', { n: 5, d: 2 }); $('#br-fo', el).textContent = s.foot + ' N'; const k = s.pk, W = Car.MASS * 9.81 / 1000; let h = row(L('Unterschied aktuell', 'Разница сейчас'), Math.max(...p) > 0.15 ? fmt(Math.abs(p[0] - p[1]) / Math.max(...p) * 100, 0) + ' %' : '–'); if (k.Bv && k.Bh) { const z = (k.Bv[0] + k.Bv[1] + k.Bh[0] + k.Bh[1]) / W * 100; h += row(L('Abbremsung Betriebsbremse', 'Коэфф. рабочего тормоза'), `<b class="${z >= 58 ? 'good' : 'bad'}">${fmt(z, 0)} %</b> (${k.Bv[2]} / ${k.Bh[2]} N)`); } if (k.Fh) { const z = (k.Fh[0] + k.Fh[1]) / W * 100; h += row(L('Abbremsung Feststellbremse', 'Коэфф. стояночного'), `<b class="${z >= 16 ? 'good' : 'bad'}">${fmt(z, 0)} %</b>`); } $('#br-t', el).innerHTML = h; },
  };
  const gauge = {
    n: { de: 'Messschieber / Bremsscheiben-Messschraube', ru: 'Штангенциркуль / микрометр дисков' }, aw: 6,
    html: () => `<div class="row">${btn('ga-go', L('Räder abbauen und messen', 'Снять колёса и измерить'), 'pri')}</div><div id="ga-r"></div>`,
    bind(app, el) { $('#ga-go', el).onclick = () => { if (!engOff(app)) return; app.use('gauge'); app.spend(8); const P = app.S.car.P, n = K.lang === 'ru' ? ['ПЛ', 'ПП', 'ЗЛ', 'ЗП'] : ['VL', 'VR', 'HL', 'HR'], d = [22, 22, 8, 8]; $('#ga-r', el).innerHTML = `<table class="live"><tr><th></th><th>${L('Scheibe', 'Диск')}</th><th>${L('min.', 'мин.')}</th><th>${L('Belag', 'Колодка')}</th></tr>${n.map((x, i) => `<tr><td>${x}</td><td class="${P.discs[i] < d[i] ? 'bad' : ''}">${fmt(P.discs[i])} mm</td><td>${fmt(d[i])}</td><td class="${P.pads[i] < 2 ? 'bad' : ''}">${fmt(P.pads[i])} mm</td></tr>`).join('')}</table>`; app.log('gauge', L('Scheiben / Beläge', 'Диски / колодки'), n.map((x, i) => `${x} ${fmt(P.discs[i])}/${fmt(P.pads[i])}`).join('; ') + ' mm'); }; },
  };
  const fluid = {
    n: { de: 'Bremsflüssigkeitstester', ru: 'Тестер тормозной жидкости' }, aw: 1,
    html: () => `<p>${L('Siedepunktmessung durch Erhitzen einer Probe im Ausgleichsbehälter.', 'Измерение температуры кипения нагревом пробы в бачке.')}</p><div class="row">${btn('fl-go', L('Messen', 'Измерить'), 'pri')}</div><div class="screen"><span>DOT 4</span><div id="fl-l">${lcd('---')}</div><span>°C</span></div><p class="note">${L('DOT 4: Trockensiedepunkt mindestens 230 °C, Nasssiedepunkt mindestens 155 °C.', 'DOT 4: сухая точка кипения не ниже 230 °C, увлажнённая не ниже 155 °C.')}</p>`,
    bind(app, el) { $('#fl-go', el).onclick = () => { app.use('fluid'); app.spend(1); const v = app.S.car.P.fluidT; $('#fl-l', el).innerHTML = lcd(String(v)); app.log('fluid', L('Siedepunkt', 'Температура кипения'), v + ' °C'); }; },
  };
  K.TOOLS = { dmm, clamp: clampT, scope, obd, bat, fuel, comp, leak, gas, smoke, ir, brake, gauge, fluid };
  K.TOOLN = { vis: { de: 'Sichtprüfung', ru: 'Осмотр' }, swap: { de: 'Quertausch', ru: 'Перестановка' }, iso: { de: 'Isolationsmessgerät', ru: 'Измеритель изоляции' }, rep: { de: 'Reparatur', ru: 'Ремонт' }, hv: { de: 'Hochvolt', ru: 'Высокое напряжение' }, ...Object.fromEntries(Object.entries(K.TOOLS).map(([k, v]) => [k, v.n])) };
})(globalThis);
