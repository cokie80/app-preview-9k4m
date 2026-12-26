const CACHE_NAME = 'namneunbaedal-beta-v2.1.0';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './assets/icon.svg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/apple-touch-icon.png',
  './src/styles/tokens.css',
  './src/styles/app.css',
  './src/styles/components.css',
  './src/styles/intro-guide.css',
  './src/core/calculator.mjs',
  './src/core/bep-tax.mjs',
  './src/data/industry-benchmarks.mjs',
  './src/services/storage.mjs',
  './src/services/monetization.mjs',
  './src/ui/dom.mjs',
  './src/ui/guide-modal.mjs',
  './src/ui/legal-modals.mjs',
  './src/ui/modals.mjs',
  './src/ui/actions.mjs',
  './src/ui/calc-cards.mjs',
  './src/ui/tab-calculator.mjs',
  './src/ui/tab-menus.mjs',
  './src/ui/tab-bep-tax.mjs',
  './src/ui/tab-settings.mjs',
  './src/ui/tab-pro.mjs',
  './src/app.mjs',
  './beta-bar.css',
  './beta-bar.mjs'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          if (!response || response.status !== 200 || response.type !== 'basic') {
            return response;
          }
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          return response;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});
