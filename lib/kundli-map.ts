// ─────────────────────────────────────────────────────────────
// Kundli: input validation + AstroServ response → UI mapping.
// Pure functions (server/client/test teeno jagah chalti hain, koi secret nahi).
// AstroServ contract: POST /v1/kundali/birth-chart (scope: kundali, 5 credits)
//   body: { name, birthDate, birthTime, place, lat, lon,
//           timezoneOffsetMinutes, locale: "hi", detail: "basic" }
//   jawab: { summary, planets[], charts.d1Lagna.houses[],
//            vimshottariMahadasha[], ... }
// ─────────────────────────────────────────────────────────────

/** Form se aaya hua, validate kiya hua input (BFF route yahi leta hai). */
export interface KundliInput {
  name: string;
  birthDate: string; // YYYY-MM-DD
  birthTime: string; // HH:MM (24h)
  place: string;
  lat: number;
  lon: number;
  timezone: string; // IANA, jaise Asia/Kolkata
}

export type KundliValidation =
  | { ok: true; input: KundliInput }
  | { ok: false; error: string }; // Hindi message, user ko seedha dikhao

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const TZ_RE = /^[A-Za-z_]+\/[A-Za-z_]+(?:\/[A-Za-z_]+)?$/;

function isRealDate(iso: string): boolean {
  const [y, m, d] = iso.split("-").map(Number);
  if (y < 1900 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function isFiniteInRange(v: unknown, min: number, max: number): v is number {
  return typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
}

/**
 * BFF route ka sakht validation — galat input backend tak jaata hi nahi,
 * isliye credits bhi barbaad nahi hote. `todayIso` test ke liye injectable hai.
 */
export function validateKundliInput(raw: unknown, todayIso: string): KundliValidation {
  if (!raw || typeof raw !== "object") return { ok: false, error: "कुंडली की जानकारी सही नहीं मिली, फिर से भरें।" };
  const r = raw as Record<string, unknown>;

  const name = typeof r.name === "string" ? r.name.trim().slice(0, 120) : "";
  const birthDate = typeof r.birthDate === "string" ? r.birthDate.trim() : "";
  const birthTime = typeof r.birthTime === "string" ? r.birthTime.trim() : "";
  const place = typeof r.place === "string" ? r.place.trim().slice(0, 120) : "";
  const timezone = typeof r.timezone === "string" ? r.timezone.trim() : "";

  if (!DATE_RE.test(birthDate) || !isRealDate(birthDate)) {
    return { ok: false, error: "जन्म तिथि सही भरें।" };
  }
  if (birthDate > todayIso) {
    return { ok: false, error: "जन्म तिथि आज से आगे की नहीं हो सकती।" };
  }
  if (!TIME_RE.test(birthTime)) {
    return { ok: false, error: "जन्म समय सही भरें (जैसे सुबह 07:30)।" };
  }
  if (!isFiniteInRange(r.lat, -66, 66) || !isFiniteInRange(r.lon, -180, 180)) {
    return { ok: false, error: "जन्म स्थान सूची से चुनें, ताकि सही गणना हो सके।" };
  }
  if (!TZ_RE.test(timezone)) {
    return { ok: false, error: "जन्म स्थान सूची से चुनें, ताकि सही गणना हो सके।" };
  }
  return {
    ok: true,
    input: {
      name: name || "जातक",
      birthDate,
      birthTime,
      place: place || "भारत",
      lat: r.lat,
      lon: r.lon,
      timezone,
    },
  };
}

/**
 * IANA timezone + birth date → UTC offset minutes (AstroServ yahi leta hai).
 * Asia/Kolkata = 330. DST wale timezone mein birth date ka offset milta hai.
 */
export function timezoneOffsetMinutes(timezone: string, birthDate: string, birthTime: string): number {
  const asUtc = new Date(`${birthDate}T${birthTime}:00Z`);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
  }).formatToParts(asUtc);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const localAsUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour") % 24, get("minute"), get("second"));
  return Math.round((localAsUtc - asUtc.getTime()) / 60000);
}

/* ── AstroServ response (sirf wahi fields jo UI use karta hai) ── */

export interface AstroKundaliResponse {
  summary?: {
    lagnaSignName?: string;
    moonSignName?: string;
    sunSignName?: string;
    janmaNakshatra?: string;
    janmaNakshatraPada?: number;
    mangalDosha?: { present?: boolean; note?: string };
  };
  charts?: {
    d1Lagna?: {
      houses?: Array<{
        houseNumber?: number;
        signName?: string;
        placements?: Array<{ id?: string; shortLabel?: string; degreeInt?: number }>;
      }>;
    };
  };
  vimshottariMahadasha?: Array<{
    lordName?: string;
    startDate?: string;
    endDate?: string;
  }>;
}

/** UI ko milne wala saaf result — asli ho ya namuna, shape ek hi hai. */
export interface KundliResult {
  source: "astroserv" | "sample";
  /** 12 ghar, houseNumber 1..12 ke kram mein; grahas Hindi short label. */
  houses: Array<{ houseNumber: number; signName: string; grahas: string[] }>;
  lagna: string;
  moonSign: string;
  sunSign: string;
  nakshatra: string;
  currentDasha: { lord: string; startDate: string; endDate: string } | null;
  mangalDosha: string;
  /** Namuna ho toh user ko dikhne wali imaandaar soochna. */
  notice?: string;
}

const RASHI_HI = [
  "मेष", "वृषभ", "मिथुन", "कर्क", "सिंह", "कन्या",
  "तुला", "वृश्चिक", "धनु", "मकर", "कुंभ", "मीन",
] as const;

function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

/** AstroServ jawab → UI result. Shape gadbad ho toh null (caller namuna dega). */
export function mapKundali(raw: AstroKundaliResponse, todayIso: string): KundliResult | null {
  const housesRaw = raw?.charts?.d1Lagna?.houses;
  if (!Array.isArray(housesRaw) || housesRaw.length !== 12) return null;

  const houses = housesRaw
    .map((h) => ({
      houseNumber: Number(h.houseNumber),
      signName: str(h.signName),
      grahas: (h.placements ?? [])
        .map((p) => str(p.shortLabel))
        .filter(Boolean),
    }))
    .sort((a, b) => a.houseNumber - b.houseNumber);
  if (houses.some((h, i) => h.houseNumber !== i + 1)) return null;

  const s = raw.summary ?? {};
  const dasha = (raw.vimshottariMahadasha ?? []).find(
    (d) => str(d.startDate) <= todayIso && todayIso < str(d.endDate)
  );

  return {
    source: "astroserv",
    houses,
    lagna: str(s.lagnaSignName) || houses[0].signName,
    moonSign: str(s.moonSignName),
    sunSign: str(s.sunSignName),
    nakshatra: [str(s.janmaNakshatra), s.janmaNakshatraPada ? `पाद ${s.janmaNakshatraPada}` : ""]
      .filter(Boolean)
      .join(" · "),
    currentDasha: dasha
      ? { lord: str(dasha.lordName), startDate: str(dasha.startDate), endDate: str(dasha.endDate) }
      : null,
    mangalDosha: s.mangalDosha?.present ? str(s.mangalDosha.note) || "मंगल दोष है" : "मंगल दोष नहीं है",
  };
}

/**
 * Backend na mile toh purana seed-namuna — hamesha "नमूना" label ke saath,
 * kabhi asli kehkar nahi dikhana. Deterministic hai: ek hi input, ek hi chart.
 */
export function sampleKundali(input: KundliInput, notice: string): KundliResult {
  const seed = [...(input.name + input.birthDate + input.birthTime)].reduce(
    (a, c) => a + c.charCodeAt(0), 0
  );
  const grahas = ["सूर्य", "चंद्र", "मंगल", "बुध", "गुरु", "शुक्र", "शनि", "राहु", "केतु"];
  const lagnaIdx = seed % 12;
  const houses = Array.from({ length: 12 }, (_, i) => ({
    houseNumber: i + 1,
    signName: RASHI_HI[(lagnaIdx + i) % 12],
    grahas: [
      ...(i === 0 ? ["लग्न"] : []),
      ...grahas.filter((_, g) => (seed + g * 5) % 12 === i),
    ],
  }));
  return {
    source: "sample",
    houses,
    lagna: RASHI_HI[lagnaIdx],
    moonSign: "",
    sunSign: "",
    nakshatra: "",
    currentDasha: null,
    mangalDosha: "",
    notice,
  };
}
