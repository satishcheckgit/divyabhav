import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("font: poora app Noto Sans Devanagari, Poppins kahin nahi", () => {
  const layout = read("app/layout.tsx");
  assert.match(layout, /import \{ Noto_Sans_Devanagari \} from "next\/font\/google";/);
  assert.match(layout, /subsets: \["devanagari", "latin"\]/);
  assert.match(layout, /weight: \["400", "500", "600", "700"\]/);
  assert.match(layout, /variable: "--font-noto-sans-devanagari"/);
  assert.match(layout, /display: "swap"/);
  assert.match(layout, /className=\{notoSansDevanagari\.variable\}/);
  const css = read("app/globals.css");
  assert.match(
    css,
    /font-family: var\(--font-noto-sans-devanagari\), "Noto Sans Devanagari", system-ui, sans-serif;/,
  );
  // kundli chart SVG alag font nahi leta — body font hi inherit hota hai
  assert.doesNotMatch(read("components/NorthKundliChart.tsx"), /fontFamily/);
  for (const dir of ["app", "components", "lib"]) {
    for (const f of readdirSync(new URL(`../${dir}`, import.meta.url), { recursive: true })) {
      if (/\.(tsx?|css)$/.test(String(f))) {
        assert.doesNotMatch(read(`${dir}/${f}`), /[Pp]oppins/, `${dir}/${f} mein Poppins bacha hai`);
      }
    }
  }
});

test("font: purana cached font na atke — service worker version bump", () => {
  assert.match(read("public/sw.js"), /const VERSION = "divya-bhav-v11";/); // native UX polish SW/CSS ke saath bump
});
