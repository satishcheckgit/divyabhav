import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("profile header: clutter saaf, pill halka, text kabhi overlap na kare", () => {
  const s = read("components/Screens.tsx");
  assert.match(s, /profile-head-mantra/);
  assert.match(s, /profile-head-city/);
  assert.match(s, /profile-today-pill/);
  const css = read("app/globals.css");
  assert.match(css, /\.profile-head \{ display: flex; gap: 14px; align-items: flex-start;/);
  assert.match(css, /\.profile-head-text \{ flex: 1 1 auto; min-width: 0;/);
  assert.match(css, /\.profile-head-text p\.profile-today-pill \{[^}]*background: #fff8e1;[^}]*color: #7c2d12;[^}]*font-size: 13px;/s);
  assert.match(css, /^\.install-bar \{[^}]*padding: 14px;[^}]*gap: 10px;/m);
  assert.match(css, /\.install-bar \.btn \{[^}]*min-height: 46px; padding: 0 18px;[^}]*white-space: nowrap;/);
  assert.match(css, /\.profile-head-deity \{[^}]*width: clamp\(56px, 19vw, 80px\)/s);
  assert.match(css, /@media \(max-width: 360px\) \{[\s\S]*?\.profile-avatar \{ width: 48px;/);
});

test("mera khata: privacy line hatayi, settings link waisa hi", () => {
  const card = read("components/AuthCard.tsx");
  assert.doesNotMatch(card, /auth-privacy-line|आपका डेटा कैसे सुरक्षित/);
  const s = read("components/Screens.tsx");
  assert.match(s, /href="\/privacy" className="list-row">🔒 गोपनीयता नीति/);
});

test("aane wale vrat: 3-4 swipeable snap cards, badge + calendar tap", () => {
  const page = read("app/profile/page.tsx");
  assert.match(page, /(?:const|let) nextVrats =/);
  assert.match(page, /\.slice\(0, 4\)/);
  assert.match(page, /nextVrats=\{nextVrats\}/);
  const s = read("components/Screens.tsx");
  assert.match(s, /profile-vrat-swipe/);
  assert.match(s, /upcomingVrats\.map/);
  assert.match(s, /vratBadgeFor\(item\)/);
  assert.match(s, /href="\/vrat-tyohar" role="listitem"/);
  const css = read("app/globals.css");
  assert.match(css, /\.profile-vrat-swipe \{[^}]*overflow-x: auto;[^}]*scroll-snap-type: x mandatory;/s);
  assert.match(css, /\.profile-vrat-card \{[^}]*flex: 0 0 min\(86%, 340px\);[^}]*scroll-snap-align: start;/s);
});
