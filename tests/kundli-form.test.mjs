import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  buildBirthDate, buildBirthTime, from24Hour, onlyDigits,
  splitBirthDate, splitBirthTime, timeSummary, to24Hour,
} from "../lib/kundli-form.ts";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const TODAY = "2026-12-24";

test("tareekh dabbe: sahi tareekh YYYY-MM-DD banti hai", () => {
  assert.deepEqual(buildBirthDate({ day: "15", month: "08", year: "1995" }, TODAY),
    { ok: true, value: "1995-08-15" });
  assert.deepEqual(buildBirthDate({ day: "5", month: "8", year: "1995" }, TODAY),
    { ok: true, value: "1995-08-05" });
  // Leap year: 2024-02-29 asli, 2023-02-29 nahi
  assert.equal(buildBirthDate({ day: "29", month: "02", year: "2024" }, TODAY).ok, true);
  assert.equal(buildBirthDate({ day: "29", month: "02", year: "2023" }, TODAY).ok, false);
  assert.equal(buildBirthDate({ day: "31", month: "04", year: "1995" }, TODAY).ok, false);
});

test("tareekh galti: Hindi sandesh, bhavishya aur purana saal roka", () => {
  assert.match(buildBirthDate({ day: "", month: "08", year: "1995" }, TODAY).error, /पूरी भरें/);
  assert.match(buildBirthDate({ day: "32", month: "08", year: "1995" }, TODAY).error, /दिन 1 से 31/);
  assert.match(buildBirthDate({ day: "15", month: "13", year: "1995" }, TODAY).error, /महीना 1 से 12/);
  assert.match(buildBirthDate({ day: "15", month: "08", year: "95" }, TODAY).error, /चार अंकों/);
  assert.match(buildBirthDate({ day: "15", month: "08", year: "1899" }, TODAY).error, /चार अंकों/);
  assert.match(buildBirthDate({ day: "25", month: "12", year: "2026" }, TODAY).error, /आगे की नहीं/);
  assert.equal(buildBirthDate({ day: "24", month: "12", year: "2026" }, TODAY).ok, true);
});

test("samay hissa: subah/dopahar/shaam/raat 24h hisaab, 12 ke kinare", () => {
  assert.equal(to24Hour(7, "subah"), 7);
  assert.equal(to24Hour(12, "subah"), 0);
  assert.equal(to24Hour(12, "dopahar"), 12);
  assert.equal(to24Hour(1, "dopahar"), 13);
  assert.equal(to24Hour(7, "shaam"), 19);
  assert.equal(to24Hour(12, "shaam"), 12);
  assert.equal(to24Hour(9, "raat"), 21);
  assert.equal(to24Hour(12, "raat"), 0);
  assert.equal(to24Hour(1, "raat"), 1);
  assert.equal(to24Hour(4, "raat"), 4);
  assert.deepEqual(buildBirthTime({ hour: "7", minute: "30", part: "subah" }),
    { ok: true, value: "07:30" });
  assert.deepEqual(buildBirthTime({ hour: "12", minute: "00", part: "dopahar" }),
    { ok: true, value: "12:00" });
  assert.deepEqual(buildBirthTime({ hour: "12", minute: "15", part: "raat" }),
    { ok: true, value: "00:15" });
});

test("samay galti aur summary", () => {
  assert.match(buildBirthTime({ hour: "", minute: "30", part: "subah" }).error, /पूरा भरें/);
  assert.match(buildBirthTime({ hour: "13", minute: "30", part: "subah" }).error, /घंटा 1 से 12/);
  assert.match(buildBirthTime({ hour: "0", minute: "30", part: "subah" }).error, /घंटा 1 से 12/);
  assert.match(buildBirthTime({ hour: "7", minute: "60", part: "subah" }).error, /मिनट 0 से 59/);
  assert.equal(timeSummary({ hour: "7", minute: "5", part: "shaam" }), "शाम 7:05");
  assert.equal(timeSummary({ hour: "", minute: "", part: "subah" }), "");
});

test("prefill ulta hisaab: saved tareekh/samay dabbon mein, gol ghum kar wahi", () => {
  assert.deepEqual(splitBirthDate("1995-08-15"), { day: "15", month: "08", year: "1995" });
  assert.equal(splitBirthDate("15/08/1995"), null);
  assert.deepEqual(splitBirthTime("07:30"), { hour: "7", minute: "30", part: "subah" });
  assert.deepEqual(splitBirthTime("00:15"), { hour: "12", minute: "15", part: "raat" });
  assert.deepEqual(splitBirthTime("12:00"), { hour: "12", minute: "00", part: "dopahar" });
  assert.deepEqual(splitBirthTime("19:45"), { hour: "7", minute: "45", part: "shaam" });
  assert.equal(splitBirthTime("24:00"), null);
  // Har 24h ghanta prefill ke baad wahi samay wapas bane
  for (let h = 0; h < 24; h++) {
    const { hour12, part } = from24Hour(h);
    assert.equal(to24Hour(hour12, part), h, `ghanta ${h}`);
  }
  assert.equal(onlyDigits("15a08", 2), "15");
  assert.equal(onlyDigits(" 1995 ", 4), "1995");
});

test("form bandobast: dabbe, chips, prefill, purana payload, responsive CSS", () => {
  const tab = read("components/TabSections.tsx");
  for (const label of ["दिन", "महीना", "साल", "घंटा", "मिनट", "जैसे 15/08/1995",
    'inputMode: "numeric"', "Backspace", "profileKundli",
    "birthDate: dob", "birthTime: tob", 'role="radiogroup"', "aria-invalid"]) {
    assert.ok(tab.includes(label), label);
  }
  // Kundli form mein native date/time dabbe nahi rahe
  assert.doesNotMatch(tab, /type="date"|type="time"/);
  const css = read("app/globals.css");
  assert.match(css, /\.kundli-date-row \{[^}]*minmax\(0, 1fr\)/s);
  assert.match(css, /\.kundli-part-chip \{[^}]*min-width: 0[^}]*min-height: 44px/s);
  assert.match(css, /\.kundli-part-chip\.active \{[^}]*var\(--purple\)/s);
  assert.match(css, /\.kundli-part-chip \{ font-size: 14px;/);
});

test("kram: kundli pehle rashifal neeche, note hataye, footer santulit", () => {
  const screens = read("components/Screens.tsx");
  assert.ok(screens.indexOf("<KundliForm />") < screens.indexOf("आज का राशिफल</h2>"));
  const tab = read("components/TabSections.tsx");
  assert.ok(!tab.includes("एक बार भरें") && !tab.includes("सब तैयार है"));
  const css = read("app/globals.css");
  assert.match(css, /\.footer nav \{[^}]*justify-content: center/s);
  assert.match(css, /\.footer a \{[^}]*min-height: 40px/s);
  assert.match(css, /\.kundli-chart \.field \{ margin-top: 12px; \}/);
});
