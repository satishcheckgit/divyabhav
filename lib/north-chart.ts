// ─────────────────────────────────────────────────────────────
// North Indian (diamond) kundli chart ka pure layout helper.
// Koi React/DOM nahi — sirf geometry + label mapping, taaki test ho sake.
//
// Layout (400x400 viewBox): bahari chaukor, dono diagonal, aur
// kinaron ke beech-binduon ko jodta andar ka diamond. Isse 12 ghar
// bante hain. Lagna (ghar 1) upar-beech wale diamond mein rehta hai,
// phir ghar ghadi ki ulta disha (anticlockwise) mein badhte hain —
// yahi North Indian parampara hai.
// ─────────────────────────────────────────────────────────────
import type { KundliResult } from "./kundli-map";

export interface Point {
  x: number;
  y: number;
}

export interface NorthHouseLayout {
  houseNumber: number;
  /** SVG polygon points, "x,y x,y ..." */
  points: string;
  polygon: Point[];
  /** Ghar ka jyamitiya kendra */
  centroid: Point;
  /** Graha labels ka sthan — tribhuj gharon mein kendra se andar ki ore,
   *  taaki bahari kinare wala rashi ank graha se na takraye */
  labelAnchor: Point;
  /** Rashi ank (1-12) ka sthan — ghar ke bahari kinare ke paas */
  numberAnchor: Point;
}

const P = (x: number, y: number): Point => ({ x, y });

// Chaukor ke kone, kinare-beech, kendra aur chaauthai bindu.
const TL = P(0, 0), TR = P(400, 0), BR = P(400, 400), BL = P(0, 400);
const T = P(200, 0), R = P(400, 200), B = P(200, 400), L = P(0, 200);
const C = P(200, 200);
const NW = P(100, 100), NE = P(300, 100), SE = P(300, 300), SW = P(100, 300);

function centroidOf(polygon: Point[]): Point {
  const n = polygon.length;
  return {
    x: polygon.reduce((a, p) => a + p.x, 0) / n,
    y: polygon.reduce((a, p) => a + p.y, 0) / n,
  };
}

function layout(
  houseNumber: number,
  polygon: Point[],
  numberAnchor: Point,
  labelShift: Point = P(0, 0)
): NorthHouseLayout {
  const centroid = centroidOf(polygon);
  return {
    houseNumber,
    polygon,
    points: polygon.map((p) => `${p.x},${p.y}`).join(" "),
    centroid,
    labelAnchor: P(centroid.x + labelShift.x, centroid.y + labelShift.y),
    numberAnchor,
  };
}

/** 12 gharon ki sthiti — index 0 = lagna (upar-beech diamond).
 *  Rashi ank har ghar ke bahari kinare ke beech mein; tribhuj gharon
 *  (2,3,5,6,8,9,11,12) mein graha label andar ki ore khiska hua,
 *  warna ank aur graha ek hi jagah pad ke takra jaate the. */
export const NORTH_HOUSES: NorthHouseLayout[] = [
  layout(1, [T, NE, C, NW], P(200, 30)),
  layout(2, [TL, T, NW], P(100, 16), P(0, 10)),
  layout(3, [TL, NW, L], P(16, 100), P(10, 0)),
  layout(4, [L, NW, C, SW], P(30, 200)),
  layout(5, [L, SW, BL], P(16, 300), P(10, 0)),
  layout(6, [BL, SW, B], P(100, 384), P(0, -10)),
  layout(7, [B, SW, C, SE], P(200, 370)),
  layout(8, [B, SE, BR], P(300, 384), P(0, -10)),
  layout(9, [BR, SE, R], P(384, 300), P(-10, 0)),
  layout(10, [R, SE, C, NE], P(370, 200)),
  layout(11, [R, NE, TR], P(384, 100), P(-10, 0)),
  layout(12, [TR, NE, T], P(300, 16), P(0, 10)),
];

export const RASHI_HI = [
  "मेष", "वृषभ", "मिथुन", "कर्क", "सिंह", "कन्या",
  "तुला", "वृश्चिक", "धनु", "मकर", "कुंभ", "मीन",
] as const;

/**
 * Ghar ki rashi ka ank (1 = मेष ... 12 = मीन).
 * signName pehchana jaye toh wahi; warna lagna rashi se kram se nikaalo,
 * taaki backend kabhi angrezi/adhura naam de toh bhi ank sahi rahe.
 */
export function rashiNumberForHouse(
  house: KundliResult["houses"][number],
  lagnaSignName: string
): number {
  const byName = RASHI_HI.indexOf(house.signName as (typeof RASHI_HI)[number]);
  if (byName >= 0) return byName + 1;
  const lagnaIdx = RASHI_HI.indexOf(lagnaSignName as (typeof RASHI_HI)[number]);
  const base = lagnaIdx >= 0 ? lagnaIdx : 0;
  return ((base + house.houseNumber - 1) % 12) + 1;
}

/** Lambe graha naam ke chhote Hindi sanket — chart mein yahi chalte hain. */
const GRAHA_SHORT: Record<string, string> = {
  "सूर्य": "सू", "चंद्र": "चं", "चन्द्र": "चं", "मंगल": "मं", "बुध": "बु",
  "गुरु": "गु", "बृहस्पति": "गु", "शुक्र": "शु", "शनि": "श",
  "राहु": "रा", "केतु": "के", "लग्न": "लग्न",
  "सू": "सू", "चं": "चं", "मं": "मं", "बु": "बु", "गु": "गु",
  "शु": "शु", "श": "श", "रा": "रा", "के": "के",
};

export function shortGrahaLabel(label: string): string {
  const clean = label.trim();
  return GRAHA_SHORT[clean] ?? clean;
}

export interface NorthChartCell extends NorthHouseLayout {
  signName: string;
  rashiNumber: number;
  /** Chhote sanketon mein graha, asal kram barkarar */
  grahas: string[];
  isLagna: boolean;
}

/**
 * KundliResult ke 12 ghar → North chart cells.
 * Ghar houseNumber se apni nishchit jagah par baithta hai; rashi ank
 * lagna se kram se badhta hai. Galat/adhura data ho toh khaali array —
 * caller kuch render nahi karega, jhootha chart nahi banega.
 */
export function layoutNorthChart(result: KundliResult): NorthChartCell[] {
  if (!result || !Array.isArray(result.houses) || result.houses.length !== 12) return [];
  const byNumber = new Map(result.houses.map((h) => [h.houseNumber, h]));
  if (byNumber.size !== 12) return [];

  return NORTH_HOUSES.map((houseLayout) => {
    const house = byNumber.get(houseLayout.houseNumber)!;
    return {
      ...houseLayout,
      signName: house.signName,
      rashiNumber: rashiNumberForHouse(house, result.lagna),
      grahas: house.grahas.map(shortGrahaLabel).filter(Boolean),
      isLagna: houseLayout.houseNumber === 1,
    };
  });
}

/** Graha sanketon ko panktiyon mein baanto — zyada grah, chhota akshar. */
export function grahaLines(grahas: string[]): { lines: string[]; fontSize: number } {
  if (grahas.length === 0) return { lines: [], fontSize: 17 };
  if (grahas.length <= 2) return { lines: grahas, fontSize: 17 };
  if (grahas.length === 3) return { lines: grahas, fontSize: 15 };
  const lines: string[] = [];
  for (let i = 0; i < grahas.length; i += 2) lines.push(grahas.slice(i, i + 2).join(" "));
  return { lines, fontSize: grahas.length <= 6 ? 14.5 : 13 };
}
