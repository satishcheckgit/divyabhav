import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("bottom nav purana design, click glitch nahi", () => {
  const chrome = read("components/Chrome.tsx");
  // Aggressive prefetch/optimistic active se design badla aur click atka —
  // saada Link hi rahe, har tap seedha navigate kare.
  assert.doesNotMatch(chrome, /prefetch=\{true\}|router\.prefetch|setPending/);
  assert.match(chrome, /<Link key=\{t\.href\} href=\{t\.href\} className=/);
  assert.doesNotMatch(read("app/globals.css"), /\.tab:active \{ transform: scale/);
});

test("loading skeletons har main tab par", () => {
  for (const tab of ["panchang", "profile", "kundli", "puja"]) {
    assert.ok(existsSync(new URL(`../app/${tab}/loading.tsx`, import.meta.url)), tab);
  }
  assert.match(read("app/globals.css"), /prefers-reduced-motion: reduce\) \{ \.skel/);
});

test("router cache staleTimes + home parallel data", () => {
  assert.match(read("next.config.mjs"), /staleTimes: \{ dynamic: 60, static: 180 \}/);
  const home = read("app/page.tsx");
  assert.match(home, /Promise\.all\(\[\s*getTodayPanchang\(city\),\s*getTodayRashifal\(\),\s*themePreview/);
});

test("city search cache 1 din, kundli no-store surakshit", () => {
  const astro = read("lib/astroserv.ts");
  assert.match(astro, /24 \* 60 \* 60/);
  assert.match(astro, /birth-chart[\s\S]*cache: "no-store"/);
});
