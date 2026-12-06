/* BuyKart is fully offline: files are served from cache.
   Change CACHE_NAME to any new text whenever you change any file below. */
const CACHE_NAME = "buykart-2026-12-07f";

const urls = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./manifest.json",
  "./defaults.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", event => {
  // Cache each file separately so one missing file cannot block the whole update
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      Promise.allSettled(urls.map(u => cache.add(new Request(u, { cache: "reload" }))))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then(hit => {
      if (hit) return hit;
      if (event.request.mode === "navigate") return caches.match("./index.html");
      return fetch(event.request).catch(() => Response.error());
    })
  );
});