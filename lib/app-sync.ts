// ─────────────────────────────────────────────────────────────
// Login/sync ke shudh (pure) helpers — koi secret, koi browser/
// server bandhan nahi, isliye client, BFF aur node test teeno
// istemal kar sakte hain.
//
// AstroServ app-user contract (plan section 5):
//   POST /v1/app/auth/google {idToken} -> {token,user,profile,isNewUser}
//   GET  /v1/app/auth/me · POST /v1/app/auth/logout · DELETE /v1/app/auth/me
//   GET/PATCH /v1/app/profile · PUT /v1/app/profile/kundli
//   GET  /v1/app/activity · POST /v1/app/activity/bell|jaap {count}
//   POST /v1/app/profile/import
// Server jawab ke field naam camelCase aane ki ummeed hai, par
// parse karte samay snake_case bhi chal jata hai — Phase 1 ke
// chhote naam-badal par PWA toote nahi.
// ─────────────────────────────────────────────────────────────
import type { City } from "./city";

export type AuthUser = { id: string; email: string; name: string };

export type KundliLike = {
  name: string;
  birthDate: string;
  birthTime: string;
  place: string;
  lagna: string;
  moonSign: string;
  nakshatra: string;
  source: "astroserv" | "sample";
  lat?: number;
  lon?: number;
  timezone?: string;
};

/** Store ka woh hissa jo server se sync hota hai. */
export type LocalSnapshot = {
  userName: string;
  city: City;
  myRashiSlug: string | null;
  dark: boolean;
  profileKundli: KundliLike | null;
  bellCount: number;
  jaap: number;
  jaapRounds: number;
  activityDates: string[];
  bookings: unknown[];
};

export type ServerProfile = {
  displayName: string | null;
  city: City | null;
  rashiSlug: string | null;
  darkMode: boolean | null;
  language: string | null;
  kundli: KundliLike | null;
  updatedAt: string | null;
};

export type ServerActivity = {
  bellCount: number;
  /** Kul jaap (poori mala × 108 + chalti mala) — ek hi sankhya mein. */
  totalJaap: number;
  activityDates: string[];
};

export type ProfilePatch = {
  displayName?: string;
  city?: { name: string; lat: number; lon: number; tz: string };
  rashiSlug?: string;
  darkMode?: boolean;
};

export type KundliPayload = {
  birthDate: string;
  birthTime: string;
  birthPlace: string;
  lat?: number;
  lon?: number;
  summary: {
    name: string;
    lagna: string;
    moonSign: string;
    nakshatra: string;
    source: "astroserv" | "sample";
  };
};

const MAX_COUNT = 10_000_000;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SLUG_RE = /^[a-z][a-z-]{1,29}$/;
const TZ_RE = /^[A-Za-z_]+\/[A-Za-z_]+(?:\/[A-Za-z_]+)?$/;

function rec(v: unknown): Record<string, unknown> | null {
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

function str(v: unknown, max = 200): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim().slice(0, max);
  return s ? s : null;
}

function num(v: unknown): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
}

function count(v: unknown): number {
  const n = num(v);
  if (n === null) return 0;
  return Math.min(MAX_COUNT, Math.max(0, Math.floor(n)));
}

function bool(v: unknown): boolean | null {
  if (typeof v === "boolean") return v;
  if (v === 1 || v === "1" || v === "true") return true;
  if (v === 0 || v === "0" || v === "false") return false;
  return null;
}

/** Pehla maujood field (camelCase ya snake_case) uthao. */
function pick(r: Record<string, unknown>, ...keys: string[]): unknown {
  for (const k of keys) if (r[k] !== undefined && r[k] !== null) return r[k];
  return undefined;
}

export function cleanActivityDates(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  const set = new Set<string>();
  for (const d of v) {
    if (typeof d === "string" && DATE_RE.test(d)) set.add(d);
    if (set.size >= 3660) break;
  }
  return [...set].sort();
}

export function totalJaapOf(jaap: number, jaapRounds: number): number {
  return count(jaapRounds) * 108 + Math.min(107, count(jaap));
}

export function jaapParts(totalJaap: number): { jaap: number; jaapRounds: number } {
  const t = count(totalJaap);
  return { jaap: t % 108, jaapRounds: Math.floor(t / 108) };
}

export function normalizeUser(raw: unknown): AuthUser | null {
  const r = rec(raw);
  if (!r) return null;
  const email = str(pick(r, "email"), 254);
  const id = str(pick(r, "id", "userId", "user_id"), 128);
  if (!email && !id) return null;
  return {
    id: id ?? email ?? "",
    email: email ?? "",
    name: str(pick(r, "name", "displayName", "display_name"), 80) ?? "",
  };
}

/**
 * Server city -> app City. Server sirf {name,lat,lon,tz} bhej sakta
 * hai (plan ka PATCH shape); jaane-pehchane sheher se mil jaye toh
 * poori jaankari (id, state, nameEn) wahi se le lete hain, warna
 * surakshit default ke saath city ban jata hai — panchang lat/lon
 * se chalta hai, isliye naam/id ki kami se kuch tootta nahi.
 */
export function cityFromServer(raw: unknown, knownCities: City[] = []): City | null {
  const r = rec(raw);
  if (!r) return null;
  const lat = num(pick(r, "lat", "latitude"));
  const lon = num(pick(r, "lon", "lng", "longitude"));
  const name = str(pick(r, "nameHi", "name_hi", "name"), 80);
  const nameEn = str(pick(r, "nameEn", "name_en"), 80);
  const id = str(pick(r, "id", "cityId", "city_id"), 80);
  const known =
    knownCities.find((c) => id && c.id === id) ??
    knownCities.find((c) => name && (c.nameHi === name || c.nameEn === name)) ??
    knownCities.find((c) => nameEn && c.nameEn === nameEn) ??
    (lat !== null && lon !== null
      ? knownCities.find((c) => Math.abs(c.lat - lat) < 0.01 && Math.abs(c.lon - lon) < 0.01)
      : undefined);
  if (known && lat !== null && lon !== null &&
      Math.abs(known.lat - lat) < 0.5 && Math.abs(known.lon - lon) < 0.5) {
    return known;
  }
  if (lat === null || lon === null || lat < -66 || lat > 66 || lon < -180 || lon > 180) {
    return known ?? null;
  }
  if (!name && !nameEn) return known ?? null;
  const tz = str(pick(r, "tz", "timezone", "timeZone"), 64);
  return {
    id: id ?? known?.id ?? `geo-${lat.toFixed(3)}-${lon.toFixed(3)}`,
    nameHi: name ?? nameEn ?? "",
    nameEn: nameEn ?? name ?? "",
    state: str(pick(r, "state"), 80) ?? known?.state ?? "",
    country: (str(pick(r, "country"), 4) ?? "IN").toUpperCase(),
    lat,
    lon,
    timezone: tz && TZ_RE.test(tz) ? tz : "Asia/Kolkata",
  };
}

function kundliFromServer(profile: Record<string, unknown>): KundliLike | null {
  const summaryRaw = rec(pick(profile, "kundliSummary", "kundli_summary", "summary", "kundli"));
  const nested = summaryRaw && rec(summaryRaw.summary) ? rec(summaryRaw.summary) : null;
  const summary = nested ?? summaryRaw;
  const birthDate = str(pick(profile, "birthDate", "birth_date") ??
    (summaryRaw ? pick(summaryRaw, "birthDate", "birth_date") : undefined), 10);
  if (!birthDate || !DATE_RE.test(birthDate)) return null;
  const s = summary ?? {};
  const src = str(pick(s, "source"), 20);
  return {
    name: str(pick(s, "name"), 80) ?? "",
    birthDate,
    birthTime: str(pick(profile, "birthTime", "birth_time") ??
      (summaryRaw ? pick(summaryRaw, "birthTime", "birth_time") : undefined), 8) ?? "",
    place: str(pick(profile, "birthPlace", "birth_place") ??
      (summaryRaw ? pick(summaryRaw, "birthPlace", "birth_place", "place") : undefined), 120) ?? "",
    lagna: str(pick(s, "lagna"), 60) ?? "",
    moonSign: str(pick(s, "moonSign", "moon_sign", "chandraRashi", "chandra_rashi"), 60) ?? "",
    nakshatra: str(pick(s, "nakshatra"), 60) ?? "",
    source: src === "sample" ? "sample" : "astroserv",
    lat: num(pick(profile, "birthLat", "birth_lat", "lat") ??
      (summaryRaw ? pick(summaryRaw, "lat") : undefined)) ?? undefined,
    lon: num(pick(profile, "birthLon", "birth_lon", "lon") ??
      (summaryRaw ? pick(summaryRaw, "lon") : undefined)) ?? undefined,
  };
}

export function normalizeProfile(raw: unknown, knownCities: City[] = []): ServerProfile | null {
  const r = rec(raw);
  if (!r) return null;
  // Kuch jawab {profile:{...}} mein lapete aa sakte hain.
  const p = rec(r.profile) ?? r;
  const cityRaw = rec(p.city) ?? (
    pick(p, "cityName", "city_name", "cityLat", "city_lat") !== undefined
      ? {
          name: pick(p, "cityName", "city_name"),
          lat: pick(p, "cityLat", "city_lat"),
          lon: pick(p, "cityLon", "city_lon"),
          tz: pick(p, "cityTz", "city_tz", "cityTimezone", "city_timezone"),
        }
      : null
  );
  const rashi = str(pick(p, "rashiSlug", "rashi_slug", "rashi"), 30);
  return {
    displayName: str(pick(p, "displayName", "display_name", "name"), 80),
    city: cityRaw ? cityFromServer(cityRaw, knownCities) : null,
    rashiSlug: rashi && SLUG_RE.test(rashi) ? rashi : null,
    darkMode: bool(pick(p, "darkMode", "dark_mode", "dark")),
    language: str(pick(p, "language", "locale"), 10),
    kundli: kundliFromServer(p),
    updatedAt: str(pick(p, "updatedAt", "updated_at"), 40),
  };
}

export function normalizeActivity(raw: unknown): ServerActivity | null {
  const r = rec(raw);
  if (!r) return null;
  const a = rec(r.activity) ?? r;
  if (
    pick(a, "bellCount", "bell_count", "jaapCount", "jaap_count",
      "jaapRounds", "jaap_rounds", "activityDates", "activity_dates",
      "totalJaap", "jaapTotal", "jaap_total") === undefined
  ) return null;
  const jaapCount = count(pick(a, "jaapCount", "jaap_count"));
  const jaapRounds = count(pick(a, "jaapRounds", "jaap_rounds"));
  const explicitTotal = pick(a, "totalJaap", "jaapTotal", "jaap_total");
  // jaapCount chalti mala (<108) bhi ho sakta hai aur kul bhi —
  // dono padhkar jo bada, wahi kul; ginati kabhi ghatti nahi.
  const totalJaap = explicitTotal !== undefined
    ? count(explicitTotal)
    : Math.max(jaapCount, jaapRounds * 108 + (jaapCount % 108));
  return {
    bellCount: count(pick(a, "bellCount", "bell_count")),
    totalJaap,
    activityDates: cleanActivityDates(pick(a, "activityDates", "activity_dates")),
  };
}

export type MeData = {
  user: AuthUser | null;
  profile: ServerProfile | null;
  activity: ServerActivity | null;
  isNewUser: boolean;
};

/** google/me/import — teeno ke jawab ek hi aakar mein. */
export function normalizeMeData(raw: unknown, knownCities: City[] = []): MeData {
  const r = rec(raw) ?? {};
  return {
    user: normalizeUser(r.user ?? r),
    profile: normalizeProfile(r.profile ?? r, knownCities),
    activity: normalizeActivity(r.activity ?? r),
    isNewUser: bool(pick(r, "isNewUser", "is_new_user")) ?? false,
  };
}

/* ── Local -> server payload ─────────────────────────────── */

export function profilePatchFromLocal(s: LocalSnapshot): ProfilePatch {
  const patch: ProfilePatch = {};
  const name = s.userName.trim().slice(0, 80);
  if (name) patch.displayName = name;
  patch.city = { name: s.city.nameHi, lat: s.city.lat, lon: s.city.lon, tz: s.city.timezone };
  if (s.myRashiSlug && SLUG_RE.test(s.myRashiSlug)) patch.rashiSlug = s.myRashiSlug;
  patch.darkMode = s.dark;
  return patch;
}

/** Sirf badle hue field — dusre phone ka naya badlav purane se na mite. */
export function diffProfilePatch(
  prev: ProfilePatch,
  next: ProfilePatch
): ProfilePatch {
  const out: ProfilePatch = {};
  if (next.displayName !== undefined && next.displayName !== prev.displayName) {
    out.displayName = next.displayName;
  }
  if (next.city && JSON.stringify(next.city) !== JSON.stringify(prev.city)) {
    out.city = next.city;
  }
  if (next.rashiSlug !== undefined && next.rashiSlug !== prev.rashiSlug) {
    out.rashiSlug = next.rashiSlug;
  }
  if (next.darkMode !== undefined && next.darkMode !== prev.darkMode) {
    out.darkMode = next.darkMode;
  }
  return out;
}

export function kundliPayloadFromLocal(
  k: KundliLike,
  fallbackCity?: City
): KundliPayload {
  const lat = typeof k.lat === "number" && Number.isFinite(k.lat) ? k.lat : fallbackCity?.lat;
  const lon = typeof k.lon === "number" && Number.isFinite(k.lon) ? k.lon : fallbackCity?.lon;
  return {
    birthDate: k.birthDate,
    birthTime: k.birthTime,
    birthPlace: k.place,
    ...(lat !== undefined ? { lat } : {}),
    ...(lon !== undefined ? { lon } : {}),
    summary: {
      name: k.name,
      lagna: k.lagna,
      moonSign: k.moonSign,
      nakshatra: k.nakshatra,
      source: k.source,
    },
  };
}

/** Pehle login par phone ka purana data (plan section 5 import). */
export function importPayloadFromLocal(s: LocalSnapshot): Record<string, unknown> {
  return {
    ...profilePatchFromLocal(s),
    kundli: s.profileKundli ? kundliPayloadFromLocal(s.profileKundli, s.city) : null,
    activity: {
      bellCount: count(s.bellCount),
      jaapCount: Math.min(107, count(s.jaap)),
      jaapRounds: count(s.jaapRounds),
      jaapTotal: totalJaapOf(s.jaap, s.jaapRounds),
      activityDates: cleanActivityDates(s.activityDates),
    },
    bookings: Array.isArray(s.bookings) ? s.bookings.slice(0, 100) : [],
  };
}

/* ── Server -> local lagana ──────────────────────────────── */

export type LocalProfileApply = {
  userName?: string;
  city?: City;
  myRashiSlug?: string;
  dark?: boolean;
  profileKundli?: KundliLike;
};

/**
 * Server profile ko local par lagane ka faisla: jo server par
 * khaali hai woh local ko nahi mitaata (guest ka data surakshit),
 * jo bhara hai wahi asal hai. Rashi slug jaani-pehchani list se
 * mile tabhi lagega.
 */
export function profileApplyFromServer(
  profile: ServerProfile | null,
  opts: { validRashiSlugs?: string[]; fallbackName?: string } = {}
): LocalProfileApply {
  const out: LocalProfileApply = {};
  if (!profile) {
    const fb = opts.fallbackName?.trim();
    if (fb) out.userName = fb.slice(0, 80);
    return out;
  }
  const name = profile.displayName?.trim() || opts.fallbackName?.trim();
  if (name) out.userName = name.slice(0, 80);
  if (profile.city) out.city = profile.city;
  if (profile.rashiSlug &&
      (!opts.validRashiSlugs || opts.validRashiSlugs.includes(profile.rashiSlug))) {
    out.myRashiSlug = profile.rashiSlug;
  }
  if (profile.darkMode !== null) out.dark = profile.darkMode;
  if (profile.kundli) out.profileKundli = profile.kundli;
  return out;
}

export type ActivityMerge = {
  bellCount: number;
  totalJaap: number;
  activityDates: string[];
  /** Local server se aage ho toh itna increment upar bhejna hai. */
  pushBell: number;
  pushJaap: number;
};

/** Ginati jodti hai, ghatti nahi (plan section 7): badi wali jeetegi. */
export function mergeActivity(
  local: { bellCount: number; totalJaap: number; activityDates: string[] },
  server: ServerActivity | null
): ActivityMerge {
  const bellCount = Math.max(count(local.bellCount), server?.bellCount ?? 0);
  const totalJaap = Math.max(count(local.totalJaap), server?.totalJaap ?? 0);
  const dates = cleanActivityDates([
    ...cleanActivityDates(local.activityDates),
    ...(server?.activityDates ?? []),
  ]);
  return {
    bellCount,
    totalJaap,
    activityDates: dates,
    pushBell: server ? Math.max(0, count(local.bellCount) - server.bellCount) : 0,
    pushJaap: server ? Math.max(0, count(local.totalJaap) - server.totalJaap) : 0,
  };
}

/* ── Offline kataar (queue) ──────────────────────────────── */

export type SyncQueue = {
  userId: string;
  bell: number;
  jaap: number;
  profile: ProfilePatch | null;
  kundli: KundliPayload | null;
};

export function emptyQueue(userId: string): SyncQueue {
  return { userId, bell: 0, jaap: 0, profile: null, kundli: null };
}

export function queueHasWork(q: SyncQueue): boolean {
  return q.bell > 0 || q.jaap > 0 || q.profile !== null || q.kundli !== null;
}

/** localStorage se padhi kataar — dusre user ki ho toh phenk do. */
export function parseQueue(raw: string | null, userId: string): SyncQueue {
  const q = emptyQueue(userId);
  if (!raw) return q;
  try {
    const r = rec(JSON.parse(raw));
    if (!r || r.userId !== userId) return q;
    q.bell = count(r.bell);
    q.jaap = count(r.jaap);
    q.profile = rec(r.profile) as ProfilePatch | null;
    q.kundli = rec(r.kundli) as unknown as KundliPayload | null;
    return q;
  } catch {
    return q;
  }
}

export type QueueSend = (
  kind: "bell" | "jaap" | "profile" | "kundli",
  payload: { count: number } | ProfilePatch | KundliPayload
) => Promise<boolean>;

/**
 * Kataar khaali karne ki koshish: jo chadh gaya woh kataar se
 * hata, jo nahi chadha woh bacha raha (agli koshish ke liye).
 * Beech mein naye tap jude hon toh woh is baar ke bheje hue
 * hisse se alag bache rehte hain — caller taaza kataar se
 * ghata kar jodta hai (dekho app-sync-client).
 */
export async function flushQueue(q: SyncQueue, send: QueueSend): Promise<SyncQueue> {
  const left: SyncQueue = { ...q };
  if (left.bell > 0 && (await send("bell", { count: left.bell }))) left.bell = 0;
  if (left.jaap > 0 && (await send("jaap", { count: left.jaap }))) left.jaap = 0;
  if (left.profile && (await send("profile", left.profile))) left.profile = null;
  if (left.kundli && (await send("kundli", left.kundli))) left.kundli = null;
  return left;
}

/** Debounce: aakhri bulawa ke `ms` baad ek baar chalao. */
export function createDebouncer<A extends unknown[]>(
  fn: (...args: A) => void,
  ms: number
): { call: (...args: A) => void; cancel: () => void } {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return {
    call: (...args: A) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), ms);
    },
    cancel: () => clearTimeout(timer),
  };
}
