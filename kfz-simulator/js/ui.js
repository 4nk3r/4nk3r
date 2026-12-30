/* Sprache und kleine Hilfen */
(function (G) {
  const K = (G.KFZ = G.KFZ || {});
  const store = {
    get(k, d) { try { const v = localStorage.getItem('kfz.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { if (store.fest) return; const n = String(JSON.stringify(v)); try { if (localStorage.getItem('kfz.' + k) === n) return; localStorage.setItem('kfz.' + k, n); } catch { /* Speicher gesperrt: nur Sitzung */ } store.neu?.(k); },
    /** fest: Nach dem Einspielen eines Standes darf bis zum Neuladen nichts mehr schreiben. neu(k): meldet Änderungen an js/wolke.js */
    fest: false, neu: null,
  };
  K.store = store;
  K.V = K.VEHICLES.astra; // aktuelles Fahrzeug, von der Ablaufsteuerung gesetzt
  K.lang = store.get('lang', 'ru');
  K.T = (x) => (typeof x === 'function' ? K.T(x(K.V)) : x == null ? '' : typeof x === 'object' ? x[K.lang] ?? (K.lang === 'en' ? x.de : x.ru) ?? x.de : String(x));
  K.L = (de, ru, en) => (K.lang === 'de' ? de : K.lang === 'en' ? en ?? de : ru);
  Object.defineProperty(K, 'ORT', { get: () => ({ de: 'de-DE', en: 'en-GB' }[K.lang] || 'ru-RU') });
  /** Dezimalkomma in gemeinsamen Beschriftungen, im Englischen ein Punkt. Tausender (drei Ziffern) bleiben. */
  K.zk = (s) => (K.lang === 'en' ? String(s).replace(/(\d),(\d{1,2})(?!\d)/g, '$1.$2') : s);
  K.fmt = (x, d = 1) => (Number.isFinite(x) ? x.toFixed(d).replace(/^-(?=[0.]*$)/, '').replace('-', '−').replace('.', K.lang === 'en' ? '.' : ',') : '–');
  /** Räder kurz: vorn links, vorn rechts, hinten links, hinten rechts */
  K.R4K = () => ({ ru: ['ПЛ', 'ПП', 'ЗЛ', 'ЗП'], en: ['FL', 'FR', 'RL', 'RR'] })[K.lang] || ['VL', 'VR', 'HL', 'HR'];
  K.$ = (s, r = document) => r.querySelector(s);
  K.$$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* Siebensegmentanzeige als SVG */
  const SEG = { a: 'M3 1h12l-2.4 2.6H5.4z', b: 'M16 2v12l-2.5-1.5V4.6z', c: 'M16 16v12l-2.5-2.6v-7.9z', d: 'M3 29h12l-2.4-2.6H5.4z', e: 'M2 16v12l2.5-2.6v-7.9z', f: 'M2 2v12l2.5-1.5V4.6z', g: 'M3.4 15l2-1.3h7.2l2 1.3-2 1.3H5.4z' };
  const DIG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', '−': 'g', O: 'abcdef', L: 'fed', ' ': '', F: 'afeg', U: 'bcdef', S: 'afgcd', E: 'afged', r: 'eg' };
  K.lcd = (txt) => {
    let x = 0, out = '';
    for (const ch of String(txt)) {
      if (ch === ',' || ch === '.') { out += `<circle cx="${x - 0.6}" cy="28.6" r="1.7"/>`; continue; }
      out += `<g transform="translate(${x} 0)">${[...(DIG[ch] ?? '')].map((s) => `<path d="${SEG[s]}"/>`).join('')}</g>`; x += 20;
    }
    const w = 6 * 20; return `<svg class="lcd" viewBox="${x - w - 1} -1 ${w + 1} 33" role="img" aria-label="${txt}">${out}</svg>`;
  };

  /* Rundinstrument */
  K.dial = (v, max, unit, o = {}) => {
    const a0 = -120, a = a0 + 240 * Math.min(1, Math.max(0, v / max)), n = o.n || 5, P = (deg, r) => { const q = (deg - 90) * Math.PI / 180; return [60 + r * Math.cos(q), 62 + r * Math.sin(q)]; };
    let s = '';
    for (let i = 0; i <= n * 2; i++) { const d = a0 + 240 * i / (n * 2), [x1, y1] = P(d, 50), [x2, y2] = P(d, i % 2 ? 46 : 42); s += `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="#222" stroke-width="${i % 2 ? 1 : 2}"/>`; if (!(i % 2)) { const [x, y] = P(d, 33); s += `<text x="${x.toFixed(1)}" y="${(y + 3.5).toFixed(1)}" font-size="9.5" text-anchor="middle" fill="#222">${+(max * i / (n * 2)).toFixed(1)}</text>`; } }
    const [nx, ny] = P(a, 45);
    return `<svg class="dial" viewBox="0 0 120 118" role="img" aria-label="${K.fmt(v, o.d ?? 1)} ${unit}"><circle cx="60" cy="62" r="55" fill="#fdfdf9" stroke="#3a4048" stroke-width="4"/>${s}<text x="60" y="88" font-size="10" text-anchor="middle" fill="#222">${unit}</text><path d="M60 62L${nx.toFixed(1)} ${ny.toFixed(1)}" stroke="#d8420b" stroke-width="2.6" stroke-linecap="round"/><circle cx="60" cy="62" r="4.5" fill="#222"/><text x="60" y="112" font-size="0" >.</text></svg>`;
  };
})(globalThis);
