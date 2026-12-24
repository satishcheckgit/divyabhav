/* दिव्य भक्ति service worker — hand-written (no build plugin).
   Strategy: precache app shell + icons; navigation network-first with
   cache/offline fallback; static assets & audio cache-first. */
/* Version badhane se purani cache saaf hoti hai — CSS/JS badle toh
   ye bhi badhao, warna purani shell/style atki reh sakti hai. */
const VERSION = "divya-bhakti-v5";
const SHELL = `${VERSION}-shell`;
const RUNTIME = `${VERSION}-runtime`;
const PRECACHE = [
  "/", "/panchang", "/panchang/aaj", "/puja", "/kundli", "/rashifal", "/privacy", "/offline",
  "/manifest.webmanifest",
  "/icons/icon-192.png", "/icons/icon-512.png", "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // API responses kabhi cache mat karo — city search jaisi live cheez
  // purani (fallback) cache se atak jati hai.
  if (url.pathname.startsWith("/api/")) return;

  // Page navigations: network first, then cache, then offline page.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(RUNTIME).then((c) => c.put(request, copy));
          return res;
        })
        .catch(async () => (await caches.match(request)) || (await caches.match("/offline")))
    );
    return;
  }

  // Audio + icons + Next static: cache first (immutable-ish).
  if (url.pathname.startsWith("/audio/") || url.pathname.startsWith("/icons/") || url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(request).then((hit) =>
        hit || fetch(request).then((res) => {
          const copy = res.clone();
          caches.open(RUNTIME).then((c) => c.put(request, copy));
          return res;
        })
      )
    );
    return;
  }

  // Everything else: stale-while-revalidate.
  event.respondWith(
    caches.match(request).then((hit) => {
      const network = fetch(request).then((res) => {
        const copy = res.clone();
        caches.open(RUNTIME).then((c) => c.put(request, copy));
        return res;
      }).catch(() => hit);
      return hit || network;
    })
  );
});
