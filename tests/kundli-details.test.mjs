import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { deriveKundliDetails, parsePada } from "../lib/kundli-details.ts";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("Satya wala udaharan: मृगशिरा पाद 1, चंद्र वृषभ", () => {
  assert.deepEqual(deriveKundliDetails("मृगशिरा · पाद 1", "वृषभ"), {
    namakshar: "वे", paya: "लोहा", gana: "देव", nadi: "मध्य", varna: "वैश्य",
  });
});

test("jaane-pehchane namakshar har disha se", () => {
  assert.equal(deriveKundliDetails("अश्विनी · पाद 1", "मेष").namakshar, "चु");
  assert.equal(deriveKundliDetails("भरणी · पाद 3", "मेष").namakshar, "ले");
  assert.equal(deriveKundliDetails("रोहिणी · पाद 2", "वृषभ").namakshar, "वा");
  assert.equal(deriveKundliDetails("पुनर्वसु · पाद 3", "मिथुन").namakshar, "हा");
  assert.equal(deriveKundliDetails("मघा · पाद 1", "सिंह").namakshar, "मा");
  assert.equal(deriveKundliDetails("चित्रा · पाद 3", "तुला").namakshar, "रा");
  assert.equal(deriveKundliDetails("अनुराधा · पाद 1", "वृश्चिक").namakshar, "ना");
  assert.equal(deriveKundliDetails("मूल · पाद 2", "धनु").namakshar, "यो");
  assert.equal(deriveKundliDetails("श्रवण · पाद 2", "मकर").namakshar, "खू");
  assert.equal(deriveKundliDetails("रेवती · पाद 4", "मीन").namakshar, "ची");
  assert.equal(deriveKundliDetails("उत्तराभाद्रपद · पाद 4", "मीन").namakshar, "ञ");
  assert.equal(deriveKundliDetails("पूर्वाषाढ़ा · पाद 1", "धनु").namakshar, "भू");
});

test("gana/nadi/paya samuh sahi", () => {
  // Sona: Revati/Ashwini/Bharani; loha: Krittika/Rohini/Mrigashira
  assert.equal(deriveKundliDetails("रेवती · पाद 1", "मीन").paya, "सोना");
  assert.equal(deriveKundliDetails("कृत्तिका · पाद 1", "मेष").paya, "लोहा");
  // Chandi: Ardra..Anuradha; tamba: Jyeshtha..Uttara Bhadrapada
  assert.equal(deriveKundliDetails("आर्द्रा · पाद 1", "मिथुन").paya, "चाँदी");
  assert.equal(deriveKundliDetails("अनुराधा · पाद 4", "वृश्चिक").paya, "चाँदी");
  assert.equal(deriveKundliDetails("ज्येष्ठा · पाद 1", "वृश्चिक").paya, "ताँबा");
  assert.equal(deriveKundliDetails("उत्तराभाद्रपद · पाद 1", "मीन").paya, "ताँबा");
  // Gana teeno
  assert.equal(deriveKundliDetails("पुष्य · पाद 1", "कर्क").gana, "देव");
  assert.equal(deriveKundliDetails("रोहिणी · पाद 1", "वृषभ").gana, "मनुष्य");
  assert.equal(deriveKundliDetails("मघा · पाद 1", "सिंह").gana, "राक्षस");
  // Nadi teeno
  assert.equal(deriveKundliDetails("अश्विनी · पाद 1", "मेष").nadi, "आदि");
  assert.equal(deriveKundliDetails("भरणी · पाद 1", "मेष").nadi, "मध्य");
  assert.equal(deriveKundliDetails("कृत्तिका · पाद 2", "वृषभ").nadi, "अंत्य");
});

test("varna chandra rashi ke tatva se, chaaro", () => {
  assert.equal(deriveKundliDetails("अश्विनी · पाद 1", "मेष").varna, "क्षत्रिय");
  assert.equal(deriveKundliDetails("रोहिणी · पाद 1", "वृषभ").varna, "वैश्य");
  assert.equal(deriveKundliDetails("आर्द्रा · पाद 1", "मिथुन").varna, "शूद्र");
  assert.equal(deriveKundliDetails("पुष्य · पाद 1", "कर्क").varna, "ब्राह्मण");
  // Chandra rashi na mile toh pada se rashi: Krittika pada2 = Vrishabha
  assert.equal(deriveKundliDetails("कृत्तिका · पाद 2", "").varna, "वैश्य");
  // Mrigashira pada3 = Mithuna
  assert.equal(deriveKundliDetails("मृगशिरा · पाद 3", "").varna, "शूद्र");
});

test("English naam aur roop-bhed bhi chalte hain", () => {
  assert.equal(deriveKundliDetails("Mrigashira · Pada 1", "Taurus").namakshar, "वे");
  assert.equal(deriveKundliDetails("Purva Phalguni Pada-2", "Leo").namakshar, "टा");
  assert.equal(deriveKundliDetails("Dhanishtha · Pada 3", "Aquarius").namakshar, "गू");
  assert.equal(deriveKundliDetails("Moola · Pada 4", "Sagittarius").namakshar, "भी");
  assert.equal(deriveKundliDetails("पूर्वा फाल्गुनी · चरण २", "सिंह").namakshar, "टा");
  assert.equal(deriveKundliDetails("धनिष्ष्ठा · पाद 1", "मकर").namakshar, "गा");
});

test("pada parse aur unknown par imaandaar null", () => {
  assert.equal(parsePada("मृगशिरा · पाद 1"), 1);
  assert.equal(parsePada("Rohini Pada-4"), 4);
  assert.equal(parsePada("रोहिणी चरण ३"), 3);
  assert.equal(parsePada("रोहिणी"), null);
  assert.equal(deriveKundliDetails("", "मेष"), null);
  assert.equal(deriveKundliDetails("अज्ञात · पाद 1", "मेष"), null);
  assert.equal(deriveKundliDetails("Abhijit · Pada 1", "मकर"), null);
  // Pada na ho toh namakshar null, baaki vivaran milta hai
  const noPada = deriveKundliDetails("रोहिणी", "वृषभ");
  assert.equal(noPada.namakshar, null);
  assert.equal(noPada.gana, "मनुष्य");
  assert.equal(noPada.varna, "वैश्य");
});

test("result view mein do linein nakshatra ke baad, dasha se pehle", () => {
  const view = read("components/KundliResultView.tsx");
  const nak = view.indexOf("जन्म नक्षत्र");
  const rows = view.indexOf("{detailRows}", nak);
  const dasha = view.indexOf("वर्तमान महादशा");
  assert.ok(nak > -1 && rows > nak && dasha > rows);
  assert.match(view, /नामाक्षर \/ पाया/);
  assert.match(view, /गण · नाड़ी · वर्ण/);
  assert.match(view, /deriveKundliDetails\(result\.nakshatra, result\.moonSign\)/);
});
