/* Konto und Spielstand in der Wolke: eine Datei in einem privaten GitHub-Lager des Spielers.
   Anmeldung mit einem feinkörnigen Zugangsschlüssel (github_pat_…), der nur dieses eine Lager öffnet.
   Der Schlüssel liegt nur im localStorage des Geräts und steht nie im Spielstand.

   C.sha ist die Fassung, auf der der Stand dieses Geräts beruht. Steht im Lager eine andere:
   ohne eigene Änderungen wird sie übernommen, mit eigenen Änderungen entscheidet der Spieler. */
(function (G) {
  const K = G.KFZ, { L, T, $, store } = K, esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const FORMAT = 1, DATEI = 'kfz-simulator.json', LAGER = 'kfz-spielstand', RUHE = 15e3, TAKT = 12e4, TAKTS = 3e5;
  /* Was zum Fortschritt gehört. Grafik, Ton, Controller und Sprache bleiben Sache des Geräts */
  const KEYS = ['karriere', 'ort', 'platz', 'plaetze', 'werkb', 'sitzung', 'zustand', 'blech', 'veh', 'zr', 'kuppl', 'results', 'quiz', 'nfzok', 'nfzf', 'stmess', 'pruefung', 'pf', 'ueb'];
  const U = {
    api: 'https://api.github.com',
    neuLager: `https://github.com/new?name=${LAGER}&visibility=private&description=Kfz-Simulator`,
    /* Namen müssen auf GitHub eindeutig sein, jedes Gerät bekommt einen eigenen Schlüssel */
    neuKey: () => `https://github.com/settings/personal-access-tokens/new?name=${encodeURIComponent(`Kfz-Simulator ${geraet()} ${100 + Math.floor(Math.random() * 900)}`)}&expires_in=366&contents=write`,
  };
  let C = store.get('wolke', null), start = !!C?.offen, gespielt = false, bereit = false, zahl = 0, uhr = 0, faellig = 0, letzte = 0, weg = 0, kette = Promise.resolve();
  let art = C ? 'warten' : 'aus', streit = null, app = null; /* art: aus, warten, laeuft, gut, netz, zu, rein, recht, lager, alt, voll, streit */
  const merke = () => { try { localStorage.setItem('kfz.wolke', JSON.stringify(C)); } catch { /* Speicher gesperrt */ } };
  const setze = (a) => { art = a; zeige(); };

  /* ================= Paket ================= */
  const daten = () => { const D = {}; for (const k of KEYS) { const v = store.get(k, null); if (v !== null) D[k] = v; } return D; };
  const leer = (x) => !x || typeof x !== 'object' || !Object.keys(x).length;
  /** Ist überhaupt etwas da, das man verlieren könnte? */
  const hatStand = (D) => !!D.karriere || !leer(D.results) || !leer(D.quiz) || !leer(D.nfzok);
  const kurz = (D) => { const s = D.karriere; return s ? { name: s.name || '', tag: s.day || 0, eur: Math.round(s.eur || 0), rang: s.rank || 0 } : null; };
  /** Vorschlag für den Gerätenamen, bei Android das Modell */
  const geraet = () => (G.KfzApp ? /Android [\d.]+; ([\w -]{2,28}?)(?: Build|\))/.exec(G.navigator?.userAgent || '')?.[1] || 'Android' : G.runtime?.Quit ? 'Windows' : L('Browser', 'Браузер', 'Browser'));
  const paket = () => { const D = daten(); return { format: FORMAT, spiel: 'Kfz-Simulator', id: Math.random().toString(36).slice(2) + Date.now().toString(36), zeit: new Date().toISOString(), geraet: C.n, info: kurz(D), daten: D }; };
  const zu64 = (s) => { const b = new TextEncoder().encode(s); let r = ''; for (let i = 0; i < b.length; i += 8192) r += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(r); };
  const von64 = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), (c) => c.charCodeAt(0)));
  /** Form prüfen, bevor etwas überschrieben wird */
  const taugt = (p) => p && typeof p === 'object' && p.daten && typeof p.daten === 'object' && !Array.isArray(p.daten) && (!p.daten.karriere || p.daten.karriere.v === 1);

  /* ================= GitHub ================= */
  let gesperrt = false; G.document?.addEventListener?.('securitypolicyviolation', (e) => { if (/api\.github/.test(e.blockedURI)) gesperrt = true; });
  const fehler = (a) => Object.assign(new Error(a), { art: a });
  async function ruf(m, p, body, bleib) {
    const text = body && JSON.stringify(body); let r; try { r = await fetch(U.api + p, { method: m, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + C.t, ...(text ? { 'Content-Type': 'application/json' } : {}) }, body: text, keepalive: !!bleib && text.length < 6e4 }); } catch { throw fehler(gesperrt ? 'zu' : 'netz'); }
    if (r.status === 401) throw fehler('rein'); if (r.status === 403 || r.status === 429) throw fehler(r.headers.get('x-ratelimit-remaining') === '0' || r.headers.get('retry-after') || r.status === 429 ? 'netz' : 'recht'); if (r.status >= 500) throw fehler('netz');
    return { st: r.status, j: await r.json().catch(() => null) };
  }
  const weg_ = () => `/repos/${encodeURIComponent(C.u)}/${encodeURIComponent(C.r)}`;
  /** Fassung im Lager: { sha, p } oder null, wenn dort noch nichts liegt */
  async function lies() {
    const r = await ruf('GET', `${weg_()}/contents/${DATEI}`); if (r.st === 404) { if ((await ruf('GET', weg_())).st !== 200) throw fehler('lager'); return null; } if (r.st !== 200) throw fehler('netz');
    let text = r.j?.content; if (!text && r.j?.size) { /* über 1 MB liefert GitHub den Inhalt nur als Blob */ const b = await ruf('GET', `${weg_()}/git/blobs/${r.j.sha}`); text = b.j?.content; }
    let p = null; try { p = JSON.parse(von64(text || '')); } catch { /* von Hand beschädigt */ } if (p?.format > FORMAT) throw fehler('alt'); return { sha: r.j.sha, p: taugt(p) ? p : null };
  }

  /* ================= Abgleich ================= */
  /** Alles nacheinander: GitHub verträgt keine gleichzeitigen Schreibvorgänge auf eine Datei */
  const reihe = (f) => (kette = kette.then(async () => { if (!C || store.fest) return; try { await f(); } catch (e) { if (!C) return; if (!e.art) console.error(e); setze(e.art || 'netz'); } }));
  const offen = () => (gespielt || bereit ? !!C.offen : start);
  async function pruefe(tief = 0) {
    setze('laeuft'); const o = await lies();
    if (!o) { C.sha = null; bereit = true; if (hatStand(daten())) return sende(false, tief); C.offen = 0; merke(); return setze('gut'); }
    if (!o.p) { /* Datei unlesbar: nur mit Zustimmung ersetzen */ streit = o; return frage(); }
    const gleich = JSON.stringify(o.p.daten) === JSON.stringify(daten());
    if (o.sha === C.sha || (C.ids || []).includes(o.p.id) || gleich) { C.sha = o.sha; if (gleich) C.offen = 0; C.zeit = Date.parse(o.p.zeit) || C.zeit; bereit = true; merke(); if (C.offen) return sende(false, tief); setze('gut'); logSende(true); return; }
    if (!offen() || !hatStand(daten())) return nimm(o); streit = o; return frage();
  }
  async function sende(bleib, tief = 0) {
    if (streit) return; setze('laeuft'); clearTimeout(uhr); uhr = 0; const p = paket(), n = zahl; letzte = Date.now();
    /* Kennung vor dem Senden merken: Geht nur die Antwort verloren, erkennt der nächste Start den eigenen Stand */
    C.ids = [p.id, ...(C.ids || [])].slice(0, 8); merke(); const i = p.info, was = i ? `${i.name || 'Karriere'}, Tag ${i.tag}, ${i.eur} EUR` : 'Training';
    const r = await ruf('PUT', `${weg_()}/contents/${DATEI}`, { message: `${was} (${p.geraet})`, content: zu64(JSON.stringify(p)), ...(C.sha ? { sha: C.sha } : {}) }, bleib);
    if (r.st === 200 || r.st === 201) { C.sha = r.j?.content?.sha || C.sha; C.zeit = Date.parse(p.zeit); if (n === zahl) C.offen = 0; bereit = true; merke(); setze('gut'); logSende(bleib); if (C.offen) plane(TAKT); return; }
    if (r.st === 409 || r.st === 422) { if (tief > 1) throw fehler('netz'); return pruefe(tief + 1); } throw fehler(r.st === 404 ? 'lager' : 'netz');
  }
  /** Fassung aus dem Lager einspielen. Der bisherige Stand bleibt als Kopie auf dem Gerät */
  function nimm(o, ohneKopie) {
    const vor = {}; for (const k of KEYS) vor[k] = localStorage.getItem('kfz.' + k); const schreib = (k, v) => (v === null || v === undefined ? localStorage.removeItem('kfz.' + k) : localStorage.setItem('kfz.' + k, v));
    try { if (!ohneKopie && hatStand(daten())) localStorage.setItem('kfz.wolke.alt', JSON.stringify({ zeit: Date.now(), daten: daten() })); for (const k of KEYS) schreib(k, k in o.p.daten ? JSON.stringify(o.p.daten[k]) : null); } catch { try { localStorage.removeItem('kfz.wolke.alt'); for (const k of KEYS) schreib(k, vor[k]); } catch { /* Speicher voll */ } throw fehler('voll'); }
    if ('sha' in o) { C.sha = o.sha; C.offen = 0; } else C.offen = 1; C.zeit = Date.parse(o.p.zeit) || C.zeit; merke(); streit = null; store.fest = true; try { sessionStorage.setItem('kfz.geladen', o.p.geraet || ''); } catch { /* gesperrt */ } K.Wolke.neuLaden();
  }
  /** Protokoll für die Fehlersuche hinterherschicken: eigene Datei je Gerät, höchstens alle zehn Minuten oder beim Verlassen. Scheitert es, bleibt der Spielstand davon unberührt und das Protokoll auf dem Gerät */
  let logZeit = 0; const logSende = (eilt) => (kette = kette.then(async () => {
    const J = K.Log; if (!C || !J?.offen || store.fest || streit || !bereit || art !== 'gut' && art !== 'laeuft' || !eilt && Date.now() - logZeit < 6e5) return; logZeit = Date.now(); const pfad = `${weg_()}/contents/${J.datei(C.n)}`, l = J.letztes(), body = () => ({ message: `Protokoll ${C.n}`, content: zu64(JSON.stringify(J.paket())), ...(C.lsha ? { sha: C.lsha } : {}) });
    try { let q = await ruf('PUT', pfad, body()); if (q.st === 409 || q.st === 422) { const o = await ruf('GET', pfad); C.lsha = o.st === 200 ? o.j.sha : null; q = await ruf('PUT', pfad, body()); } if (q.st === 200 || q.st === 201) { C.lsha = q.j?.content?.sha || null; merke(); J.fertig(l); } } catch { /* beim nächsten Mal */ }
  }));
  const plane = (takt) => { const z = Math.max(Date.now() + RUHE, letzte + takt); if (uhr && faellig <= z) return; clearTimeout(uhr); faellig = z; uhr = setTimeout(() => { uhr = 0; reihe(() => (C.offen && !streit ? (bereit ? sende() : pruefe()) : 0)); }, z - Date.now()); uhr?.unref?.(); };
  store.neu = (k) => { if (!C || !KEYS.includes(k)) return; zahl++; if (!C.offen) { C.offen = 1; merke(); zeige(); } /* der laufende Auftrag ändert sich ständig, er allein eilt nicht */ plane(k === 'sitzung' ? TAKTS : TAKT); };

  /* ================= Anmeldung ================= */
  async function anmelden(t, r, n) {
    t = String(t).trim(); r = String(r).trim().replace(/^https:\/\/github\.com\//, '').replace(/\/+$/, '') || LAGER; if (/^gh[pousr]_/.test(t)) throw fehler('breit'); if (!/^github_pat_\w{20,}$/.test(t)) throw fehler('form'); const alt = C; C = { t, u: '', r, n: String(n || '').trim().slice(0, 30) || geraet(), sha: null, ids: [], offen: 1 };
    try { const ich = await ruf('GET', '/user'); if (!ich.j?.login) throw fehler('rein'); C.u = ich.j.login; if (r.includes('/')) [C.u, C.r] = r.split('/'); const l = await ruf('GET', weg_()); if (l.st !== 200) throw fehler('lager'); if (l.j.private === false) throw fehler('offenlager'); if (l.j.permissions && l.j.permissions.push === false) throw fehler('recht'); } catch (e) { C = alt; throw e; }
    start = true; gespielt = false; bereit = false; streit = null; merke(); return reihe(() => pruefe());
  }
  const abmelden = () => { C = null; streit = null; clearTimeout(uhr); uhr = 0; bereit = false; try { localStorage.removeItem('kfz.wolke'); } catch { /* gesperrt */ } setze('aus'); };

  /* ================= Anzeige ================= */
  const FEHLER = {
    netz: () => L('GitHub ist gerade nicht erreichbar. Gespielt wird auf dem Gerät weiter, gesichert später.', 'GitHub сейчас не отвечает. Играйте дальше, всё сохраняется на устройстве, в облако уйдёт позже.', 'GitHub isn’t answering. Keep playing, it’s saved on this device and goes up later.'),
    zu: () => L('Diese Seite darf nicht ins Netz. Die Wolke läuft in der Windows- und der Android-Fassung.', 'Этой странице закрыт выход в сеть. Облако работает в версиях для Windows и Android.', 'This page isn’t allowed online. The cloud works in the Windows and Android versions.'),
    rein: () => L('GitHub nimmt den Schlüssel nicht an. Er ist abgelaufen, gelöscht oder unvollständig kopiert.', 'GitHub не принимает ключ: он истёк, удалён или скопирован не целиком.', 'GitHub won’t accept the key. It has expired, been deleted or wasn’t copied in full.'),
    recht: () => L('Der Schlüssel darf hier nicht schreiben. Nötig ist „Contents: Read and write“.', 'Ключу нельзя сюда писать. В его правах нужно «Contents: Read and write».', 'The key can’t write here. It needs “Contents: Read and write”.'),
    lager: () => L('Dieses Lager findet der Schlüssel nicht. Gibt es das Lager, und ist es im Schlüssel ausgewählt?', 'Ключ не видит такого хранилища. Оно создано? Оно выбрано в самом ключе?', 'The key can’t see that repository. Does it exist, and did you pick it when making the key?'),
    offenlager: () => L('Dieses Lager kann jeder lesen. Bitte erst auf „Private“ stellen.', 'Это хранилище открыто для всех. Сначала сделайте его закрытым (Private).', 'Anyone can read that repository. Make it private first.'),
    alt: () => L('Der Stand in der Wolke stammt aus einer neueren Fassung des Spiels. Bitte erst das Spiel aktualisieren.', 'В облаке сохранение из более новой версии игры. Сначала обновите игру.', 'The cloud save comes from a newer version of the game. Update the game first.'),
    voll: () => L('Der Speicher des Geräts ist voll, der Stand wurde nicht übernommen.', 'На устройстве нет места, сохранение не загрузилось.', 'This device is out of storage, so the save wasn’t loaded.'),
    form: () => L('Das ist kein passender Schlüssel. Er beginnt mit github_pat_.', 'Это не тот ключ. Нужный начинается с github_pat_.', 'That’s not the right kind of key. It starts with github_pat_.'),
    breit: () => L('Dieser alte Schlüsseltyp öffnet alle deine Lager. Nimm den neuen, der nur eines öffnet: Er beginnt mit github_pat_.', 'Ключ старого вида открывает все ваши хранилища сразу. Возьмите новый, на одно хранилище: он начинается с github_pat_.', 'That older kind of key opens all your repositories. Use the newer one that opens just one: it starts with github_pat_.'),
  };
  const uhrzeit = (ms) => { const d = new Date(ms), h = new Date(); return d.toDateString() === h.toDateString() ? d.toLocaleTimeString(K.ORT, { hour: '2-digit', minute: '2-digit' }) : d.toLocaleString(K.ORT, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };
  const lage = () => (art === 'aus' ? L('Nicht angemeldet', 'Вход не выполнен', 'Not signed in') : art === 'streit' ? L('Zwei Stände, bitte wählen', 'Два сохранения, выберите одно', 'Two saves, pick one') : art === 'laeuft' || art === 'warten' ? L('Abgleich läuft', 'Сверяем с облаком', 'Syncing') : art === 'gut' ? (C.offen ? L('Neues wird gleich gesichert', 'Новое скоро уйдёт в облако', 'New progress goes up shortly') : C.zeit ? L(`Gesichert ${uhrzeit(C.zeit)}`, `Сохранено ${uhrzeit(C.zeit)}`, `Saved ${uhrzeit(C.zeit)}`) : L('Noch nichts zu sichern', 'Сохранять пока нечего', 'Nothing to save yet')) : art === 'netz' ? L('Keine Verbindung', 'Нет связи', 'No connection') : L('Bitte ansehen', 'Нужно ваше внимание', 'Needs a look'));
  function zeige() { const e = $('#hm-konto small'); if (e) e.textContent = lage(); const s = $('#wo-l'); if (s && C) { s.textContent = lage(); const f = $('#wo-f'); f.textContent = FEHLER[art]?.() || ''; f.hidden = !FEHLER[art]; } }
  const stand = (i, zeit, g) => `<b>${esc(i?.name || (i ? L('Karriere', 'Карьера', 'Career') : L('Training', 'Тренировка', 'Training')))}</b>${i ? `<span>${esc(T(K.KAR?.RANKS?.[i.rang]?.n || ''))}</span><span>${L(`Tag ${i.tag}`, `День ${i.tag}`, `Day ${i.tag}`)}, ${K.eur((+i.eur || 0).toLocaleString(K.ORT))}</span>` : ''}<small>${esc(g || '')}${zeit ? `, ${uhrzeit(zeit)}` : ''}</small>`;
  /** Zwei Stände: der Spieler entscheidet. Mitten in der Fahrt nur ein Hinweis, das Hauptmenü fragt dann nach */
  function frage() {
    setze('streit'); if (!streit) return; if (/^#(stadt|grube|platz|karosserie|auftrag)/.test(G.location.hash) && !$('#wo-l')) return void K.app?.say(L('In der Wolke liegt ein anderer Stand. Das Hauptmenü fragt nach, welcher gilt.', 'В облаке лежит другое сохранение. Выберете нужное в главном меню.', 'There’s a different save in the cloud. The main menu will ask which one to keep.'));
    const o = streit, p = o.p; app = app || K.app; app.show(`<h2>${L('Welcher Stand gilt?', 'Какое сохранение оставить?', 'Which save do you want?')}</h2><p>${p ? L('Auf zwei Geräten wurde getrennt weitergespielt. Der andere Stand geht nicht verloren: Er bleibt als Kopie auf dem Gerät oder im Verlauf auf GitHub.', 'На двух устройствах играли порознь. Второе сохранение не пропадёт: останется копией на устройстве или в истории на GitHub.', 'You’ve played on two devices separately. The other save isn’t lost: it stays as a copy on this device or in the history on GitHub.') : L('Die Datei in der Wolke lässt sich nicht lesen.', 'Файл в облаке не читается.', 'The file in the cloud can’t be read.')}</p><div class="wo-2">${p ? `<button type="button" id="wo-w">${K.ico('wolke')}<em>${L('Aus der Wolke', 'Из облака', 'From the cloud')}</em>${stand(p.info, Date.parse(p.zeit), p.geraet)}</button>` : ''}<button type="button" id="wo-h">${K.ico('ok')}<em>${L('Von diesem Gerät', 'С этого устройства', 'From this device')}</em>${stand(kurz(daten()), 0, C.n)}</button></div>`);
    const w = $('#wo-w'); if (w) w.onclick = () => { app.closeDlg(); reihe(() => nimm(o)); }; $('#wo-h').onclick = () => { streit = null; C.sha = o.sha; C.offen = 1; bereit = true; merke(); app.closeDlg(); reihe(() => sende()); };
  }
  function konto(meldung = '') {
    app = K.app; if (streit) return frage(); const link = (u, n, ic) => `<a class="btn wo-a" href="${u}" target="_blank" rel="noopener">${K.ico(ic)}<span>${n}</span></a>`;
    if (!C) {
      app.show(`<h2>${L('Konto', 'Учётная запись', 'Account')}</h2><p>${L('Der Fortschritt liegt dann in deinem GitHub und wandert von Gerät zu Gerät mit.', 'Прогресс будет лежать на вашем GitHub и сам переходить с устройства на устройство.', 'Your progress lives in your GitHub and follows you from device to device.')}</p><ol class="wo-s">
        <li><p>${L('Privates Lager anlegen. Auf der Seite nur „Create repository“ drücken. Beim zweiten Gerät entfällt das.', 'Создайте закрытое хранилище: на странице нажмите только «Create repository». На втором устройстве этот шаг не нужен.', 'Make a private repository: just press “Create repository” on the page. Skip this on your second device.')}</p>${link(U.neuLager, L('Lager anlegen', 'Создать хранилище', 'Make the repository'), 'wolke')}</li>
        <li><p>${L(`Schlüssel erstellen. Bei „Repository access“ „Only select repositories“ und dann ${LAGER} wählen, unten „Generate token“ drücken, Schlüssel kopieren.`, `Создайте ключ. В «Repository access» выберите «Only select repositories» и там ${LAGER}, внизу нажмите «Generate token» и скопируйте ключ.`, `Make a key. Under “Repository access” pick “Only select repositories”, then ${LAGER}, press “Generate token” at the bottom and copy the key.`)}</p>${link(U.neuKey(), L('Schlüssel erstellen', 'Создать ключ', 'Make the key'), 'schluessel')}</li>
        <li><p>${L('Schlüssel hier einfügen.', 'Вставьте ключ сюда.', 'Paste the key here.')}</p><label class="pick">${L('Schlüssel', 'Ключ', 'Key')}<input id="wo-t" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…"></label><div class="wo-z"><label class="pick">${L('Lager', 'Хранилище', 'Repository')}<input id="wo-r" value="${LAGER}" autocomplete="off" autocapitalize="off" spellcheck="false"></label><label class="pick">${L('Name dieses Geräts', 'Как назвать это устройство', 'Name for this device')}<input id="wo-n" value="${esc(geraet())}" maxlength="30" autocomplete="off"></label></div></li></ol>
        <p class="note">${L('Der Schlüssel wird im Spiel auf diesem Gerät abgelegt und öffnet nur dieses eine Lager. Gib ihn niemandem und schick ihn nicht in Chats.', 'Ключ хранится в игре на этом устройстве и открывает только одно это хранилище. Никому его не давайте и не отправляйте в чаты.', 'The key is kept in the game on this device and opens only that one repository. Don’t give it to anyone or paste it into chats.')}</p><p class="wo-e" id="wo-e" role="alert" ${meldung ? '' : 'hidden'}>${esc(meldung)}</p><div class="row"><button type="button" class="btn or" id="wo-j">${L('Anmelden', 'Войти', 'Sign in')}</button></div>`);
      const los = async () => { const b = $('#wo-j'), e = $('#wo-e'); if (b.disabled) return; b.disabled = true; e.hidden = true; try { await anmelden($('#wo-t').value, $('#wo-r').value, $('#wo-n').value); if (!store.fest && !streit && $('#wo-t')) konto(); } catch (x) { e.textContent = (FEHLER[x.art] || FEHLER.netz)(); e.hidden = false; b.disabled = false; } }; $('#wo-j').onclick = los; $('#wo-t').onkeydown = (e) => { if (e.key === 'Enter') los(); }; return;
    }
    const alt = store.get('wolke.alt', null); app.show(`<h2>${L('Konto', 'Учётная запись', 'Account')}</h2><table class="live"><tr><td>GitHub</td><td>${esc(C.u)}</td></tr><tr><td>${L('Lager', 'Хранилище', 'Repository')}</td><td><a href="https://github.com/${encodeURIComponent(C.u)}/${encodeURIComponent(C.r)}" target="_blank" rel="noopener">${esc(C.r)}</a></td></tr><tr><td>${L('Dieses Gerät', 'Это устройство', 'This device')}</td><td>${esc(C.n)}</td></tr><tr><td>${L('Stand', 'Сохранение', 'Save')}</td><td id="wo-l"></td></tr></table><p class="wo-e" id="wo-f" role="alert" hidden></p>
      <p class="note">${L('Gesichert wird von selbst, während du spielst und wenn du das Spiel verlässt. Grafik, Ton, Steuerung und Sprache bleiben auf jedem Gerät eigen.', 'Сохраняется само: пока играете и когда выходите из игры. Картинка, звук, управление и язык на каждом устройстве свои.', 'It saves by itself while you play and when you leave. Graphics, sound, controls and language stay separate on each device.')}</p><p class="note">${L('Das Protokoll hält Fehler, Bildrate und Spielverlauf fest und landet im selben privaten Lager unter debug. Schlüssel und Werkstattname stehen nicht darin.', 'Данные отладки: ошибки, плавность и ход игры. Они лежат в том же закрытом хранилище, в папке debug. Ключа и названия мастерской там нет.', 'The debug log records errors, frame rate and how the game went. It sits in the same private repository, under debug. It never contains your key or the workshop’s name.')}</p><div class="row"><button type="button" class="btn or" id="wo-j">${L('Jetzt abgleichen', 'Сверить сейчас', 'Sync now')}</button>${alt ? `<button type="button" id="wo-k">${L(`Kopie von ${uhrzeit(alt.zeit)} zurückholen`, `Вернуть копию: ${uhrzeit(alt.zeit)}`, `Bring back the copy from ${uhrzeit(alt.zeit)}`)}</button>` : ''}<button type="button" id="wo-log" aria-pressed="${!!K.Log?.an}"></button><button type="button" id="wo-x">${L('Abmelden', 'Выйти', 'Sign out')}</button></div>`); zeige();
    { const b = $('#wo-log'); if (b) { const z = () => { b.textContent = K.Log?.an ? L('Protokoll für die Fehlersuche: an', 'Данные отладки: пишутся', 'Debug log: on') : L('Protokoll für die Fehlersuche: aus', 'Данные отладки: не пишутся', 'Debug log: off'); b.setAttribute('aria-pressed', !!K.Log?.an); }; z(); b.onclick = () => { K.Log.schalte(!K.Log.an); z(); }; } }
    $('#wo-j').onclick = () => { reihe(() => pruefe()); logSende(true); }; $('#wo-x').onclick = () => { abmelden(); konto(); };
    const k = $('#wo-k'); if (k) k.onclick = () => { app.show(`<h2>${L('Kopie zurückholen?', 'Вернуть копию?', 'Bring back the copy?')}</h2><p>${L('Sie ersetzt den jetzigen Stand, hier und in der Wolke. Der jetzige wird dafür zur Kopie.', 'Она заменит нынешнее сохранение и здесь, и в облаке. А нынешнее само станет копией.', 'It replaces your current save, here and in the cloud. The current one becomes the copy.')}</p><div class="wo-2"><button type="button" id="wo-w">${K.ico('zuruck')}<em>${L('Kopie', 'Копия', 'Copy')}</em>${stand(kurz(alt.daten), alt.zeit, C.n)}</button></div><div class="row"><button type="button" id="wo-n">${L('Abbrechen', 'Отмена', 'Cancel')}</button></div>`); $('#wo-w').onclick = () => { app.closeDlg(); reihe(() => nimm({ p: { daten: alt.daten, geraet: '' } })); }; $('#wo-n').onclick = () => konto(); };
  }

  K.Wolke = {
    KEYS, FORMAT, U, konto, lage, anmelden, abmelden, /** nach dem letzten Skript: erster Abgleich und Lauscher */
    start() {
      let g = null; try { g = sessionStorage.getItem('kfz.geladen'); sessionStorage.removeItem('kfz.geladen'); } catch { /* gesperrt */ } if (g !== null) setTimeout(() => K.app.say(g ? L(`Stand geladen, zuletzt gespielt auf: ${g}`, `Сохранение загружено, до этого играли на: ${g}`, `Save loaded, last played on: ${g}`) : L('Kopie zurückgeholt.', 'Копия возвращена.', 'Copy brought back.')), 600);
      addEventListener('hashchange', () => { if (!/^#(menue)?$/.test(location.hash)) gespielt = true; else if (streit) frage(); });
      addEventListener('online', () => { if (art === 'netz') reihe(() => pruefe()); });
      document.addEventListener('visibilitychange', () => { if (document.hidden) { weg = Date.now(); if (C?.offen && bereit && !streit) reihe(() => sende(true)); else if (C) logSende(true); } else if (weg && Date.now() - weg > 6e4) reihe(() => pruefe()); });
      if (C) reihe(() => pruefe());
    },
    neuLaden: () => { history.replaceState(null, '', '#menue'); location.reload(); }, get art() { return art; }, get C() { return C; }, get kette() { return kette; }, get streit() { return streit; }, waehle: (w) => { const o = streit; streit = null; if (w === 'wolke') return reihe(() => nimm(o)); C.sha = o.sha; C.offen = 1; bereit = true; merke(); return reihe(() => sende()); },
  };
})(globalThis);
