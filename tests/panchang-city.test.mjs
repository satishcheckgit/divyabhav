// Regression: Ayodhya chunne par panchang "17 दिसंबर · दिल्ली" dikhata tha.
// Wajah: sample fallback aaj ke liye bandha hua PANCHANG seedha lautata tha.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FALLBACK_CITIES, parseCityCookie, serializeCityCookie } from "../lib/city.ts";
import { panchangQuery, samplePanchang } from "../lib/astro-map.ts";
import { todayIn } from "../lib/panchang-date.ts";

const ayodhya = FALLBACK_CITIES.find((c) => c.id === "ayodhya");
const delhi = FALLBACK_CITIES.find((c) => c.id === "delhi");

test("cookie: Hindi naam wala Ayodhya round-trip (encode/decode)", () => {
  const raw = serializeCityCookie(ayodhya);
  assert.ok(!/[^\x00-\x7F]/.test(raw), "cookie value ASCII-safe honi chahiye");
  assert.deepEqual(parseCityCookie(raw), ayodhya);
});

test("sample fallback: chuna city + aaj ki tareekh, bandha Delhi/kal nahi", () => {
  const p = samplePanchang(ayodhya, "2026-12-18", "2026-12-18");
  assert.equal(p.source, "sample");
  assert.equal(p.place, "अयोध्या धाम");
  assert.equal(p.dateIso, "2026-12-18");
  assert.equal(p.isToday, true);
  assert.match(p.dateLabel, /शुक्रवार/);
  assert.match(p.dateLabel, /18 दिसंबर 2026/);
  assert.equal(p.vrat, ""); // namuna din ka vrat aaj ka daava nahi
  const today = p.week.find((d) => d.today);
  assert.equal(today.iso, "2026-12-18");
  assert.equal(p.week.find((d) => d.selected).iso, "2026-12-18");
});

test("sample fallback: dusri tareekh par isToday false, label usi din ka", () => {
  const p = samplePanchang(ayodhya, "2026-12-20", "2026-12-18");
  assert.equal(p.isToday, false);
  assert.match(p.dateLabel, /20 दिसंबर 2026/);
  assert.equal(p.place, "अयोध्या धाम");
});

test("panchangQuery: cache key city+tareekh se alag (lat/lon URL mein)", () => {
  const a = panchangQuery(ayodhya, "2026-12-18");
  const d = panchangQuery(delhi, "2026-12-18");
  assert.equal(a.lat, "26.7922");
  assert.equal(a.lon, "82.1998");
  assert.equal(a.date, "2026-12-18");
  assert.notEqual(
    new URLSearchParams(a).toString(),
    new URLSearchParams(d).toString(),
    "Ayodhya aur Delhi ka fetch-cache URL alag hona chahiye"
  );
});

test("todayIn: IST aadhi raat ke paar sahi din", () => {
  // 17 Dec 19:00 UTC = 18 Dec 00:30 IST
  assert.equal(todayIn("Asia/Kolkata", new Date("2026-12-17T19:00:00Z")), "2026-12-18");
  // 17 Dec 18:00 UTC = 17 Dec 23:30 IST
  assert.equal(todayIn("Asia/Kolkata", new Date("2026-12-17T18:00:00Z")), "2026-12-17");
});
