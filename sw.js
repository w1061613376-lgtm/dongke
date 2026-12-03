const CACHE_PREFIX = 'dongke-shell-';
const CACHE_NAME = `${CACHE_PREFIX}v2.1.0`;
const scopeURL = self.registration.scope;
const shellPaths = [
  './', './index.html', './styles.css', './food.css', './app.js', './workout.js',
  './nutrition.js', './backup.js', './food-ui.js',
  './garden.js', './garden-ui.js', './garden.css',
  './manifest.webmanifest', './icon.svg', './icon-192.png',
  './icon-512.png', './apple-touch-icon.png',
];
const shellURLs = shellPaths.map((item) => new URL(item, scopeURL).href);
const shellURLSet = new Set(shellURLs);

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(shellURLs);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  url.search = '';
  url.hash = '';
  const isNavigation = request.mode === 'navigate' && url.href.startsWith(scopeURL);
  if (!shellURLSet.has(url.href) && !isNavigation) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cacheKey = isNavigation ? new URL('./index.html', scopeURL).href : url.href;
    try {
      const response = await fetch(request);
      if (response.ok && response.type === 'basic') {
        // The shell contains no workout or meal data. Personal records stay on the device.
        try {
          await cache.put(cacheKey, response.clone());
        } catch (error) {
          // Storage restrictions must not discard a successful online response.
          console.warn('动刻无法更新离线缓存：', url.pathname, error);
        }
        return response;
      }
      const cached = await cache.match(cacheKey);
      return cached || response;
    } catch (error) {
      const cached = await cache.match(cacheKey);
      if (cached) return cached;
      console.warn('动刻离线资源不可用：', url.pathname, error);
      return new Response('当前离线，且此页面尚未缓存。请联网打开动刻一次后再试。', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }
  })());
});
