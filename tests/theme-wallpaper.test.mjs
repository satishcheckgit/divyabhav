import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HOME_EVENTS, resolveEventTheme } from "../lib/home-events.ts";

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
const home = readFileSync(new URL("../components/Home.tsx", import.meta.url), "utf8");
const banner = readFileSync(new URL("../components/EventBanner.tsx", import.meta.url), "utf8");

test("har tyohar ke paas saaf ek-rang wallpaper token hai", () => {
  for (const e of HOME_EVENTS) {
    assert.ok(e.theme.wallpaper.from && e.theme.wallpaper.to, e.id);
    assert.ok(["snow", "motif", "none"].includes(e.theme.wallpaper.pattern), e.id);
  }
  // Barf sirf Christmas par — baaki sajawat nahi badhti
  const snowy = HOME_EVENTS.filter((e) => e.theme.wallpaper.pattern === "snow");
  assert.deepEqual(snowy.map((e) => e.id), ["christmas"]);
});

test("christmas: gehra hara wallpaper + Santa baayein", () => {
  const xmas = resolveEventTheme("2026-12-25", "christmas");
  assert.equal(xmas.theme.wallpaper.from, "#14532d");
  assert.equal(xmas.theme.wallpaper.to, "#052e16");
  assert.equal(xmas.leftArt.src, "/events/christmas-santa.webp");
});

test("wallpaper parat layout nahi hilati, hero par dabba/shadow nahi", () => {
  assert.match(css, /\.theme-snow \{[^}]*position: absolute;[^}]*pointer-events: none;/);
  assert.match(css, /\.event-hero-left-art \{[^}]*position: absolute;[^}]*pointer-events: none;/);
  assert.doesNotMatch(css, /\.event-hero-left-art \{[^}]*(box-shadow|border:)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\.theme-snow/);
  // Santa file na ho toh chhup jaye
  assert.match(banner, /leftFailed/);
  assert.match(banner, /onError=\{\(\) => setLeftFailed\(true\)\}/);
  // Snow sirf pattern snow par render ho
  assert.match(home, /wallpaper\.pattern === "snow"/);
});

test("विशेष card theme rang mein ghule, gol kinara block par hi", () => {
  assert.match(css, /\.home-themed-block\[data-event-theme\] \.fest-card \{[^}]*color-mix\(in srgb, var\(--page-text\) 11%/);
  assert.match(css, /\.home-themed-block\[data-event-theme\] \{[^}]*border-radius: 0 0 28px 28px;/);
});
