// Dynamic tyohar theme: tareekh kinare, preview, fallback, contrast.
import { test } from "node:test";
import assert from "node:assert/strict";
import { HOME_EVENTS, activeEvent, resolveEventTheme } from "../lib/home-events.ts";

test("activeEvent: Navratri/Diwali window ke andar theme, bahar null", () => {
  assert.equal(activeEvent(HOME_EVENTS, "2026-10-10"), null);
  assert.equal(activeEvent(HOME_EVENTS, "2026-10-11")?.id, "navratri");
  assert.equal(activeEvent(HOME_EVENTS, "2026-10-19")?.id, "navratri");
  assert.equal(activeEvent(HOME_EVENTS, "2026-10-20")?.id, "dussehra");
  assert.equal(activeEvent(HOME_EVENTS, "2026-11-06")?.id, "diwali");
  assert.equal(activeEvent(HOME_EVENTS, "2026-11-08")?.id, "diwali");
  assert.equal(activeEvent(HOME_EVENTS, "2026-11-12"), null);
  assert.equal(activeEvent(HOME_EVENTS, "2026-12-17"), null); // aam din
});

test("resolveEventTheme: preview id tareekh se upar, galat id par aam header", () => {
  assert.equal(resolveEventTheme("2026-12-17", "navratri")?.id, "navratri");
  assert.equal(resolveEventTheme("2026-12-17", "DIWALI")?.id, "diwali");
  assert.equal(resolveEventTheme("2026-12-17", "galat-theme"), null);
  assert.equal(resolveEventTheme("2026-12-17", ""), null);
  assert.equal(resolveEventTheme("2027-03-06")?.id, "mahashivratri");
});

test("har theme poora hai: tokens, motif, sahi tareekh ranges, overlap nahi", () => {
  const ids = new Set();
  const windows = [];
  for (const e of HOME_EVENTS) {
    assert.ok(!ids.has(e.id), `duplicate id ${e.id}`);
    ids.add(e.id);
    assert.ok(e.title && e.greetingLine && e.motif, e.id);
    for (const k of ["gradientFrom", "gradientTo", "text", "muted", "accent", "iconBg", "underline"]) {
      assert.ok(e.theme[k], `${e.id}.${k}`);
    }
    assert.ok(e.ranges.length >= 2, `${e.id} 2026+2027 ranges`);
    for (const r of e.ranges) {
      assert.match(r.startDate, /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(r.startDate <= r.endDate, `${e.id} range ulta`);
      windows.push([r.startDate, r.endDate, e.id]);
    }
  }
  windows.sort();
  for (let i = 1; i < windows.length; i++) {
    assert.ok(windows[i][0] > windows[i - 1][1], `overlap: ${windows[i - 1][2]} / ${windows[i][2]}`);
  }
});

// WCAG contrast: text aur muted dono gradient ke dono rangon par AA (4.5:1)
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function blend(fg, bg) {
  // rgba(r,g,b,a) ko bg hex par ghola hua rang
  const m = fg.match(/rgba\((\d+),(\d+),(\d+),([\d.]+)\)/);
  if (!m) return fg;
  const a = Number(m[4]);
  const mix = [1, 2, 3].map((i) => Math.round(Number(m[i]) * a + parseInt(bg.slice(2 * i - 1, 2 * i + 1), 16) * (1 - a)));
  return `#${mix.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}
const ratio = (fg, bg) => {
  const [hi, lo] = [luminance(blend(fg, bg)), luminance(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
};

test("har theme ka text/muted gradient par AA contrast mein hai", () => {
  for (const e of HOME_EVENTS) {
    for (const bg of [e.theme.gradientFrom, e.theme.gradientTo]) {
      assert.ok(ratio(e.theme.text, bg) >= 4.5, `${e.id} text ${bg}: ${ratio(e.theme.text, bg).toFixed(2)}`);
      assert.ok(ratio(e.theme.muted, bg) >= 4.5, `${e.id} muted ${bg}: ${ratio(e.theme.muted, bg).toFixed(2)}`);
    }
  }
});

test("christmas/naya-saal: tareekh kinare aur preview", () => {
  assert.equal(activeEvent(HOME_EVENTS, "2026-12-23"), null);
  assert.equal(activeEvent(HOME_EVENTS, "2026-12-25")?.id, "christmas");
  assert.equal(activeEvent(HOME_EVENTS, "2026-12-26")?.id, "christmas");
  assert.equal(activeEvent(HOME_EVENTS, "2026-12-27"), null);
  assert.equal(activeEvent(HOME_EVENTS, "2026-12-31")?.id, "naya-saal");
  assert.equal(activeEvent(HOME_EVENTS, "2027-01-01")?.id, "naya-saal");
  assert.equal(activeEvent(HOME_EVENTS, "2027-01-02")?.id, "naya-saal");
  assert.equal(activeEvent(HOME_EVENTS, "2027-01-03"), null);
  assert.equal(resolveEventTheme("2026-12-18", "christmas")?.id, "christmas");
  assert.equal(resolveEventTheme("2026-12-18", "naya-saal")?.id, "naya-saal");
});
