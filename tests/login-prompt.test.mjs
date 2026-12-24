import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  decideLoginPrompt, dismissLoginPrompt, markWelcomeSeen,
  normalizeLoginPromptState, LOGIN_PROMPT_SNOOZE_MS,
  DEFAULT_LOGIN_PROMPT_STATE,
} from "../lib/login-prompt.ts";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const base = {
  authStatus: "guest", hasClientId: true,
  state: { ...DEFAULT_LOGIN_PROMPT_STATE }, now: 1_000_000,
};

test("prompt niyam: welcome pehle, phir booking, phir streak>=3", () => {
  assert.equal(decideLoginPrompt(base), "welcome");
  const seen = markWelcomeSeen(base.state);
  assert.equal(decideLoginPrompt({ ...base, state: seen }), null);
  assert.equal(decideLoginPrompt({ ...base, state: seen, bookings: 1, streak: 5 }), "booking");
  assert.equal(decideLoginPrompt({ ...base, state: seen, streak: 3 }), "streak");
  assert.equal(decideLoginPrompt({ ...base, state: seen, streak: 2 }), null);
});

test("prompt kabhi nahi: logged-in, unknown, client-id nahi, snooze", () => {
  assert.equal(decideLoginPrompt({ ...base, authStatus: "logged-in" }), null);
  assert.equal(decideLoginPrompt({ ...base, authStatus: "unknown" }), null);
  assert.equal(decideLoginPrompt({ ...base, hasClientId: false }), null);
  const dismissed = dismissLoginPrompt(base.state, "welcome", base.now);
  assert.equal(dismissed.welcomeSeen, true);
  assert.equal(dismissed.dismissedUntil, base.now + LOGIN_PROMPT_SNOOZE_MS);
  assert.equal(decideLoginPrompt({ ...base, state: dismissed, bookings: 2 }), null);
  assert.equal(
    decideLoginPrompt({ ...base, state: dismissed, bookings: 2, now: dismissed.dismissedUntil }),
    "booking",
  );
});

test("kundli prompt: sirf asli kundli par, snooze mein nahi", () => {
  const seen = markWelcomeSeen(base.state);
  assert.equal(decideLoginPrompt({ ...base, state: seen, trigger: "kundli", hasRealKundli: true }), "kundli");
  assert.equal(decideLoginPrompt({ ...base, state: seen, trigger: "kundli", hasRealKundli: false }), null);
  const dismissed = dismissLoginPrompt(seen, "kundli", base.now);
  assert.equal(decideLoginPrompt({ ...base, state: dismissed, trigger: "kundli", hasRealKundli: true }), null);
});

test("purana/kharab persisted state surakshit", () => {
  assert.deepEqual(normalizeLoginPromptState(undefined), DEFAULT_LOGIN_PROMPT_STATE);
  assert.deepEqual(normalizeLoginPromptState({ welcomeSeen: "haan", dismissedUntil: -5, lastTrigger: "nakli" }),
    { welcomeSeen: false, dismissedUntil: 0, lastTrigger: null });
});

test("login flow bandobast: sheet, kundli card, funnel, responsive CSS", () => {
  const prompt = read("components/LoginPrompt.tsx");
  for (const label of ["दिव्य भाव में स्वागत है", "अपनी भक्ति यात्रा सुरक्षित रखें",
    "अभी नहीं, पहले दर्शन करें", "इसे सुरक्षित रखें, हर फोन पर पाएँ", "इसे सुरक्षित रखें",
    'role="dialog"', "aria-modal", "Escape", "login_prompt_shown", "login_prompt_dismissed"]) {
    assert.ok(prompt.includes(label), label);
  }
  const btn = read("components/GoogleLoginButton.tsx");
  assert.match(btn, /login_success/);
  assert.doesNotMatch(btn, /console\./);
  const analytics = read("lib/login-analytics.ts");
  assert.match(analytics, /dataLayer/);
  assert.doesNotMatch(analytics, /detail\.(email|name)/);
  const store = read("lib/store.ts");
  assert.match(store, /loginPrompt: s\.loginPrompt/);
  assert.match(store, /normalizeLoginPromptState/);
  const layout = read("components/LazyOverlays.tsx");
  assert.match(layout, /<LoginPrompt \/>/);
  const tab = read("components/TabSections.tsx");
  assert.match(tab, /<KundliLoginPrompt \/>/);
  const auth = read("components/AuthCard.tsx");
  for (const label of ["मेरी कुंडली", "भक्ति स्ट्रीक", "मेरी पूजा बुकिंग", "सब सुरक्षित है"]) {
    assert.ok(auth.includes(label), label);
  }
  const css = read("app/globals.css");
  assert.match(css, /\.login-sheet \{[^}]*text-align: center/s);
  assert.match(css, /\.login-benefits li \{[^}]*min-width: 0/s);
  assert.match(css, /prefers-reduced-motion: reduce\) \{\s*\.login-sheet/);
});
