// ─────────────────────────────────────────────────────────────
// App-user BFF route handler — SIRF SERVER par chalta hai.
// Browser sirf /api/app-auth/* ko bulata hai; AstroServ token
// HttpOnly cookie mein rehta hai, JavaScript ko kabhi nahi milta.
// Backend ya Google client id na ho toh saaf Hindi galti (501/503)
// milti hai aur guest app pehle jaisa chalta rehta hai.
// ─────────────────────────────────────────────────────────────
import { NextResponse, type NextRequest } from "next/server";
import {
  astroAppRequest,
  clearSessionCookieHeader,
  originAllowed,
  readSessionToken,
  sessionCookieHeader,
  stripToken,
  tokenFromGoogleResponse,
  validIdToken,
  type UpstreamResult,
} from "./app-auth-core";

if (typeof window !== "undefined") {
  throw new Error("lib/app-auth-server.ts server-only hai — client component se import mat karo");
}

// Wahi backend jo lib/astroserv.ts use karta hai (ASTROSERV_API_URL).
const BASE_URL = (process.env.ASTROSERV_API_URL || "https://api.divyabhav.tech")
  .trim()
  .replace(/\/+$/, "");
const GOOGLE_CLIENT_ID = (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "").trim();

const NO_STORE = { "Cache-Control": "no-store" };

function json(body: unknown, status = 200, setCookie?: string): NextResponse {
  const res = NextResponse.json(body, { status, headers: NO_STORE });
  if (setCookie) res.headers.set("Set-Cookie", setCookie);
  return res;
}

function backendReady(): boolean {
  try {
    const u = new URL(BASE_URL);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

const backendDown = () =>
  json({ error: "लॉगिन सेवा अभी चालू नहीं है — बिना लॉगिन भी ऐप चलता रहेगा।" }, 503);

async function readJsonBody(
  req: NextRequest,
  maxBytes: number
): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false; res: NextResponse }> {
  const text = await req.text().catch(() => "");
  if (text.length > maxBytes) {
    return { ok: false, res: json({ error: "जानकारी बहुत लंबी है — फिर से प्रयास करें।" }, 413) };
  }
  if (!text) return { ok: true, body: {} };
  try {
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("shape");
    return { ok: true, body: parsed as Record<string, unknown> };
  } catch {
    return { ok: false, res: json({ error: "जानकारी सही नहीं मिली — फिर से प्रयास करें।" }, 400) };
  }
}

function mutationGuard(req: NextRequest): NextResponse | null {
  if (!originAllowed(req.headers.get("origin"), req.headers.get("host"))) {
    return json({ error: "अनुरोध सत्यापित नहीं हुआ — फिर से प्रयास करें।" }, 403);
  }
  return null;
}

function upstreamJson(result: UpstreamResult, clearOn401 = false): NextResponse {
  if (result.ok) return json(stripToken(result.data) ?? { ok: true });
  return json(
    { error: result.error },
    result.status,
    clearOn401 && result.status === 401 ? clearSessionCookieHeader() : undefined
  );
}

const SLUG_RE = /^[a-z][a-z-]{1,29}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Profile PATCH mein sirf jaane-pehchane, sahi aakar ke field aage jayein. */
function cleanProfilePatch(body: Record<string, unknown>): Record<string, unknown> | null {
  const out: Record<string, unknown> = {};
  if (body.displayName !== undefined) {
    if (typeof body.displayName !== "string" || !body.displayName.trim() ||
        body.displayName.length > 80) return null;
    out.displayName = body.displayName.trim();
  }
  if (body.city !== undefined) {
    const c = body.city as Record<string, unknown> | null;
    if (!c || typeof c !== "object" || typeof c.name !== "string" || !c.name.trim() ||
        c.name.length > 80 || typeof c.lat !== "number" || typeof c.lon !== "number" ||
        !Number.isFinite(c.lat) || !Number.isFinite(c.lon) ||
        c.lat < -66 || c.lat > 66 || c.lon < -180 || c.lon > 180 ||
        typeof c.tz !== "string" || c.tz.length > 64) return null;
    out.city = { name: c.name.trim(), lat: c.lat, lon: c.lon, tz: c.tz };
  }
  if (body.rashiSlug !== undefined) {
    if (typeof body.rashiSlug !== "string" || !SLUG_RE.test(body.rashiSlug)) return null;
    out.rashiSlug = body.rashiSlug;
  }
  if (body.darkMode !== undefined) {
    if (typeof body.darkMode !== "boolean") return null;
    out.darkMode = body.darkMode;
  }
  if (body.language !== undefined) {
    if (typeof body.language !== "string" || body.language.length > 10) return null;
    out.language = body.language;
  }
  return Object.keys(out).length ? out : null;
}

function cleanKundli(body: Record<string, unknown>): Record<string, unknown> | null {
  if (typeof body.birthDate !== "string" || !DATE_RE.test(body.birthDate)) return null;
  const summary = (body.summary ?? {}) as Record<string, unknown>;
  if (typeof summary !== "object" || Array.isArray(summary)) return null;
  const s = (v: unknown, max: number) =>
    typeof v === "string" ? v.slice(0, max) : "";
  const out: Record<string, unknown> = {
    birthDate: body.birthDate,
    birthTime: s(body.birthTime, 8),
    birthPlace: s(body.birthPlace, 120),
    summary: {
      name: s(summary.name, 80),
      lagna: s(summary.lagna, 60),
      moonSign: s(summary.moonSign, 60),
      nakshatra: s(summary.nakshatra, 60),
      source: summary.source === "sample" ? "sample" : "astroserv",
    },
  };
  if (typeof body.lat === "number" && Number.isFinite(body.lat) &&
      body.lat >= -66 && body.lat <= 66) out.lat = body.lat;
  if (typeof body.lon === "number" && Number.isFinite(body.lon) &&
      body.lon >= -180 && body.lon <= 180) out.lon = body.lon;
  return out;
}

/* ── Saved kundlis (parivar ki, adhiktam 5 — ginati backend ki) ──
 * Contract: GET/POST /v1/app/kundlis, GET/DELETE/PATCH /v1/app/kundlis/:id
 * Kundli {id,label,birth:{name?,birthDate,birthTime,birthPlace,lat,lon},
 *         result:{poora PWA kundli result},isPrimary,createdAt,updatedAt} */
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const KUNDLI_ID_RE = /^[A-Za-z0-9_-]{1,80}$/;

function cleanBirth(v: unknown): Record<string, unknown> | null {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const b = v as Record<string, unknown>;
  if (typeof b.birthDate !== "string" || !DATE_RE.test(b.birthDate)) return null;
  if (typeof b.birthTime !== "string" || !TIME_RE.test(b.birthTime)) return null;
  if (typeof b.lat !== "number" || !Number.isFinite(b.lat) || b.lat < -66 || b.lat > 66) return null;
  if (typeof b.lon !== "number" || !Number.isFinite(b.lon) || b.lon < -180 || b.lon > 180) return null;
  const s = (x: unknown, max: number) => (typeof x === "string" ? x.trim().slice(0, max) : "");
  const name = s(b.name, 80);
  return {
    ...(name ? { name } : {}),
    birthDate: b.birthDate,
    birthTime: b.birthTime,
    birthPlace: s(b.birthPlace, 120) || "भारत",
    lat: b.lat,
    lon: b.lon,
  };
}

/** Result poora jaata hai, par aakar jaanch kar — namuna khate mein nahi. */
function cleanResult(v: unknown): Record<string, unknown> | null {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const r = v as Record<string, unknown>;
  if (r.source !== "astroserv") return null;
  if (!Array.isArray(r.houses) || r.houses.length !== 12) return null;
  if (JSON.stringify(r).length > 32_768) return null;
  return r;
}

function cleanKundliSave(
  body: Record<string, unknown>,
  partial: boolean
): Record<string, unknown> | null {
  const out: Record<string, unknown> = {};
  if (body.label !== undefined) {
    if (typeof body.label !== "string" || body.label.length > 60) return null;
    if (body.label.trim()) out.label = body.label.trim();
  }
  if (body.birth !== undefined) {
    const birth = cleanBirth(body.birth);
    if (!birth) return null;
    out.birth = birth;
  } else if (!partial) return null;
  if (body.result !== undefined) {
    const result = cleanResult(body.result);
    if (!result) return null;
    out.result = result;
  } else if (!partial) return null;
  if (body.isPrimary !== undefined) {
    if (typeof body.isPrimary !== "boolean") return null;
    out.isPrimary = body.isPrimary;
  }
  return Object.keys(out).length ? out : null;
}

export type AppAuthAction =
  | "google" | "me" | "logout" | "deleteMe"
  | "profileGet" | "profilePatch" | "kundliPut"
  | "activityGet" | "activityPost" | "import"
  | "kundlisGet" | "kundlisPost"
  | "kundliGet" | "kundliDelete" | "kundliPatch";

const READ_ACTIONS: AppAuthAction[] = [
  "me", "profileGet", "activityGet", "kundlisGet", "kundliGet",
];

export async function handleAppAuth(
  req: NextRequest,
  action: AppAuthAction,
  id?: string
): Promise<NextResponse> {
  const token = readSessionToken(req.headers.get("cookie"));
  const isMutation = !READ_ACTIONS.includes(action);
  if (isMutation) {
    const blocked = mutationGuard(req);
    if (blocked) return blocked;
  }
  if (!backendReady()) return backendDown();

  switch (action) {
    case "google": {
      if (!GOOGLE_CLIENT_ID) {
        return json(
          { error: "Google लॉगिन अभी चालू नहीं है — बिना लॉगिन भी ऐप चलता रहेगा।" },
          501
        );
      }
      const parsed = await readJsonBody(req, 16_384);
      if (!parsed.ok) return parsed.res;
      if (!validIdToken(parsed.body.idToken)) {
        return json({ error: "Google लॉगिन सत्यापित नहीं हुआ — फिर से प्रयास करें।" }, 400);
      }
      const result = await astroAppRequest({
        baseUrl: BASE_URL,
        path: "/v1/app/auth/google",
        method: "POST",
        body: { idToken: parsed.body.idToken },
        context: "google",
      });
      if (!result.ok) return json({ error: result.error }, result.status);
      const sessionToken = tokenFromGoogleResponse(result.data);
      if (!sessionToken) {
        return json(
          { error: "लॉगिन सेवा से अधूरा जवाब मिला — थोड़ी देर बाद फिर प्रयास करें।" },
          502
        );
      }
      // Token cookie mein, jawab mein user/profile hi — token kabhi nahi.
      return json(stripToken(result.data), 200, sessionCookieHeader(sessionToken));
    }

    case "me": {
      if (!token) {
        return json({ user: null, profile: null, error: "लॉगिन नहीं है।" }, 401);
      }
      return upstreamJson(
        await astroAppRequest({
          baseUrl: BASE_URL, path: "/v1/app/auth/me", method: "GET",
          token, context: "session",
        }),
        true
      );
    }

    case "logout": {
      // Cookie har haal mein saaf — backend band ho tab bhi logout pakka.
      if (token) {
        await astroAppRequest({
          baseUrl: BASE_URL, path: "/v1/app/auth/logout", method: "POST",
          token, context: "session",
        }).catch(() => null);
      }
      return json({ ok: true }, 200, clearSessionCookieHeader());
    }

    case "deleteMe": {
      if (!token) return json({ error: "लॉगिन नहीं है।" }, 401);
      const result = await astroAppRequest({
        baseUrl: BASE_URL, path: "/v1/app/auth/me", method: "DELETE",
        token, context: "session",
      });
      if (result.ok) return json({ ok: true }, 200, clearSessionCookieHeader());
      return json(
        { error: result.error },
        result.status,
        result.status === 401 ? clearSessionCookieHeader() : undefined
      );
    }

    case "profileGet":
    case "activityGet": {
      if (!token) return json({ error: "लॉगिन नहीं है।" }, 401);
      return upstreamJson(
        await astroAppRequest({
          baseUrl: BASE_URL,
          path: action === "profileGet" ? "/v1/app/profile" : "/v1/app/activity",
          method: "GET", token, context: "session",
        }),
        true
      );
    }

    case "profilePatch": {
      if (!token) return json({ error: "लॉगिन नहीं है।" }, 401);
      const parsed = await readJsonBody(req, 8192);
      if (!parsed.ok) return parsed.res;
      const patch = cleanProfilePatch(parsed.body);
      if (!patch) return json({ error: "प्रोफ़ाइल जानकारी सही नहीं मिली।" }, 400);
      return upstreamJson(
        await astroAppRequest({
          baseUrl: BASE_URL, path: "/v1/app/profile", method: "PATCH",
          token, body: patch, context: "session",
        }),
        true
      );
    }

    case "kundliPut": {
      if (!token) return json({ error: "लॉगिन नहीं है।" }, 401);
      const parsed = await readJsonBody(req, 8192);
      if (!parsed.ok) return parsed.res;
      const kundli = cleanKundli(parsed.body);
      if (!kundli) return json({ error: "कुंडली जानकारी सही नहीं मिली।" }, 400);
      return upstreamJson(
        await astroAppRequest({
          baseUrl: BASE_URL, path: "/v1/app/profile/kundli", method: "PUT",
          token, body: kundli, context: "session",
        }),
        true
      );
    }

    case "activityPost": {
      if (!token) return json({ error: "लॉगिन नहीं है।" }, 401);
      const parsed = await readJsonBody(req, 1024);
      if (!parsed.ok) return parsed.res;
      const { kind, count } = parsed.body;
      if ((kind !== "bell" && kind !== "jaap") ||
          typeof count !== "number" || !Number.isInteger(count) ||
          count < 1 || count > 100_000) {
        return json({ error: "गिनती सही नहीं मिली।" }, 400);
      }
      return upstreamJson(
        await astroAppRequest({
          baseUrl: BASE_URL, path: `/v1/app/activity/${kind}`, method: "POST",
          token, body: { count }, context: "session",
        }),
        true
      );
    }

    case "kundlisGet":
    case "kundlisPost":
    case "kundliGet":
    case "kundliDelete":
    case "kundliPatch": {
      if (!token) return json({ error: "लॉगिन नहीं है।" }, 401);
      const single = action === "kundliGet" || action === "kundliDelete" || action === "kundliPatch";
      if (single && (!id || !KUNDLI_ID_RE.test(id))) {
        return json({ error: "कुंडली नहीं मिली।" }, 404);
      }
      const path = single
        ? `/v1/app/kundlis/${encodeURIComponent(id as string)}`
        : "/v1/app/kundlis";
      const method =
        action === "kundlisPost" ? "POST"
        : action === "kundliDelete" ? "DELETE"
        : action === "kundliPatch" ? "PATCH"
        : "GET";
      let body: Record<string, unknown> | undefined;
      if (action === "kundlisPost" || action === "kundliPatch") {
        const parsed = await readJsonBody(req, 65_536);
        if (!parsed.ok) return parsed.res;
        const clean = cleanKundliSave(parsed.body, action === "kundliPatch");
        if (!clean) return json({ error: "कुंडली जानकारी सही नहीं मिली।" }, 400);
        body = clean;
      }
      // Backend ka Hindi sandesh + asal status aage (5 poori, na mili, aadi).
      return upstreamJson(
        await astroAppRequest({
          baseUrl: BASE_URL, path, method, token, body,
          context: "session",
          passthroughHindiError: true,
          notFoundError: single ? "कुंडली नहीं मिली।" : undefined,
        }),
        true
      );
    }

    case "import": {
      if (!token) return json({ error: "लॉगिन नहीं है।" }, 401);
      const parsed = await readJsonBody(req, 65_536);
      if (!parsed.ok) return parsed.res;
      const body: Record<string, unknown> = {};
      for (const key of ["displayName", "city", "rashiSlug", "darkMode",
        "kundli", "activity", "bookings"]) {
        if (parsed.body[key] !== undefined) body[key] = parsed.body[key];
      }
      return upstreamJson(
        await astroAppRequest({
          baseUrl: BASE_URL, path: "/v1/app/profile/import", method: "POST",
          token, body, context: "session",
        }),
        true
      );
    }
  }
}
