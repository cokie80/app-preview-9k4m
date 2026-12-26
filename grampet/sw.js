const CACHE_NAME = 'grampet-beta-v2.1.0';
const ASSETS = [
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
  './src/styles/widgets.css',
  './src/styles/intro-guide.css',
  './src/core/pet-nutrition.mjs',
  './src/core/pet-state-helpers.mjs',
  './src/core/freshness.mjs',
  './src/core/bcs-guide.mjs',
  './src/data/pet-foods-db.mjs',
  './src/data/food-safety-db.mjs',
  './src/data/food-safety-danger.mjs',
  './src/data/food-safety-caution.mjs',
  './src/data/food-safety-safe.mjs',
  './src/i18n/messages.mjs',
  './src/i18n/ko.mjs',
  './src/i18n/en.mjs',
  './src/i18n/ja.mjs',
  './src/services/storage.mjs',
  './src/services/backup-share.mjs',
  './src/services/monetization.mjs',
  './src/ui/icons.mjs',
  './src/ui/bowl-svg.mjs',
  './src/ui/app-actions.mjs',
  './src/ui/food-db-modal.mjs',
  './src/ui/bcs-modal.mjs',
  './src/ui/guide-modal.mjs',
  './src/ui/legal-modal.mjs',
  './src/ui/modals.mjs',
  './src/ui/dom.mjs',
  './src/ui/pet-profile-card.mjs',
  './src/ui/tab-feeding.mjs',
  './src/ui/tab-food-safety.mjs',
  './src/ui/tab-transition.mjs',
  './src/ui/tab-freshness.mjs',
  './src/ui/tab-weight-pro.mjs',
  './src/app.mjs',
  './beta-bar.css',
  './beta-bar.mjs'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      });
    })
  );
});
