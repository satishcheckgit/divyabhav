// ─────────────────────────────────────────────────────────────
// Kundli save/login flow ke shudh niyam (pure helpers, testable).
//
// Niyam (sample ke hisaab se):
//  - Guest ki pehli asli kundli muft; wahi janm dobara maange toh
//    phone par rakhi hui (cached) kundli turant, bina API call.
//  - Guest dusri alag kundli banane jaye toh login gate — pehli
//    kundli/form jaise ka taisa rehta hai.
//  - Namuna (sample) kundli kabhi ginati mein nahi aati, na gate
//    lagati hai, na khate mein save hoti hai.
//  - Login par adhiktam 5 kundli (parivar ki), ek mukhya (primary).
// Naam hash mein nahi hai — naam badal kar wahi janm dobara
// banane se dusri kundli nahi banti.
// ─────────────────────────────────────────────────────────────
import type { KundliResult } from "./kundli-map";

export const MAX_SAVED_KUNDLIS = 5;

/** AstroServ contract: POST /v1/app/kundlis ka birth hissa. */
export interface KundliBirth {
  name?: string;
  birthDate: string; // YYYY-MM-DD
  birthTime: string; // HH:MM (24h)
  birthPlace: string;
  lat: number;
  lon: number;
}

/** AstroServ contract: saved kundli (result poora PWA wala). */
export interface SavedKundli {
  id: string;
  label: string;
  birth: KundliBirth;
  result: KundliResult;
  isPrimary: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Guest ki muft kundli phone par — dobara wahi janm turant dikhe. */
export interface GuestKundliCache {
  hash: string;
  label: string;
  birth: KundliBirth;
  result: KundliResult;
}

/** Login hote hi khate mein chadhne wali kundli (POST body jaisi). */
export interface PendingKundliSave {
  label: string;
  birth: KundliBirth;
  result: KundliResult;
  isPrimary?: boolean;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

function cleanStr(v: unknown, max: number): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export function isKundliResult(v: unknown): v is KundliResult {
  if (!isRecord(v)) return false;
  if (v.source !== "astroserv" && v.source !== "sample") return false;
  if (!Array.isArray(v.houses) || v.houses.length !== 12) return false;
  return v.houses.every(
    (h) =>
      isRecord(h) &&
      typeof h.houseNumber === "number" &&
      typeof h.signName === "string" &&
      Array.isArray(h.grahas) &&
      h.grahas.every((g) => typeof g === "string")
  );
}

export function normalizeBirth(v: unknown): KundliBirth | null {
  if (!isRecord(v)) return null;
  const birthDate = cleanStr(v.birthDate, 10);
  const birthTime = cleanStr(v.birthTime, 5);
  const birthPlace = cleanStr(v.birthPlace, 120);
  const { lat, lon } = v;
  if (!DATE_RE.test(birthDate) || !TIME_RE.test(birthTime)) return null;
  if (
    typeof lat !== "number" || !Number.isFinite(lat) || lat < -66 || lat > 66 ||
    typeof lon !== "number" || !Number.isFinite(lon) || lon < -180 || lon > 180
  ) return null;
  const name = cleanStr(v.name, 80);
  return {
    ...(name ? { name } : {}),
    birthDate,
    birthTime,
    birthPlace: birthPlace || "भारत",
    lat,
    lon,
  };
}

/**
 * Janm ki pehchan — naam se alag. Tareekh + samay + sthan
 * (nirdeshank 2 dashamlav tak, ~1 km; shahar ke alag-alag
 * bindu ek hi kundli maanein). Nirdeshank na hon toh sthan-naam.
 */
export function birthHash(birth: {
  birthDate: string;
  birthTime: string;
  birthPlace?: string;
  lat?: number;
  lon?: number;
}): string {
  const place =
    typeof birth.lat === "number" && Number.isFinite(birth.lat) &&
    typeof birth.lon === "number" && Number.isFinite(birth.lon)
      ? `${birth.lat.toFixed(2)},${birth.lon.toFixed(2)}`
      : (birth.birthPlace ?? "")
          .toLowerCase()
          .replace(/[^\p{L}\p{N}]+/gu, " ")
          .trim()
          .replace(/\s+/g, " ");
  return `${birth.birthDate.trim()}|${birth.birthTime.trim()}|${place}`;
}

/** Label ka default: naam ho toh wahi, warna "मेरी कुंडली". */
export function labelFromName(name?: string | null): string {
  const clean = (name ?? "").trim().slice(0, 40);
  return clean || "मेरी कुंडली";
}

export type GuestKundliDecision = "generate" | "cached" | "gate";

/**
 * Submit par faisla. Logged-in par hamesha generate (save alag se).
 * Guest/unknown: pehli baar generate, wahi janm cached, dusra
 * alag janm gate. Namuna kundli guest cache mein aati hi nahi,
 * isliye woh kabhi gate nahi lagati.
 */
export function decideGuestKundli(input: {
  authStatus: "unknown" | "guest" | "logged-in";
  guest: GuestKundliCache | null;
  nextBirth: KundliBirth;
}): GuestKundliDecision {
  if (input.authStatus === "logged-in") return "generate";
  if (!input.guest) return "generate";
  return birthHash(input.nextBirth) === input.guest.hash ? "cached" : "gate";
}

/** Asli kundli hi guest cache/pending mein jaye; namuna kabhi nahi. */
export function guestCacheFrom(
  birth: KundliBirth,
  result: KundliResult
): GuestKundliCache | null {
  if (result.source !== "astroserv") return null;
  return {
    hash: birthHash(birth),
    label: labelFromName(birth.name),
    birth,
    result,
  };
}

export function pendingFrom(
  birth: KundliBirth,
  result: KundliResult,
  isPrimary?: boolean
): PendingKundliSave | null {
  if (result.source !== "astroserv") return null;
  return {
    label: labelFromName(birth.name),
    birth,
    result,
    ...(isPrimary !== undefined ? { isPrimary } : {}),
  };
}

export function normalizeSavedKundli(v: unknown): SavedKundli | null {
  if (!isRecord(v)) return null;
  const id = cleanStr(v.id, 80);
  const birth = normalizeBirth(v.birth);
  if (!id || !birth || !isKundliResult(v.result)) return null;
  return {
    id,
    label: cleanStr(v.label, 60) || labelFromName(birth.name),
    birth,
    result: v.result,
    isPrimary: v.isPrimary === true,
    createdAt: cleanStr(v.createdAt, 40),
    updatedAt: cleanStr(v.updatedAt, 40),
  };
}

/** Persisted/server list surakshit karo: kharab entry chhodo, 5 tak, ek primary. */
export function normalizeSavedKundlis(v: unknown): SavedKundli[] {
  if (!Array.isArray(v)) return [];
  const out: SavedKundli[] = [];
  const seen = new Set<string>();
  for (const item of v) {
    const k = normalizeSavedKundli(item);
    if (!k || seen.has(k.id)) continue;
    seen.add(k.id);
    out.push(k);
    if (out.length >= MAX_SAVED_KUNDLIS) break;
  }
  let primarySeen = false;
  for (const k of out) {
    if (k.isPrimary && primarySeen) k.isPrimary = false;
    if (k.isPrimary) primarySeen = true;
  }
  return out;
}

export function normalizeGuestKundli(v: unknown): GuestKundliCache | null {
  if (!isRecord(v)) return null;
  const birth = normalizeBirth(v.birth);
  if (!birth || !isKundliResult(v.result) || v.result.source !== "astroserv") return null;
  return {
    hash: birthHash(birth),
    label: cleanStr(v.label, 60) || labelFromName(birth.name),
    birth,
    result: v.result,
  };
}

export function normalizePendingKundliSave(v: unknown): PendingKundliSave | null {
  if (!isRecord(v)) return null;
  const birth = normalizeBirth(v.birth);
  if (!birth || !isKundliResult(v.result) || v.result.source !== "astroserv") return null;
  return {
    label: cleanStr(v.label, 60) || labelFromName(birth.name),
    birth,
    result: v.result,
    ...(typeof v.isPrimary === "boolean" ? { isPrimary: v.isPrimary } : {}),
  };
}

/** Server jawab ke aakar: [..] | {kundlis:[..]} | {items:[..]}. */
export function parseKundlisResponse(data: unknown): SavedKundli[] {
  if (Array.isArray(data)) return normalizeSavedKundlis(data);
  if (isRecord(data)) {
    if (Array.isArray(data.kundlis)) return normalizeSavedKundlis(data.kundlis);
    if (Array.isArray(data.items)) return normalizeSavedKundlis(data.items);
  }
  return [];
}

/** Ek kundli ka jawab: seedha object ya {kundli:{..}}. */
export function parseKundliResponse(data: unknown): SavedKundli | null {
  if (isRecord(data) && isRecord(data.kundli)) return normalizeSavedKundli(data.kundli);
  return normalizeSavedKundli(data);
}

export function primaryKundli(list: SavedKundli[]): SavedKundli | null {
  return list.find((k) => k.isPrimary) ?? list[0] ?? null;
}

export function findByBirthHash(
  list: SavedKundli[],
  birth: KundliBirth
): SavedKundli | null {
  const hash = birthHash(birth);
  return list.find((k) => birthHash(k.birth) === hash) ?? null;
}

export type SaveDecision =
  | { action: "create" }
  | { action: "update"; id: string }
  | { action: "full" };

/** Logged-in save: wahi janm pehle se ho toh update (dup nahi), 5 bhare hon toh full. */
export function decideSave(
  list: SavedKundli[],
  birth: KundliBirth
): SaveDecision {
  const existing = findByBirthHash(list, birth);
  if (existing) return { action: "update", id: existing.id };
  if (list.length >= MAX_SAVED_KUNDLIS) return { action: "full" };
  return { action: "create" };
}

/** Cache list mein ek kundli jodo/badlo — primary ek hi rahe, 5 se zyada nahi. */
export function upsertSavedKundli(
  list: SavedKundli[],
  item: SavedKundli
): SavedKundli[] {
  const hash = birthHash(item.birth);
  const rest = list.filter((k) => k.id !== item.id && birthHash(k.birth) !== hash);
  const next = [item, ...rest].slice(0, MAX_SAVED_KUNDLIS);
  if (item.isPrimary) {
    for (const k of next) if (k.id !== item.id) k.isPrimary = false;
  }
  return next;
}

/** "15-08-1995 · सुबह 7:30" — profile list ke liye. */
export function birthLabel(birth: KundliBirth): string {
  const [y, m, d] = birth.birthDate.split("-");
  const [hh, mm] = birth.birthTime.split(":").map(Number);
  const part =
    hh < 4 ? "रात" : hh < 12 ? "सुबह" : hh < 16 ? "दोपहर" : hh < 20 ? "शाम" : "रात";
  const hour12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${d}-${m}-${y} · ${part} ${hour12}:${String(mm).padStart(2, "0")}`;
}
