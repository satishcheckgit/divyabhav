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

// ── Theme extension: page wash + strip + reusable section cards ──
const VALID_HREFS = new Set([
  "/panchang", "/panchang/aaj", "/rashifal", "/kundli", "/puja", "/profile",
  "/?cat=puja", "/?cat=kundli", "/?cat=panchang", "/?cat=jaap", "/?cat=aarti",
  "/puja/satyanarayan-katha", "/puja/rudrabhishek-puja", "/puja/durga-saptashati-path",
  "/puja/maha-mrityunjaya-jaap", "/puja/lakshmi-puja", "/puja/navgraha-shanti",
  "/puja/ganesh-puja", "/puja/pitra-dosh-puja",
  "/aarti/om-jai-jagdish-hare", "/aarti/jai-ganesh",
  "/bhajan/shiv-tandav", "/bhajan/hanuman-chalisa", "/bhajan/achyutam-keshavam",
]);

test("extension: har theme ke page tokens + 3-4 cards, href maujooda route", () => {
  assert.equal(HOME_EVENTS.length, 16);
  for (const e of HOME_EVENTS) {
    for (const k of ["pageFrom", "pageTo", "pageText", "pageMuted", "pageAccent"]) {
      assert.ok(e.theme[k], `${e.id}.${k}`);
    }
    assert.ok(e.cards.length >= 3 && e.cards.length <= 4, `${e.id} cards ${e.cards.length}`);
    for (const c of e.cards) {
      assert.ok(c.title && c.subtitle && c.emoji, `${e.id} card adhoora`);
      assert.ok(VALID_HREFS.has(c.href), `${e.id} galat href ${c.href}`);
    }
  }
});

test("extension: page text/muted/accent page wash par AA contrast", () => {
  for (const e of HOME_EVENTS) {
    for (const bg of [e.theme.pageFrom, e.theme.pageTo]) {
      assert.ok(ratio(e.theme.pageText, bg) >= 4.5, `${e.id} pageText ${bg}: ${ratio(e.theme.pageText, bg).toFixed(2)}`);
      assert.ok(ratio(e.theme.pageMuted, bg) >= 4.5, `${e.id} pageMuted ${bg}: ${ratio(e.theme.pageMuted, bg).toFixed(2)}`);
      assert.ok(ratio(e.theme.pageAccent, bg) >= 4.5, `${e.id} pageAccent ${bg}: ${ratio(e.theme.pageAccent, bg).toFixed(2)}`);
    }
  }
});

// Theme sirf upar wale block tak: header/install/tyohar section block ke
// andar, category panel (baaki page) block ke bahar. Poore page par
// wash wala purana niyam wapas na aaye.
test("theme extent: wash sirf themed block par, poora page nahi", async () => {
  const { readFile } = await import("node:fs/promises");
  const home = await readFile(new URL("../components/Home.tsx", import.meta.url), "utf8");
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
  const block = home.indexOf('className="home-themed-block"');
  const fest = home.indexOf("<FestivalSection");
  const panel = home.indexOf('id="home-cat-panel"');
  assert.ok(block > -1 && fest > block, "tyohar section block ke andar ho");
  assert.ok(panel > fest, "category panel block ke baad (bahar) ho");
  assert.ok(!home.includes('className="home-page"\n      data-event-theme'), "home-page par theme na lage");
  assert.ok(css.includes(".home-themed-block[data-event-theme]"), "wash block par lage");
  assert.ok(!css.includes(".home-page[data-event-theme]"), "poore page ka wash nahi");
});

// Spacing polish regression: strip pattern/track ka hisaab seamless
// rahe, marigold glyph par animation transform ko override na kare,
// cards snap + peek wale rahein.
test("spacing: strip pattern, glyph nesting aur card snap", async () => {
  const { readFile } = await import("node:fs/promises");
  const strip = await readFile(new URL("../components/FestivalStrip.tsx", import.meta.url), "utf8");
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.ok(strip.includes('viewBox="0 0 960 46"'), "strip do 480px pattern");
  assert.ok(!strip.includes('className="motif-float">\n          <circle cx="14" cy="16" r="11"') || strip.includes("<g className=\"motif-float\">"), "marigold animation andar wale g par");
  assert.ok(!/transform=\{`translate\(\$\{x\} 4\)`\} className="motif-float"/.test(strip), "transform + animation ek g par nahi");
  assert.ok(css.includes("width: 960px"), "track asal pixel chaudaai");
  assert.ok(css.includes("translateX(-480px)"), "loop thik ek pattern sarakta hai");
  assert.ok(css.includes("scroll-snap-type: x proximity"), "cards snap");
  assert.ok(css.includes(".event-banner + .cat-row"), "banner ke baad tabs ki doori");
});
