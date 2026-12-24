import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const css = read("app/globals.css");

test("responsive: category tabs 320px par kate nahi (6x52=312 > 288 tha)", () => {
  assert.match(css, /\.cat-item \{ flex: 1 1 0; min-width: 0;/);
  assert.match(css, /\.cat-ico \{ width: 44px; height: 44px;/);
  // 320 par har tab (320-32)/6 = 48px, gola 44px uske andar
  assert.ok((320 - 32) / 6 >= 44);
});

test("responsive: puja card price row phone par card se bahar na jaye", () => {
  assert.match(css, /\.puja-grid \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); \}/);
  assert.match(css, /\.price-row \{ flex-wrap: wrap; row-gap: 4px; \}/);
  assert.match(css, /\.price-row \.mrp \{ order: 3; flex-basis: 100%; \}/);
  // 320 par card inner = (320-32-14)/2 - 20 = 117px;
  // price pill ~63 + gap 8 + add 42 = 113px uske andar
  assert.ok(63 + 8 + 42 <= (320 - 32 - 14) / 2 - 20);
});

test("responsive: grid/flex bachche min-width:0, lambe value wrap", () => {
  assert.match(css, /\.panchang-strip \{ grid-template-columns: repeat\(4, minmax\(0, 1fr\)\); \}/);
  assert.match(css, /\.info-grid \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); \}/);
  assert.match(css, /\.kundli-date-row \{ display: grid; grid-template-columns: minmax\(0, 1fr\) minmax\(0, 1fr\) minmax\(0, 1\.35fr\);/);
  assert.match(css, /\.bhajan-row > span:nth-child\(2\) \{ flex: 1 1 auto; min-width: 0; \}/);
  assert.match(css, /\.list-row > \* \{ min-width: 0; \}/);
  assert.match(css, /\.field input, \.field select \{ min-width: 0; max-width: 100%; \}/);
  const tab = read("components/TabSections.tsx");
  assert.match(tab, /className="kundli-date-row"/);
  const booking = read("components/Booking.tsx");
  assert.match(booking, /className="booking-head"/);
});

test("responsive: install card Home par bhi squeeze na ho", () => {
  assert.match(css, /\.install-bar:has\(\.btn\) \{\n    display: grid;/);
  assert.match(css, /\.install-bar:has\(\.btn\) > \.btn \{ grid-area: btn; width: 100%; \}/);
});

test("responsive: section-head, offer, sheet chhoti screen par safe", () => {
  assert.match(css, /\.section-head h2 \{ min-width: 0; overflow-wrap: break-word; \}/);
  assert.match(css, /\.offer \{ flex-wrap: wrap; \}/);
  assert.match(css, /\.sheet \{ padding-left: 16px; padding-right: 16px; \}/);
  assert.match(css, /\.week-day \{ min-width: 0;/);
  assert.match(css, /\.tab \{ min-width: 0;/);
});
