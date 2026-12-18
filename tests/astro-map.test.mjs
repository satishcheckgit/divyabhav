// AstroServ response → UI mapping test (fixture asli schema jaisa hai,
// satishcheckgit/astroserv src/astro/panchang.ts + transits.ts se).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mapPanchang, mapRashifal, compactRange, weekStrip, weekDayStates } from "../lib/astro-map.ts";

const panchangFixture = {
  date: "2026-12-17", locale: "hi",
  location: { cityId: "delhi", nameHi: "नई दिल्ली (NCR)", nameEn: "New Delhi", lat: 28.6139, lon: 77.209, timezone: "Asia/Kolkata" },
  weekday: { index: 4, name: "गुरुवार" },
  samvat: { vikram: 2083, shaka: 1948, label: "विक्रम संवत 2083" },
  maas: { index: 9, name: "मार्गशीर्ष", isAdhik: false },
  paksha: "shukla", pakshaName: "शुक्ल पक्ष",
  tithi: { number: 8, name: "अष्टमी", fullName: "मार्गशीर्ष शुक्ल अष्टमी", endsAt: "11:26 PM तक", endsAtIso: "2026-12-17T17:56:00.000Z" },
  nakshatra: { number: 25, pada: 2, name: "पूर्वाभाद्रपद", endsAt: "03:30 PM तक", endsAtIso: "2026-12-17T10:00:00.000Z" },
  yog: { number: 16, name: "सिद्धि", endsAt: "09:10 PM तक", endsAtIso: "2026-12-17T15:40:00.000Z" },
  karan: { number: 15, name: "बव", endsAt: "12:40 PM तक", endsAtIso: "2026-12-17T07:10:00.000Z" },
  moonSign: { index: 11, name: "कुंभ" }, sunSign: { index: 9, name: "धनु" },
  ritu: "हेमंत ऋतु", ayana: "दक्षिणायन",
  sunrise: "07:07 AM", sunset: "05:26 PM", moonrise: "11:42 AM", moonset: "11:58 PM",
  muhurat: { brahmaMuhurat: "05:31 AM - 06:19 AM", abhijitMuhurat: "11:56 AM - 12:38 PM", amritKaal: "02:10 PM - 03:44 PM", rahukaal: "01:34 PM - 02:52 PM", yamaganda: "08:25 AM - 09:43 AM", gulikaKaal: "09:43 AM - 11:01 AM" },
  dishaShool: "दक्षिण",
  dayChoghadiya: [
    { label: "शुभ", timeRange: "07:07 AM - 08:25 AM", quality: "shubh", note: "मांगलिक कार्य" },
    { label: "रोग", timeRange: "08:25 AM - 09:43 AM", quality: "ashubh", note: "नया कार्य टालें" },
  ],
  nightChoghadiya: [],
};

test("mapPanchang: UI shape, time format, strip", () => {
  const p = mapPanchang(panchangFixture);
  assert.equal(p.source, "astroserv");
  assert.equal(p.tithi, "मार्गशीर्ष शुक्ल अष्टमी");
  assert.equal(p.sunrise, "7:07 AM");
  assert.equal(p.abhijit, "11:56 AM – 12:38 PM");
  assert.equal(p.rahuKaal, "1:34 PM – 2:52 PM");
  assert.equal(p.yoga, "सिद्धि योग");
  assert.equal(p.karana, "बव करण");
  assert.deepEqual(p.strip[0], { label: "तिथि", value: "शुक्ल अष्टमी" });
  assert.deepEqual(p.strip[3], { label: "राहु काल", value: "1:34–2:52 PM", danger: true });
  assert.equal(p.choghadiya[0].good, true);
  assert.equal(p.choghadiya[1].good, false);
  assert.equal(p.vrat, "");
  assert.match(p.dateLabel, /^गुरुवार, /);
});

test("weekStrip: Somvaar se shuru, today marked", () => {
  const w = weekStrip("2026-12-17"); // Guruvaar
  assert.equal(w.length, 7);
  assert.equal(w[0].day, "सोम");
  assert.equal(w[3].date, 17);
  assert.equal(w[3].today, true);
});

test("weekDayStates: 17 chuna, aaj 18 — sirf 17 selected, 18 sirf is-today", () => {
  const states = weekDayStates(weekStrip("2026-12-17", "2026-12-18"));
  assert.equal(states.filter((s) => s.selected).length, 1);
  assert.equal(states[3].selected, true); // 17
  assert.match(states[3].className, /\bselected\b/);
  assert.equal(states[4].selected, false); // 18 = aaj, chuna nahi
  assert.equal(states[4].isToday, true);
  assert.doesNotMatch(states[4].className, /\bselected\b/);
  assert.match(states[4].className, /\bis-today\b/);
});

test("weekDayStates: 19 chuna toh sirf 19 selected; aaj chuna toh dono class", () => {
  const states = weekDayStates(weekStrip("2026-12-19", "2026-12-18"));
  assert.deepEqual(states.map((s) => s.selected), [false, false, false, false, false, true, false]);
  const todayStates = weekDayStates(weekStrip("2026-12-18", "2026-12-18"));
  assert.equal(todayStates.filter((s) => s.selected).length, 1);
  assert.match(todayStates[4].className, /\bselected\b/);
  assert.match(todayStates[4].className, /\bis-today\b/);
});

test("weekDayStates: selected flag kahin na ho toh aaj selected (purana data)", () => {
  const states = weekDayStates([{ day: "गुरु", date: 17 }, { day: "शुक्र", date: 18, today: true }]);
  assert.deepEqual(states.map((s) => s.selected), [false, true]);
});

test("compactRange alag meridiem rakhta hai", () => {
  assert.equal(compactRange("11:56 AM - 12:38 PM"), "11:56 AM–12:38 PM");
});

test("mapRashifal: slug/emoji base se, text AstroServ se", () => {
  const forecasts = Array.from({ length: 12 }, (_, i) => ({
    rashiNumber: i + 1, rashiName: `राशि${i + 1}`, overallScore: 70 + i,
    verdict: "favorable", verdictLabel: "शुभ / अनुकूल",
    transitHouses: { moon: 1, sun: 2, mars: 3, jupiter: 4, saturn: 5 },
    luckyColor: "पीला", luckyNumber: 3,
    overview: "आज शुभ है।", career: "करियर अच्छा।", finance: "धन ठीक।",
    health: "सेहत ठीक।", remedy: "दीपक जलाएँ।",
  }));
  const r = mapRashifal({ date: "2026-12-17", period: "daily", locale: "hi", forecasts });
  assert.equal(r.length, 12);
  assert.equal(r[0].slug, "mesh");
  assert.equal(r[0].emoji, "♈");
  assert.equal(r[0].prediction, "आज शुभ है।");
  assert.equal(r[0].overallScore, 70);
  assert.equal(r[0].careerText, "करियर अच्छा।");
  assert.equal(r[11].slug, "meena");
});
