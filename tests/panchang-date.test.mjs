// Panchang date selection: ?date= validation + week strip iso/selected.
import { test } from "node:test";
import assert from "node:assert/strict";
import { resolvePanchangDate } from "../lib/panchang-date.ts";
import { weekStrip, mapPanchang } from "../lib/astro-map.ts";

const TODAY = "2026-12-17";

test("resolvePanchangDate: sahi tareekh waisi ki waisi", () => {
  assert.equal(resolvePanchangDate("2026-12-16", TODAY), "2026-12-16");
  assert.equal(resolvePanchangDate("2026-12-18", TODAY), "2026-12-18");
  assert.equal(resolvePanchangDate(["2026-12-16", "2026-12-18"], TODAY), "2026-12-16");
});

test("resolvePanchangDate: galat/door ki tareekh aaj par girti hai", () => {
  assert.equal(resolvePanchangDate(undefined, TODAY), TODAY);
  assert.equal(resolvePanchangDate("", TODAY), TODAY);
  assert.equal(resolvePanchangDate("16-12-2026", TODAY), TODAY);
  assert.equal(resolvePanchangDate("2026-02-31", TODAY), TODAY); // nakli tareekh
  assert.equal(resolvePanchangDate("2026-13-01", TODAY), TODAY);
  assert.equal(resolvePanchangDate("2030-01-01", TODAY), TODAY); // bahut door
  assert.equal(resolvePanchangDate("2020-01-01", TODAY), TODAY);
});

test("weekStrip: har din iso, selected aur today alag-alag", () => {
  const w = weekStrip("2026-12-16", TODAY); // Budhvaar chuna, aaj Guruvaar
  assert.equal(w.length, 7);
  assert.equal(w[0].iso, "2026-12-14");
  assert.equal(w[2].iso, "2026-12-16");
  assert.equal(w[2].selected, true);
  assert.equal(w[2].today, undefined);
  assert.equal(w[3].iso, "2026-12-17");
  assert.equal(w[3].today, true);
  assert.equal(w[3].selected, undefined);
  assert.equal(new Set(w.map((d) => d.iso)).size, 7);
});

test("mapPanchang: dusre din ka data isToday=false rakhta hai", () => {
  const fixture = {
    date: "2026-12-16", locale: "hi",
    location: { cityId: null, nameHi: "हिसार", nameEn: "Hisar", lat: 29.15, lon: 75.72, timezone: "Asia/Kolkata" },
    weekday: { index: 3, name: "बुधवार" },
    samvat: { vikram: 2083, shaka: 1948, label: "विक्रम संवत 2083" },
    maas: { index: 9, name: "मार्गशीर्ष", isAdhik: false },
    paksha: "shukla", pakshaName: "शुक्ल पक्ष",
    tithi: { number: 7, name: "सप्तमी", fullName: "मार्गशीर्ष शुक्ल सप्तमी", endsAt: "10:00 PM तक", endsAtIso: "" },
    nakshatra: { number: 24, pada: 1, name: "शतभिषा", endsAt: "02:00 PM तक", endsAtIso: "" },
    yog: { number: 16, name: "सिद्धि", endsAt: "", endsAtIso: "" },
    karan: { number: 13, name: "गर", endsAt: "", endsAtIso: "" },
    moonSign: { index: 10, name: "मकर" }, sunSign: { index: 9, name: "धनु" },
    ritu: "हेमंत ऋतु", ayana: "दक्षिणायन",
    sunrise: "07:13 AM", sunset: "05:30 PM", moonrise: "11:00 AM", moonset: "11:00 PM",
    muhurat: { brahmaMuhurat: "", abhijitMuhurat: "11:58 AM - 12:46 PM", amritKaal: "", rahukaal: "12:24 PM - 01:41 PM", yamaganda: "", gulikaKaal: "" },
    dishaShool: "उत्तर",
    dayChoghadiya: [
      { label: "शुभ", timeRange: "07:13 AM - 08:30 AM", quality: "shubh", note: "" },
      { label: "शुभ", timeRange: "01:41 PM - 02:58 PM", quality: "shubh", note: "" },
    ],
    nightChoghadiya: [],
  };
  const p = mapPanchang(fixture, TODAY);
  assert.equal(p.dateIso, "2026-12-16");
  assert.equal(p.isToday, false);
  assert.equal(p.tithi, "मार्गशीर्ष शुक्ल सप्तमी");
  assert.equal(p.week.find((d) => d.selected)?.iso, "2026-12-16");
  assert.equal(p.week.find((d) => d.today)?.iso, "2026-12-17");
  // Duplicate choghadiya naam (शुभ do baar) — UI key name+time+index hai,
  // isliye dono rows alag pehchan rakhti hain.
  assert.equal(p.choghadiya.length, 2);
  assert.notEqual(p.choghadiya[0].time, p.choghadiya[1].time);
});
