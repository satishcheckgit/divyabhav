// ─────────────────────────────────────────────────────────────
// Kundli form ke pure helpers — tareekh/samay ke aasan dabbe.
// UI (TabSections) yahi use karta hai, test bhi yahi jaanchte hain.
// Server payload wahi purana hai: birthDate YYYY-MM-DD,
// birthTime HH:MM (24h) — yahan sirf user ke bharne ka tareeka aasan hai.
// ─────────────────────────────────────────────────────────────

export type DayPart = "subah" | "dopahar" | "shaam" | "raat";

export const DAY_PARTS: { id: DayPart; label: string }[] = [
  { id: "subah", label: "सुबह" },
  { id: "dopahar", label: "दोपहर" },
  { id: "shaam", label: "शाम" },
  { id: "raat", label: "रात" },
];

export function dayPartLabel(part: DayPart): string {
  return DAY_PARTS.find((p) => p.id === part)?.label ?? "सुबह";
}

/** Sirf ank rakho, zyada se zyada maxLen — paste par bhi saaf. */
export function onlyDigits(value: string, maxLen: number): string {
  return value.replace(/\D/g, "").slice(0, maxLen);
}

export interface BirthDateParts { day: string; month: string; year: string }
export interface BirthTimeParts { hour: string; minute: string; part: DayPart }

export type FormResult<T> = { ok: true; value: T } | { ok: false; error: string };

const pad2 = (n: number) => String(n).padStart(2, "0");

/**
 * Din/mahina/saal ke dabbe → YYYY-MM-DD.
 * Asli tareekh (leap year samet), 1900 se aaj tak — server wahi
 * niyam rakhta hai, yahan galti wahi Hindi mein dikh jaati hai.
 */
export function buildBirthDate(parts: BirthDateParts, todayIso: string): FormResult<string> {
  const { day, month, year } = parts;
  if (!day || !month || !year) {
    return { ok: false, error: "जन्म तिथि पूरी भरें — दिन, महीना और साल।" };
  }
  const d = Number(day), m = Number(month), y = Number(year);
  if (!Number.isInteger(d) || d < 1 || d > 31) {
    return { ok: false, error: "दिन 1 से 31 के बीच भरें।" };
  }
  if (!Number.isInteger(m) || m < 1 || m > 12) {
    return { ok: false, error: "महीना 1 से 12 के बीच भरें।" };
  }
  if (year.length !== 4 || !Number.isInteger(y) || y < 1900) {
    return { ok: false, error: "साल चार अंकों में भरें, जैसे 1995।" };
  }
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    return { ok: false, error: "यह तिथि असली नहीं है — दिन और महीना जाँचें।" };
  }
  const iso = `${y}-${pad2(m)}-${pad2(d)}`;
  if (iso > todayIso) {
    return { ok: false, error: "जन्म तिथि आज से आगे की नहीं हो सकती।" };
  }
  return { ok: true, value: iso };
}

/**
 * Ghanta (1–12) + samay-hissa → 24h ghanta.
 * Kinare wale 12 ka hisaab:
 *   सुबह 12 → 00 (aadhi raat ke baad), दोपहर 12 → 12,
 *   शाम 12 → 12, रात 12 → 00.
 * रात 1–4 → 01–04 (der raat), रात 5–11 → 17–23.
 * दोपहर/शाम 1–11 → 13–23, सुबह 1–11 → 01–11.
 */
export function to24Hour(hour12: number, part: DayPart): number {
  if (part === "subah") return hour12 % 12;
  if (part === "raat") {
    if (hour12 === 12) return 0;
    return hour12 <= 4 ? hour12 : hour12 + 12;
  }
  // dopahar / shaam
  return (hour12 % 12) + 12;
}

/** 24h ghanta → 12h ghanta + samay-hissa (prefill ke liye, ulta hisaab). */
export function from24Hour(hour24: number): { hour12: number; part: DayPart } {
  if (hour24 === 0) return { hour12: 12, part: "raat" };
  if (hour24 <= 4) return { hour12: hour24, part: "raat" };
  if (hour24 <= 11) return { hour12: hour24, part: "subah" };
  if (hour24 === 12) return { hour12: 12, part: "dopahar" };
  if (hour24 <= 16) return { hour12: hour24 - 12, part: "dopahar" };
  if (hour24 <= 19) return { hour12: hour24 - 12, part: "shaam" };
  return { hour12: hour24 - 12, part: "raat" };
}

/** Ghanta/minute/hissa ke dabbe → HH:MM (24h, server wala format). */
export function buildBirthTime(parts: BirthTimeParts): FormResult<string> {
  const { hour, minute, part } = parts;
  if (!hour || !minute) {
    return { ok: false, error: "जन्म समय पूरा भरें — घंटा और मिनट।" };
  }
  const h = Number(hour), min = Number(minute);
  if (!Number.isInteger(h) || h < 1 || h > 12) {
    return { ok: false, error: "घंटा 1 से 12 के बीच भरें।" };
  }
  if (!Number.isInteger(min) || min < 0 || min > 59) {
    return { ok: false, error: "मिनट 0 से 59 के बीच भरें।" };
  }
  return { ok: true, value: `${pad2(to24Hour(h, part))}:${pad2(min)}` };
}

/** Bhara hua samay ek line mein: "सुबह 7:30" — galat/khaali ho toh "". */
export function timeSummary(parts: BirthTimeParts): string {
  const built = buildBirthTime(parts);
  if (!built.ok) return "";
  return `${dayPartLabel(parts.part)} ${Number(parts.hour)}:${pad2(Number(parts.minute))}`;
}

/** Saved YYYY-MM-DD → dabbon ke hisse (galat ho toh null). */
export function splitBirthDate(iso: string): BirthDateParts | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) return null;
  return { day: m[3], month: m[2], year: m[1] };
}

/** Saved HH:MM (24h) → dabbon ke hisse (galat ho toh null). */
export function splitBirthTime(hhmm: string): BirthTimeParts | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm.trim());
  if (!m) return null;
  const { hour12, part } = from24Hour(Number(m[1]));
  return { hour: String(hour12), minute: m[2], part };
}
