// North Indian diamond chart layout test — geometry + rashi kram.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  NORTH_HOUSES,
  grahaLines,
  layoutNorthChart,
  rashiNumberForHouse,
  shortGrahaLabel,
} from "../lib/north-chart.ts";
import { sampleKundali } from "../lib/kundli-map.ts";

const RASHI = ["मेष", "वृषभ", "मिथुन", "कर्क", "सिंह", "कन्या", "तुला", "वृश्चिक", "धनु", "मकर", "कुंभ", "मीन"];

// Lagna वृषभ (2): ghar 1 = वृषभ, aage kram se, ghar 12 = मेष.
function resultWithLagna(lagnaIdx) {
  return {
    source: "astroserv",
    lagna: RASHI[lagnaIdx],
    houses: Array.from({ length: 12 }, (_, i) => ({
      houseNumber: i + 1,
      signName: RASHI[(lagnaIdx + i) % 12],
      grahas: i === 0 ? ["लग्न"] : i === 7 ? ["सूर्य", "बुध"] : [],
    })),
  };
}

test("NORTH_HOUSES: 12 ghar, lagna upar-beech diamond mein", () => {
  assert.equal(NORTH_HOUSES.length, 12);
  assert.deepEqual(NORTH_HOUSES.map((h) => h.houseNumber), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  const lagna = NORTH_HOUSES[0];
  assert.equal(lagna.centroid.x, 200); // beech mein
  assert.ok(lagna.centroid.y < 200); // upar wale hisse mein
  // Kendra ghar chaaron dishaon mein: 1 upar, 4 baayein, 7 neeche, 10 daayein
  assert.ok(NORTH_HOUSES[3].centroid.x < 200 && NORTH_HOUSES[3].centroid.y === 200);
  assert.ok(NORTH_HOUSES[6].centroid.y > 200 && NORTH_HOUSES[6].centroid.x === 200);
  assert.ok(NORTH_HOUSES[9].centroid.x > 200 && NORTH_HOUSES[9].centroid.y === 200);
  // Ghar 2 lagna ke baayein-upar (anticlockwise kram)
  assert.ok(NORTH_HOUSES[1].centroid.x < 200 && NORTH_HOUSES[1].centroid.y < 100);
  assert.ok(NORTH_HOUSES[11].centroid.x > 200 && NORTH_HOUSES[11].centroid.y < 100);
  for (const h of NORTH_HOUSES) {
    assert.ok(h.polygon.length === 3 || h.polygon.length === 4);
    assert.equal(h.points.split(" ").length, h.polygon.length);
  }
});

test("layoutNorthChart: rashi ank lagna se kram se, graha sanket mein", () => {
  const cells = layoutNorthChart(resultWithLagna(1)); // lagna वृषभ = 2
  assert.equal(cells.length, 12);
  assert.deepEqual(cells.map((c) => c.rashiNumber), [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 1]);
  assert.equal(cells[0].isLagna, true);
  assert.deepEqual(cells[0].grahas, ["लग्न"]);
  assert.deepEqual(cells[7].grahas, ["सू", "बु"]);
  // Lagna मीन (12) ho toh ghar 2 = मेष (1)
  const meena = layoutNorthChart(resultWithLagna(11));
  assert.deepEqual(meena.map((c) => c.rashiNumber), [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
});

test("rashiNumberForHouse: signName na pehchane toh lagna kram se", () => {
  assert.equal(rashiNumberForHouse({ houseNumber: 5, signName: "कन्या" }, "वृषभ"), 6);
  assert.equal(rashiNumberForHouse({ houseNumber: 5, signName: "Virgo" }, "वृषभ"), 6);
  assert.equal(rashiNumberForHouse({ houseNumber: 1, signName: "" }, "मीन"), 12);
});

test("shortGrahaLabel + grahaLines: sanket aur bheed mein chhota akshar", () => {
  assert.equal(shortGrahaLabel("सूर्य"), "सू");
  assert.equal(shortGrahaLabel("चंद्र"), "चं");
  assert.equal(shortGrahaLabel("लग्न"), "लग्न");
  assert.equal(shortGrahaLabel("सू"), "सू");
  assert.deepEqual(grahaLines([]).lines, []);
  assert.deepEqual(grahaLines(["सू", "बु"]).lines, ["सू", "बु"]);
  const many = grahaLines(["सू", "बु", "शु", "मं", "गु", "श"]);
  assert.equal(many.lines.length, 3);
  assert.ok(many.fontSize < grahaLines(["सू"]).fontSize);
});

test("layoutNorthChart: namuna chart bhi North style, gadbad data par khaali", () => {
  const sample = sampleKundali(
    { name: "Satya", birthDate: "1995-08-15", birthTime: "07:30", place: "Hisar", lat: 29.15, lon: 75.72, timezone: "Asia/Kolkata" },
    "यह नमूना कुंडली है।"
  );
  const cells = layoutNorthChart(sample);
  assert.equal(cells.length, 12);
  assert.equal(cells[0].signName, sample.lagna);
  assert.ok(cells[0].grahas.includes("लग्न"));
  assert.deepEqual(layoutNorthChart({ houses: [] }), []);
  assert.deepEqual(layoutNorthChart(null), []);
});

test("rashi ank aur graha label kabhi takraate nahi", () => {
  // Tribhuj gharon mein ank bahari kinare par aur label andar ki ore hai;
  // dono ke beech itni doori honi chahiye ki text overlap na ho.
  for (const h of NORTH_HOUSES) {
    const dx = h.numberAnchor.x - h.labelAnchor.x;
    const dy = h.numberAnchor.y - h.labelAnchor.y;
    assert.ok(
      Math.hypot(dx, dy) >= 24,
      `ghar ${h.houseNumber}: ank aur label bahut paas hain`
    );
  }
});
