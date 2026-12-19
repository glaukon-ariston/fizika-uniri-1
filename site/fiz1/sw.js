const CACHE_NAME = "fiz1-uniri-v2";
const APP_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./tutorials_data.js",
  "./interaktivno.html",
  "./kvizovi.html",
  "./kolokvij_simulacija.html",
  "./icon-192.png",
  "./icon-512.png"
];

const KATEX_URLS = [
  "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css",
  "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js",
  "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async cache => {
      await cache.addAll(APP_ASSETS);
      // Best-effort pre-cache of KaTeX CDN assets
      await Promise.allSettled(
        KATEX_URLS.map(url =>
          fetch(url, { mode: "cors" })
            .then(resp => (resp.ok ? cache.put(url, resp) : null))
            .catch(() => null)
        )
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Cache-first for immutable KaTeX CDN assets (fonts, css, js)
  if (url.hostname === "cdn.jsdelivr.net") {
    event.respondWith(
      caches.match(req).then(cached => {
        if (cached) return cached;
        return fetch(req).then(resp => {
          if (resp && resp.ok) {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then(c => c.put(req, copy));
          }
          return resp;
        }).catch(() => cached);
      })
    );
    return;
  }

  // Network-first for app files so students always get auto-updates, with offline cache fallback
  event.respondWith(
    fetch(req)
      .then(resp => {
        if (resp && resp.ok) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then(c => c.put(req, copy));
        }
        return resp;
      })
      .catch(() => caches.match(req))
  );
});
