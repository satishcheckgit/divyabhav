import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("app ka naam har jagah Divya Bhav / दिव्य भाव hai", () => {
  assert.match(read("lib/data.ts"), /name: "दिव्य भाव"/);
  assert.match(read("lib/data.ts"), /nameEn: "Divya Bhav"/);
  assert.match(read("app/manifest.ts"), /short_name: "दिव्य भाव"/);
  assert.match(read("components/Install.tsx"), /दिव्य भाव ऐप इंस्टॉल करें/);
  for (const f of ["app/page.tsx", "app/privacy/page.tsx", "app/offline/page.tsx", "components/Screens.tsx", "components/AuthCard.tsx", "README.md"]) {
    assert.doesNotMatch(read(f), /Divya Bhakti|दिव्य भक्ति/, f);
  }
});

test("internal storage keys purane hi hain, user data nahi udega", () => {
  assert.match(read("lib/store.ts"), /name: "divya-bhakti-store"/);
  assert.match(read("lib/app-sync-client.ts"), /"divya-bhakti-sync-queue"/);
  assert.match(read("lib/app-sync-client.ts"), /divya-bhakti-imported-/);
});

test("footer/profile mein namuna-demo copy nahi, live copy hai", () => {
  assert.doesNotMatch(read("components/Screens.tsx"), /नमूना संस्करण|बुकिंग इसी फ़ोन में/);
  assert.doesNotMatch(read("app/layout.tsx"), /नमूना सामग्री|बुकिंग डेमो/);
  assert.doesNotMatch(read("lib/data.ts"), /10 मिनट में पंडित जी/);
  assert.match(read("app/layout.tsx"), /रोज़ आपके शहर के अनुसार अपडेट/);
  // Asli fallback par imaandaar नमूना label surakshit hain
  assert.match(read("components/Home.tsx"), /नमूना पंचांग डेटा/);
  assert.match(read("components/TabSections.tsx"), /नमूना कुंडली/);
});
