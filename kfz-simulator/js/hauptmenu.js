/* Hauptmenü und Spielmodus. Karriere und freies Training sind getrennt: in der Karriere ist die Stadt der Hauptbildschirm,
   Werkstatt, Händler, Schule und Ämter öffnen sich nur, wenn man dort steht. */
(function (G) {
  const K = G.KFZ, { L, T, $, $$, store } = K, esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  let modus = store.get('modus', 'menue'), app = null; Object.defineProperty(K, 'modus', { get: () => modus, set: (m) => { modus = m; store.set('modus', m); } });
  /* Seiten je Ort. Der Ort wird beim Betreten gesetzt und beim Losfahren gelöscht */
  const SEITEN = { werk: ['karriere', 'karosserie'], teile: ['karriere'], handel: ['karriere'], kammer: ['karriere'], amt: ['karriere'], schule: ['karriere', 'lernen', 'test'], nfz: ['grube'] };
  /** Gehört die Seite h zum Modus und Ort? Liefert die Seite, die gezeigt wird */
  K.seite = (h) => {
    const top = h.split('-')[0]; if (!h || top === 'menue') return 'menue'; if (modus === 'menue') modus = 'x', K.modus = h === 'karriere' ? 'karriere' : 'frei';
    if (modus === 'frei') return h === 'karriere' ? 'menue' : h; const o = K.Werk.ort, kar = K.Werk.k; if (h === 'stadt') return h; if (!kar) return 'karriere'; if (h === 'auftrag' && K.app.S?.kar) return h; return o && SEITEN[o]?.includes(top) ? h : 'stadt';
  };
  /** Navigationsleiste je nach Modus */
  K.leiste = () => {
    const M = ['menue', L('Hauptmenü', 'Меню')]; if (modus !== 'karriere') return [M, ['werkstatt', L('Aufträge', 'Заказы')], ['karosserie', L('Karosserie', 'Кузов')], ['stadt', L('Stadt', 'Город')], ['grube', L('Nfz-Grube', 'Грузовики')], ['lernen', L('Lernen', 'Обучение')], ['test', L('Theorietest', 'Тест')], ['labor', L('Fehlerlabor', 'Лаборатория')], ['stand', L('Lernstand', 'Прогресс')]];
    const o = K.Werk.ort, N = { karriere: { werk: L('Werkstatt', 'Мастерская'), teile: L('Laden', 'Магазин'), handel: L('Automarkt', 'Авторынок'), kammer: L('Kammer', 'Палата'), amt: L('Zulassung', 'Учёт'), schule: L('Prüfungen', 'Экзамены') }[o], karosserie: L('Karosserie', 'Кузов'), lernen: L('Lernen', 'Обучение'), test: L('Theorietest', 'Тест'), grube: L('Nfz-Grube', 'Грузовики') }; return [M, ...(K.Werk.k ? [['stadt', L('Losfahren', 'Поехать')]] : []), ...(K.Werk.k ? SEITEN[o] || [] : []).map((s) => [s, N[s]])];
  };
  const tile = (k, ic, n, z = '', cls = '') => `<button type="button" class="hm-t ${cls}" data-hm="${k}">${K.ico(ic)}<b>${n}</b>${z ? `<small>${z}</small>` : ''}</button>`;
  function page(a) {
    app = a; K.modus = 'menue'; const k = K.Werk.laden(), main = $('#main'), h = k && K.Werk.head(1);
    main.innerHTML = `<section class="hm"><div class="hm-k"><h1>Kfz-Simulator</h1><p>${L('Werkstatt, Straße und Ausbildung in Mainbrück', 'Мастерская, дорога и учёба в городе Mainbrück')}</p>
      <div class="hm-g">${h ? tile('weiter', 'karriere', L('Karriere fortsetzen', 'Продолжить карьеру'), `${esc(h.name)}. ${h.rank}, ${h.eur}`, 'gross') : tile('neu', 'karriere', L('Karriere beginnen', 'Начать карьеру'), L('Vom ersten Lehrjahr zum eigenen Betrieb', 'От ученика до своего предприятия'), 'gross')}</div>
      <h2>${L('Training ohne Karriere', 'Тренировка без карьеры')}</h2><div class="hm-g">${tile('stadt', 'stadt', L('Freie Fahrt', 'Свободная езда'))}${tile('werkstatt', 'werkstatt', L('Diagnoseaufträge', 'Заказы на диагностику'))}${tile('karosserie', 'karosserie', L('Karosserie und Lack', 'Кузов и покраска'))}${tile('grube', 'grube', L('Lkw-Grube', 'Грузовики, яма'))}${tile('labor', 'labor', L('Fehlerlabor', 'Лаборатория'))}</div>
      <h2>${L('Lernen', 'Учёба')}</h2><div class="hm-g">${tile('lernen', 'lernen', L('Themen und Filme', 'Темы и фильмы'))}${tile('test', 'test', L('Theorietest', 'Тест'))}${tile('stand', 'stand', L('Lernstand', 'Прогресс'))}</div>
      <div class="hm-g fuss">${tile('ein', 'regler', L('Einstellungen', 'Настройки'))}${h ? tile('neu', 'neu', L('Neue Karriere', 'Новая карьера')) : ''}</div></div></section>`;
    $$('[data-hm]').forEach((b) => b.onclick = () => los(b.dataset.hm)); $('[data-hm]').focus({ preventScroll: true });
  }
  function los(z) {
    K.Sound?.unlock?.(); if (z === 'ein') return einstellungen(); if (z === 'weiter') { K.modus = 'karriere'; location.hash = K.Werk.ort && K.Werk.ort !== 'nfz' ? '#karriere' : '#stadt'; return; }
    if (z === 'neu') { const go = () => { K.Werk.neu(); K.modus = 'karriere'; location.hash = '#karriere'; }; if (!K.Werk.laden()) return go(); app.show(`<h2>${L('Neue Karriere', 'Новая карьера')}</h2><p>${L('Der bisherige Spielstand wird gelöscht.', 'Прежний прогресс будет удалён.')}</p><div class="row"><button type="button" class="btn or" id="hm-j">${L('Löschen und neu beginnen', 'Удалить и начать заново')}</button><button type="button" id="hm-n">${L('Abbrechen', 'Отмена')}</button></div>`); $('#hm-j').onclick = () => { app.closeDlg(); go(); }; $('#hm-n').onclick = () => app.closeDlg(); return; }
    K.modus = 'frei'; location.hash = '#' + z;
  }
  /** Einstellungen an einer Stelle, auch aus der Pause erreichbar */
  function einstellungen() {
    const an = (v) => (v ? 'checked' : ''), sel = (id, n, L0, v) => `<label class="pick">${n}<select id="${id}">${L0.map(([w, t]) => `<option value="${w}" ${String(w) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
    app = app || K.app; app.show(`<h2>${L('Einstellungen', 'Настройки')}</h2><div class="hm-e">${sel('he-l', L('Sprache', 'Язык'), [['de', 'Deutsch'], ['ru', 'Русский']], K.lang)}${sel('he-q', L('Grafik in der Stadt', 'Графика в городе'), [[0, L('schnell', 'быстрая')], [1, L('mittel', 'средняя')], [2, L('hoch', 'высокая')]], store.get('stq', 2))}${sel('he-g', L('Getriebe', 'Коробка передач'), [['auto', L('Automatik', 'автомат')], ['hand', L('Schaltung mit Kupplung', 'механика со сцеплением')]], store.get('getriebe', 'auto') === 'auto' ? 'auto' : 'hand')}${sel('he-z', L('Verschleiß und Verbrauch', 'Износ и расход'), [[1, L('1:1, wie in Wirklichkeit', '1:1, как в реальности')], [5, L('5-fach', '×5')], [20, L('20-fach, empfohlen', '×20, рекомендуется')], [60, L('60-fach', '×60')]], K.Zustand.ZR)}</div>
      <p class="note">${L('Die Stadt ist klein. Mit 20-fach zählt ein gefahrener Kilometer wie 20 Kilometer für Laufleistung, Verschleiß und Tank. Lecks, Hitze und Unfälle laufen immer in Echtzeit.', 'Город небольшой. При ×20 один километр считается за 20 для пробега, износа и топлива. Утечки, перегрев и аварии всегда идут в реальном времени.')}</p>
      <label>${L('Lautstärke', 'Громкость')}<input type="range" id="he-v" min="0" max="100" value="${store.get('snd', true) ? Math.round(store.get('svol', 0.6) * 100) : 0}"></label>
      <label class="ck"><input type="checkbox" id="he-e" ${an(store.get('esp', true))}> ${L('ESP und ASR, sofern vorhanden', 'ESP и ASR, если есть')}</label><label class="ck"><input type="checkbox" id="he-h" ${an(store.get('lenkhilfe', true))}> ${L('Lenkbegrenzung bis zur Haftgrenze', 'Ограничение руля по сцеплению шин')}</label><label class="ck"><input type="checkbox" id="he-b" ${an(store.get('beschriftung', true))}> ${L('Beschriftung der Symbole', 'Подписи под значками')}</label><div class="row"><button type="button" class="btn or" id="he-ok">${L('Fertig', 'Готово')}</button></div>`);
    $('#he-q').onchange = (e) => { store.set('stq', +e.target.value); K.Stadt.mod?.stufe?.(+e.target.value); }; $('#he-g').onchange = (e) => { store.set('getriebe', e.target.value); K.Stadt.mod?.kasten?.(e.target.value); }; $('#he-z').onchange = (e) => { K.Zustand.ZR = +e.target.value; store.set('zr', K.Zustand.ZR); }; $('#he-v').oninput = (e) => app.ton(+e.target.value / 100); $('#he-e').onchange = (e) => { store.set('esp', e.target.checked); K.Stadt.mod?.hilfen?.(); }; $('#he-h').onchange = (e) => { store.set('lenkhilfe', e.target.checked); K.Stadt.mod?.hilfen?.(); }; $('#he-b').onchange = () => $('#hlp').click(); $('#he-ok').onclick = () => app.closeDlg(); $('#he-l').onchange = (e) => { const v = e.target.value; app.closeDlg(); $(`#lang [data-l="${v}"]`).click(); if (location.hash !== '#stadt') setTimeout(einstellungen, 60); };
  }
  /** Technischer Befund als Tabelle. knopf(b) liefert HTML für Schaltflächen */
  K.tafel = (Z, V, knopf, alle) => { const F = ['gut', 'bald', 'mangel', 'aus'], S = [L('in Ordnung', 'в норме'), L('bald fällig', 'скоро менять'), L('mangelhaft', 'неисправно'), L('nicht fahrbereit', 'ехать нельзя')]; return `<div class="zst">${K.Zustand.befund(Z, V).filter((b) => alle || b.st || !/^(wanne|front)/.test(b.id)).map((b) => `<div class="${F[b.st]}"><div><b>${T(b.n)}</b><small>${T(b.w)}</small></div><span>${S[b.st]}</span>${knopf ? `<div class="kb">${knopf(b) || ''}</div>` : ''}</div>`).join('')}</div>`; };
  K.Menue = { page, einstellungen };
})(globalThis);
