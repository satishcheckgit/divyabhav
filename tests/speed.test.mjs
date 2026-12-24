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
  assert.match(read("components/EventBanner.tsx"), /priority/); // next/image priority = fetchPriority high + preload
});

test("optimization: 6 ghante cache, profile faltu call nahi, tasveer halki", () => {
  const astro = read("lib/astroserv.ts");
  // Panchang/rashifal tareekh-fixed hai, URL mein tareekh — 6 ghante cache.
  assert.match(astro, /const REVALIDATE_SEC = 6 \* 60 \* 60/);
  // Theme + calendar ek hi mahine ka data share karein, dohari call nahi.
  assert.match(astro, /const getVratFestivalsRaw = cache\(/);
  assert.match(astro, /getDailyApiTheme[\s\S]*getVratFestivalsRaw\(todayIso\.slice\(0, 7\)\)/);
  assert.match(astro, /getVratTyoharMonth[\s\S]*getVratFestivalsRaw\(month\)/);
  // Kundli personal — no-store waisa hi.
  assert.match(astro, /birth-chart[\s\S]*cache: "no-store"/);
  // Profile: agla mahina sirf zaroorat par.
  const profile = read("app/profile/page.tsx");
  assert.match(profile, /if \(nextVrats\.length < 4\)/);
  assert.doesNotMatch(profile, /Promise\.all\(\[[^\]]*shiftMonth/);
  // Hero tasveer phone-size copy, sirf hero priority; profile lazy.
  const banner = read("components/EventBanner.tsx");
  assert.match(banner, /from "next\/image"/);
  assert.match(banner, /sizes="\(max-width: 480px\) 75vw, 360px"/);
  assert.match(banner, /priority/);
  assert.match(read("components/Screens.tsx"), /profile-head-deity" width=\{80\} height=\{100\} sizes="80px" loading="lazy"/);
  const config = read("next.config.mjs");
  assert.match(config, /minimumCacheTTL: 86400/);
  assert.match(config, /\/events\/:path\*/);
  assert.doesNotMatch(config, /staleTimes/);
});

test("service worker: sahi jawab hi cache, API kabhi nahi", () => {
  const sw = read("public/sw.js");
  assert.match(sw, /divya-bhav-v10/);
  assert.match(sw, /if \(!response \|\| !response\.ok\) return/);
  assert.match(sw, /url\.pathname\.startsWith\("\/api\/"\)\) return/);
  assert.match(sw, /request\.mode === "navigate"/);
  assert.match(sw, /RUNTIME_MAX/);
  // Font: swap + subset pehle se sahi.
  const layout = read("app/layout.tsx");
  assert.match(layout, /display: "swap"/);
  assert.match(layout, /subsets: \["devanagari", "latin"\]/);
});
