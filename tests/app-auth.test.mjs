import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  SESSION_COOKIE,
  astroAppRequest,
  clearSessionCookieHeader,
  hindiErrorFor,
  originAllowed,
  readSessionToken,
  sessionCookieHeader,
  stripToken,
  tokenFromGoogleResponse,
  validIdToken,
} from "../lib/app-auth-core.ts";
import {
  diffProfilePatch,
  emptyQueue,
  flushQueue,
  importPayloadFromLocal,
  jaapParts,
  kundliPayloadFromLocal,
  mergeActivity,
  normalizeActivity,
  normalizeMeData,
  parseQueue,
  profileApplyFromServer,
  profilePatchFromLocal,
  queueHasWork,
  totalJaapOf,
} from "../lib/app-sync.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

const CITY = {
  id: "ayodhya", nameHi: "अयोध्या धाम", nameEn: "Ayodhya",
  state: "Uttar Pradesh", country: "IN",
  lat: 26.7922, lon: 82.1998, timezone: "Asia/Kolkata",
};
const LOCAL = {
  userName: " सत्य ",
  city: CITY,
  myRashiSlug: "vrishabh",
  dark: true,
  profileKundli: {
    name: "सत्य", birthDate: "1995-08-15", birthTime: "06:30",
    place: "हिसार", lagna: "सिंह", moonSign: "वृषभ", nakshatra: "रोहिणी",
    source: "astroserv", lat: 29.15, lon: 75.72,
  },
  bellCount: 12, jaap: 40, jaapRounds: 2,
  activityDates: ["2026-12-23", "2026-12-24"],
  bookings: [{ id: "b1", pujaName: "सत्यनारायण कथा" }],
};

/* ── BFF cookie ─────────────────────────────────────────── */

test("cookie: HttpOnly + Secure + SameSite=Lax + 30 din, token encoded", () => {
  const h = sessionCookieHeader("tok en/with+special=");
  assert.match(h, new RegExp(`^${SESSION_COOKIE}=`));
  assert.match(h, /HttpOnly/);
  assert.match(h, /Secure/);
  assert.match(h, /SameSite=Lax/);
  assert.match(h, /Max-Age=2592000/);
  assert.match(h, /Path=\//);
  assert.ok(!h.includes("tok en"), "token raw nahi, encoded jaye");
  assert.equal(readSessionToken(h), "tok en/with+special=");
});

test("cookie: saaf karne wala header + dusri cookie ke beech se padhna", () => {
  assert.match(clearSessionCookieHeader(), /Max-Age=0/);
  assert.match(clearSessionCookieHeader(), /HttpOnly/);
  assert.equal(readSessionToken("db_city=x; db_session=abc123; other=y"), "abc123");
  assert.equal(readSessionToken("db_city=x"), null);
  assert.equal(readSessionToken(""), null);
  assert.equal(readSessionToken(null), null);
  assert.equal(readSessionToken("db_session="), null);
});

test("origin jaanch: apna host chale, dusra ruke, origin na ho toh chale", () => {
  assert.equal(originAllowed("https://divyabhav.tech", "divyabhav.tech"), true);
  assert.equal(originAllowed("https://bura.example", "divyabhav.tech"), false);
  assert.equal(originAllowed(null, "divyabhav.tech"), true);
  assert.equal(originAllowed("not a url", "divyabhav.tech"), false);
});

/* ── BFF upstream (mock fetch) ──────────────────────────── */

test("upstream: Bearer token + sahi path/body, jawab waisa hi", async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return { ok: true, status: 200, json: async () => ({ user: { id: "u1" } }) };
  };
  const res = await astroAppRequest({
    baseUrl: "https://api.example/",
    path: "/v1/app/profile",
    method: "PATCH",
    token: "secret-token",
    body: { displayName: "सत्य" },
    fetchImpl,
  });
  assert.equal(res.ok, true);
  assert.equal(calls[0].url, "https://api.example/v1/app/profile");
  assert.equal(calls[0].init.headers.authorization, "Bearer secret-token");
  assert.equal(calls[0].init.cache, "no-store");
  assert.deepEqual(JSON.parse(calls[0].init.body), { displayName: "सत्य" });
});

test("upstream galti: Hindi sandesh, kachcha body nahi; 404 -> 503", async () => {
  const mk = (status) => async () => ({
    ok: false, status,
    json: async () => ({ error: { code: "internal_secret_detail" } }),
  });
  const notDeployed = await astroAppRequest({
    baseUrl: "https://api.example", path: "/v1/app/auth/me", method: "GET",
    token: "t", fetchImpl: mk(404), context: "session",
  });
  assert.equal(notDeployed.ok, false);
  assert.equal(notDeployed.status, 503);
  assert.match(notDeployed.error, /लॉगिन सेवा अभी चालू नहीं/);
  assert.ok(!notDeployed.error.includes("internal_secret_detail"));

  const expired = await astroAppRequest({
    baseUrl: "https://api.example", path: "/v1/app/auth/me", method: "GET",
    token: "t", fetchImpl: mk(401), context: "session",
  });
  assert.equal(expired.status, 401);
  assert.match(expired.error, /अवधि समाप्त/);

  const down = await astroAppRequest({
    baseUrl: "https://api.example", path: "/v1/app/auth/me", method: "GET",
    token: "t", fetchImpl: async () => { throw new Error("ECONNREFUSED"); },
  });
  assert.equal(down.status, 503);
  assert.equal(down.upstreamStatus, null);
  assert.equal(hindiErrorFor(429).status, 429);
});

test("google jawab: token nikle, browser jawab se token hate", () => {
  const data = { token: "abcdef123456", user: { id: "u1", email: "a@b.in" }, isNewUser: true };
  assert.equal(tokenFromGoogleResponse(data), "abcdef123456");
  assert.equal(tokenFromGoogleResponse({ user: {} }), null);
  const stripped = stripToken(data);
  assert.ok(!("token" in stripped));
  assert.equal(stripped.user.email, "a@b.in");
  assert.equal(validIdToken("a".repeat(50) + "." + "b".repeat(50) + "." + "c".repeat(20)), true);
  assert.equal(validIdToken("chhota"), false);
  assert.equal(validIdToken(123), false);
});

/* ── Sync payload ───────────────────────────────────────── */

test("profile PATCH payload plan ke aakar mein (city name/lat/lon/tz)", () => {
  assert.deepEqual(profilePatchFromLocal(LOCAL), {
    displayName: "सत्य",
    city: { name: "अयोध्या धाम", lat: 26.7922, lon: 82.1998, tz: "Asia/Kolkata" },
    rashiSlug: "vrishabh",
    darkMode: true,
  });
  const noRashi = profilePatchFromLocal({ ...LOCAL, myRashiSlug: null });
  assert.ok(!("rashiSlug" in noRashi));
});

test("profile diff: sirf badla field jaye", () => {
  const prev = profilePatchFromLocal(LOCAL);
  const renamed = profilePatchFromLocal({ ...LOCAL, userName: "राम" });
  assert.deepEqual(diffProfilePatch(prev, renamed), { displayName: "राम" });
  assert.deepEqual(diffProfilePatch(prev, prev), {});
  const darkOff = profilePatchFromLocal({ ...LOCAL, dark: false });
  assert.deepEqual(diffProfilePatch(prev, darkOff), { darkMode: false });
});

test("import payload: naam/city/rashi/kundli/ginati/din/booking sab", () => {
  const p = importPayloadFromLocal(LOCAL);
  assert.equal(p.displayName, "सत्य");
  assert.equal(p.kundli.birthDate, "1995-08-15");
  assert.equal(p.kundli.summary.lagna, "सिंह");
  assert.equal(p.activity.bellCount, 12);
  assert.equal(p.activity.jaapCount, 40);
  assert.equal(p.activity.jaapRounds, 2);
  assert.equal(p.activity.jaapTotal, 256);
  assert.deepEqual(p.activity.activityDates, ["2026-12-23", "2026-12-24"]);
  assert.equal(p.bookings.length, 1);
});

test("kundli PUT payload: lat/lon kundli se, na ho toh city se", () => {
  const withCoords = kundliPayloadFromLocal(LOCAL.profileKundli, CITY);
  assert.equal(withCoords.lat, 29.15);
  assert.equal(withCoords.birthPlace, "हिसार");
  const { lat, lon, ...noCoords } = LOCAL.profileKundli;
  const fallback = kundliPayloadFromLocal(noCoords, CITY);
  assert.equal(fallback.lat, CITY.lat);
});

/* ── Server jawab parse + lagana ────────────────────────── */

test("me jawab parse: camelCase aur snake_case dono", () => {
  const camel = normalizeMeData({
    user: { id: "u1", email: "a@b.in", name: "सत्य" },
    profile: {
      displayName: "सत्य", rashiSlug: "mesh", darkMode: true,
      city: { name: "अयोध्या धाम", lat: 26.7922, lon: 82.1998, tz: "Asia/Kolkata" },
      birthDate: "1995-08-15", birthTime: "06:30", birthPlace: "हिसार",
      kundliSummary: { lagna: "सिंह", moonSign: "वृषभ", nakshatra: "रोहिणी" },
    },
    activity: { bellCount: 5, jaapCount: 40, jaapRounds: 2, activityDates: ["2026-12-24"] },
    isNewUser: false,
  }, [CITY]);
  assert.equal(camel.user.email, "a@b.in");
  assert.equal(camel.profile.city.id, "ayodhya"); // jaana-pehchana sheher mila
  assert.equal(camel.profile.kundli.lagna, "सिंह");
  assert.equal(camel.activity.totalJaap, 256);

  const snake = normalizeMeData({
    user: { id: "u2", email: "c@d.in" },
    profile: { display_name: "राम", rashi_slug: "tula", dark_mode: 0,
      city_name: "वाराणसी (काशी)", city_lat: 25.3176, city_lon: 82.9739, city_tz: "Asia/Kolkata" },
    activity: { bell_count: 3, jaap_count: 108, jaap_rounds: 1, activity_dates: [] },
  });
  assert.equal(snake.profile.displayName, "राम");
  assert.equal(snake.profile.darkMode, false);
  assert.equal(snake.profile.city.nameHi, "वाराणसी (काशी)");
  assert.equal(snake.activity.totalJaap, 108); // kul jaap, dobara nahi juda
});

test("profile lagana: server khaali ho toh local na mite, rashi jaanch", () => {
  const applied = profileApplyFromServer(
    { displayName: null, city: null, rashiSlug: "galat-slug", darkMode: null,
      language: null, kundli: null, updatedAt: null },
    { validRashiSlugs: ["mesh", "vrishabh"] }
  );
  assert.deepEqual(applied, {});
  const full = profileApplyFromServer(
    { displayName: "राम", city: CITY, rashiSlug: "mesh", darkMode: true,
      language: "hi", kundli: null, updatedAt: null },
    { validRashiSlugs: ["mesh"] }
  );
  assert.equal(full.userName, "राम");
  assert.equal(full.myRashiSlug, "mesh");
  assert.equal(full.dark, true);
});

test("ginati merge: badi wali jeete, din judein, badhaav upar jaye", () => {
  const merged = mergeActivity(
    { bellCount: 12, totalJaap: 256, activityDates: ["2026-12-23"] },
    { bellCount: 20, totalJaap: 100, activityDates: ["2026-12-24", "2026-12-23"] }
  );
  assert.equal(merged.bellCount, 20);
  assert.equal(merged.totalJaap, 256);
  assert.deepEqual(merged.activityDates, ["2026-12-23", "2026-12-24"]);
  assert.equal(merged.pushBell, 0);
  assert.equal(merged.pushJaap, 156);
  assert.deepEqual(jaapParts(256), { jaap: 40, jaapRounds: 2 });
  assert.equal(totalJaapOf(40, 2), 256);
  assert.equal(normalizeActivity({ kuch: "nahi" }), null);
});

/* ── Offline kataar ─────────────────────────────────────── */

test("kataar: parse dusre user ki phenke, flush bacha hua rakhe", async () => {
  const saved = JSON.stringify({ userId: "u1", bell: 3, jaap: 10, profile: { displayName: "राम" }, kundli: null });
  const q = parseQueue(saved, "u1");
  assert.equal(q.bell, 3);
  assert.equal(queueHasWork(q), true);
  assert.equal(queueHasWork(parseQueue(saved, "dusra-user")), false);
  assert.equal(queueHasWork(parseQueue("gadbad{", "u1")), false);
  assert.equal(queueHasWork(emptyQueue("u1")), false);

  const sent = [];
  const left = await flushQueue(q, async (kind, payload) => {
    sent.push([kind, payload]);
    return kind !== "jaap"; // jaap fail — kataar mein bache
  });
  assert.deepEqual(sent.map(([k]) => k), ["bell", "jaap", "profile"]);
  assert.equal(left.bell, 0);
  assert.equal(left.jaap, 10);
  assert.equal(left.profile, null);
});

/* ── UI / route / privacy bandobast ─────────────────────── */

test("BFF route sab maujood, token browser ko nahi", () => {
  for (const r of ["google", "me", "logout", "profile", "activity", "import", "kundli"]) {
    assert.match(read(`app/api/app-auth/${r}/route.ts`), /handleAppAuth/);
  }
  const server = read("lib/app-auth-server.ts");
  assert.match(server, /NEXT_PUBLIC_GOOGLE_CLIENT_ID/);
  assert.match(server, /ASTROSERV_API_URL/);
  assert.match(server, /sessionCookieHeader\(sessionToken\)/);
  assert.match(server, /stripToken\(result\.data\)/);
  assert.match(server, /501/); // client id na ho toh saaf band
  // Client code mein token ka koi istemal nahi
  const client = read("lib/app-sync-client.ts");
  assert.ok(!/localStorage\.setItem\([^)]*token/i.test(client));
  assert.match(client, /\/api\/app-auth\/import/);
  assert.match(client, /\/api\/app-auth\/activity/);
  assert.match(client, /addEventListener\("online"/);
});

test("login UI: GIS script, client id na ho toh soochna, delete confirm", () => {
  const card = read("components/AuthCard.tsx");
  assert.match(card, /GoogleLoginButton/);
  const googleBtn = read("components/GoogleLoginButton.tsx");
  assert.match(googleBtn, /https:\/\/accounts\.google\.com\/gsi\/client/);
  assert.match(card, /NEXT_PUBLIC_GOOGLE_CLIENT_ID/);
  assert.match(card, /Google लॉगिन जल्द आ रहा है/);
  assert.match(card, /खाता मिटाएँ/);
  assert.match(card, /हाँ, खाता मिटाएँ/);
  assert.match(card, /लॉगआउट/);
  assert.doesNotMatch(card, /आपका डेटा कैसे सुरक्षित रहता है/); // Satya: khata card ke neeche wali line hatayi
  const screens = read("components/Screens.tsx") + read("components/SavedKundlis.tsx");
  assert.match(screens, /href="\/privacy"/); // settings mein privacy link waisa hi
  assert.match(screens, /<AuthCard \/>/);
  assert.match(screens, /गोपनीयता नीति/);
  // Guest bandobast untouched: purane profile hisse waisi hi
  for (const label of ["मेरी कुंडली", "मेरी भक्ति यात्रा", "मेरी पूजा बुकिंग", "सेटिंग्स"]) {
    assert.ok(screens.includes(label), label);
  }
});

test("privacy page + sitemap + env + responsive CSS", () => {
  const privacy = read("app/privacy/page.tsx");
  assert.match(privacy, /गोपनीयता नीति/);
  assert.match(privacy, /NEXT_PUBLIC_PRIVACY_CONTACT_EMAIL/);
  assert.match(privacy, /खाता मिटाएँ/);
  assert.match(read("app/sitemap.ts"), /"\/privacy"/);
  const env = read(".env.example");
  assert.match(env, /NEXT_PUBLIC_GOOGLE_CLIENT_ID=/);
  assert.match(env, /NEXT_PUBLIC_PRIVACY_CONTACT_EMAIL=/);
  assert.match(read("README.md"), /NEXT_PUBLIC_GOOGLE_CLIENT_ID/);
  const css = read("app/globals.css");
  assert.match(css, /\.auth-card \{[^}]*min-width: 0;/);
  assert.match(css, /\.auth-email \{ overflow-wrap: anywhere; \}/);
  assert.match(css, /@media \(max-width: 360px\) \{[\s\S]*?\.auth-actions \.btn \{ flex: 1 1 100%; \}/);
  assert.match(css, /\.privacy-list \{/);
});
