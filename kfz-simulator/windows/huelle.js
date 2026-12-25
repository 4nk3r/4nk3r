/* Nur in der Windows-Fassung: Vollbild des Fensters, Links im Browser, Ton aus im Hintergrund, schmale Bildlaufleisten */
(() => {
  const R = () => window.runtime; let film = 0;
  const st = document.createElement('style'); st.textContent = '*{scrollbar-width:thin;scrollbar-color:#8496a899 transparent}'; document.head.append(st);
  addEventListener('keydown', async (e) => { if (e.key !== 'F11' && !(e.key === 'Enter' && e.altKey)) return; e.preventDefault(); e.stopPropagation(); if (e.repeat || !R()) return; if (await R().WindowIsFullscreen()) R().WindowUnfullscreen(); else R().WindowFullscreen(); }, true);
  /* Vollbild eines Elements füllt in WebView2 nur das Fenster: Fenster mitnehmen und danach zurück */
  document.addEventListener('fullscreenchange', async () => { if (!R()) return; if (document.fullscreenElement) { if (!await R().WindowIsFullscreen()) { film = 1; R().WindowFullscreen(); } } else if (film) { film = 0; R().WindowUnfullscreen(); } });
  addEventListener('click', (e) => { const a = e.target.closest?.('a[href]'); if (!a || !/^https?:/.test(a.getAttribute('href')) || !R()) return; e.preventDefault(); R().BrowserOpenURL(a.href); }, true);
  document.addEventListener('visibilitychange', () => { const c = globalThis.KFZ?.Sound?.ctx; if (c) document.hidden ? c.suspend() : c.resume(); });
})();
