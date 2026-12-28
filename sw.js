// [v3.5.0] 升級 PWA 版本快取至 v3.5.0 (Header 獨立排版、三層動態選單與頂部掛件塌陷)
const CACHE_NAME = 'vault-pwa-v3.8.0';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './seriesIntegrator.js',
  './dinoTrackSurprise.js',
  './app.js',
  './manifest.json',
  './icon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  const isSameOrigin = url.origin === self.location.origin;

  // 外部 API（天氣、ISBN 查詢）不強行快取，避免過期或失敗汙染快取
  if (!isSameOrigin && (url.hostname.includes('open-meteo.com') || url.hostname.includes('googleapis.com'))) {
    return;
  }

  // 同源靜態檔：Stale-While-Revalidate，兼顧秒開與背景更新
  if (isSameOrigin) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const networkFetch = fetch(req)
          .then((res) => {
            if (res && res.status === 200 && res.type === 'basic') {
              const clone = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
            }
            return res;
          })
          .catch(() => cached);

        return cached || networkFetch;
      })
    );
    return;
  }

  // 外部 CDN 腳本：快取優先、網路備援，斷網時不拋出未捕捉例外
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
          }
          return res;
        })
        .catch(() => new Response('', { status: 503, statusText: 'Offline' }));
    })
  );
});
