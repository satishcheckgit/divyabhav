import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("bottom nav purana design, click glitch nahi", () => {
  const chrome = read("components/Chrome.tsx");
  // Aggressive prefetch/optimistic active se design badla aur click atka —
  // saada Link hi rahe, har tap seedha navigate kare.
  assert.doesNotMatch(chrome, /prefetch=\{true\}|router\.prefetch|setPending/);
  assert.match(chrome, /<Link key=\{t\.href\} href=\{t\.href\} prefetch=\{false\} className=/);
  assert.doesNotMatch(read("app/globals.css"), /\.tab:active \{ transform: scale/);
});

test("loading skeletons har main tab par", () => {
  for (const tab of ["panchang", "profile", "kundli", "puja"]) {
    assert.ok(existsSync(new URL(`../app/${tab}/loading.tsx`, import.meta.url)), tab);
  }
  assert.match(read("app/globals.css"), /prefers-reduced-motion: reduce\) \{ \.skel/);
});

test("stale router cache nahi + home parallel data", () => {
  assert.doesNotMatch(read("next.config.mjs"), /staleTimes/);
  assert.match(read("components/Chrome.tsx"), /prefetch=\{false\}/);
  const home = read("app/page.tsx");
  assert.match(home, /Promise\.all\(\[\s*getTodayPanchang\(city\),\s*getTodayRashifal\(\),\s*themePreview/);
});

test("city search cache 1 din, kundli no-store surakshit", () => {
  const astro = read("lib/astroserv.ts");
  assert.match(astro, /24 \* 60 \* 60/);
  assert.match(astro, /birth-chart[\s\S]*cache: "no-store"/);
});

test("home pehla tap: bhaari overlay lazy, nav untouched", () => {
  const layout = read("app/layout.tsx");
  assert.match(layout, /LazyOverlays/);
  assert.doesNotMatch(layout, /from "@\/components\/(Player|Booking|CityPicker|LoginPrompt|PushPrompt)"/);
  const lazy = read("components/LazyOverlays.tsx");
  for (const name of ["Player", "Booking", "CityPicker", "LoginPrompt", "PushPrompt"]) {
    assert.match(lazy, new RegExp(`dynamic\\(\\(\\) => import\\("\\./${name}"\\), \\{ ssr: false \\}\\)`));
  }
  assert.match(lazy, /requestIdleCallback/);
  assert.match(lazy, /neededNow/);
  const home = read("components/Home.tsx");
  assert.match(home, /dynamic\(\s*\(\) => import\("\.\/TabSections"\)/);
  assert.doesNotMatch(home, /import \{ KundliForm, PanchangDetails \}/);
  assert.match(read("app/globals.css"), /content-visibility: auto/);
  assert.match(read("components/EventBanner.tsx"), /fetchPriority="high"/);
});
