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
  const s = read("components/Screens.tsx");
  for (const label of ["मेरी कुंडली", "आज का मेरा राशिफल", "मेरी भक्ति यात्रा", "आने वाला व्रत-त्योहार", "मेरी पूजा बुकिंग", "सेटिंग्स", "डार्क थीम", "मेरा शहर"]) {
    assert.ok(s.includes(label), label);
  }
  assert.match(s, /data-profile-theme/);
  const page = read("app/profile/page.tsx");
  assert.match(page, /getTodayRashifal/);
  assert.match(page, /getVratTyoharMonth/);
  assert.match(page, /resolveDailyTheme/);
});
