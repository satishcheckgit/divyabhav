/* दिव्य भाव service worker — hand-written (no build plugin).
   Strategy: precache app shell + icons; navigation network-first with
   cache/offline fallback; static assets & audio cache-first. */
/* Version badhane se purani cache saaf hoti hai — CSS/JS badle toh
   ye bhi badhao, warna purani shell/style atki reh sakti hai. */
const VERSION = "divya-bhav-v10";
const SHELL = `${VERSION}-shell`;
const RUNTIME = `${VERSION}-runtime`;
const RUNTIME_MAX = 120;
const PRECACHE = [
  "/", "/panchang", "/panchang/aaj", "/puja", "/kundli", "/rashifal", "/privacy", "/offline",
  "/manifest.webmanifest",
  "/icons/icon-192.png", "/icons/icon-512.png", "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
];

/* Sirf sahi (200) jawab cache karo — 404/error cache ho jaye toh
 * baad mein file aa jaane par bhi purani galti dikhti rehti hai.
 * Runtime cache ki hadd bhi hai, purani cheezein apne aap saaf. */
async function putRuntime(request, response) {
  if (!response || !response.ok) return;
  const cache = await caches.open(RUNTIME);
  await cache.put(request, response);
  const keys = await cache.keys();
  for (const key of keys.slice(0, Math.max(0, keys.length - RUNTIME_MAX))) {
    await cache.delete(key);
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL)
      // Ek file 404 ho toh poora precache na ruke — jo mile woh rakho.
      .then((cache) => Promise.all(PRECACHE.map((url) => cache.add(url).catch(() => {}))))
      .then(() => self.skipWaiting())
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
  // Taaza page hamesha pehle — purana page kabhi atka nahi dikhega.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          event.waitUntil(putRuntime(request, res.clone()));
          return res;
        })
        .catch(async () => (await caches.match(request)) || (await caches.match("/offline")))
    );
    return;
  }

  // Audio + icons + Next static (JS/CSS/font): cache first —
  // inke naam mein hash hota hai, badle toh naya naam aata hai.
  if (url.pathname.startsWith("/audio/") || url.pathname.startsWith("/icons/") || url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(request).then((hit) =>
        hit || fetch(request).then((res) => {
          event.waitUntil(putRuntime(request, res.clone()));
          return res;
        })
      )
    );
    return;
  }

  // Tasveerein (deity hero, optimizer copy) + baaki sab:
  // stale-while-revalidate — rakhi hui turant dikhe, taaza peeche
  // se aa jaye. Wahi naam se tasveer badli ho toh dusri baar nayi.
  event.respondWith(
    caches.match(request).then((hit) => {
      const network = fetch(request).then((res) => {
        event.waitUntil(putRuntime(request, res.clone()));
        return res;
      }).catch(() => hit);
      return hit || network;
    })
  );
});

// ── Web-push सूचना ──────────────────────────────────────────
// AstroServ JSON भेजता है: { title, body, url, icon, badge, tag }
// कुछ गायब/गड़बड़ हो तो Hindi default — सूचना फिर भी दिखे,
// खाली push पर browser की चेतावनी न आए.
function pushPayload(event) {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    try {
      const text = event.data ? event.data.text() : "";
      if (text) data = { body: text };
    } catch {
      data = {};
    }
  }
  if (!data || typeof data !== "object") data = {};
  const str = (v, max) =>
    typeof v === "string" && v.trim() ? v.trim().slice(0, max) : "";
  // Click पर सिर्फ़ अपने ही origin का path खुले — बाहर का url नहीं.
  let url = "/";
  const rawUrl = str(data.url, 512);
  if (rawUrl.startsWith("/") && !rawUrl.startsWith("//")) {
    url = rawUrl;
  } else if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.origin === self.location.origin) {
        url = parsed.pathname + parsed.search + parsed.hash;
      }
    } catch {
      url = "/";
    }
  }
  return {
    title: str(data.title, 120) || "दिव्य भाव",
    body: str(data.body, 300) || "आज का पंचांग और भक्ति सूचना देखें।",
    url,
    icon: str(data.icon, 512) || "/icons/icon-192.png",
    badge: str(data.badge, 512) || "/icons/icon-192.png",
    tag: str(data.tag, 80) || "divya-bhav",
    image: /^https:\/\//.test(str(data.image, 512)) ? str(data.image, 512) : "",
  };
}

self.addEventListener("push", (event) => {
  const payload = pushPayload(event);
  const options = {
    body: payload.body,
    icon: payload.icon,
    badge: payload.badge,
    tag: payload.tag,
    lang: "hi",
    renotify: true,
    data: { url: payload.url },
  };
  if (payload.image) options.image = payload.image;
  event.waitUntil(
    self.registration.showNotification(payload.title, options).catch(() =>
      // Tasveer/icon atke toh saada sandesh phir bhi dikhe —
      // khaali push par browser ki chetaavni na aaye.
      self.registration.showNotification(payload.title, {
        body: payload.body,
        tag: payload.tag,
        lang: "hi",
        data: { url: payload.url },
      })
    )
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url =
    (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then(async (clients) => {
        // ऐप पहले से खुला हो तो वही tab सामने लाकर सही page पर ले जाएँ.
        for (const client of clients) {
          try {
            if (new URL(client.url).origin !== self.location.origin) continue;
          } catch {
            continue;
          }
          if ("navigate" in client) {
            try {
              await client.navigate(url);
            } catch {
              /* navigate न हो तो सिर्फ़ focus ही सही */
            }
          }
          return client.focus();
        }
        return self.clients.openWindow(url);
      })
  );
});
