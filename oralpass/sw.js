const CACHE_NAME = 'gusulpass-beta-v2.1.0';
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
  './src/styles/panels.css',
  './src/styles/intro-guide.css',
  './src/data/oral-questions-kspo-rule.mjs',
  './src/data/oral-questions-kspo-method.mjs',
  './src/data/oral-questions-pilates.mjs',
  './src/data/oral-questions.mjs',
  './src/data/anatomy-cards-upper.mjs',
  './src/data/anatomy-cards-core.mjs',
  './src/data/anatomy-cards-lower.mjs',
  './src/data/anatomy-cards.mjs',
  './src/data/practical-reference-kspo.mjs',
  './src/data/practical-reference-pilates.mjs',
  './src/data/practical-reference.mjs',
  './src/core/exam-engine.mjs',
  './src/services/storage.mjs',
  './src/services/admob-service.mjs',
  './src/services/monetization.mjs',
  './src/services/voice-recorder.mjs',
  './src/ui/dom.mjs',
  './src/ui/timer-ring-svg.mjs',
  './src/ui/body-map-svg.mjs',
  './src/ui/oral-session.mjs',
  './src/ui/oral-result.mjs',
  './src/ui/oral-view.mjs',
  './src/ui/anatomy-view.mjs',
  './src/ui/quiz-view.mjs',
  './src/ui/reference-view.mjs',
  './src/ui/stats-view.mjs',
  './src/ui/guide-modal.mjs',
  './src/ui/legal-modal.mjs',
  './src/ui/pro-modal.mjs',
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
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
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
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          return response;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});
