// Сначала кэш, обновление в фоне: приложение открывается в зале без сети, новая версия видна со следующего запуска.
const CACHE = 'gym-v2';
const FILES = [
  './', 'manifest.webmanifest', 'css/app.css', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/app.js', 'js/store.js',
  'js/ai/gemini.js', 'js/ai/tasks.js',
  'js/core/backup.js', 'js/core/body.js', 'js/core/exercises.js', 'js/core/facts.js', 'js/core/health.js', 'js/core/importers.js', 'js/core/nutrition.js',
  'js/core/program.js', 'js/core/shape.js', 'js/core/stats.js', 'js/core/util.js', 'js/core/zip.js',
  'js/ui/charts.js', 'js/ui/dom.js', 'js/ui/food.js', 'js/ui/gym.js', 'js/ui/home.js', 'js/ui/more.js', 'js/ui/plan.js', 'js/ui/scan.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  // Источник github.io общий для всех проектов пользователя, поэтому удаляются только свои кэши.
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('gym-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request, { cache: 'no-cache' }).then(async (res) => {
      if (res.ok) await cache.put(e.request, res.clone());
      return res;
    });
    if (!cached) return fresh;
    e.waitUntil(fresh.catch(() => {}));
    return cached;
  })());
});
