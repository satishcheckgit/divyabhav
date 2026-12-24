import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  MAX_SAVED_KUNDLIS, birthHash, birthLabel, decideGuestKundli, decideSave,
  findByBirthHash, guestCacheFrom, labelFromName, normalizeGuestKundli,
  normalizePendingKundliSave, normalizeSavedKundlis, parseKundliResponse,
  parseKundlisResponse, pendingFrom, primaryKundli, upsertSavedKundli,
} from "../lib/kundli-save.ts";
import { astroAppRequest } from "../lib/app-auth-core.ts";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

const result = (source = "astroserv") => ({
  source,
  houses: Array.from({ length: 12 }, (_, i) => ({
    houseNumber: i + 1, signName: "सिंह", grahas: i === 0 ? ["लग्न"] : [],
  })),
  lagna: "सिंह", moonSign: "वृषभ", sunSign: "सिंह", nakshatra: "रोहिणी",
  currentDasha: null, mangalDosha: "मंगल दोष नहीं है",
});
const birth = (over = {}) => ({
  name: "सत्य", birthDate: "1995-08-15", birthTime: "07:30",
  birthPlace: "हिसार", lat: 29.1492, lon: 75.7217, ...over,
});
const saved = (id, over = {}) => ({
  id, label: "सत्य", birth: birth(), result: result(),
  isPrimary: false, createdAt: "2026-12-24T00:00:00Z", updatedAt: "2026-12-24T00:00:00Z",
  ...over,
});

test("birthHash: naam se alag, tareekh/samay/sthan se bandha", () => {
  assert.equal(birthHash(birth()), birthHash(birth({ name: "कोई और" })));
  assert.equal(birthHash(birth()), birthHash(birth({ name: undefined, birthPlace: "Hisar" })));
  // shahar ke paas-paas ke bindu ek hi kundli
  assert.equal(birthHash(birth()), birthHash(birth({ lat: 29.151, lon: 75.719 })));
  assert.notEqual(birthHash(birth()), birthHash(birth({ birthTime: "07:31" })));
  assert.notEqual(birthHash(birth()), birthHash(birth({ birthDate: "1995-08-16" })));
  assert.notEqual(birthHash(birth()), birthHash(birth({ lat: 28.61, lon: 77.2 })));
});

test("label default: naam ho toh wahi, warna मेरी कुंडली", () => {
  assert.equal(labelFromName("  माँ  "), "माँ");
  assert.equal(labelFromName(""), "मेरी कुंडली");
  assert.equal(labelFromName(undefined), "मेरी कुंडली");
  assert.equal(birthLabel(birth()), "15-08-1995 · सुबह 7:30");
  assert.equal(birthLabel(birth({ birthTime: "19:15" })), "15-08-1995 · शाम 7:15");
  assert.equal(birthLabel(birth({ birthTime: "00:05" })), "15-08-1995 · रात 12:05");
});

test("guest gate: pehli muft, wahi janm cached, dusra alag gate", () => {
  const guest = guestCacheFrom(birth(), result());
  assert.ok(guest);
  assert.equal(decideGuestKundli({ authStatus: "guest", guest: null, nextBirth: birth() }), "generate");
  assert.equal(decideGuestKundli({ authStatus: "guest", guest, nextBirth: birth({ name: "बदला नाम" }) }), "cached");
  assert.equal(decideGuestKundli({ authStatus: "guest", guest, nextBirth: birth({ birthDate: "1970-03-02" }) }), "gate");
  assert.equal(decideGuestKundli({ authStatus: "unknown", guest, nextBirth: birth({ birthDate: "1970-03-02" }) }), "gate");
  // logged-in par gate kabhi nahi
  assert.equal(decideGuestKundli({ authStatus: "logged-in", guest, nextBirth: birth({ birthDate: "1970-03-02" }) }), "generate");
});

test("namuna kundli: na ginati, na gate, na save", () => {
  assert.equal(guestCacheFrom(birth(), result("sample")), null);
  assert.equal(pendingFrom(birth(), result("sample")), null);
  // namuna ke baad asli kundli pehli hi maani jayegi
  assert.equal(decideGuestKundli({ authStatus: "guest", guest: null, nextBirth: birth() }), "generate");
  assert.ok(pendingFrom(birth(), result()));
});

test("save faisla: wahi janm update, 5 bhare toh full", () => {
  const list = [saved("a")];
  assert.deepEqual(decideSave(list, birth({ name: "और नाम" })), { action: "update", id: "a" });
  assert.deepEqual(decideSave(list, birth({ birthDate: "1970-03-02" })), { action: "create" });
  const full = Array.from({ length: MAX_SAVED_KUNDLIS }, (_, i) =>
    saved(`k${i}`, { birth: birth({ birthDate: `199${i}-01-01` }) }));
  assert.deepEqual(decideSave(full, birth({ birthDate: "2001-01-01" })), { action: "full" });
  // 5 bhare hon par wahi janm phir bhi update ho sakta hai
  assert.equal(decideSave(full, birth({ birthDate: "1990-01-01" })).action, "update");
  assert.equal(findByBirthHash(list, birth())?.id, "a");
});

test("list suraksha: kharab entry chhodo, 5 tak, ek primary", () => {
  assert.deepEqual(normalizeSavedKundlis(undefined), []);
  assert.deepEqual(normalizeSavedKundlis("kharab"), []);
  const many = Array.from({ length: 7 }, (_, i) =>
    saved(`k${i}`, { isPrimary: i < 2, birth: birth({ birthDate: `199${i}-01-01` }) }));
  const clean = normalizeSavedKundlis([null, { id: "x" }, ...many, saved("k0")]);
  assert.equal(clean.length, MAX_SAVED_KUNDLIS);
  assert.equal(clean.filter((k) => k.isPrimary).length, 1);
  assert.equal(primaryKundli(clean)?.id, "k0");
  assert.equal(primaryKundli([saved("a"), saved("b")])?.id, "a");
  assert.equal(primaryKundli([]), null);
});

test("persisted guest/pending: purana/kharab state surakshit", () => {
  assert.equal(normalizeGuestKundli(undefined), null);
  assert.equal(normalizeGuestKundli({ birth: birth(), result: result("sample") }), null);
  const g = normalizeGuestKundli({ label: "सत्य", birth: birth(), result: result() });
  assert.equal(g.hash, birthHash(birth()));
  assert.equal(normalizePendingKundliSave({ birth: birth(), result: result("sample") }), null);
  assert.equal(normalizePendingKundliSave({ birth: birth(), result: result() }).label, "सत्य");
});

test("server jawab ke aakar: list aur ek kundli", () => {
  assert.equal(parseKundlisResponse([saved("a")]).length, 1);
  assert.equal(parseKundlisResponse({ kundlis: [saved("a"), saved("b")] }).length, 2);
  assert.equal(parseKundlisResponse({ items: [saved("a")] }).length, 1);
  assert.deepEqual(parseKundlisResponse({ kuch: "aur" }), []);
  assert.equal(parseKundliResponse(saved("a"))?.id, "a");
  assert.equal(parseKundliResponse({ kundli: saved("b") })?.id, "b");
  assert.equal(parseKundliResponse({ error: "nahi" }), null);
});

test("upsert: dup janm nahi, primary ek hi", () => {
  const list = [saved("a", { isPrimary: true })];
  const next = upsertSavedKundli(list, saved("b", { isPrimary: true, birth: birth({ birthDate: "1970-03-02" }) }));
  assert.equal(next.length, 2);
  assert.equal(next.filter((k) => k.isPrimary).length, 1);
  assert.equal(primaryKundli(next)?.id, "b");
  const same = upsertSavedKundli(next, saved("c", { birth: birth({ birthDate: "1970-03-02" }) }));
  assert.equal(same.length, 2);
  assert.ok(same.some((k) => k.id === "c") && !same.some((k) => k.id === "b"));
});

test("BFF passthrough: backend ka Hindi sandesh + asal status", async () => {
  const mk = (status, body) => async () => ({
    ok: status < 400, status, json: async () => body,
  });
  const full = await astroAppRequest({
    baseUrl: "https://x.test", path: "/v1/app/kundlis", method: "POST",
    token: "t", body: {}, context: "session", passthroughHindiError: true,
    fetchImpl: mk(409, { error: "5 कुंडली पूरी हो गईं" }),
  });
  assert.equal(full.ok, false);
  assert.equal(full.status, 409);
  assert.equal(full.error, "5 कुंडली पूरी हो गईं");
  // angrezi/kachcha sandesh user tak nahi
  const raw = await astroAppRequest({
    baseUrl: "https://x.test", path: "/v1/app/kundlis", method: "POST",
    token: "t", body: {}, context: "session", passthroughHindiError: true,
    fetchImpl: mk(500, { error: "db exploded at line 9" }),
  });
  assert.doesNotMatch(raw.error, /db exploded/);
  // 404 par apna Hindi sandesh, 401 par session wala hi
  const missing = await astroAppRequest({
    baseUrl: "https://x.test", path: "/v1/app/kundlis/x", method: "GET",
    token: "t", context: "session", passthroughHindiError: true,
    notFoundError: "कुंडली नहीं मिली।", fetchImpl: mk(404, {}),
  });
  assert.equal(missing.status, 404);
  assert.equal(missing.error, "कुंडली नहीं मिली।");
  const expired = await astroAppRequest({
    baseUrl: "https://x.test", path: "/v1/app/kundlis", method: "GET",
    token: "t", context: "session", passthroughHindiError: true,
    fetchImpl: mk(401, { error: "कुछ और" }),
  });
  assert.match(expired.error, /लॉगिन की अवधि/);
});

test("bandobast: routes, flow, profile, copy, responsive CSS", () => {
  const list = read("app/api/app-auth/kundlis/route.ts");
  assert.match(list, /kundlisGet/);
  assert.match(list, /kundlisPost/);
  const one = read("app/api/app-auth/kundlis/[id]/route.ts");
  for (const a of ["kundliGet", "kundliDelete", "kundliPatch"]) assert.ok(one.includes(a), a);
  const server = read("lib/app-auth-server.ts");
  assert.match(server, /\/v1\/app\/kundlis/);
  assert.match(server, /passthroughHindiError: true/);
  assert.match(server, /r\.source !== "astroserv"/); // namuna khate mein nahi

  const tab = read("components/TabSections.tsx");
  assert.match(tab, /decideGuestKundli/);
  assert.match(tab, /decision === "cached"/);
  assert.match(tab, /<KundliGateSheet/);
  assert.match(tab, /saveKundliToAccount/);
  assert.match(tab, /setPendingKundliSave\(pending\)/);
  assert.match(tab, /<KundliResultView/);

  const prompt = read("components/LoginPrompt.tsx");
  for (const label of ["इसे सुरक्षित रखें, हर फोन पर पाएँ", "एक कुंडली बन चुकी है",
    "और कुंडली बनाने के लिए लॉगिन करें", "परिवार की 5 कुंडली तक सुरक्षित",
    "हर फोन पर वही कुंडली", "दोबारा बनाना नहीं पड़ेगा", "अभी नहीं"]) {
    assert.ok(prompt.includes(label), label);
  }

  const client = read("lib/kundli-save-client.ts");
  assert.match(client, /कुंडली सुरक्षित हो गई/);
  assert.match(client, /5 कुंडली पूरी हो गईं/);
  assert.match(client, /\/api\/app-auth\/kundlis/);
  const sync = read("lib/app-sync-client.ts");
  assert.match(sync, /autoSavePendingKundli\(\)/);

  const profile = read("components/SavedKundlis.tsx");
  for (const label of ["मेरी कुंडली", "परिवार की कुंडली", "नई कुंडली जोड़ें",
    "मुख्य बनाएँ", "पक्का हटाएँ", "देखें"]) {
    assert.ok(profile.includes(label), label);
  }
  // saved dekhna bina ganana API ke
  assert.doesNotMatch(profile, /\/api\/kundli"/);
  assert.match(profile, /<KundliResultView/);
  assert.match(read("components/Screens.tsx"), /<SavedKundlis \/>/);

  const store = read("lib/store.ts");
  for (const f of ["guestKundli: s.guestKundli", "savedKundlis: s.savedKundlis",
    "pendingKundliSave: s.pendingKundliSave", "normalizeGuestKundli",
    "normalizeSavedKundlis", "normalizePendingKundliSave"]) {
    assert.ok(store.includes(f), f);
  }
  const css = read("app/globals.css");
  assert.match(css, /\.saved-kundli-row \{[^}]*min-width: 0/s);
  assert.match(css, /\.saved-kundli-actions \.btn \{[^}]*min-width: 0/s);
  assert.match(css, /@media \(max-width: 360px\) \{[^}]*\.saved-kundli-row/s);
});
