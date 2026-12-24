// ─────────────────────────────────────────────────────────────
// Push BFF का शुद्ध हिस्सा: आने वाली जानकारी की जाँच और
// upstream गलती को Hindi संदेश में बदलना। Next/env से बँधा
// नहीं, इसलिए node test सीधे परख सकते हैं (app-auth-core जैसा).
// असली route handler lib/push-server.ts में हैं।
// ─────────────────────────────────────────────────────────────
import type { PushPrefs } from "./push-client";

// lib/push-client.ts ke PUSH_PREF_KEYS jaisa hi — yahan alag isliye
// ki node test is file ko seedha import kar sake (runtime import
// par extension chahiye hota hai, type import mit jata hai).
const PUSH_PREF_KEYS = ["panchang", "vrat", "aarti"] as const;

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

/**
 * Prefs जाँच: सिर्फ़ जाने-पहचाने तीन switch, मान boolean ही।
 * requireAll हो तो तीनों ज़रूरी (subscribe); वरना कम से कम एक
 * (prefs update). गड़बड़ आकार पर null.
 */
export function cleanPushPrefs(
  v: unknown,
  opts: { requireAll?: boolean } = {}
): Partial<PushPrefs> | null {
  if (!isRecord(v)) return null;
  const out: Partial<PushPrefs> = {};
  for (const key of PUSH_PREF_KEYS) {
    if (v[key] === undefined) {
      if (opts.requireAll) return null;
      continue;
    }
    if (typeof v[key] !== "boolean") return null;
    out[key] = v[key] as boolean;
  }
  return Object.keys(out).length ? out : null;
}

const BASE64URL_RE = /^[A-Za-z0-9\-_]+={0,2}$/;

/** Push endpoint सिर्फ़ https, वाजिब लंबाई का हो। */
export function cleanPushEndpoint(v: unknown): string | null {
  if (typeof v !== "string" || v.length > 2048) return null;
  try {
    const url = new URL(v);
    return url.protocol === "https:" ? v : null;
  } catch {
    return null;
  }
}

export type CleanPushSubscription = {
  endpoint: string;
  expirationTime: number | null;
  keys: { p256dh: string; auth: string };
};

/** Browser PushSubscription.toJSON() का आकार जाँचकर ही आगे भेजें। */
export function cleanPushSubscription(v: unknown): CleanPushSubscription | null {
  if (!isRecord(v)) return null;
  const endpoint = cleanPushEndpoint(v.endpoint);
  if (!endpoint) return null;
  if (!isRecord(v.keys)) return null;
  const { p256dh, auth } = v.keys;
  if (
    typeof p256dh !== "string" || p256dh.length < 40 || p256dh.length > 256 ||
    !BASE64URL_RE.test(p256dh) ||
    typeof auth !== "string" || auth.length < 10 || auth.length > 128 ||
    !BASE64URL_RE.test(auth)
  ) {
    return null;
  }
  const expirationTime =
    typeof v.expirationTime === "number" && Number.isFinite(v.expirationTime)
      ? v.expirationTime
      : null;
  return { endpoint, expirationTime, keys: { p256dh, auth } };
}

const TIMEZONE_RE = /^(UTC|[A-Za-z_]+\/[A-Za-z_+\-]+(\/[A-Za-z_+\-]+)?)$/;

export function cleanTimezone(v: unknown): string {
  return typeof v === "string" && v.length <= 64 && TIMEZONE_RE.test(v)
    ? v
    : "Asia/Kolkata";
}

/** Default शहर — पंचांग उसी शहर का आए, इसलिए निर्देशांक समेत। */
export function cleanPushCity(v: unknown): Record<string, unknown> | null {
  if (v === null || v === undefined) return null;
  if (!isRecord(v)) return null;
  if (
    typeof v.lat !== "number" || !Number.isFinite(v.lat) || v.lat < -66 || v.lat > 66 ||
    typeof v.lon !== "number" || !Number.isFinite(v.lon) || v.lon < -180 || v.lon > 180
  ) {
    return null;
  }
  const s = (x: unknown, max: number) =>
    typeof x === "string" && x.trim() ? x.trim().slice(0, max) : undefined;
  const out: Record<string, unknown> = { lat: v.lat, lon: v.lon };
  const id = s(v.id, 64);
  const nameHi = s(v.nameHi, 80);
  const nameEn = s(v.nameEn, 80);
  const state = s(v.state, 80);
  if (id) out.id = id;
  if (nameHi) out.nameHi = nameHi;
  if (nameEn) out.nameEn = nameEn;
  if (state) out.state = state;
  if (typeof v.timezone === "string") out.timezone = cleanTimezone(v.timezone);
  return out;
}

// ─────────────────────────────────────────────────────────────
// AstroServ (backend) contract में बदलाव — PWA का अंदरूनी आकार
// client तक ही रहता है, backend को उसका अपना आकार जाता है:
//   POST   /v1/app/push/subscribe
//     { endpoint, keys: { p256dh, auth }, prefs, timezone,
//       city: { name, lat, lon } }   (name = nameHi || nameEn)
//   PATCH  /v1/app/push/prefs       { endpoint, prefs }
//   DELETE /v1/app/push/unsubscribe { endpoint }  (JSON body साथ)
// ─────────────────────────────────────────────────────────────

export type BackendPushCity = { name?: string; lat: number; lon: number };

/** अंदरूनी शहर {id,nameHi,nameEn,state,lat,lon,timezone} -> backend {name,lat,lon}. */
export function toBackendPushCity(v: unknown): BackendPushCity | null {
  const city = cleanPushCity(v);
  if (!city) return null;
  const name =
    (typeof city.nameHi === "string" && city.nameHi) ||
    (typeof city.nameEn === "string" && city.nameEn) ||
    undefined;
  return {
    ...(name ? { name } : {}),
    lat: city.lat as number,
    lon: city.lon as number,
  };
}

/** Subscribe: subscription चपटा (endpoint+keys ऊपर), expirationTime नहीं जाता। */
export function buildBackendSubscribeBody(input: {
  subscription: CleanPushSubscription;
  prefs: Partial<PushPrefs>;
  timezone: unknown;
  city: unknown;
}): {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  prefs: Partial<PushPrefs>;
  timezone: string;
  city: BackendPushCity | null;
} {
  return {
    endpoint: input.subscription.endpoint,
    keys: { ...input.subscription.keys },
    prefs: input.prefs,
    timezone: cleanTimezone(input.timezone),
    city: toBackendPushCity(input.city),
  };
}

/** Prefs update: backend को सिर्फ़ endpoint + prefs (timezone/city नहीं)। */
export function buildBackendPrefsBody(input: {
  endpoint: string;
  prefs: Partial<PushPrefs>;
}): { endpoint: string; prefs: Partial<PushPrefs> } {
  return { endpoint: input.endpoint, prefs: input.prefs };
}

/** Unsubscribe: DELETE के JSON body में सिर्फ़ endpoint। */
export function buildBackendUnsubscribeBody(input: {
  endpoint: string;
}): { endpoint: string } {
  return { endpoint: input.endpoint };
}

/** Upstream जवाब से VAPID public key निकालना (कई नाम चलेंगे)। */
export function extractVapidPublicKey(data: unknown): string | null {
  if (!isRecord(data)) return null;
  for (const key of ["publicKey", "vapidPublicKey", "key"]) {
    const v = data[key];
    if (typeof v === "string" && v.trim().length >= 80 && v.trim().length <= 256) {
      return v.trim();
    }
  }
  return null;
}

export const PUSH_NOT_READY_HINDI =
  "सूचना सेवा अभी चालू नहीं है — जल्द आ रही है, बाकी ऐप पहले जैसा चलता रहेगा।";

/** Upstream HTTP स्थिति -> user को दिखाने लायक Hindi संदेश. */
export function hindiPushErrorFor(
  upstreamStatus: number | null
): { status: number; error: string } {
  if (upstreamStatus === null) {
    return { status: 503, error: "सर्वर से संपर्क नहीं हो पाया — थोड़ी देर बाद फिर प्रयास करें।" };
  }
  // Backend पर push route अभी deploy नहीं / VAPID नहीं — 503 साफ़ कहें।
  if (upstreamStatus === 404 || upstreamStatus === 501 || upstreamStatus === 503) {
    return { status: 503, error: PUSH_NOT_READY_HINDI };
  }
  if (upstreamStatus === 429) {
    return { status: 429, error: "बहुत अधिक प्रयास हुए — कुछ देर बाद फिर प्रयास करें।" };
  }
  if (upstreamStatus === 400 || upstreamStatus === 422) {
    return { status: 400, error: "सूचना जानकारी सही नहीं मिली — फिर से प्रयास करें।" };
  }
  return { status: 503, error: "सूचना सेवा अभी उपलब्ध नहीं है — थोड़ी देर बाद फिर प्रयास करें।" };
}
