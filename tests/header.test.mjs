// Header: greeting/abhivadan + tyohar event slot + surakshit search logic.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  salutationForHour,
  getGreeting,
  istParts,
  displayName,
  greetingTitle,
  WEEKDAY_ABHIVADAN,
} from "../lib/greeting.ts";
import { activeEvent } from "../lib/home-events.ts";
import { searchHome } from "../lib/home-search.ts";
import { readFileSync } from "node:fs";

test("salutationForHour: samay ke hisaab se sahi shabd", () => {
  assert.equal(salutationForHour(4), "सुप्रभात");
  assert.equal(salutationForHour(10), "सुप्रभात");
  assert.equal(salutationForHour(11), "नमस्कार");
  assert.equal(salutationForHour(15), "नमस्कार");
  assert.equal(salutationForHour(16), "शुभ संध्या");
  assert.equal(salutationForHour(19), "शुभ संध्या");
  assert.equal(salutationForHour(20), "शुभ रात्रि");
  assert.equal(salutationForHour(23), "शुभ रात्रि");
  assert.equal(salutationForHour(0), "शुभ रात्रि");
  assert.equal(salutationForHour(3), "शुभ रात्रि");
});

test("getGreeting: Guruvaar subah IST — Vishnu abhivadan", () => {
  // 2026-12-17 Guruvaar hai; 03:30 UTC = 09:00 IST
  const g = getGreeting(new Date("2026-12-17T03:30:00Z"));
  assert.equal(g.salutation, "सुप्रभात");
  assert.equal(g.weekdayHi, "गुरुवार");
  assert.equal(g.deityHi, "भगवान विष्णु");
  assert.equal(g.abhivadan, "🙏 गुरुवार · ॐ नमो भगवते वासुदेवाय");
});

test("getGreeting: Somvaar shaam IST — Shiv abhivadan, tareekh IST wali", () => {
  // 2026-12-21 Somvaar; 12:00 UTC = 17:30 IST
  const now = new Date("2026-12-21T12:00:00Z");
  const g = getGreeting(now);
  assert.equal(g.salutation, "शुभ संध्या");
  assert.equal(g.abhivadan, "🙏 सोमवार · ॐ नमः शिवाय");
  assert.equal(istParts(now).dateIso, "2026-12-21");
  // UTC tareekh badal jaye par IST aage ho — 2026-12-17 20:00 UTC = 18 Dec 01:30 IST (Shukravaar)
  const late = istParts(new Date("2026-12-17T20:00:00Z"));
  assert.equal(late.dateIso, "2026-12-18");
  assert.equal(late.hour, 1);
  assert.equal(WEEKDAY_ABHIVADAN[late.weekday].day, "शुक्रवार");
});

test("displayName/greetingTitle: naam ho toh wahi, na ho toh भक्त", () => {
  assert.equal(displayName("सत्य"), "सत्य");
  assert.equal(displayName("  "), "भक्त");
  assert.equal(displayName(""), "भक्त");
  assert.equal(displayName(null), "भक्त");
  assert.equal(displayName(undefined), "भक्त");
  const g = getGreeting(new Date("2026-12-17T03:30:00Z"));
  assert.equal(greetingTitle(g, "सत्य"), "सुप्रभात, सत्य 🙏");
  assert.equal(greetingTitle(g, ""), "सुप्रभात, भक्त 🙏");
});

test("activeEvent: tareekh range ke andar hi banner, bahar null", () => {
  const events = [
    {
      id: "navratri",
      title: "शारदीय नवरात्रि",
      image: "/events/navratri.jpg",
      imageAlt: "माँ दुर्गा",
      startDate: "2027-10-01",
      endDate: "2027-10-09",
    },
  ];
  assert.equal(activeEvent(events, "2027-09-30"), null);
  assert.equal(activeEvent(events, "2027-10-01")?.id, "navratri"); // pehla din shaamil
  assert.equal(activeEvent(events, "2027-10-09")?.id, "navratri"); // aakhri din shaamil
  assert.equal(activeEvent(events, "2027-10-10"), null);
  assert.equal(activeEvent([], "2027-10-05"), null);
});

test("searchHome: header se hata par logic surakshit aur sahi", () => {
  assert.deepEqual(searchHome(""), []);
  assert.deepEqual(searchHome("अ"), []);
  const chalisa = searchHome("चालीसा");
  assert.ok(chalisa.some((r) => "slug" in r));
  const aarti = searchHome("आरती");
  assert.ok(aarti.length > 0 && aarti.every((r) => r.sub === "आरती" || r.sub === "पूजा"));
});

test("city chevron: chhota text nishaan nahi, saaf SVG icon kendra mein", () => {
  const home = readFileSync(new URL("../components/Home.tsx", import.meta.url), "utf8");
  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.ok(!home.includes("⌄"), "purana tiny text chevron gaya");
  assert.match(home, /className="loc-chevron"[^>]*aria-hidden="true"/);
  assert.match(home, /aria-label="शहर बदलें"/);
  assert.match(css, /\.header \.loc \{[^}]*align-items: center; gap: 5px; min-height: 44px;/);
  assert.match(css, /\.header \.loc-chevron \{ width: 17px; height: 17px; flex: none;[^}]*color: var\(--header-muted/);
});
