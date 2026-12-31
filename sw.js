/* 万象时册 laoyi — Service Worker
 * 策略：
 *  - 仅处理同源 GET 请求；跨域（如 AI 接口、天气接口）与 POST 一律放行，不缓存。
 *  - 导航请求走 network-first（保证拿到最新 index.html），失败时回退缓存壳。
 *  - 静态资源走 stale-while-revalidate（先给缓存，后台更新）。
 */
const VERSION = 'laoyi-v1.0.0';
const CACHE = `${VERSION}-shell`;

const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './assets/icon.svg',
  './assets/icon-maskable.svg',
  './js/app.js',
  './js/art.js',
  './js/art-thumb.js',
  './js/art-model.js',
  './js/icons.js',
  './js/kit.js',
  './js/recommend.js',
  './js/seed.js',
  './js/util.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('laoyi-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put('./index.html', copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match('./index.html').then((hit) => hit || caches.match('./')))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((hit) => {
      const network = fetch(req)
        .then((res) => {
          if (res && res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => hit);
      return hit || network;
    })
  );
});
