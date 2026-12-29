/* Ladebildschirm für Stadt, Arbeitsplatz und Grube: Balken, Schritt, ein Hinweis aus Straßenverkehr oder Werkstatt */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), L = (d, r) => (K.lang === 'ru' ? r : d);
  const TIPP = () => [
    L('Ohne Schilder und Ampel gilt rechts vor links (§ 8 StVO).', 'Без знаков и светофора действует правило «помеха справа» (§ 8 StVO).'),
    L('Kreisverkehr: beim Einfahren nicht blinken, beim Ausfahren schon.', 'Круг: при въезде поворотник не включают, при выезде включают.'),
    L('Außerorts gilt als Faustregel: halber Tacho in Metern Abstand.', 'За городом дистанция в метрах равна примерно половине скорости.'),
    L('Reifen brauchen mindestens 1,6 mm Profil (§ 36 StVZO).', 'Минимальный протектор 1,6 мм (§ 36 StVZO).'),
    L('Nach dem Radwechsel die Schrauben nach etwa 50 km nachziehen.', 'После смены колёс подтяните болты примерно через 50 км.'),
    L('Das Öl wird langsamer warm als das Kühlmittel. Erst dann Vollgas.', 'Масло греется медленнее антифриза. Полный газ только потом.'),
    L('Kühlerdeckel nie bei heißem Motor öffnen: Verbrühungsgefahr.', 'Не открывайте крышку радиатора на горячем моторе: можно обвариться.'),
    L('Beim Gebrauchtwagenkauf zuerst die Hand auf den Motor: Ist er schon warm, wurde der Kaltstart versteckt.', 'При покупке сначала ладонь на мотор: если он уже тёплый, от вас скрывают холодный пуск.'),
    L('Bordstein quer mit 45 km/h: Reifen und Felge sind danach hin.', 'Бордюр поперёк на 45 км/ч: после этого шина и диск на выброс.'),
    L('Am Zebrastreifen haben Fußgänger Vorrang (§ 26 StVO).', 'На зебре пешеход имеет преимущество (§ 26 StVO).'),
    L('Der Fehlercode sagt, wo man suchen soll, nicht was kaputt ist.', 'Код ошибки говорит, где искать, а не что сломано.'),
    L('Bremsen für Kunden nur mit Eintragung in die Handwerksrolle.', 'Тормоза клиентам можно делать только с записью в Handwerksrolle.')];
  let e = null, letzt = -1, t0 = 0;
  /* Alle Module je 3D-Seite. Sonst fände der Browser sie erst nacheinander über die import-Zeilen (Prüfung in test/start.test.js) */
  const TEILE = {
    stadt: 'stadt_fahrt stadt lib/three.module.min auto3d blech3d fremd3d stadt_schmuck cockpit3d innenraum stadt_technik stadt_treff stadt_szene'.split(' '),
    platz: 'platz lib/three.module.min raum3d innenraum fremd3d auto3d modelle bauteile werkbau tauschbau motoren heckmotor'.split(' '),
    grube: 'grube lib/three.module.min fremd3d'.split(' '),
    karosserie: 'karosserie lib/three.module.min innenraum fremd3d auto3d blech3d tafel3d modelle raum3d'.split(' ') };
  const da = new Set();
  K.Lade = {
    TEILE,
    /** Dateien anfordern, bevor sie gebraucht werden. art: script, image oder module; leise: hinter allem anderen */
    vorab(L, art = 'script', leise = false) { for (const u of L) { if (da.has(u)) continue; da.add(u); const l = document.createElement('link'); if (art === 'module') l.rel = 'modulepreload'; else { l.rel = 'preload'; l.as = art; } if (leise) l.fetchPriority = 'low'; l.href = u; document.head.append(l); } },
    /** Alles, was eine 3D-Seite zum Start braucht, gleichzeitig holen */
    seite(s) { this.vorab(TEILE[s].map((n) => `js/${n}.js`), 'module'); if (s === 'stadt') { if (!K.MODELLE) this.vorab(['js/modelle.js']); this.vorab(['img/c/felgen.webp'], 'image'); } },
    an: () => !!e,
    auf(titel) {
      if (!e) { e = document.createElement('div'); e.id = 'lade'; e.setAttribute('role', 'progressbar'); e.setAttribute('aria-valuemin', 0); e.setAttribute('aria-valuemax', 100); const T = TIPP(); let i; do i = Math.floor(Math.random() * T.length); while (i === letzt); letzt = i; e.innerHTML = `<div><h1></h1><div class="ld-p"><i></i></div><p class="ld-t"></p><p class="ld-k">${T[i]}</p></div>`; document.body.append(e); document.body.classList.add('laedt'); this.w = 0; t0 = performance.now(); }
      e.querySelector('h1').textContent = titel; e.setAttribute('aria-label', titel);
    },
    /** Anteil 0 bis 1; läuft nie zurück */
    schritt(text, a) { if (!e) return; this.w = Math.max(this.w || 0, Math.min(1, a)); e.querySelector('i').style.transform = `scaleX(${this.w.toFixed(3)})`; e.setAttribute('aria-valuenow', Math.round(this.w * 100)); if (text) e.querySelector('.ld-t').textContent = text; },
    zu() { if (!e) return; const q = e; e = null; document.body.classList.remove('laedt'); K.ladezeit = Math.round(performance.now() - t0); q.classList.add('weg'); setTimeout(() => q.remove(), 260); },
    /** Offen lassen, bis fertig() wahr ist, höchstens ms lang */
    bis(fertig, ms = 15000) { const q = e, t = performance.now(), w = () => { if (e !== q || !q) return; if (fertig() || performance.now() - t > ms) return this.zu(); this.schritt('', Math.min(0.95, 0.3 + (performance.now() - t) / 6000)); setTimeout(w, 60); }; w(); },
    /** Dem Browser Zeit geben, den Balken zu zeichnen */
    luft: () => new Promise((r) => setTimeout(r, 0)),
  };
})(globalThis);
