const CACHE_NAME = 'fizika-uniri-hub-6fcec13';
const CORE = ['./', './index.html', './manifest.json', './hub_xp_bridge.js', './icon-192.png', './icon-512.png', './assets/poster_v2_cpp.jpg', './assets/poster_v3_jazz.jpg'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // Cache-first for KaTeX CDN assets so math renders offline
  if (url.hostname.includes('jsdelivr.net')) {
    e.respondWith(
      caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
        const cp = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(e.request, cp));
        return res;
      }))
    );
    return;
  }
  // Never intercept cross-origin embeds (e.g. youtube-nocookie.com on explicit Play click)
  if (url.origin !== self.location.origin) return;
  // Network-first for app files so every GitHub Pages push auto-updates on student devices
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res && res.status === 200) {
        const cp = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(e.request, cp));
      }
      return res;
    }).catch(() => caches.match(e.request))
  );
});
