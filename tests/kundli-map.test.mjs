// Kundli mapping/validation test — fixture asli AstroServ schema jaisa hai
// (satishcheckgit/astroserv src/astro/kundali.ts KundaliBirthChartResponse).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mapKundali,
  sampleKundali,
  timezoneOffsetMinutes,
  validateKundliInput,
} from "../lib/kundli-map.ts";

const RASHI = ["मेष", "वृषभ", "मिथुन", "कर्क", "सिंह", "कन्या", "तुला", "वृश्चिक", "धनु", "मकर", "कुंभ", "मीन"];
// Lagna वृषभ (2): ghar 1 = वृषभ, aage kram se.
const fixture = {
  summary: {
    lagnaSignNumber: 2, lagnaSignName: "वृषभ",
    moonSignNumber: 4, moonSignName: "कर्क",
    sunSignNumber: 9, sunSignName: "धनु",
    janmaNakshatra: "पुष्य", janmaNakshatraNumber: 8, janmaNakshatraPada: 2,
    mangalDosha: { present: false, marsHouse: 5, note: "" },
  },
  charts: {
    d1Lagna: {
      styleHint: "north-indian-diamond",
      houses: Array.from({ length: 12 }, (_, i) => ({
        houseNumber: i + 1,
        signNumber: ((1 + i) % 12) + 1,
        signName: RASHI[(1 + i) % 12],
        placements:
          i === 0 ? [{ id: "lagna", shortLabel: "लग्न", degreeInt: 14 }]
          : i === 2 ? [{ id: "moon", shortLabel: "चंद्र", degreeInt: 9 }]
          : i === 7 ? [{ id: "sun", shortLabel: "सूर्य", degreeInt: 21 }, { id: "mercury", shortLabel: "बुध", degreeInt: 3 }]
          : [],
      })),
    },
  },
  vimshottariMahadasha: [
    { lordId: "saturn", lordName: "शनि", years: 19, startDate: "2000-01-01", endDate: "2019-01-01", isBirthDasha: true },
    { lordId: "mercury", lordName: "बुध", years: 17, startDate: "2019-01-01", endDate: "2036-01-01", isBirthDasha: false },
  ],
};

test("mapKundali: 12 ghar, lagna, nakshatra, vartamaan dasha", () => {
  const r = mapKundali(fixture, "2026-12-17");
  assert.equal(r.source, "astroserv");
  assert.equal(r.houses.length, 12);
  assert.equal(r.houses[0].signName, "वृषभ");
  assert.deepEqual(r.houses[0].grahas, ["लग्न"]);
  assert.deepEqual(r.houses[7].grahas, ["सूर्य", "बुध"]);
  assert.equal(r.lagna, "वृषभ");
  assert.equal(r.moonSign, "कर्क");
  assert.equal(r.nakshatra, "पुष्य · पाद 2");
  assert.equal(r.currentDasha.lord, "बुध");
  assert.equal(r.mangalDosha, "मंगल दोष नहीं है");
});

test("mapKundali: gadbad shape par null (namuna fallback ke liye)", () => {
  assert.equal(mapKundali({}, "2026-12-17"), null);
  assert.equal(mapKundali({ charts: { d1Lagna: { houses: [] } } }, "2026-12-17"), null);
});

const valid = {
  name: "Satya", birthDate: "1995-08-15", birthTime: "07:30",
  place: "Hisar", lat: 29.1492, lon: 75.7217, timezone: "Asia/Kolkata",
};

test("validateKundliInput: sahi input, naam khaali ho toh bhi chale", () => {
  const ok = validateKundliInput(valid, "2026-12-17");
  assert.equal(ok.ok, true);
  assert.equal(ok.input.place, "Hisar");
  const noName = validateKundliInput({ ...valid, name: "" }, "2026-12-17");
  assert.equal(noName.ok, true);
  assert.equal(noName.input.name, "जातक");
});

test("validateKundliInput: galat tareekh/samay/sthan Hindi error ke saath ruke", () => {
  for (const bad of [
    { ...valid, birthDate: "2027-01-01" }, // bhavishya
    { ...valid, birthDate: "1995-02-30" }, // asli tareekh nahi
    { ...valid, birthTime: "25:70" },
    { ...valid, birthTime: "" },
    { ...valid, lat: 999 },
    { ...valid, lon: "75" },
    { ...valid, timezone: "Kolkata" },
    null,
  ]) {
    const r = validateKundliInput(bad, "2026-12-17");
    assert.equal(r.ok, false, JSON.stringify(bad));
    assert.ok(r.error.length > 0);
  }
});

test("timezoneOffsetMinutes: Kolkata 330, New York DST ke hisaab se", () => {
  assert.equal(timezoneOffsetMinutes("Asia/Kolkata", "1995-08-15", "07:30"), 330);
  assert.equal(timezoneOffsetMinutes("America/New_York", "1995-01-15", "07:30"), -300);
  assert.equal(timezoneOffsetMinutes("America/New_York", "1995-07-15", "07:30"), -240);
});

test("sampleKundali: hamesha namuna label, deterministic, 12 ghar", () => {
  const input = validateKundliInput(valid, "2026-12-17").input;
  const a = sampleKundali(input, "यह नमूना कुंडली है।");
  const b = sampleKundali(input, "यह नमूना कुंडली है।");
  assert.equal(a.source, "sample");
  assert.match(a.notice, /नमूना/);
  assert.equal(a.houses.length, 12);
  assert.deepEqual(a.houses, b.houses);
  assert.ok(a.houses[0].grahas.includes("लग्न"));
});
