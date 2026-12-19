// Service Worker za Linearna algebra I PWA
// Strategija:
// - App datoteke (same-origin): network-first uz cache fallback (automatsko azuriranje cim ima interneta!)
// - KaTeX CDN asseti (jsDelivr): cache-first uz spremanje pri prvom ucitavanju (radi offline!)

const CACHE_NAME = 'la1-uniri-v1';
const KATEX_CACHE = 'la1-katex-v1';

const APP_ASSETS = [
  './',
  './index.html',
  './interaktivno.html',
  './kvizovi.html',
  './kolokvij_simulacija.html',
  './tutorials_data.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k !== KATEX_CACHE)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // 1. KaTeX CDN resursi (CSS, JS, fontovi) — cache-first + runtime cache
  if (url.hostname === 'cdn.jsdelivr.net' && url.pathname.includes('katex')) {
    event.respondWith(
      caches.open(KATEX_CACHE).then((cache) =>
        cache.match(req).then((cached) => {
          if (cached) return cached;
          return fetch(req).then((resp) => {
            if (resp && (resp.ok || resp.type === 'opaque')) {
              cache.put(req, resp.clone());
            }
            return resp;
          }).catch(() => cached);
        })
      )
    );
    return;
  }

  // 2. Same-origin app resursi — network-first s fallbackom na cache
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then((resp) => {
          if (resp && resp.ok) {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return resp;
        })
        .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
    );
  }
});
