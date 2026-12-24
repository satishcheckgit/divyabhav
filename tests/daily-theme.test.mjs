// API-driven daily vrat/tyohar theme: mapping, fallback kram, hero.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  dailyThemeFromApi,
  dailyThemeQueries,
  deityForName,
  heroAltFor,
  heroImageFor,
  hindiDateLabel,
  resolveDailyTheme,
} from "../lib/daily-theme.ts";

// AstroServ contract jaisa mock response (vrat-calendar + festivals)
const mockVrat = (events) => ({ year: 2026, month: 12, locale: "hi", detail: "full", events });
const mockFestivals = (festivals) => ({ year: 2026, month: 12, locale: "hi", total: festivals.length, festivals });

test("Ekadashi API response -> Vishnu theme hero (Vaikunth style)", () => {
  const vrat = mockVrat([
    { id: "2026-12-20-ekadashi", date: "2026-12-20", type: "ekadashi", title: "मोक्षदा एकादशी", maas: "मार्गशीर्ष", paksha: "shukla", muhuratHint: "प्रातः स्नान व विष्णु पूजन" },
  ]);
  const theme = dailyThemeFromApi({ vratEvents: vrat.events, festivals: [] }, "2026-12-20");
  assert.equal(theme.deity, "vishnu");
  assert.equal(theme.title, "मोक्षदा एकादशी");
  assert.equal(theme.dateLabel, "20 दिसंबर 2026");
  assert.equal(theme.image, "/events/vishnu.webp");
  assert.equal(heroImageFor(theme), "/events/vishnu.webp");
  assert.equal(heroAltFor(theme), "भगवान विष्णु");
  assert.match(theme.greetingLine, /विष्णु पूजन/);
  assert.equal(theme.source, "api");
  assert.ok(theme.cards.length >= 3);
});

test("mapping: Pradosh->Shiv, Chaturthi->Ganesh, Purnima->Chandra, Sankranti->Surya", () => {
  assert.equal(deityForName("शनि प्रदोष व्रत", "pradosh"), "shiv");
  assert.equal(deityForName("मासिक शिवरात्रि", "shivaratri"), "shiv");
  assert.equal(deityForName("संकष्टी चतुर्थी", "chaturthi"), "ganesh");
  assert.equal(deityForName("विनायक चतुर्थी", "chaturthi"), "ganesh");
  assert.equal(deityForName("मार्गशीर्ष पूर्णिमा", "purnima"), "chandra");
  assert.equal(deityForName("मकर संक्रांति", "sankranti"), "surya");
  assert.equal(deityForName("मासिक दुर्गाष्टमी", "ashtami"), "durga");
  assert.equal(deityForName("स्कंद षष्ठी", "sashti"), "kartikeya");
  assert.equal(deityForName("करवा चौथ", "chaturthi"), "chandra"); // chaturthi hote hue bhi chandra
  assert.equal(deityForName("श्री कृष्ण जन्माष्टमी"), "krishna");
  assert.equal(deityForName("दीपावली / महालक्ष्मी पूजन"), "lakshmi");
  assert.equal(deityForName("श्री राम नवमी"), "ram");
  assert.equal(deityForName("हनुमान जयंती"), "hanuman");
  assert.equal(deityForName("शारदीय नवरात्रि / घटस्थापना"), "durga");
  assert.equal(deityForName("गीता जयंती / मोक्षदा एकादशी"), "vishnu");
  assert.equal(deityForName("कोई अज्ञात व्रत"), "generic-vrat");
});

test("festival vrat se upar; ek din kai vrat hon toh Ekadashi pehle", () => {
  const fest = mockFestivals([
    { id: "diwali", date: "2026-11-08", title: "दीपावली / महालक्ष्मी पूजन", maas: "कार्तिक", tithi: "अमावस्या", category: "diwali_week", description: "प्रदोष काल में श्री महालक्ष्मी पूजन" },
  ]);
  const vrat = mockVrat([
    { id: "x", date: "2026-11-08", type: "amavasya", title: "कार्तिक अमावस्या", maas: "कार्तिक", paksha: "krishna", muhuratHint: "" },
  ]);
  const t1 = dailyThemeFromApi({ vratEvents: vrat.events, festivals: fest.festivals }, "2026-11-08");
  assert.equal(t1.deity, "lakshmi");

  const two = mockVrat([
    { id: "a", date: "2026-12-20", type: "chandra_darshan", title: "चंद्र दर्शन", maas: "मार्गशीर्ष", paksha: "shukla", muhuratHint: "" },
    { id: "b", date: "2026-12-20", type: "ekadashi", title: "मोक्षदा एकादशी", maas: "मार्गशीर्ष", paksha: "shukla", muhuratHint: "" },
  ]);
  assert.equal(dailyThemeFromApi({ vratEvents: two.events }, "2026-12-20").deity, "vishnu");
});

test("aaj kuch na ho / kharab data / maas_start -> null (static par girega)", () => {
  assert.equal(dailyThemeFromApi({ vratEvents: [], festivals: [] }, "2026-12-18"), null);
  assert.equal(dailyThemeFromApi({}, "2026-12-18"), null);
  assert.equal(dailyThemeFromApi({ vratEvents: null, festivals: null }, "2026-12-18"), null);
  const maas = mockVrat([{ id: "m", date: "2026-12-18", type: "maas_start", title: "मार्गशीर्ष मास प्रारंभ", maas: "मार्गशीर्ष", paksha: "shukla", muhuratHint: "" }]);
  assert.equal(dailyThemeFromApi({ vratEvents: maas.events }, "2026-12-18"), null);
  const otherDay = mockVrat([{ id: "e", date: "2026-12-20", type: "ekadashi", title: "मोक्षदा एकादशी", maas: "मार्गशीर्ष", paksha: "shukla", muhuratHint: "" }]);
  assert.equal(dailyThemeFromApi({ vratEvents: otherDay.events }, "2026-12-18"), null);
});

test("fallback kram: preview > API > static > aam din", () => {
  const apiTheme = dailyThemeFromApi(
    { vratEvents: [{ id: "e", date: "2026-10-15", type: "ekadashi", title: "पापांकुशा एकादशी", maas: "आश्विन", paksha: "shukla", muhuratHint: "" }] },
    "2026-10-15",
  );
  // 2026-10-15 static Navratri window mein hai, par API jeet-ta hai
  assert.equal(resolveDailyTheme({ todayIso: "2026-10-15", apiTheme }).deity, "vishnu");
  // Preview API se bhi upar
  assert.equal(resolveDailyTheme({ todayIso: "2026-10-15", previewId: "diwali", apiTheme }).id, "diwali");
  // API na ho toh static
  const staticTheme = resolveDailyTheme({ todayIso: "2026-10-15", apiTheme: null });
  assert.equal(staticTheme.id, "navratri");
  assert.equal(staticTheme.source, "static");
  assert.equal(heroImageFor(staticTheme), "/events/durga.webp");
  // Kuch na ho toh aam din (null = peela header)
  assert.equal(resolveDailyTheme({ todayIso: "2026-12-18", apiTheme: null }), null);
  // Galat preview = aam header (purana vyavhaar)
  assert.equal(resolveDailyTheme({ todayIso: "2026-12-18", previewId: "galat", apiTheme }), null);
});

test("query/cache key: saal-mahina-locale-detail, festivals region north", () => {
  const q = dailyThemeQueries("2026-12-20");
  assert.deepEqual(q.vrat, { year: "2026", month: "12", locale: "hi", detail: "full" });
  assert.deepEqual(q.festivals, { year: "2026", month: "12", locale: "hi", detail: "full", region: "north" });
  assert.equal(hindiDateLabel("2027-01-05"), "5 जनवरी 2027");
});

test("hero: tasveer na ho toh motif fallback code mein hai, tooti img nahi", () => {
  const banner = readFileSync(new URL("../components/EventBanner.tsx", import.meta.url), "utf8");
  assert.match(banner, /onError/);
  assert.match(banner, /event-hero-motif/);
  assert.match(banner, /event-hero-date/);
  // Blend v2 (transparent tasveer): aakriti poori opaque/saaf,
  // mask sirf sabse neeche kinare + baayein khaali hisse mein halka;
  // contain se poori aakriti, kataav nahi
  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.match(css, /mask-composite: intersect/);
  assert.match(css, /linear-gradient\(180deg, #000 0%, #000 88%, transparent 100%\)/);
  assert.match(css, /linear-gradient\(90deg, transparent 0%, #000 16%, #000 100%\)/);
  assert.match(css, /\.event-hero-img \{[^}]*object-fit: contain;[^}]*object-position: 94% 100%;/);
  assert.doesNotMatch(css, /\.event-hero-img \{[^}]*transform: scale/);
  assert.match(css, /\.event-hero-text \{[^}]*max-width: 54%/);
  // Dead-space tight: hero container 176px, par crop wali tasveer
  // ka box purana 228px hi (52px upar shift) — aakriti chhoti nahi,
  // sirf khaali band kata. Media 75% right inset 8px, text 54%
  // upar chipka; 360px par container 156px, img box 208px.
  assert.match(css, /\.event-hero \{[^}]*min-height: 176px;[^}]*overflow: visible;/);
  assert.match(css, /\.event-hero-text \{[^}]*justify-content: flex-start;[^}]*padding: 10px 0 8px 18px;/);
  assert.doesNotMatch(css, /\.event-hero \+ \.cat-row/);
  // Tareekh ke aage peela dash nishaan nahi
  assert.doesNotMatch(css, /\.event-hero-date::before/);
  assert.match(css, /\.event-hero-media \{[^}]*right: 8px;[^}]*width: 75%;[^}]*overflow: visible;/);
  assert.match(css, /\.event-hero-img \{[^}]*top: -52px; width: 100%; height: 228px;/);
  assert.match(css, /\.event-hero, \.event-hero-text \{ min-height: 156px; \}/);
  assert.match(css, /\.event-hero-img \{ height: 208px; \}/);
  // Tabs/patti/section hero ke paas — dead band nahi
  assert.match(css, /\.event-banner \{[^}]*margin-top: 4px;/);
  assert.match(css, /\.event-banner \+ \.cat-row \{ margin-top: 6px; \}/);
  assert.match(css, /\.fest-strip \{[^}]*margin-top: 6px;/);
  // Animation patti UI mein band hai (Satya 2026-12-24, future ke
  // liye code surakshit) — flag false, component/CSS maujood, aur
  // patti ki jagah dead band nahi: themed install card upar chipka
  const home = readFileSync(new URL("../components/Home.tsx", import.meta.url), "utf8");
  assert.match(home, /const SHOW_FESTIVAL_STRIP = false;/);
  assert.match(home, /\{SHOW_FESTIVAL_STRIP && eventTheme && <FestivalStrip/);
  const strip = readFileSync(new URL("../components/FestivalStrip.tsx", import.meta.url), "utf8");
  assert.match(strip, /export default function FestivalStrip/);
  assert.match(css, /\.home-themed-block\[data-event-theme\] \.install-bar \{[^}]*margin-top: 8px;/);
  assert.match(css, /\.fest-section \.section \{ padding: 12px 16px 0; \}/);
  assert.match(css, /\.fest-cards \{[^}]*margin-top: -2px;[^}]*padding: 10px 16px 10px;/);
  // Koi glow/shadow parat nahi: halo, kirnein, bindu, drop-shadow
  // sab hate — woh chaukor shadow dabba banate the. Sirf transparent
  // aakriti + text seedha theme satah par.
  assert.doesNotMatch(css, /\.event-hero-media::before/);
  assert.doesNotMatch(css, /\.event-hero-media::after/);
  assert.doesNotMatch(css, /\.event-hero-img \{[^}]*drop-shadow/);
  assert.doesNotMatch(css, /\.event-hero-media:has\(\.event-hero-motif\) \{[^}]*radial-gradient/);
  // Ek lagatar gradient: themed block mein header pardarshi (seam nahi),
  // animation patti bina band/border ke theme par ghuli
  assert.match(css, /\.home-themed-block\[data-event-theme\] \.header \{[^}]*background: transparent;/);
  assert.match(css, /\.fest-strip \{[^}]*background: transparent;[^}]*border: none;/);
  // Hero background bilkul transparent, koi scrim parat nahi —
  // theme rang ki dohari parat se gehra dabba dikhta tha
  assert.match(css, /\.event-hero \{[^}]*background: transparent;/);
  assert.doesNotMatch(css, /\.event-hero::after/);
  // Hero par koi border/shadow nahi (dark mode mein bhi nahi)
  assert.match(css, /\.event-hero \{[^}]*border: none;[^}]*box-shadow: none;/);
  assert.doesNotMatch(css, /\[data-theme="dark"\] \.event-hero \{[^}]*box-shadow/);
  // Install card theme block mein pardarshi theme satah, scoped
  // selector se; aam din cream background barkarar
  assert.match(css, /\.home-themed-block\[data-event-theme\] \.install-bar \{[^}]*background: color-mix\(in srgb, var\(--page-text\) 10%, transparent\);[^}]*color: var\(--page-text\);/);
  assert.match(css, /\.home-themed-block\[data-event-theme\] \.install-bar \.btn \{[^}]*background: var\(--page-text\);[^}]*color: var\(--page-from\);/);
  assert.match(css, /\.home-themed-block\[data-event-theme\] \.install-sub \{ opacity: 1; \}/);
  assert.match(css, /^\.install-bar \{[^}]*background: linear-gradient\(135deg, #fff8e1, #ffecb3\);/m);
  assert.match(css, /@media \(max-width: 360px\)/);
  const astro = readFileSync(new URL("../lib/astroserv.ts", import.meta.url), "utf8");
  assert.match(astro, /\/v1\/vrat-calendar/);
  assert.match(astro, /\/v1\/festivals/);
  assert.match(astro, /6 \* 60 \* 60/); // 6 ghante cache
});
