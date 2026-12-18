// Vrat-tyohar calendar: mapping, filter, mahina validation, namuna fallback.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  dateBadge,
  daysLeftLabel,
  filterVratItems,
  hindiMonthLabel,
  isPast,
  itemSubline,
  mapVratCalendar,
  resolveCalendarMonth,
  sampleVratCalendar,
  shiftMonth,
  vratCalendarQueries,
} from "../lib/vrat-calendar.ts";

// AstroServ contract jaisa mock (Dec 2026)
const mockVrat = [
  { id: "2026-12-20-ekadashi", date: "2026-12-20", type: "ekadashi", title: "मोक्षदा एकादशी", maas: "मार्गशीर्ष", paksha: "shukla", muhuratHint: "प्रातः स्नान व विष्णु पूजन" },
  { id: "2026-12-21-pradosh", date: "2026-12-21", type: "pradosh", title: "सोम प्रदोष व्रत", maas: "मार्गशीर्ष", paksha: "shukla", muhuratHint: "संध्या काल में शिव पूजन" },
  { id: "2026-12-23-purnima", date: "2026-12-23", type: "purnima", title: "मार्गशीर्ष पूर्णिमा", maas: "मार्गशीर्ष", paksha: "shukla", muhuratHint: "" },
  { id: "2026-12-26-chaturthi", date: "2026-12-26", type: "chaturthi", title: "संकष्टी चतुर्थी", maas: "पौष", paksha: "krishna", muhuratHint: "चंद्र दर्शन के बाद पारण" },
  { id: "2026-12-01-maas", date: "2026-12-01", type: "maas_start", title: "मार्गशीर्ष मास प्रारंभ", maas: "मार्गशीर्ष", paksha: "shukla", muhuratHint: "" },
  { id: "kharab", date: "2026-13-40", type: "ekadashi", title: "नकली तारीख", maas: "", paksha: "", muhuratHint: "" },
  { id: "dusra-mahina", date: "2027-01-03", type: "ekadashi", title: "सफला एकादशी", maas: "पौष", paksha: "krishna", muhuratHint: "" },
];
const mockFestivals = [
  { id: "christmas", date: "2026-12-25", title: "क्रिसमस", maas: "", tithi: "", category: "festival", description: "शांति और प्रेम का त्योहार" },
  { id: "dup", date: "2026-12-20", title: "मोक्षदा एकादशी", maas: "मार्गशीर्ष", tithi: "एकादशी", category: "ekadashi_festival", description: "" },
];

test("mapping: Ekadashi 20 Dec Vishnu emoji ke saath, kram tareekh se", () => {
  const items = mapVratCalendar({ vratEvents: mockVrat, festivals: mockFestivals }, "2026-12");
  // maas_start, nakli tareekh aur dusre mahine ka event bahar
  assert.deepEqual(items.map((i) => i.date), ["2026-12-20", "2026-12-21", "2026-12-23", "2026-12-25", "2026-12-26"]);
  const ekadashi = items[0];
  assert.equal(ekadashi.title, "मोक्षदा एकादशी"); // duplicate par tyohar wala rakha
  assert.equal(ekadashi.kind, "tyohar");
  assert.equal(ekadashi.deity, "vishnu");
  assert.equal(ekadashi.emoji, "🪷");
  assert.equal(items[1].deity, "shiv");
  assert.equal(items[3].kind, "tyohar");
  assert.equal(items[4].deity, "ganesh");
  assert.equal(itemSubline(items[1]), "मार्गशीर्ष · शुक्ल पक्ष");
  assert.equal(itemSubline(items[4]), "पौष · कृष्ण पक्ष");
});

test("filter chips: ekadashi/purnima/pradosh/chaturthi/tyohar", () => {
  const items = mapVratCalendar(
    { vratEvents: mockVrat.filter((e) => e.id !== "dup"), festivals: [mockFestivals[0]] },
    "2026-12",
  );
  assert.equal(filterVratItems(items, "sabhi").length, items.length);
  assert.deepEqual(filterVratItems(items, "ekadashi").map((i) => i.title), ["मोक्षदा एकादशी"]);
  assert.deepEqual(filterVratItems(items, "purnima").map((i) => i.title), ["मार्गशीर्ष पूर्णिमा"]);
  assert.deepEqual(filterVratItems(items, "pradosh").map((i) => i.title), ["सोम प्रदोष व्रत"]);
  assert.deepEqual(filterVratItems(items, "chaturthi").map((i) => i.title), ["संकष्टी चतुर्थी"]);
  assert.deepEqual(filterVratItems(items, "tyohar").map((i) => i.title), ["क्रिसमस"]);
});

test("mahina validation: galat/door ka mahina is mahine par girta hai", () => {
  const today = "2026-12-18";
  assert.equal(resolveCalendarMonth(undefined, today), "2026-12");
  assert.equal(resolveCalendarMonth("2027-01", today), "2027-01");
  assert.equal(resolveCalendarMonth("2026-11", today), "2026-11");
  assert.equal(resolveCalendarMonth("galat", today), "2026-12");
  assert.equal(resolveCalendarMonth("2026-13", today), "2026-12");
  assert.equal(resolveCalendarMonth("2026-00", today), "2026-12");
  assert.equal(resolveCalendarMonth("2028-06", today), "2026-12"); // 12 mahine se door
  assert.equal(resolveCalendarMonth(["2027-02", "2027-03"], today), "2027-02");
  assert.equal(shiftMonth("2026-12", 1), "2027-01");
  assert.equal(shiftMonth("2027-01", -1), "2026-12");
  assert.equal(hindiMonthLabel("2026-12"), "दिसंबर 2026");
});

test("badge: dinank, vaar, aaj/kal/din-baad, beeta din", () => {
  // 20 Dec 2026 Ravivar hai
  assert.deepEqual(dateBadge("2026-12-20"), { day: 20, weekday: "रविवार", weekdayShort: "रवि" });
  assert.equal(daysLeftLabel("2026-12-18", "2026-12-18"), "आज");
  assert.equal(daysLeftLabel("2026-12-19", "2026-12-18"), "कल");
  assert.equal(daysLeftLabel("2026-12-20", "2026-12-18"), "2 दिन बाद");
  assert.equal(daysLeftLabel("2026-12-17", "2026-12-18"), null);
  assert.equal(isPast("2026-12-17", "2026-12-18"), true);
  assert.equal(isPast("2026-12-18", "2026-12-18"), false);
});

test("namuna fallback: labelled, sirf chune mahine ka, jhoothi tareekh nahi", () => {
  const dec = sampleVratCalendar("2026-12");
  assert.equal(dec.source, "sample");
  assert.ok(dec.items.some((i) => i.date === "2026-12-20" && i.type === "ekadashi"));
  assert.ok(dec.items.every((i) => i.date.startsWith("2026-12")));
  const jan = sampleVratCalendar("2027-01");
  assert.ok(jan.items.some((i) => i.date === "2027-01-14"));
  assert.deepEqual(sampleVratCalendar("2027-06").items, []); // namuna na ho toh khaali
});

test("query/cache key + page wiring (route, panchang link, entry points)", () => {
  const q = vratCalendarQueries("2026-12");
  assert.deepEqual(q.vrat, { year: "2026", month: "12", locale: "hi", detail: "full" });
  assert.deepEqual(q.festivals, { year: "2026", month: "12", locale: "hi", detail: "full", region: "north" });

  const page = readFileSync(new URL("../app/vrat-tyohar/page.tsx", import.meta.url), "utf8");
  assert.match(page, /व्रत-त्योहार कैलेंडर/);
  assert.match(page, /ItemList/);
  assert.match(page, /AppBar title="व्रत-त्योहार"/);
  assert.match(page, /नमूना व्रत-त्योहार सूची/);

  const list = readFileSync(new URL("../components/VratTyohar.tsx", import.meta.url), "utf8");
  assert.match(list, /\/panchang\?date=\$\{item\.date\}/);
  assert.match(list, /aria-selected/);

  const home = readFileSync(new URL("../components/Home.tsx", import.meta.url), "utf8");
  assert.match(home, /href="\/vrat-tyohar"/);
  const screens = readFileSync(new URL("../components/Screens.tsx", import.meta.url), "utf8");
  assert.match(screens, /href="\/vrat-tyohar"/);

  const astro = readFileSync(new URL("../lib/astroserv.ts", import.meta.url), "utf8");
  assert.match(astro, /getVratTyoharMonth/);
  assert.match(astro, /sampleVratCalendar/);
});
