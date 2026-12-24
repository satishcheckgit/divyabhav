import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  bhaktiStreak, profileBadges, profileRecommendations,
  recordActivityDate, shubhAnkRang,
} from "../lib/profile-dynamic.ts";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("streak: aaj/kal tak lagatar, purani activity par 0", () => {
  const dates = ["2026-12-22", "2026-12-23", "2026-12-24"];
  assert.deepEqual(bhaktiStreak(dates, "2026-12-24"), { streak: 3, activeToday: true });
  assert.deepEqual(bhaktiStreak(dates, "2026-12-25"), { streak: 3, activeToday: false });
  assert.deepEqual(bhaktiStreak(dates, "2026-12-27"), { streak: 0, activeToday: false });
  assert.deepEqual(bhaktiStreak(undefined, "2026-12-24"), { streak: 0, activeToday: false });
  assert.deepEqual(bhaktiStreak(["2026-12-24", "2026-12-22"], "2026-12-24"), { streak: 1, activeToday: true });
});

test("activity record: duplicate nahi, kharab tareekh nahi, purane user safe", () => {
  assert.deepEqual(recordActivityDate(undefined, "2026-12-24"), ["2026-12-24"]);
  assert.deepEqual(recordActivityDate(["2026-12-24"], "2026-12-24"), ["2026-12-24"]);
  assert.deepEqual(recordActivityDate(["nakli", "2026-13-40"], "2026-12-24"), ["2026-12-24"]);
});

test("shubh ank/rang: backend data wahi, warna tareekh+rashi sthir", () => {
  assert.deepEqual(
    shubhAnkRang({ rashiSlug: "vrishabh", todayIso: "2026-12-24", source: "astroserv", luckyNumber: 6, luckyColor: "हरा" }),
    { ank: 6, rang: "हरा", fromBackend: true },
  );
  const a = shubhAnkRang({ rashiSlug: "vrishabh", todayIso: "2026-12-24", source: "sample", luckyNumber: 6, luckyColor: "सफ़ेद" });
  const b = shubhAnkRang({ rashiSlug: "vrishabh", todayIso: "2026-12-24" });
  assert.deepEqual(a, b);
  assert.ok(a.ank >= 1 && a.ank <= 9 && a.rang.length > 0 && !a.fromBackend);
});

test("sujhav: din ke devta, theme deity usse upar, routes maujooda", () => {
  const thu = profileRecommendations(4);
  assert.equal(thu[2].title, "ॐ नमो भगवते वासुदेवाय");
  const ganeshDay = profileRecommendations(4, "ganesh");
  assert.equal(ganeshDay[0].href, "/aarti/jai-ganesh");
  assert.equal(ganeshDay[1].href, "/puja/ganesh-puja");
  assert.equal(ganeshDay[2].href, "/?cat=jaap");
  for (const r of [...thu, ...ganeshDay]) assert.ok(r.href.startsWith("/"));
});

test("badges: asal stats se locked/unlocked + pragati", () => {
  const badges = profileBadges({ jaapRounds: 12, bellCount: 45, streak: 7, bookings: 0 });
  assert.deepEqual(badges.map((b) => b.unlocked), [true, false, true, false]);
  assert.equal(badges[1].progress, "45/108");
});

test("dynamic profile bandobast: store activity + sections + responsive CSS", () => {
  const store = read("lib/store.ts");
  assert.match(store, /activityDates: string\[\]/);
  assert.match(store, /activityDates: s\.activityDates/);
  assert.equal((store.match(/recordActivityDate\(get\(\)\.activityDates/g) ?? []).length, 2); // jaap + ghanti
  const s = read("components/Screens.tsx");
  for (const label of ["लगातार भक्ति", "आज का जाप", "तुम्हारे लिए आज", "मेरी उपलब्धियाँ", "शुभ अंक", "profile-today-pill", "profile-head-deity", "मेरी पूजा बुकिंग", "सेटिंग्स"]) {
    assert.ok(s.includes(label), label);
  }
  const css = read("app/globals.css");
  assert.match(css, /\.profile-dynamic-row \{[^}]*repeat\(2, minmax\(0, 1fr\)\)/s);
  assert.match(css, /\.profile-reco-grid \{[^}]*repeat\(3, minmax\(0, 1fr\)\)/s);
  assert.match(css, /\.profile-badges \{[^}]*repeat\(4, minmax\(0, 1fr\)\)/s);
  assert.match(css, /\.profile-head-deity \{[^}]*object-fit: contain/s);
});
