const CACHE_NAME = 'insaenggudo-beta-v3.0.0';
const CORE_ASSETS = [
  './',
  './index.html',
  './privacy-policy.html',
  './manifest.json',
  './assets/icon.svg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/apple-touch-icon.png',
  './src/app.mjs',
  './beta-bar.css',
  './beta-bar.mjs',
  './src/styles/tokens.css',
  './src/styles/app.css',
  './src/styles/components.css',
  './src/styles/intro-guide.css',
  './src/core/composition-engine.mjs',
  './src/core/scene-analyzer.mjs',
  './src/core/edge-extractor.mjs',
  './src/core/filter-engine.mjs',
  './src/data/poses-db.mjs',
  './src/data/filters-db.mjs',
  './src/services/storage.mjs',
  './src/services/monetization.mjs',
  './src/services/camera-service.mjs',
  './src/ui/dom.mjs',
  './src/ui/tab-camera.mjs',
  './src/ui/tab-poses.mjs',
  './src/ui/tab-custom.mjs',
  './src/ui/tab-studio.mjs',
  './src/ui/tab-pro.mjs',
  './src/ui/guide-modal.mjs',
  './src/ui/legal-modals.mjs'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).catch(() => caches.match('./index.html'));
    })
  );
});
