import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("profile: kundli + rashi persisted store mein additive", () => {
  const store = read("lib/store.ts");
  assert.match(store, /profileKundli: ProfileKundli \| null/);
  assert.match(store, /myRashiSlug: string \| null/);
  assert.match(store, /profileKundli: s\.profileKundli/);
  assert.match(store, /bookings: s\.bookings/); // existing preserved
});

test("profile: kundli bante hi profile mein save hoti hai", () => {
  const tab = read("components/TabSections.tsx");
  assert.match(tab, /setProfileKundli\(\{/);
  assert.match(tab, /setMyRashiSlug\(rashi\.slug\)/);
});

test("profile: header, kundli, rashifal, yatra, vrat, booking, settings", () => {
  const s = read("components/Screens.tsx") + read("components/SavedKundlis.tsx");
  for (const label of ["मेरी कुंडली", "आज का मेरा राशिफल", "मेरी भक्ति यात्रा", "आने वाला व्रत-त्योहार", "मेरी पूजा बुकिंग", "सेटिंग्स", "डार्क थीम", "मेरा शहर"]) {
    assert.ok(s.includes(label), label);
  }
  assert.match(s, /data-profile-theme/);
  const page = read("app/profile/page.tsx");
  assert.match(page, /getTodayRashifal/);
  assert.match(page, /getVratTyoharMonth/);
  assert.match(page, /resolveDailyTheme/);
});

test("profile responsive: btn-purple width:100% flex row mein overflow na kare", () => {
  const css = read("app/globals.css");
  // Jad: .btn-purple { width:100% } — profile flex rows mein natural chaudi
  assert.match(css, /\.profile-name-form \.btn, \.profile-info-card \.btn \{ width: auto; flex: none;/);
  assert.match(css, /\.profile-info-text \{ flex: 1 1 auto; min-width: 0;/);
  assert.match(css, /\.profile-head-text \{ flex: 1 1 auto; min-width: 0;/);
  // Grid bachche kabhi card se bahar na niklein
  assert.match(css, /repeat\(4, minmax\(0, 1fr\)\)/);
  assert.match(css, /repeat\(2, minmax\(0, 1fr\)\)/);
  // Chhoti screen: kundli CTA + install button neeche poori chaudi
  assert.match(css, /@media \(max-width: 380px\) \{[^}]*\.profile-cta-card \{ flex-wrap: wrap; \}/s);
  assert.match(css, /\.profile-install \.install-bar:has\(\.btn\)/);
  const s = read("components/Screens.tsx") + read("components/SavedKundlis.tsx");
  assert.match(s, /profile-info-card profile-cta-card/);
  assert.match(s, /className="profile-install"/);
});
