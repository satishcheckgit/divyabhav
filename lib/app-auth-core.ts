// ─────────────────────────────────────────────────────────────
// App-user BFF ka shudh hissa: session cookie, AstroServ
// /v1/app/* ko Bearer token ke saath bulana, galtiyon ko Hindi
// sandesh mein badalna. Next/env se bandha nahi hai, isliye
// node test mock fetch se ise seedha parakh sakte hain.
// Asal route handler lib/app-auth-server.ts mein hain.
//
// Suraksha niyam:
//  - AstroServ token sirf HttpOnly cookie mein rehta hai,
//    browser JavaScript ko kabhi nahi milta (jawab se hata dete hain)
//  - Cookie: HttpOnly + Secure + SameSite=Lax, 30 din
//  - Upstream galti ka kachcha body user ko nahi dikhate
// ─────────────────────────────────────────────────────────────

export const SESSION_COOKIE = "db_session";
export const SESSION_MAX_AGE_SEC = 30 * 24 * 60 * 60; // 30 din
export const APP_AUTH_TIMEOUT_MS = 10_000;

export function sessionCookieHeader(token: string): string {
  return (
    `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; ` +
    `Max-Age=${SESSION_MAX_AGE_SEC}; HttpOnly; Secure; SameSite=Lax`
  );
}

export function clearSessionCookieHeader(): string {
  return `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
}

/** Cookie header se session token; na mile/gadbad ho toh null. */
export function readSessionToken(cookieHeader: string | null | undefined): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    if (part.slice(0, eq).trim() !== SESSION_COOKIE) continue;
    const raw = part.slice(eq + 1).trim();
    if (!raw || raw.length > 4096) return null;
    try {
      const token = decodeURIComponent(raw);
      return token || null;
    } catch {
      return raw;
    }
  }
  return null;
}

/**
 * Badlav wale request (POST/PATCH/PUT/DELETE) par Origin jaanch:
 * SameSite=Lax ke upar ek aur parat. Origin na ho (kuch browser/
 * app) toh rok nahi; ho aur host se na mile toh rok.
 */
export function originAllowed(
  origin: string | null | undefined,
  host: string | null | undefined
): boolean {
  if (!origin) return true;
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export type UpstreamResult =
  | { ok: true; status: number; data: unknown }
  | { ok: false; status: number; error: string; upstreamStatus: number | null };

export type FetchImpl = (
  url: string,
  init: {
    method: string;
    headers: Record<string, string>;
    body?: string;
    signal?: AbortSignal;
    cache?: string;
  }
) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

/** Upstream HTTP sthiti -> user ko dikhane layak Hindi sandesh. */
export function hindiErrorFor(
  upstreamStatus: number | null,
  context: "google" | "session" | "generic" = "generic"
): { status: number; error: string } {
  if (upstreamStatus === null) {
    return { status: 503, error: "सर्वर से संपर्क नहीं हो पाया — थोड़ी देर बाद फिर प्रयास करें।" };
  }
  if (upstreamStatus === 401 || upstreamStatus === 403) {
    return context === "google"
      ? { status: 401, error: "Google लॉगिन सत्यापित नहीं हुआ — फिर से प्रयास करें।" }
      : { status: 401, error: "लॉगिन की अवधि समाप्त हो गई है — फिर से लॉगिन करें।" };
  }
  if (upstreamStatus === 404 || upstreamStatus === 501) {
    // Phase 1 backend abhi deploy nahi hua — guest app chalta rahega.
    return { status: 503, error: "लॉगिन सेवा अभी चालू नहीं है — बिना लॉगिन भी ऐप चलता रहेगा।" };
  }
  if (upstreamStatus === 429) {
    return { status: 429, error: "बहुत अधिक प्रयास हुए — कुछ देर बाद फिर प्रयास करें।" };
  }
  if (upstreamStatus === 400 || upstreamStatus === 422) {
    return { status: 400, error: "जानकारी सही नहीं मिली — फिर से प्रयास करें।" };
  }
  return { status: 503, error: "सेवा अभी उपलब्ध नहीं है — थोड़ी देर बाद फिर प्रयास करें।" };
}

/**
 * AstroServ app-user API ko bulana. Token ho toh Bearer lagta hai.
 * Jawab kabhi cache nahi (personal data hai).
 */
export async function astroAppRequest(opts: {
  baseUrl: string;
  path: string;
  method: string;
  token?: string | null;
  body?: unknown;
  fetchImpl?: FetchImpl;
  timeoutMs?: number;
  context?: "google" | "session" | "generic";
  /**
   * Kundli-save jaise route: backend ka Hindi sandesh aur asal
   * status user tak jaye (jaise "5 कुंडली पूरी हो गईं" 409).
   * Sirf Devanagari wala chhota sandesh; 401 hamesha session wala.
   */
  passthroughHindiError?: boolean;
  notFoundError?: string;
}): Promise<UpstreamResult> {
  const fetchImpl = opts.fetchImpl ?? (globalThis.fetch as unknown as FetchImpl);
  const headers: Record<string, string> = { accept: "application/json" };
  if (opts.token) headers.authorization = `Bearer ${opts.token}`;
  if (opts.body !== undefined) headers["content-type"] = "application/json";
  let res: { ok: boolean; status: number; json: () => Promise<unknown> };
  try {
    res = await fetchImpl(`${opts.baseUrl.replace(/\/+$/, "")}${opts.path}`, {
      method: opts.method,
      headers,
      ...(opts.body !== undefined ? { body: JSON.stringify(opts.body) } : {}),
      signal: AbortSignal.timeout(opts.timeoutMs ?? APP_AUTH_TIMEOUT_MS),
      cache: "no-store",
    });
  } catch {
    const mapped = hindiErrorFor(null, opts.context);
    return { ok: false, status: mapped.status, error: mapped.error, upstreamStatus: null };
  }
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null; // khaali/JSON-nahi jawab (jaise 204) bhi chalega
  }
  if (!res.ok) {
    if (opts.passthroughHindiError && res.status !== 401 && res.status !== 403) {
      const raw =
        data && typeof data === "object" && !Array.isArray(data)
          ? (data as Record<string, unknown>).error
          : null;
      if (typeof raw === "string" && raw.trim() && raw.length <= 200 &&
          /[ऀ-ॿ]/.test(raw)) {
        return {
          ok: false,
          status: Math.min(599, Math.max(400, res.status)),
          error: raw.trim(),
          upstreamStatus: res.status,
        };
      }
      if (res.status === 404 && opts.notFoundError) {
        return { ok: false, status: 404, error: opts.notFoundError, upstreamStatus: 404 };
      }
    }
    const mapped = hindiErrorFor(res.status, opts.context);
    return { ok: false, status: mapped.status, error: mapped.error, upstreamStatus: res.status };
  }
  return { ok: true, status: res.status, data };
}

/** Jawab se token hatao — browser ko kabhi nahi jaana chahiye. */
export function stripToken(data: unknown): unknown {
  if (!data || typeof data !== "object" || Array.isArray(data)) return data;
  const copy: Record<string, unknown> = { ...(data as Record<string, unknown>) };
  delete copy.token;
  delete copy.accessToken;
  delete copy.access_token;
  delete copy.sessionToken;
  delete copy.session_token;
  return copy;
}

/** Google jawab se token nikalo; aakar gadbad ho toh null. */
export function tokenFromGoogleResponse(data: unknown): string | null {
  if (!data || typeof data !== "object") return null;
  const r = data as Record<string, unknown>;
  for (const key of ["token", "accessToken", "access_token", "sessionToken"]) {
    const v = r[key];
    if (typeof v === "string" && v.length >= 8 && v.length <= 4096) return v;
  }
  return null;
}

/** Google idToken ki buniyaadi jaanch (asal jaanch AstroServ karta hai). */
export function validIdToken(v: unknown): v is string {
  return typeof v === "string" && v.length >= 100 && v.length <= 8192 &&
    v.split(".").length === 3;
}
