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
  const VD = [0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100];
  const tbT = (s) => s >= 1 ? s + ' s' : s >= 1e-3 ? +(s * 1e3).toPrecision(2) + ' ms' : +(s * 1e6).toPrecision(2) + ' µs';
  const PRE = [['ckp', { de: 'Kurbelwellensensor', ru: 'Датчик коленвала' }, 11, [6, 6], [0, 0]], ['can', { de: 'CAN 500 kbit/s', ru: 'CAN 500 кбит/с' }, 3, [5, 5], [-3, -3]], ['crank', { de: 'Startstrom (relative Kompression)', ru: 'Ток стартера (относит. компрессия)' }, 14, [7, 6], [-3, 0], 'A'], ['coil', { de: 'Zündspule Primärstrom', ru: 'Первичный ток катушки' }, 8, [6, 6], [-3, -3]], ['inj', { de: 'Einspritzventil', ru: 'Форсунка' }, 8, [8, 5], [-3, -3]], ['kv', { de: 'Zündspannung sekundär', ru: 'Вторичное напряжение искры' }, 7, [7, 7], [-3, -3]], ['kl1', { de: 'Zündspule Klemme 1', ru: 'Катушка, клемма 1' }, 9, [10, 6], [-3, -3]], ['hall', { de: 'Hallgeber', ru: 'Датчик Холла' }, 13, [7, 7], [-2, -2]], ['o2', { de: 'Lambdasonden', ru: 'Лямбда-зонды' }, 16, [3, 3], [-3, -3]], ['abs', { de: 'Raddrehzahl', ru: 'Датчик скорости' }, 11, [4, 4], [0, -3]], ['rip', { de: 'Generatorwelligkeit (AC)', ru: 'Пульсации генератора (AC)' }, 9, [3, 3], [0, 0], 'AC']];
  const scope = {
    n: { de: 'Oszilloskop', ru: 'Осциллограф' }, aw: 2, plan: true, leads: ['c1', 'c1n', 'c2', 'c2n'], wide: true,
    init: (app) => { app.S.sc = app.S.sc || { tb: 10, run: true, trig: 1, lvl: 0.5, ch: [{ src: 'probe', vd: 6, off: 0, ac: false, on: true }, { src: 'probe', vd: 6, off: 0, ac: false, on: false }] }; },
    html(app) {
      const s = app.S.sc, ch = (i) => { const c = s.ch[i]; return `<fieldset class="ch ch${i + 1}"><legend><label class="ck"><input type="checkbox" id="sc-on${i}" ${c.on ? 'checked' : ''}> CH${i + 1}</label></legend><label>${L('Quelle', 'Источник')}<select id="sc-src${i}"><option value="probe">${L('Tastspitzen', 'Щупы')}</option>${K.clamps(app.S.car.V).map((q) => `<option value="${q.id}" ${c.src === q.id ? 'selected' : ''}>${q.unit === 'kV' ? '' : L('Zange: ', 'Клещи: ')}${T(q.n)}</option>`).join('')}</select></label><div class="step"><button type="button" id="sc-vm${i}" aria-label="V/div −">−</button><output id="sc-vd${i}"></output><button type="button" id="sc-vp${i}" aria-label="V/div +">+</button></div><div class="step"><button type="button" id="sc-dn${i}" aria-label="${L('nach unten', 'вниз')}">▼</button><output>${L('Lage', 'Положение')}</output><button type="button" id="sc-up${i}" aria-label="${L('nach oben', 'вверх')}">▲</button></div><label class="ck"><input type="checkbox" id="sc-ac${i}" ${c.ac ? 'checked' : ''}> AC</label></fieldset>`; };
      return `<div class="scope"><canvas id="sc-cv" width="1600" height="960"></canvas><div class="row"><div class="step"><button type="button" id="sc-tm" aria-label="${L('Zeitbasis kleiner', 'Развёртка меньше')}">−</button><output id="sc-tb"></output><button type="button" id="sc-tp" aria-label="${L('Zeitbasis größer', 'Развёртка больше')}">+</button></div>${btn('sc-auto', L('Auto-Setup', 'Автонастройка'))}${btn('sc-run', 'Run/Stop')}<label>Trigger<select id="sc-tr"><option value="1">CH1 ↑</option><option value="-1">CH1 ↓</option><option value="2">CH2 ↑</option><option value="-2">CH2 ↓</option><option value="0">${L('Auto', 'Авто')}</option></select></label><label>${L('Voreinstellung', 'Настройка')}<select id="sc-pre"><option value="">–</option>${PRE.map((p) => `<option value="${p[0]}">${T(p[1])}</option>`).join('')}</select></label>${btn('sc-log', L('Oszillogramm notieren', 'Записать осциллограмму'), 'pri')}</div><div class="chs">${ch(0)}${ch(1)}</div></div>${leads(app, [['c1', 'CH1 +'], ['c1n', 'CH1 −'], ['c2', 'CH2 +'], ['c2n', 'CH2 −']])}`;
    },
    bind(app, el) {
      const s = app.S.sc; bindLeads(app, el); $('#sc-tr', el).value = s.trig * (s.edge || 1);
      const st = (id, f) => { $(id, el).onclick = f; };
      st('#sc-tm', () => { s.tb = Math.max(0, s.tb - 1); }); st('#sc-tp', () => { s.tb = Math.min(TB.length - 1, s.tb + 1); }); st('#sc-run', () => { s.run = !s.run; }); st('#sc-auto', () => { scope.auto(app); $('#sc-tr', el).value = 1; s.ch.forEach((c, i) => { $('#sc-ac' + i, el).checked = c.ac; }); }); $('#sc-tr', el).onchange = (e) => { s.trig = Math.abs(+e.target.value); s.edge = +e.target.value < 0 ? -1 : 1; };
      $('#sc-pre', el).onchange = (e) => { const p = PRE.find((x) => x[0] === e.target.value); if (!p) return; s.tb = p[2]; s.ch.forEach((c, i) => { c.vd = p[3][i]; c.off = p[4][i]; c.ac = p[5] === 'AC'; $('#sc-ac' + i, el).checked = c.ac; }); if (p[5] === 'A') { s.ch[0].src = 'bat'; $('#sc-src0', el).value = 'bat'; } };
      s.ch.forEach((c, i) => { $('#sc-on' + i, el).onchange = (e) => { c.on = e.target.checked; }; $('#sc-src' + i, el).onchange = (e) => { c.src = e.target.value; c.on = true; $('#sc-on' + i, el).checked = true; }; st('#sc-vm' + i, () => { c.vd = Math.max(0, c.vd - 1); }); st('#sc-vp' + i, () => { c.vd = Math.min(VD.length - 1, c.vd + 1); }); st('#sc-dn' + i, () => { c.off = Math.max(-4, c.off - 1); }); st('#sc-up' + i, () => { c.off = Math.min(4, c.off + 1); }); $('#sc-ac' + i, el).onchange = (e) => { c.ac = e.target.checked; }; });
      st('#sc-log', () => { const m = s.meas || []; app.log('scope', s.ch.map((c, i) => c.on ? `CH${i + 1}: ${scope.label(app, i)}` : '').filter(Boolean).join('; '), m.filter(Boolean).join(' | ') || '–'); });
    },
    /** Auto-Setup wie am echten Gerät: Empfindlichkeit, Nulllage und Zeitbasis nach dem Signal wählen */
    auto(app) {
      const s = app.S.sc, car = app.S.car; let per = 0; s.run = true; s.trig = 1; s.edge = 1;
      s.ch.forEach((c, i) => {
        const g = scope.fn(app, i); if (!g) return; c.ac = false; const k = c.src === 'bat' ? 10 : 1; let lo = 1e9, hi = -1e9, f = 0;
        for (const span of [1e-4, 6e-3, Math.max(0.3, car.rpm > 40 ? 250 / car.rpm : 0)]) { const M = 3000, y = Array.from({ length: M }, (_, n) => g(car.t + n * span / M)); lo = Math.min(...y); hi = Math.max(...y); if (hi - lo < 0.05) continue; const m = (lo + hi) / 2, h = (hi - lo) * 0.2; let up = y[0] > m, n = 0, a = 0, b = 0; for (let q = 1; q < M; q++) if (!up && y[q] > m + h) { up = true; n++; a = a || q; b = q; } else if (up && y[q] < m - h) up = false; if (n > 2) { f = (n - 1) / ((b - a) * span / M); break; } }
        const pos = lo > -0.12 * Math.max(hi, 0.01), need = pos ? Math.max(hi, 0.05) / 6 : Math.max(hi, -lo) / 3.4; c.off = pos ? -3 : 0; const q = VD.findIndex((v) => v * k >= need); c.vd = q < 0 ? VD.length - 1 : q; if (f && !per) per = 1 / f;
      });
      const w = per ? per * 3.5 / 10 : 5e-3, n = TB.findIndex((v) => v >= w); s.tb = n < 0 ? TB.length - 1 : n;
    },
    label(app, i) { const c = app.S.sc.ch[i]; if (c.src !== 'probe') return T(K.clamps(app.S.car.V).find((q) => q.id === c.src).n); const a = app.S.leads[i ? 'c2' : 'c1']; return a ? `${K.nodeName(a)} → ${K.nodeName(app.S.leads[i ? 'c2n' : 'c1n'])}` : '–'; },
    fn(app, i) {
      const { S } = app, c = S.sc.ch[i], car = S.car; if (!c.on) return null; if (c.src !== 'probe') { const q = K.clamps(car.V).find((x) => x.id === c.src); return (t) => q.f(car, t); }
      const a = S.leads[i ? 'c2' : 'c1'], b = S.leads[i ? 'c2n' : 'c1n']; if (!a) return null; const ref = b || 'BAT-'; return (t) => K.nodeU(car, a, t) - K.nodeU(car, ref, t);
    },
    tick(app, el) {
      const s = app.S.sc, car = app.S.car, cv = $('#sc-cv', el), x = cv.getContext('2d'), W = 800, H = 480, tb = TB[s.tb], win = tb * 10, N = 800;
      $('#sc-tb', el).textContent = tbT(tb) + '/div'; s.ch.forEach((c, i) => { $('#sc-vd' + i, el).textContent = c.src === 'probe' ? VD[c.vd] + ' V/div' : VD[c.vd] * (c.src === 'bat' ? 10 : 1) + (/^KV/.test(c.src) ? ' kV/div' : ' A/div'); }); $('#sc-run', el).classList.toggle('stop', !s.run);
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
      s.meas = []; const fk = 800 / (cv.clientWidth || 800), fz = Math.max(19, 13 * fk);
      s.ch.forEach((c, i) => {
        const g = f[i]; if (!g) { s.meas[i] = ''; return; } const y = new Float64Array(N); let m = 0, lo = 1e9, hi = -1e9; for (let k = 0; k < N; k++) { y[k] = g(t0 + k * win / N); m += y[k]; lo = Math.min(lo, y[k]); hi = Math.max(hi, y[k]); } m /= N; const dc = c.ac ? m : 0, un = c.src === 'probe' ? 'V' : /^KV/.test(c.src) ? 'kV' : 'A', q = VD[c.vd] * (c.src === 'bat' ? 10 : 1);
        x.strokeStyle = i ? '#6cc4ff' : '#ffd84a'; x.lineWidth = 2; x.beginPath(); for (let k = 0; k < N; k++) { const Y = clamp(240 - c.off * 60 - (y[k] - dc) / q * 60, -5, H + 5); k ? x.lineTo(k, Y) : x.moveTo(k, Y); } x.stroke();
        const z = 240 - c.off * 60; x.fillStyle = x.strokeStyle; x.beginPath(); x.moveTo(0, z - 7); x.lineTo(11, z); x.lineTo(0, z + 7); x.fill();
        let cr = 0, first = -1, last = -1; const lv = (lo + hi) / 2, hy = (hi - lo) * 0.15; let st = y[0] > lv; for (let k = 1; k < N; k++) { if (!st && y[k] > lv + hy) { st = true; cr++; if (first < 0) first = k; last = k; } else if (st && y[k] < lv - hy) st = false; } const fr = cr > 1 && hi - lo > 0.04 ? (cr - 1) / ((last - first) * win / N) : 0;
        s.meas[i] = `CH${i + 1} max ${fmt(hi, 2)} min ${fmt(lo, 2)} ss ${fmt(hi - lo, 2)} ${un}${fr ? ` f ${fr > 1e3 ? fmt(fr / 1e3, 1) + ' kHz' : fmt(fr, 1) + ' Hz'}` : ''}`; x.font = `${fz}px Barlow, sans-serif`; const mw = x.measureText(s.meas[i]).width; if (mw > 764) x.font = `${fz * 764 / mw}px Barlow, sans-serif`; x.fillText(s.meas[i], 18, i ? 466 : fz + 7);
        const top = (lo - dc) / q + c.off > 4, bot = (hi - dc) / q + c.off < -4; if (top || bot) { x.font = `600 ${fz}px Barlow, sans-serif`; x.textAlign = 'center'; x.fillText(top ? L('▲ Signal über dem Bild: Auto-Setup', '▲ сигнал выше экрана: автонастройка') : L('▼ Signal unter dem Bild: Auto-Setup', '▼ сигнал ниже экрана: автонастройка'), 400, top ? 90 + i * 40 : 400 - i * 40); x.textAlign = 'left'; }
      });
      if (!f[0] && !f[1]) { x.fillStyle = '#9fd8c4'; x.font = `${Math.max(20, 14 * fk)}px Barlow, sans-serif`; x.textAlign = 'center'; [L('Tastspitze CH1 im Stromlaufplan setzen', 'Установите щуп CH1 на схеме'), L('oder Stromzange als Quelle wählen.', 'или выберите клещи.')].forEach((q, i) => x.fillText(q, 400, 225 + i * Math.max(28, 19 * fk))); x.textAlign = 'left'; }
    },
  };

  /* ================= Diagnosetester ================= */
  const obd = {
    n: { de: 'Diagnosetester', ru: 'Диагностический тестер' }, aw: 2,
    init: (app) => { app.S.obd = app.S.obd || { on: false, tab: 'dtc' }; },
    html(app) { const o = app.S.obd; return `<div class="tablet"><div class="row">${btn('ob-con', o.on ? L('Tester abziehen', 'Отключить тестер') : L('An Diagnosebuchse anschließen', 'Подключить к разъёму'), o.on ? '' : 'pri')}</div>${seg('ob', [['dtc', L('Fehlerspeicher', 'Ошибки')], ['live', L('Messwerte', 'Параметры')], ['act', L('Stellglieder', 'Тест исполнит.')]], o.tab)}<div id="ob-body"></div></div>`; },
    bind(app, el) { const o = app.S.obd; bindSeg(el, 'ob', (v) => { o.tab = v; o.key = null; }); if (app.S.car.V.obd === 'none') $('#ob-con', el).disabled = true; $('#ob-con', el).onclick = () => { o.on = !o.on; app.S.car.tester = o.on; o.key = null; app.renderTool(); }; },
    tick(app, el) {
      const o = app.S.obd, c = app.S.car, B = $('#ob-body', el); let h = '';
      if (c.V.obd === 'none') h = `<p class="bad">${L('Dieses Fahrzeug hat keine Diagnoseschnittstelle. Prüfen mit Multimeter, Oszilloskop, Abgastester und Druckmessung.', 'У этого автомобиля нет диагностического интерфейса. Проверка мультиметром, осциллографом, газоанализатором и измерением давления.')}</p>`;
      else if (!o.on) h = `<p>${L('Kein Fahrzeug verbunden.', 'Автомобиль не подключён.')}</p>`;
      else if (c.batDisc || !c.fuseOk('F7')) h = `<p class="bad">${L('Keine Versorgung an Pin 16.', 'Нет питания на контакте 16.')}</p>`;
      else if (c.key === 0) h = `<p>${L('Zündung einschalten.', 'Включите зажигание.')}</p><p class="note">${L('Hinweis: Der angeschlossene Tester hält Gateway, Kombi und ABS wach.', 'Внимание: подключённый тестер не даёт уснуть шлюзу, приборам и ABS.')}</p>`;
      else if (!c.canOk()) h = `<p class="bad">${L('Keine Kommunikation mit den Steuergeräten. Datenbus prüfen.', 'Нет связи с блоками управления. Проверьте шину данных.')}</p>`;
      else {
        app.use('obd');
        if (o.tab === 'dtc') {
          h = [...c.dtc.values()].map((e) => `<li><b>${c.V.obd === 'kline' ? K.VAG[e.code] || e.code : e.code}</b> <span>${T(K.DTC[e.code])}</span><small>${e.active ? L('aktiv', 'активна') : L('sporadisch', 'спорадическая')} · ${L('Umgebung', 'условия')}: ${e.ff.rpm} 1/min, ${e.ff.tc} °C, ${e.ff.map} kPa, ${fmt(e.ff.u)} V, ${L('Korrektur', 'коррекция')} ${e.ff.trim} %</small></li>`).join('');
          h = `<ul class="dtc">${h || `<li>${L('Kein Fehler gespeichert.', 'Ошибок нет.')}</li>`}</ul>${!c.P.canKombi ? `<p class="bad">${L('Kombiinstrument antwortet nicht.', 'Комбинация приборов не отвечает.')}</p>` : ''}<div class="row">${btn('ob-log', L('Protokollieren', 'Записать'))}${btn('ob-clr', L('Fehler löschen', 'Стереть ошибки'))}</div>`;
        } else if (o.tab === 'live') {
          const w = (q) => c.P.absBad[q] ? 0 : c.P.absRing[q] && c.wheel ? c.wheel * (0.7 + 0.25 * Math.random()) : c.wheel, R = [];
          const V = c.V, ot = V.fuel === 'otto', A = (a, b, k) => R.push([a, b, k]);
          A(L('Motordrehzahl', 'Обороты'), fmt(c.ckpOk() ? c.rpm : 0, 0) + ' 1/min'); A(L('Kühlmittel', 'ОЖ'), fmt(c.ctsRead(), 0) + ' °C', 1); A(L('Bordspannung', 'Напряжение'), fmt(c.uBat, 1) + ' V');
          if (c.hasMaf) { A(L('Luftmasse', 'Расход воздуха'), fmt(c.mafMeas, 1) + ' g/s', 1); if (!ot) A(L('Luftmasse soll', 'Расход воздуха заданный'), c.running ? fmt(c.air * (1 - (c.Tc < 30 ? 0.05 : c.dyno && c.pedal > 0.05 ? Math.max(0.03, 0.3 - c.pedal * 0.5) : 0.35)), 1) + ' g/s' : '–', 1); }
          if (c.hasMap) { A(L('Saugrohr-/Ladedruck ist', 'Давление впуска факт.'), fmt(c.map, 0) + ' kPa', 1); A(L('Ladedruck soll', 'Наддув заданный'), c.boostSet ? fmt(c.boostSet, 0) + ' kPa' : '–', 1); A(ot ? L('Wastegate Tastverhältnis', 'Вестгейт, скважность') : L('Turboladerversteller', 'Привод геометрии турбины'), fmt(c.wgDuty, 0) + ' %', 1); }
          if (V.obd === 'obd2') A(L('Kraftstoff-Niederdruck', 'Низкое давление топлива'), fmt(c.pRail, 2) + ' bar', 1);
          if (V.hp) { A(L('Raildruck soll', 'Давление в рампе заданное'), fmt(c.hpSet, 0) + ' bar', 1); A(L('Raildruck ist', 'Давление в рампе факт.'), fmt(c.pHp, 0) + ' bar', 1); }
          if (V.inj !== 'ke') A(L('Einspritzzeit', 'Время впрыска'), fmt(c.inj, 2) + ' ms', V.inj !== 'none');
          if (ot) { A(L('Lambda', 'Лямбда'), c.running ? fmt(c.lamSens + (c.closed ? 0.012 * c.o2Osc() : 0), 3) : '–', 1); A(L('Gemischkorrektur kurz', 'Коррекция краткоср.'), fmt((c.stft + (c.closed ? 0.012 * c.o2Osc() : 0)) * 100, 1) + ' %', 1); A(L('Gemischadaption Leerlauf', 'Адаптация холостого'), fmt(c.lt.idle * 100, 1) + ' %', 1); A(L('Gemischadaption Teillast', 'Адаптация частичной'), fmt(c.lt.part * 100, 1) + ' %', 1);
            A(L('Sonde vor Kat', 'Зонд до кат.'), fmt(K.nodeU(c, 'O2A:3h', c.t) - c.net.v('ECU:gnd'), 2) + ' V'); if (V.o2 > 1) A(L('Sonde nach Kat', 'Зонд после кат.'), fmt(K.nodeU(c, 'O2B:3h', c.t) - c.net.v('ECU:gnd'), 2) + ' V'); }
          else { A(L('AGR-Ventil Stellung', 'Положение клапана EGR'), fmt(c.egrPos * 100, 0) + ' %', 1); A(L('Partikelfilter Beladung', 'Загрузка сажевого фильтра'), fmt(c.P.dpf * 100, 0) + ' %', 1); A(L('Partikelfilter Differenzdruck', 'Перепад на фильтре'), fmt(c.dpDpf, 0) + ' hPa', 1); A(L('Glühanlage', 'Накал'), c.glowOn ? L('aktiv', 'включён') : L('aus', 'выключен')); }
          if (V.obd === 'obd2') A(L(`Aussetzer Zyl. 1–${V.cyl}`, `Пропуски, цил. 1–${V.cyl}`), c.mfc.map((q) => Math.round(q)).join(' / '), 1);
          if (V.abs !== 'none') A(L('Rad VL / VR / HL / HR', 'Колёса ПЛ/ПП/ЗЛ/ЗП'), ['VL', 'VR', 'HL', 'HR'].map((q) => Math.round(w(q))).join(' / ') + ' km/h');
          if (V.haldex) A(L('Moment Hinterachse', 'Момент на задней оси'), c.haldexNm + ' Nm', 1);
          h = `<table class="live">${R.map((r) => row(r[0], r[1])).join('')}</table>`; o.live = R;
          h += `<div class="row">${btn('ob-log', L('Messwerte notieren', 'Записать параметры'), 'pri')}</div>`;
        } else h = `<p>${L('Zündung ein, Motor aus.', 'Зажигание включено, двигатель заглушен.')}</p><div class="row">${btn('ob-fp', L('Kraftstoffpumpe 10 s', 'Топливный насос 10 с'))}${btn('ob-fan', L('Lüfter', 'Вентилятор'))}${c.V.fuel === 'diesel' ? btn('ob-egr', L('AGR-Ventil', 'Клапан EGR')) : ''}</div><p class="note">${c.primeT > 0 ? L('Pumpe wird angesteuert.', 'Насос включён.') : ''}</p>`;
      }
      if (o.key !== h) { o.key = h; B.innerHTML = h; const q = (id, fn) => { const e = $(id, B); if (e) e.onclick = fn; };
        q('#ob-clr', () => { if (c.running) return app.say(L('Zum Löschen Motor abstellen, Zündung ein.', 'Для стирания заглушите двигатель, зажигание включено.'), 1); c.clearDtc(); app.S.cleared = true; o.key = null; app.log('obd', L('Fehlerspeicher', 'Память ошибок'), L('gelöscht', 'стёрта')); });
        q('#ob-log', () => { if (o.tab === 'dtc') app.log('obd', L('Fehlerspeicher', 'Память ошибок'), [...c.dtc.keys()].join(', ') || L('leer', 'пусто')); else app.log('obd', L('Messwerte', 'Параметры') + ` (${app.cond()})`, o.live.filter((q) => q[2]).map((r) => `${r[0]} ${r[1]}`).join('; ')); });
        q('#ob-egr', () => { const ok = !c.P.egr, m = ok ? L('AGR-Ventil: Soll 0 / 100 %, Ist folgt.', 'Клапан EGR: задано 0 / 100 %, факт следует.') : L('AGR-Ventil: Soll 0 %, Ist 50 %. Ventil folgt nicht.', 'Клапан EGR: задано 0 %, факт 50 %. Клапан не следует.'); app.log('obd', L('Stellgliedtest', 'Тест исполнительных'), m); app.say(m, !ok); }); q('#ob-fp', () => { if (c.running) return; c.primeT = 10; }); q('#ob-fan', () => app.say(L('Lüfter läuft an: Ansteuerung in Ordnung.', 'Вентилятор включился: управление исправно.'))); }
    },
  };

  /* ================= Stromzange ================= */
  const clampT = {
    n: { de: 'Stromzange', ru: 'Токовые клещи' }, aw: 1,
    init: (app) => { app.S.cl = app.S.cl || { at: 'bat', zero: false, off: 0.18 }; },
    pts: (app) => { const v = app.S.car.V; return [['bat', L('Batteriemassekabel', 'Массовый провод АКБ')], ['genCable', L('Generator B+', 'Генератор B+')], ['st30', L('Starterleitung Kl. 30', 'Провод стартера кл. 30')], ['FP', L('Kraftstoffpumpe', 'Топливный насос')], ['LPL', L('Lampe links', 'Лампа левая')], ['LPR', L('Lampe rechts', 'Лампа правая')], ['F18', L('Glühkerzen gesamt', 'Свечи накаливания, всего')], ['HX', L('Pumpe Allradkupplung', 'Насос муфты')], ...['F1', 'F2', 'F3', 'F4', 'F5', 'F24'].map((f) => [f, `${L('Leitung', 'Провод')} ${f}: ${T(Car.FUSES[f].n)}`])].filter(([k]) => k === 'FP' ? v.pump === 'el' : k === 'HX' ? v.haldex : !Car.FUSES[k] || app.S.car.hasFuse(k)); },
    html(app) { return `<div class="clampm"><label>${L('Zange umschließt', 'Клещи охватывают')}<select id="cl-at">${clampT.pts(app).map(([v, t]) => `<option value="${v}" ${v === app.S.cl.at ? 'selected' : ''}>${t}</option>`).join('')}</select></label><div class="screen"><span>DC A</span><div id="cl-lcd"></div><span>A</span></div><div class="row">${btn('cl-zero', L('Nullabgleich', 'Обнулить'))}${btn('cl-log', L('Wert notieren', 'Записать значение'), 'pri')}</div><p class="note">${L('Gleichstromzangen driften. Vor der Ruhestrommessung mit geöffneter Umgebung nullen.', 'Клещи постоянного тока имеют дрейф. Перед измерением тока покоя обнулить.')}</p></div>`; },
    bind(app, el) { const s = app.S.cl; $('#cl-at', el).onchange = (e) => { s.at = e.target.value; }; $('#cl-zero', el).onclick = () => { s.zero = true; s.off = 0; }; $('#cl-log', el).onclick = () => app.log('clamp', clampT.pts(app).find((p) => p[0] === s.at)[1], fmt(s.val, 2) + ' A' + (s.zero ? '' : L(' (ohne Nullabgleich)', ' (без обнуления)'))); },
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
    html: (app) => { const v = app.S.car.V, d = v.pLow < 2 ? 2 : 1; return `<div class="gauge" id="fu-g"></div><p>${v.hp ? L('Anschluss im Niederdruckkreis vor der Hochdruckpumpe. ', 'Подключён к контуру низкого давления перед ТНВД. ') : v.pump === 'mech' ? L('Anschluss zwischen mechanischer Pumpe und Vergaser. ', 'Подключён между механическим насосом и карбюратором. ') : L('Anschluss an der Kraftstoffleitung am Motor. ', 'Подключён к топливной магистрали у двигателя. ')}${L('Soll', 'Норма')} ${fmt(v.pLow, d)} bar ± 5 %, ${L('auch unter Last. Hochdruck nie mit dem Manometer messen, nur über den Raildrucksensor.', 'также под нагрузкой. Высокое давление манометром не измерять, только по датчику рампы.')}</p><div class="row">${btn('fu-log', L('Wert notieren', 'Записать значение'), 'pri')}</div>`; },
    bind(app, el) { $('#fu-log', el).onclick = () => app.log('fuel', L('Kraftstoffdruck', 'Давление топлива') + ` (${app.cond()})`, fmt(app.S.car.pRail, 2) + ' bar'); },
    tick(app, el) { app.use('fuel'); const e = $('#fu-g', el), h = (() => { const v = app.S.car.V.pLow, m = v < 0.5 ? 0.5 : v < 2 ? 2 : v < 4.6 ? 6 : 8; return dial(Math.round(app.S.car.pRail / m * 150) / 150 * m, m, 'bar', { n: m === 0.5 ? 5 : m === 2 ? 4 : m === 6 ? 6 : 4, d: 2 }); })(); if (e._h !== h) e.innerHTML = e._h = h; },
  };
  const comp = {
    n: { de: 'Kompressionsprüfer', ru: 'Компрессометр' }, aw: 8,
    init: (app) => { app.S.co = app.S.co || { cyl: 1, wot: true, wet: false, r: {} }; },
    html(app) { const s = app.S.co; return `${seg('co', app.S.car.cyls.map((k) => [String(k), L('Zyl. ', 'Цил. ') + k]), String(s.cyl))}<div class="gauge" id="co-g">${dial(0, app.S.car.V.comp > 20 ? 40 : 20, 'bar', { n: 5 })}</div><label class="ck"><input type="checkbox" id="co-wot" ${s.wot ? 'checked' : ''}> ${L('Drosselklappe voll geöffnet', 'Дроссель полностью открыт')}</label><label class="ck"><input type="checkbox" id="co-wet" ${s.wet ? 'checked' : ''}> ${L('Nassprüfung (ca. 10 ml Öl)', 'С маслом (около 10 мл)')}</label><div class="row">${btn('co-go', L('5 s durchdrehen', 'Прокрутить 5 с'), 'pri')}</div><table class="live" id="co-t"></table><p class="note">${L(`Soll etwa ${fmt(app.S.car.V.comp, 0)} bar, höchstens ${app.S.car.V.comp > 20 ? 5 : 3} bar Unterschied. Zündung und Einspritzung sind für die Prüfung stillgelegt.`, `Норма около ${fmt(app.S.car.V.comp, 0)} бар, разница не более ${app.S.car.V.comp > 20 ? 5 : 3} бар. Зажигание и впрыск на время проверки отключены.`)}</p>`; },
    bind(app, el) {
      const s = app.S.co, tab = () => { $('#co-t', el).innerHTML = Object.entries(s.r).map(([k, v]) => row(k, fmt(v) + ' bar')).join(''); }; tab();
      bindSeg(el, 'co', (v) => { s.cyl = +v; }); $('#co-wot', el).onchange = (e) => { s.wot = e.target.checked; }; $('#co-wet', el).onchange = (e) => { s.wet = e.target.checked; };
      $('#co-go', el).onclick = () => { const c = app.S.car; if (!engOff(app) || s.busy) return; if (!need(!c.batDisc && c.soc > 0.2, app, L('Batterie fehlt oder ist leer.', 'АКБ отключена или разряжена.'))) return; app.use('comp'); s.busy = true; const p = c.compression(s.cyl, s), lab = `${L('Zyl. ', 'Цил. ')}${s.cyl}${s.wet ? L(' nass', ' с маслом') : ''}${s.wot ? '' : L(' (Drossel zu)', ' (дроссель закрыт)')}`; let n = 0; const iv = setInterval(() => { n++; const e = $('#co-g', el); if (e) e.innerHTML = dial(p * (1 - Math.exp(-n / 2)), c.V.comp > 20 ? 40 : 20, 'bar', { n: 5 }); if (n >= 10) { clearInterval(iv); s.busy = false; s.r[lab] = p; if (e) tab(); app.spend(3); app.log('comp', lab, fmt(p) + ' bar'); } }, 220); };
    },
  };
  const leak = {
    n: { de: 'Druckverlusttester', ru: 'Тестер утечек' }, aw: 8,
    init: (app) => { app.S.le = app.S.le || { cyl: 1 }; },
    html: (app) => `${seg('le', app.S.car.cyls.map((k) => [String(k), L('Zyl. ', 'Цил. ') + k]), String(app.S.le.cyl))}<div class="gauge" id="le-g">${dial(0, 100, '%', { n: 5, d: 0 })}</div><div class="row">${btn('le-go', L('Kolben auf Zünd-OT, Druck aufgeben', 'Поршень в ВМТ, подать давление'), 'pri')}</div><p id="le-r"></p><p class="note">${L('Bis etwa 20 % gilt als unauffällig. Danach auf Strömungsgeräusche hören.', 'До 20 % считается нормой. Далее слушать, где выходит воздух.')}</p>`,
    bind(app, el) { bindSeg(el, 'le', (v) => { app.S.le.cyl = +v; }); $('#le-go', el).onclick = () => { if (!engOff(app)) return; app.use('leak'); const k = app.S.le.cyl, r = app.S.car.leakdown(k); $('#le-g', el).innerHTML = dial(r.pct, 100, '%', { n: 5, d: 0 }); const w = { rings: L('Zischen am Öleinfüllstutzen (Kolbenringe).', 'Шипение в маслозаливной горловине (кольца).'), exhaust: L('Zischen am Auspuff (Auslassventil).', 'Шипение в выхлопе (выпускной клапан).') }[r.cause] || L('Kein auffälliges Geräusch.', 'Характерного шума нет.'); $('#le-r', el).textContent = w; app.spend(4); app.log('leak', L('Zyl. ', 'Цил. ') + k, `${fmt(r.pct, 0)} %, ${w}`); }; },
  };
  const gas = {
    n: { de: 'Abgastester (AU) mit Partikelzähler', ru: 'Газоанализатор (AU) со счётчиком частиц' }, aw: 4,
    init: (app) => { app.S.ga = app.S.ga || { v: { co: 0, co2: 0, hc: 0, o2: 20.9 } }; },
    html: (app) => { const v = app.S.car.V, d = v.limPN; return `<table class="live big" id="ga-t"></table><div class="row">${btn('ga-log', L('Werte notieren', 'Записать значения'), 'pri')}</div><p id="ga-v"></p><p class="note">${d ? L('Dieselfahrzeug Euro 6: Bewertung der Partikelzahl im Leerlauf bei betriebswarmem Motor, Grenzwert 250.000 je cm³.', 'Дизель Euro 6: оценивается число частиц на холостых при прогретом двигателе, предел 250 000 на см³.') : !v.kat ? L('Fahrzeug ohne Katalysator: CO im Leerlauf höchstens 3,5 Vol.-% (Richtlinie 2014/45/EU, ohne Herstellerangabe).', 'Автомобиль без катализатора: CO на холостых не более 3,5 об.% (Директива 2014/45/EU, без данных производителя).') : L(`Bewertung bei erhöhtem Leerlauf 2500 bis 3000 1/min, Motor betriebswarm. Ohne Herstellerangabe: CO ≤ ${fmt(v.limCO[1], 1)} Vol.-%, Lambda 0,97 bis 1,03 (Richtlinie 2014/45/EU).`, `Оценка на повышенных холостых 2500–3000 об/мин, двигатель прогрет. Без данных производителя: CO ≤ ${fmt(v.limCO[1], 1)} об.%, лямбда 0,97–1,03 (Директива 2014/45/EU).`)}</p>`; },
    bind(app, el) { $('#ga-log', el).onclick = () => { const v = app.S.ga.v; app.log('gas', app.cond(), `${v.pn && app.S.car.V.limPN ? `PN ${Math.round(v.pn / 100) * 100} /cm³, ` : ''}CO ${fmt(v.co, 2)} %, CO₂ ${fmt(v.co2)} %, HC ${fmt(v.hc, 0)} ppm, O₂ ${fmt(v.o2, 2)} %, λ ${v.lam ? fmt(v.lam, 3) : '–'}`); }; },
    tick(app, el) {
      app.use('gas'); const c = app.S.car, g = c.gas(), v = app.S.ga.v; v.pn = (v.pn || 3000) + (g.pn - (v.pn || 3000)) * 0.12; for (const k of ['co', 'co2', 'hc', 'o2']) v[k] += (g[k] - v[k]) * 0.12; // Laufzeit der Messgasstrecke
      v.lam = v.co2 > 3 ? Car.brettschneider(v.co, v.co2, v.hc, v.o2) : null;
      const V = c.V, d = V.limPN; $('#ga-t', el).innerHTML = (d ? row(L('Partikelzahl', 'Число частиц'), Math.round(v.pn / 100) * 100 + ' /cm³') : '') + row('CO', fmt(v.co, 2) + ' Vol.-%') + row('CO₂', fmt(v.co2) + ' Vol.-%') + row('HC', fmt(v.hc, 0) + ' ppm') + row('O₂', fmt(v.o2, 2) + ' Vol.-%') + row('λ (Brettschneider)', v.lam ? fmt(v.lam, 3) : '–') + row(L('Drehzahl', 'Обороты'), fmt(c.rpm, 0) + ' 1/min');
      const warm = c.Tc > 78, ok = d || !V.kat ? warm && c.running && c.rpm < V.idle + 250 : c.rpm >= 2400 && c.rpm <= 3100 && warm && c.Tcat > 330, good = d ? v.pn <= d : !V.kat ? v.co <= V.limCO[0] : v.lam && v.co <= V.limCO[1] && v.lam >= 0.97 && v.lam <= 1.03;
      $('#ga-v', el).innerHTML = !ok ? L('Prüfbedingung nicht erfüllt (Drehzahl, Motor- oder Kattemperatur).', 'Условия проверки не выполнены (обороты, температура двигателя или катализатора).') : good ? `<b class="good">${L('Werte in Ordnung', 'Значения в норме')}</b>` : `<b class="bad">${L('Werte außerhalb der Grenzen', 'Значения вне пределов')}</b>`;
    },
  };
  const smoke = {
    n: { de: 'Nebelmaschine', ru: 'Дымогенератор' }, aw: 6,
    html: (app) => `<p>${L('Prüfnebel mit geringem Überdruck einleiten in:', 'Подать дым с небольшим давлением в:')}</p><div class="row">${btn('sm-in', L('Saugrohr', 'Впуск'))}${app.S.car.V.boost ? btn('sm-bo', L('Ladeluftstrecke', 'Тракт наддува')) : ''}${btn('sm-ex', L('Abgasanlage', 'Выпуск'))}</div><div id="sm-r"></div>`,
    bind(app, el) { const go = (z, f, a, b) => { if (!engOff(app)) return; app.use('smoke'); app.spend(5); const r = f ? a : b; $('#sm-r', el).innerHTML = `<div class="smoke ${f ? 'on' : ''}"><i></i><i></i><i></i></div><p class="${f ? 'bad' : 'good'}">${r}</p>`; app.log('smoke', z, r); }, P = () => app.S.car.P, dicht = () => L('Kein Nebelaustritt, System dicht.', 'Дым не выходит, система герметична.');
      $('#sm-in', el).onclick = () => go(L('Saugrohr', 'Впуск'), P().leak > 1, L('Nebel tritt aus: ', 'Дым выходит: ') + T(K.COMPONENTS.intakeGasket.n), dicht()); const sb = $('#sm-bo', el); if (sb) sb.onclick = () => go(L('Ladeluftstrecke', 'Тракт наддува'), P().boostLeak > 5, L('Nebel tritt am Ladeluftschlauch aus.', 'Дым выходит из патрубка наддува.'), dicht()); $('#sm-ex', el).onclick = () => go(L('Abgasanlage', 'Выпуск'), P().exLeak > 0.02, L('Nebel tritt an einer Verbindung der Abgasanlage aus.', 'Дым выходит на стыке выпускной системы.'), dicht()); },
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
    html: (app) => `${seg('br', [['v', L('Vorderachse', 'Передняя ось')], ['h', L('Hinterachse', 'Задняя ось')]], app.S.br.ax)}<div class="two" id="br-g"></div><label>${L('Pedalkraft', 'Усилие на педали')} <output id="br-fo"></output><input type="range" id="br-f" aria-label="${L('Pedalkraft', 'Усилие на педали')}" min="0" max="350" step="5" value="${app.S.br.foot}"></label><label>${L('Feststellbremse', 'Стояночный тормоз')}<input type="range" id="br-h" min="0" max="100" value="${app.S.br.hand}"></label><div class="row">${btn('br-log', L('Achse übernehmen', 'Сохранить ось'), 'pri')}</div><table class="live" id="br-t"></table><p class="note">${L(`HU-Bremsenrichtlinie, Pkw M1, Erstzulassung ${app.S.car.V.ez}: Betriebsbremse ≥ ${app.S.car.V.huB} %, Feststellbremse ≥ ${app.S.car.V.huF} %, Unterschied je Achse ≤ 25 %. Vereinfachung: Abbremsung mit Prüfgewicht ${app.S.car.mass} kg gerechnet.${app.S.car.V.drive === 'awd' ? ' Allradfahrzeug: Prüfstand im Allradmodus, Grundlast durch den Antriebsstrang ist normal.' : ''}`, `HU-Bremsenrichtlinie, M1, первая регистрация ${app.S.car.V.ez}: рабочий тормоз ≥ ${app.S.car.V.huB} %, стояночный ≥ ${app.S.car.V.huF} %, разница по оси ≤ 25 %. Упрощение: расчёт на массу ${app.S.car.mass} кг.${app.S.car.V.drive === 'awd' ? ' Полный привод: стенд в режиме 4x4, небольшое сопротивление трансмиссии нормально.' : ''}`)}</p>`,
    bind(app, el) { const s = app.S.br; bindSeg(el, 'br', (v) => { s.ax = v; }); $('#br-f', el).oninput = (e) => { s.foot = +e.target.value; }; $('#br-h', el).oninput = (e) => { s.hand = +e.target.value; };
      $('#br-log', el).onclick = () => { const F = app.S.car.brakes(s.foot, s.hand / 100), p = s.ax === 'v' ? [F[0], F[1]] : [F[2], F[3]]; const kind = s.foot > 20 ? 'B' : s.hand > 5 ? 'F' : 'R'; s.pk[kind + s.ax] = [...p, s.foot]; app.spend(1); const un = Math.abs(p[0] - p[1]) / Math.max(...p) * 100; app.log('brake', `${s.ax === 'v' ? L('VA', 'ПО') : L('HA', 'ЗО')} ${{ B: L('Betriebsbremse', 'рабочий'), F: L('Feststellbremse', 'стояночный'), R: L('Rollwiderstand', 'сопротивление качению') }[kind]}`, `L ${fmt(p[0], 2)} kN, R ${fmt(p[1], 2)} kN, Δ ${fmt(un, 0)} %`); }; },
    tick(app, el) { const s = app.S.br, c = app.S.car; app.use('brake'); const F = c.brakes(s.foot, s.hand / 100).map((x) => x * (1 + 0.015 * Math.sin(c.t * 9))), p = s.ax === 'v' ? [F[0], F[1]] : [F[2], F[3]]; $('#br-g', el).innerHTML = dial(p[0], 5, 'kN L', { n: 5, d: 2 }) + dial(p[1], 5, 'kN R', { n: 5, d: 2 }); $('#br-fo', el).textContent = s.foot + ' N'; const k = s.pk, W = c.mass * 9.81 / 1000; let h = row(L('Unterschied aktuell', 'Разница сейчас'), Math.max(...p) > 0.15 ? fmt(Math.abs(p[0] - p[1]) / Math.max(...p) * 100, 0) + ' %' : '–'); if (k.Bv && k.Bh) { const z = (k.Bv[0] + k.Bv[1] + k.Bh[0] + k.Bh[1]) / W * 100; h += row(L('Abbremsung Betriebsbremse', 'Коэфф. рабочего тормоза'), `<b class="${z >= c.V.huB ? 'good' : 'bad'}">${fmt(z, 0)} %</b> (${k.Bv[2]} / ${k.Bh[2]} N)`); } if (k.Fh) { const z = (k.Fh[0] + k.Fh[1]) / W * 100; h += row(L('Abbremsung Feststellbremse', 'Коэфф. стояночного'), `<b class="${z >= c.V.huF ? 'good' : 'bad'}">${fmt(z, 0)} %</b>`); } $('#br-t', el).innerHTML = h; },
  };
  const gauge = {
    n: { de: 'Messschieber / Bremsscheiben-Messschraube', ru: 'Штангенциркуль / микрометр дисков' }, aw: 6,
    html: () => `<div class="row">${btn('ga-go', L('Räder abbauen und messen', 'Снять колёса и измерить'), 'pri')}</div><div id="ga-r"></div>`,
    bind(app, el) { $('#ga-go', el).onclick = () => { if (!engOff(app)) return; app.use('gauge'); app.spend(8); const P = app.S.car.P, V = app.S.car.V, dr = V.rear === 'drum', n = K.lang === 'ru' ? ['ПЛ', 'ПП', 'ЗЛ', 'ЗП'] : ['VL', 'VR', 'HL', 'HR'], d = [V.disc[1], V.disc[1], V.disc[3], V.disc[3]], pm = (i) => dr && i > 1 ? 1.5 : 2, bad = (i) => dr && i > 1 ? P.discs[i] > d[i] : P.discs[i] < d[i]; $('#ga-r', el).innerHTML = `<table class="live"><tr><th></th><th>${dr ? L('Scheibe / Trommel', 'Диск / барабан') : L('Scheibe', 'Диск')}</th><th>${L('Grenze', 'Предел')}</th><th>${L('Belag', 'Колодка')}</th></tr>${n.map((x, i) => `<tr><td>${x}</td><td class="${bad(i) ? 'bad' : ''}">${dr && i > 1 ? '⌀ ' : ''}${fmt(P.discs[i])} mm</td><td>${dr && i > 1 ? 'max. ' : 'min. '}${fmt(d[i])}</td><td class="${P.pads[i] < pm(i) ? 'bad' : ''}">${fmt(P.pads[i])} mm</td></tr>`).join('')}</table>`; app.log('gauge', L('Scheiben / Beläge', 'Диски / колодки'), n.map((x, i) => `${x} ${fmt(P.discs[i])}/${fmt(P.pads[i])}`).join('; ') + ' mm'); }; },
  };
  const fluid = {
    n: { de: 'Bremsflüssigkeitstester', ru: 'Тестер тормозной жидкости' }, aw: 1,
    html: () => `<p>${L('Siedepunktmessung durch Erhitzen einer Probe im Ausgleichsbehälter.', 'Измерение температуры кипения нагревом пробы в бачке.')}</p><div class="row">${btn('fl-go', L('Messen', 'Измерить'), 'pri')}</div><div class="screen"><span>DOT 4</span><div id="fl-l">${lcd('---')}</div><span>°C</span></div><p class="note">${L('DOT 4: Trockensiedepunkt mindestens 230 °C, Nasssiedepunkt mindestens 155 °C.', 'DOT 4: сухая точка кипения не ниже 230 °C, увлажнённая не ниже 155 °C.')}</p>`,
    bind(app, el) { $('#fl-go', el).onclick = () => { app.use('fluid'); app.spend(1); const v = app.S.car.P.fluidT; $('#fl-l', el).innerHTML = lcd(String(v)); app.log('fluid', L('Siedepunkt', 'Температура кипения'), v + ' °C'); }; },
  };
  /* ================= Zündlichtpistole ================= */
  const strobe = {
    n: { de: 'Zündlichtpistole (Stroboskop)', ru: 'Стробоскоп' }, aw: 3, ok: (v) => v.ign === 'dist',
    html: (app) => `<div class="strobe" id="st-v"></div><table class="live" id="st-t"></table><div class="row">${btn('st-log', L('Wert notieren', 'Записать значение'), 'pri')}</div><p class="note">${L('Induktivzange an Zündkabel Zylinder 1. Der Blitz lässt die Marke auf der Riemenscheibe stillstehen. Prüfbedingung: Leerlauf, betriebswarm, Unterdruckschlauch abgezogen.', 'Индуктивный датчик на проводе 1-го цилиндра. Вспышка «останавливает» метку на шкиве. Условия: холостой ход, прогрет, вакуумный шланг снят.')}</p>`,
    bind(app, el) { $('#st-log', el).onclick = () => app.log('strobe', L('Zündzeitpunkt', 'Момент зажигания') + ` (${app.cond()})`, app.S.stv == null ? '–' : `${fmt(app.S.stv, 0)}° ${L('vor OT', 'до ВМТ')} (${L('Soll', 'норма')} ${app.S.car.V.zzp}° ± 2)`); },
    tick(app, el) {
      const c = app.S.car, on = c.running && c.sparkOk(); if (on) app.use('strobe'); const adv = c.V.zzp + c.P.timing + Math.min(16, Math.max(0, (c.rpm - c.V.idle - 150) / 130)) + (Math.random() - 0.5) * 0.8; app.S.stv = on ? adv : null;
      const mk = (a, r1, r2, col, w) => { const q = (a - 90) * Math.PI / 180; return `<path d="M${100 + r1 * Math.cos(q)} ${104 + r1 * Math.sin(q)}L${100 + r2 * Math.cos(q)} ${104 + r2 * Math.sin(q)}" stroke="${col}" stroke-width="${w}"/>`; };
      $('#st-v', el).innerHTML = `<svg viewBox="0 0 200 120"><rect width="200" height="120" fill="${on ? '#1a1d20' : '#0b0c0d'}"/><circle cx="100" cy="104" r="78" fill="${on ? '#8d9499' : '#2a2d30'}" stroke="#111" stroke-width="3"/><circle cx="100" cy="104" r="64" fill="none" stroke="#5c6369" stroke-width="5"/><circle cx="100" cy="104" r="30" fill="#4a5056"/>${on ? mk(-adv, 52, 78, '#fff', 3.5) : ''}${[0, 5, 10, 15, 20, 25, 30].map((a) => mk(-a, 81, a % 10 ? 87 : 91, '#ffd23a', 2) + (a % 10 ? '' : `<text x="${100 - 99 * Math.sin(a * Math.PI / 180)}" y="${106 - 99 * Math.cos(a * Math.PI / 180) + 4}" font-size="8" fill="#ffd23a" text-anchor="middle">${a}°</text>`)).join('')}</svg>`;
      $('#st-t', el).innerHTML = row(L('Zündzeitpunkt', 'Момент зажигания'), on ? `${fmt(adv, 0)}° ${L('vor OT', 'до ВМТ')}` : L('kein Zündimpuls', 'нет импульсов')) + row(L('Soll bei Leerlauf', 'Норма на холостых'), `${c.V.zzp}° ± 2`) + row(L('Drehzahl', 'Обороты'), fmt(c.rpm, 0) + ' 1/min');
    },
  };
  /* ================= Endoskop ================= */
  const endo = {
    n: { de: 'Endoskop', ru: 'Эндоскоп' }, aw: 5,
    html: (app) => { const v = app.S.car.V; return `<div class="row">${btn('en-v', L('Einlasskanal und Ventile', 'Впускной канал и клапаны'))}${btn('en-c', L('Brennraum Zylinder ', 'Камера сгорания, цилиндр ') + v.cyl)}${v.fuel === 'diesel' ? btn('en-e', L('AGR-Ventil', 'Клапан EGR')) : ''}</div><div id="en-p"></div><p id="en-r"></p>`; },
    bind(app, el) {
      const c = app.S.car, P = c.P; const pic = (dirt, kind) => { let q = ''; for (let i = 0; i < 46; i++) { const a = i * 2.4, d = 6 + (i * 13) % 44; q += `<ellipse cx="${100 + d * Math.cos(a)}" cy="${80 + d * Math.sin(a) * 0.8}" rx="${3 + (i * 7) % 8}" ry="${2 + (i * 5) % 6}" fill="${i % 3 ? '#1b1613' : '#2c241e'}" opacity="${dirt}"/>`; } return `<svg viewBox="0 0 200 160" class="endo"><defs><radialGradient id="eg"><stop offset="0" stop-color="#e8e2d6"/><stop offset=".55" stop-color="#a59c8e"/><stop offset="1" stop-color="#17140f"/></radialGradient><clipPath id="ec"><circle cx="100" cy="80" r="74"/></clipPath></defs><rect width="200" height="160" fill="#000"/><g clip-path="url(#ec)"><rect width="200" height="160" fill="url(#eg)"/>${kind === 'v' ? '<ellipse cx="100" cy="80" rx="50" ry="42" fill="#8f8a82" stroke="#4d4840" stroke-width="3"/><path d="M96 78L70 0h18l18 74z" fill="#c9c4ba" stroke="#5c574e"/>' : kind === 'e' ? '<circle cx="100" cy="84" r="46" fill="#5b554d" stroke="#29251f" stroke-width="5"/><path d="M62 70a46 46 0 0 1 76 0z" fill="#8f8a82"/>' : '<circle cx="72" cy="74" r="26" fill="#9d968b" stroke="#57514a" stroke-width="3"/><circle cx="128" cy="74" r="22" fill="#a8a096" stroke="#57514a" stroke-width="3"/>'}${q}</g></svg>`; };
      const go = (id, kind, dirt, m, what) => { const b = $(id, el); if (b) b.onclick = () => { if (!engOff(app)) return; app.use('endo'); app.spend(4); $('#en-p', el).innerHTML = (kind === 'v' && K.findImg(dirt > 0.5 ? 'carbon' : 'intakeOk')) || pic(dirt, kind); $('#en-r', el).textContent = m; app.log('endo', what, m); }; };
      go('#en-v', 'v', P.carbon ? 0.95 : c.V.hp ? 0.3 : 0.08, P.carbon ? L('Dicke, krustige Ablagerungen auf Ventilteller und Schaft.', 'Толстый корковый нагар на тарелке и стержне клапана.') : c.V.hp ? L('Leichter Belag, laufleistungstypisch.', 'Лёгкий налёт, обычный для пробега.') : L('Ventile sauber, Kraftstoff spült den Kanal.', 'Клапаны чистые, топливо омывает канал.'), L('Einlassventile', 'Впускные клапаны'));
      const bad = P.compCause[c.V.cyl - 1] === 'exhaust'; go('#en-c', 'c', bad ? 0.45 : 0.15, bad ? L('Kerbe am Rand des Auslassventils, Ventilsitz eingebrannt.', 'Выемка на кромке выпускного клапана, прогар седла.') : L('Brennraum ohne Auffälligkeit.', 'Камера сгорания без замечаний.'), L('Brennraum', 'Камера сгорания'));
      go('#en-e', 'e', P.egr ? 0.95 : 0.35, P.egr ? L('Ventilteller steht offen, Ruß blockiert den Sitz.', 'Тарелка открыта, сажа блокирует седло.') : L('Ventil schließt vollständig.', 'Клапан закрывается полностью.'), L('AGR-Ventil', 'Клапан EGR'));
    },
  };
  /* ================= Injektor-Rücklaufmenge ================= */
  const leakoff = {
    n: { de: 'Rücklaufmengenmessung (Injektoren)', ru: 'Измерение слива форсунок' }, aw: 6, ok: (v) => v.fuel === 'diesel',
    html: () => `<div id="lo-g" class="vials"></div><div class="row">${btn('lo-go', L('Prüflauf starten', 'Начать измерение'), 'pri')}</div><p class="note">${L('Messgläser am Rücklauf jedes Injektors, Motor 10 s durchdrehen oder laufen lassen. Mengen untereinander vergleichen: Mehr als das Dreifache der übrigen ist auffällig.', 'Мерные колбы на сливе каждой форсунки, прокрутить двигатель 10 с или дать поработать. Сравнить между собой: более чем втрое выше остальных считается дефектом.')}</p>`,
    bind(app, el) { const c = app.S.car, d = (f) => { $('#lo-g', el).innerHTML = c.cyls.map((k) => { const v = c.leakoff(k) * f; return `<div><i><b style="height:${Math.min(100, v)}%"></b></i><span>${L('Zyl. ', 'Цил. ')}${k}</span><em>${fmt(v, 0)} ml</em></div>`; }).join(''); }; d(0); $('#lo-go', el).onclick = () => { app.use('leakoff'); app.spend(4); let n = 0; const iv = setInterval(() => { n++; if ($('#lo-g', el)) d(Math.min(1, n / 12)); if (n >= 12) { clearInterval(iv); app.log('leakoff', L('Rücklaufmengen', 'Слив форсунок'), c.cyls.map((k) => `${k}: ${c.leakoff(k)} ml`).join(', ')); } }, 140); }; },
  };
  K.TOOLS = { dmm, clamp: clampT, scope, obd, bat, fuel, comp, leak, gas, smoke, ir, brake, gauge, fluid, strobe, endo, leakoff };
  K.toolsFor = (v) => Object.entries(K.TOOLS).filter(([, t]) => !t.ok || t.ok(v));
  K.TOOLN = { vis: { de: 'Sichtprüfung', ru: 'Осмотр' }, swap: { de: 'Quertausch', ru: 'Перестановка' }, iso: { de: 'Isolationsmessgerät', ru: 'Измеритель изоляции' }, rep: { de: 'Reparatur', ru: 'Ремонт' }, hv: { de: 'Hochvolt', ru: 'Высокое напряжение' }, ...Object.fromEntries(Object.entries(K.TOOLS).map(([k, v]) => [k, v.n])) };
})(globalThis);
