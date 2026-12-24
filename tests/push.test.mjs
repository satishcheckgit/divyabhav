import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ALL_PUSH_PREFS_ON, DEFAULT_PUSH_PREFS, PUSH_PROMPT_SNOOZE_MS,
  anyPushPrefOn, decidePushPrompt, detectPushSupport,
  isValidVapidPublicKey, normalizePushPrefs, pushPromptSnoozeUntil,
  urlBase64ToUint8Array, withPushPref,
} from "../lib/push-client.ts";
import {
  buildBackendPrefsBody, buildBackendSubscribeBody,
  buildBackendUnsubscribeBody, cleanPushCity, cleanPushEndpoint,
  cleanPushPrefs, cleanPushSubscription, cleanTimezone,
  extractVapidPublicKey, hindiPushErrorFor, toBackendPushCity,
} from "../lib/push-core.ts";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("vapid key conversion: base64url, padding, galat key par error", () => {
  assert.deepEqual([...urlBase64ToUint8Array("AQID")], [1, 2, 3]);
  assert.deepEqual([...urlBase64ToUint8Array("-_8")], [251, 255]); // -_ wale akshar
  assert.deepEqual([...urlBase64ToUint8Array("AQIDBA==")], [1, 2, 3, 4]);
  assert.throws(() => urlBase64ToUint8Array(""));
  assert.throws(() => urlBase64ToUint8Array("not a key!!"));
  // Asli aakar: 65 byte, pehla 0x04
  const real = Buffer.concat([Buffer.from([4]), Buffer.alloc(64, 7)])
    .toString("base64url");
  assert.equal(isValidVapidPublicKey(real), true);
  assert.equal(urlBase64ToUint8Array(real).length, 65);
  assert.equal(isValidVapidPublicKey("AQID"), false);
  assert.equal(isValidVapidPublicKey(""), false);
  assert.equal(isValidVapidPublicKey(null), false);
});

test("support pehchan: supported / iOS install nahi / unsupported", () => {
  const full = {
    hasServiceWorker: true, hasPushManager: true, hasNotification: true,
    isIOS: false, isStandalone: false,
  };
  assert.equal(detectPushSupport(full), "supported");
  assert.equal(
    detectPushSupport({ ...full, isIOS: true, isStandalone: true }),
    "supported",
  );
  assert.equal(
    detectPushSupport({
      hasServiceWorker: true, hasPushManager: false, hasNotification: false,
      isIOS: true, isStandalone: false,
    }),
    "ios-not-installed",
  );
  assert.equal(
    detectPushSupport({ ...full, hasPushManager: false }),
    "unsupported",
  );
});

const promptBase = {
  support: "supported", permission: "default", snoozeUntil: 0,
  now: 1_000_000, loggedIn: false, hasSavedKundli: false, streak: 0,
  loginPromptVisible: false,
};

test("prompt sahi samay: logged-in / kundli / streak>=3 mein se koi ek", () => {
  assert.equal(decidePushPrompt(promptBase), false);
  assert.equal(decidePushPrompt({ ...promptBase, loggedIn: true }), true);
  assert.equal(decidePushPrompt({ ...promptBase, hasSavedKundli: true }), true);
  assert.equal(decidePushPrompt({ ...promptBase, streak: 3 }), true);
  assert.equal(decidePushPrompt({ ...promptBase, streak: 2 }), false);
});

test("prompt kabhi nahi: granted/denied/unsupported/iOS/snooze/login pehle", () => {
  const ready = { ...promptBase, loggedIn: true, streak: 9 };
  assert.equal(decidePushPrompt({ ...ready, permission: "granted" }), false);
  assert.equal(decidePushPrompt({ ...ready, permission: "denied" }), false);
  assert.equal(decidePushPrompt({ ...ready, permission: "unsupported" }), false);
  assert.equal(decidePushPrompt({ ...ready, support: "unsupported" }), false);
  assert.equal(decidePushPrompt({ ...ready, support: "ios-not-installed" }), false);
  assert.equal(decidePushPrompt({ ...ready, loginPromptVisible: true }), false);
  const until = pushPromptSnoozeUntil(ready.now);
  assert.equal(until, ready.now + PUSH_PROMPT_SNOOZE_MS);
  assert.equal(PUSH_PROMPT_SNOOZE_MS, 7 * 24 * 60 * 60 * 1000);
  assert.equal(decidePushPrompt({ ...ready, snoozeUntil: until }), false);
  assert.equal(
    decidePushPrompt({ ...ready, snoozeUntil: until, now: until }),
    true,
  );
});

test("prefs: default band, normalize surakshit, toggle helper", () => {
  assert.deepEqual(DEFAULT_PUSH_PREFS, { panchang: false, vrat: false, aarti: false });
  assert.deepEqual(ALL_PUSH_PREFS_ON, { panchang: true, vrat: true, aarti: true });
  assert.equal(anyPushPrefOn(DEFAULT_PUSH_PREFS), false);
  assert.equal(anyPushPrefOn(ALL_PUSH_PREFS_ON), true);
  assert.deepEqual(normalizePushPrefs(undefined), DEFAULT_PUSH_PREFS);
  assert.deepEqual(
    normalizePushPrefs({ panchang: true, vrat: "haan", aarti: 1, extra: true }),
    { panchang: true, vrat: false, aarti: false },
  );
  assert.deepEqual(withPushPref(DEFAULT_PUSH_PREFS, "vrat", true),
    { panchang: false, vrat: true, aarti: false });
});

test("BFF jaanch: prefs/subscription/city/timezone saaf hi aage jayein", () => {
  assert.deepEqual(cleanPushPrefs({ panchang: true, vrat: false, aarti: true },
    { requireAll: true }), { panchang: true, vrat: false, aarti: true });
  assert.equal(cleanPushPrefs({ panchang: true }, { requireAll: true }), null);
  assert.deepEqual(cleanPushPrefs({ aarti: false }), { aarti: false });
  assert.equal(cleanPushPrefs({ aarti: "band" }), null);
  assert.equal(cleanPushPrefs({}), null);
  assert.equal(cleanPushPrefs(null), null);

  const sub = {
    endpoint: "https://fcm.googleapis.com/fcm/send/abc123",
    expirationTime: null,
    keys: { p256dh: "B".repeat(87), auth: "a".repeat(22) },
  };
  assert.deepEqual(cleanPushSubscription(sub), sub);
  assert.equal(cleanPushSubscription({ ...sub, endpoint: "http://x.example/p" }), null);
  assert.equal(cleanPushSubscription({ ...sub, keys: { p256dh: "chhota", auth: "a".repeat(22) } }), null);
  assert.equal(cleanPushEndpoint("https://push.example/xyz"), "https://push.example/xyz");
  assert.equal(cleanPushEndpoint("javascript:alert(1)"), null);

  assert.deepEqual(
    cleanPushCity({ id: "hisar", nameHi: "हिसार", lat: 29.15, lon: 75.72, timezone: "Asia/Kolkata", junk: 1 }),
    { lat: 29.15, lon: 75.72, id: "hisar", nameHi: "हिसार", timezone: "Asia/Kolkata" },
  );
  assert.equal(cleanPushCity({ lat: 999, lon: 0 }), null);
  assert.equal(cleanPushCity(null), null);
  assert.equal(cleanTimezone("Asia/Kolkata"), "Asia/Kolkata");
  assert.equal(cleanTimezone("kuch bhi; rm"), "Asia/Kolkata");

  assert.equal(extractVapidPublicKey({ publicKey: "k".repeat(87) }), "k".repeat(87));
  assert.equal(extractVapidPublicKey({ vapidPublicKey: "k".repeat(87) }), "k".repeat(87));
  assert.equal(extractVapidPublicKey({ publicKey: "chhoti" }), null);
  assert.equal(hindiPushErrorFor(404).status, 503);
  // Backend 503 PUSH_NOT_CONFIGURED भी वही साफ़ Hindi "जल्द आ रही है" बने
  assert.equal(hindiPushErrorFor(503).status, 503);
  assert.match(hindiPushErrorFor(503).error, /सूचना सेवा अभी चालू नहीं है/);
  assert.match(hindiPushErrorFor(501).error, /सूचना सेवा अभी चालू नहीं है/);
  assert.equal(hindiPushErrorFor(null).status, 503);
  assert.equal(hindiPushErrorFor(429).status, 429);
});

test("backend contract: subscribe chapta, city name, prefs/unsubscribe sirf endpoint", () => {
  const subscription = {
    endpoint: "https://fcm.googleapis.com/fcm/send/abc123",
    expirationTime: null,
    keys: { p256dh: "B".repeat(87), auth: "a".repeat(22) },
  };
  const prefs = { panchang: true, vrat: false, aarti: true };
  const city = {
    id: "hisar", nameHi: "हिसार", nameEn: "Hisar", state: "Haryana",
    lat: 29.15, lon: 75.72, timezone: "Asia/Kolkata",
  };
  // POST /v1/app/push/subscribe ka asal aakar — subscription wrapper,
  // expirationTime, id/nameHi/nameEn/state/city-timezone kuch nahi jata
  assert.deepEqual(
    buildBackendSubscribeBody({ subscription, prefs, timezone: "Asia/Kolkata", city }),
    {
      endpoint: subscription.endpoint,
      keys: subscription.keys,
      prefs,
      timezone: "Asia/Kolkata",
      city: { name: "हिसार", lat: 29.15, lon: 75.72 },
    },
  );
  // name = nameHi || nameEn; dono na hon to name hi nahi, nirdeshank rahen
  assert.deepEqual(toBackendPushCity({ ...city, nameHi: undefined }),
    { name: "Hisar", lat: 29.15, lon: 75.72 });
  assert.deepEqual(toBackendPushCity({ lat: 29.15, lon: 75.72 }),
    { lat: 29.15, lon: 75.72 });
  assert.equal(toBackendPushCity(null), null);
  assert.equal(toBackendPushCity({ nameHi: "हिसार", lat: 999, lon: 0 }), null);
  // City na ho / timezone galat ho to bhi body sahi aakar mein
  assert.deepEqual(
    buildBackendSubscribeBody({ subscription, prefs, timezone: "kuch bhi", city: null }),
    {
      endpoint: subscription.endpoint, keys: subscription.keys, prefs,
      timezone: "Asia/Kolkata", city: null,
    },
  );
  // PATCH prefs / DELETE unsubscribe: sirf endpoint (+ prefs)
  assert.deepEqual(
    buildBackendPrefsBody({ endpoint: subscription.endpoint, prefs }),
    { endpoint: subscription.endpoint, prefs },
  );
  assert.deepEqual(
    buildBackendUnsubscribeBody({ endpoint: subscription.endpoint }),
    { endpoint: subscription.endpoint },
  );
});

test("service worker: push + click handler, Hindi default, version bump", () => {
  const sw = read("public/sw.js");
  assert.match(sw, /const VERSION = "divya-bhav-v10";/);
  assert.match(sw, /addEventListener\("push"/);
  assert.match(sw, /addEventListener\("notificationclick"/);
  assert.match(sw, /showNotification/);
  assert.match(sw, /renotify: true/);
  assert.match(sw, /options\.image = payload\.image/);
  assert.match(sw, /showNotification\(payload\.title, options\)\.catch/);
  assert.ok(sw.includes('"दिव्य भाव"'));
  assert.ok(sw.includes("आज का पंचांग और भक्ति सूचना देखें।"));
  assert.ok(sw.includes('"/icons/icon-192.png"'));
  assert.match(sw, /matchAll\(\{ type: "window", includeUncontrolled: true \}\)/);
  assert.match(sw, /client\.navigate\(url\)/);
  assert.match(sw, /client\.focus\(\)/);
  assert.match(sw, /openWindow\(url\)/);
  // Purana vyavhaar jaise ka taisa
  assert.match(sw, /addEventListener\("fetch"/);
  assert.match(sw, /addEventListener\("install"/);
  assert.match(sw, /addEventListener\("activate"/);
});

test("BFF routes: chaaron proxy, api key + token, no-store, Hindi 503", () => {
  for (const [route, action] of [
    ["app/api/push/vapid-public-key/route.ts", "vapidPublicKey"],
    ["app/api/push/subscribe/route.ts", "subscribe"],
    ["app/api/push/prefs/route.ts", "prefs"],
    ["app/api/push/unsubscribe/route.ts", "unsubscribe"],
  ]) {
    const src = read(route);
    assert.ok(src.includes(`handlePush(req, "${action}")`), route);
  }
  const server = read("lib/push-server.ts");
  for (const path of [
    "/v1/app/push/vapid-public-key", "/v1/app/push/subscribe",
    "/v1/app/push/prefs", "/v1/app/push/unsubscribe",
  ]) {
    assert.ok(server.includes(path), path);
  }
  // Backend ke asal method: subscribe POST, prefs PATCH, unsubscribe DELETE
  assert.match(server, /path: "\/v1\/app\/push\/vapid-public-key",\s*\n\s*method: "GET"/);
  assert.match(server, /path: "\/v1\/app\/push\/subscribe",\s*\n\s*method: "POST"/);
  assert.match(server, /path: "\/v1\/app\/push\/prefs",\s*\n\s*method: "PATCH"/);
  assert.match(server, /path: "\/v1\/app\/push\/unsubscribe",\s*\n\s*method: "DELETE"/);
  assert.match(server, /buildBackendSubscribeBody/);
  assert.match(server, /buildBackendPrefsBody/);
  assert.match(server, /buildBackendUnsubscribeBody/);
  // DELETE/PATCH ke saath JSON body jata hai (content-type + stringify)
  assert.match(server, /headers\["content-type"\] = "application\/json"/);
  assert.match(server, /body: JSON\.stringify\(opts\.body\)/);
  assert.match(server, /headers\["x-api-key"\] = API_KEY/);
  assert.match(server, /authorization = `Bearer \$\{token\}`/);
  assert.match(server, /readSessionToken/);
  assert.match(server, /originAllowed/);
  assert.match(server, /"Cache-Control": "no-store"/);
  assert.match(server, /PUSH_NOT_READY_HINDI/);
  assert.doesNotMatch(server, /VAPID_PRIVATE/);
  const client = read("lib/push-client.ts");
  assert.match(client, /NEXT_PUBLIC_VAPID_PUBLIC_KEY/);
  assert.match(client, /\/api\/push\/vapid-public-key/);
  assert.match(client, /userVisibleOnly: true/);
  assert.match(client, /requestPermission/);
  assert.doesNotMatch(client, /console\./);
});

test("sheet + profile card + store + layout bandobast", () => {
  const prompt = read("components/PushPrompt.tsx");
  for (const label of [
    "रोज़ की सूचना पाएँ?", "सुबह का पंचांग", "तिथि, व्रत और शुभ मुहूर्त — सुबह 7 बजे",
    "व्रत-त्योहार याद", "एक दिन पहले शाम को सूचना", "संध्या आरती",
    "शाम 6:30 बजे आरती की याद", "सूचना चालू करें", "अभी नहीं",
    'role="dialog"', "aria-modal", "Escape", "decidePushPrompt",
    "loginPromptVisible", "loginShownRef", "snoozePushPrompt",
    "isStandaloneApp", "होम स्क्रीन पर जोड़कर", "refreshedRef",
  ]) {
    assert.ok(prompt.includes(label), label);
  }
  assert.match(read("components/LazyOverlays.tsx"), /<PushPrompt \/>/);

  const screens = read("components/Screens.tsx");
  for (const label of [
    "सूचना", "जो सूचना चाहें, वही चालू रखें", "सुबह का पंचांग", "रोज़ सुबह 7:00 बजे",
    "व्रत-त्योहार याद", "एक दिन पहले शाम 7:00 बजे", "संध्या आरती", "रोज़ शाम 6:30 बजे",
    "बिना आपकी अनुमति कोई सूचना नहीं जाएगी। कभी भी यहाँ से बंद कर सकते हैं।",
    "होम स्क्रीन पर जोड़ें", "सूचना की अनुमति बंद है", 'role="switch"',
    "<PushSettingsCard />",
  ]) {
    assert.ok(screens.includes(label), label);
  }
  assert.doesNotMatch(screens, /आरती रिमाइंडर सेटिंग जल्द आएगी/);

  const store = read("lib/store.ts");
  for (const field of [
    "pushPrefs: s.pushPrefs", "pushPromptSnoozeUntil: s.pushPromptSnoozeUntil",
    "pushSubscribed: s.pushSubscribed", "normalizePushPrefs(state.pushPrefs)",
  ]) {
    assert.ok(store.includes(field), field);
  }

  const css = read("app/globals.css");
  assert.match(css, /\.push-settings-text \{[^}]*min-width: 0/s);
  assert.match(css, /\.push-benefit-text \{[^}]*min-width: 0/s);
  assert.match(css, /\.push-settings-row \{ padding-left: 12px; padding-right: 12px; \}/);
  assert.match(css, /prefers-reduced-motion: reduce\) \{\s*\.push-sheet/);
});
