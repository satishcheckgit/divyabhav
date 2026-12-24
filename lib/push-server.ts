// ─────────────────────────────────────────────────────────────
// Push BFF route handler — सिर्फ़ SERVER पर चलता है.
// Browser सिर्फ़ /api/push/* को बुलाता है; AstroServ की API key
// (x-api-key, lib/astroserv.ts वाला pattern) और login token
// (HttpOnly cookie, lib/app-auth-server.ts वाला pattern) यहीं
// से आगे जाते हैं, JavaScript को कभी नहीं मिलते।
// Backend/VAPID तैयार न हो तो साफ़ Hindi 503 — guest app
// पहले जैसा चलता रहता है, कुछ टूटता नहीं।
//
// AstroServ का असली contract (PWA client का आकार इससे अलग है,
// बदलाव lib/push-core.ts के builder करते हैं — client API वैसा ही):
//   GET    /v1/app/push/vapid-public-key -> { publicKey }
//          (तैयार न हो तो 503 PUSH_NOT_CONFIGURED)
//   POST   /v1/app/push/subscribe
//          { endpoint, keys: { p256dh, auth }, prefs, timezone,
//            city: { name, lat, lon } }  -> 201/200
//          (Bearer हो तो user जुड़ता है, न हो तो guest)
//   PATCH  /v1/app/push/prefs       { endpoint, prefs }
//   DELETE /v1/app/push/unsubscribe { endpoint }  (JSON body साथ)
//   prefs = { panchang, vrat, aarti } (boolean)
// ─────────────────────────────────────────────────────────────
import { NextResponse, type NextRequest } from "next/server";
import { originAllowed, readSessionToken, stripToken } from "./app-auth-core";
import {
  PUSH_NOT_READY_HINDI,
  buildBackendPrefsBody,
  buildBackendSubscribeBody,
  buildBackendUnsubscribeBody,
  cleanPushEndpoint,
  cleanPushPrefs,
  cleanPushSubscription,
  extractVapidPublicKey,
  hindiPushErrorFor,
} from "./push-core";
import { isValidVapidPublicKey } from "./push-client";

if (typeof window !== "undefined") {
  throw new Error("lib/push-server.ts server-only hai — client component se import mat karo");
}

// वही backend जो lib/astroserv.ts / app-auth use करते हैं।
const BASE_URL = (process.env.ASTROSERV_API_URL || "https://api.divyabhav.tech")
  .trim()
  .replace(/\/+$/, "");
const API_KEY = (process.env.ASTROSERV_API_KEY || "").trim();
// VAPID public key public होती है; private key सिर्फ़ AstroServ पर.
const VAPID_PUBLIC_KEY = (
  process.env.VAPID_PUBLIC_KEY ||
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ||
  ""
).trim();
const TIMEOUT_MS = 10_000;

const NO_STORE = { "Cache-Control": "no-store" };

function json(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

const notReady = () => json({ error: PUSH_NOT_READY_HINDI }, 503);

function backendReady(): boolean {
  try {
    const u = new URL(BASE_URL);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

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

type Upstream = { status: number; data: unknown } | { status: null; data: null };

async function astroPushRequest(opts: {
  path: string;
  method: string;
  token: string | null;
  body?: unknown;
}): Promise<Upstream> {
  const attempt = async (token: string | null): Promise<Upstream> => {
    const headers: Record<string, string> = { accept: "application/json" };
    if (API_KEY) headers["x-api-key"] = API_KEY;
    if (token) headers.authorization = `Bearer ${token}`;
    if (opts.body !== undefined) headers["content-type"] = "application/json";
    try {
      const res = await fetch(`${BASE_URL}${opts.path}`, {
        method: opts.method,
        headers,
        ...(opts.body !== undefined ? { body: JSON.stringify(opts.body) } : {}),
        signal: AbortSignal.timeout(TIMEOUT_MS),
        cache: "no-store",
      });
      let data: unknown = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }
      return { status: res.status, data };
    } catch {
      return { status: null, data: null };
    }
  };

  const first = await attempt(opts.token);
  // Login token पुराना/समाप्त हो तो सूचना guest के रूप में फिर भी
  // जुड़ जाए — token हटाकर एक बार और प्रयास (API key साथ है).
  if (opts.token && API_KEY && (first.status === 401 || first.status === 403)) {
    return attempt(null);
  }
  return first;
}

function upstreamResponse(result: Upstream): NextResponse {
  if (result.status !== null && result.status >= 200 && result.status < 300) {
    const data = stripToken(result.data);
    return json(
      data && typeof data === "object" && !Array.isArray(data) ? data : { ok: true }
    );
  }
  // Backend का अपना छोटा Hindi संदेश हो तो वही आगे (404/501 छोड़कर —
  // वहाँ route ही नहीं है, "जल्द आ रही है" कहना सही है).
  if (result.status !== null && result.status !== 404 && result.status !== 501) {
    const raw =
      result.data && typeof result.data === "object" && !Array.isArray(result.data)
        ? (result.data as Record<string, unknown>).error
        : null;
    if (
      typeof raw === "string" && raw.trim() && raw.length <= 200 &&
      /[ऀ-ॿ]/.test(raw)
    ) {
      return json(
        { error: raw.trim() },
        Math.min(599, Math.max(400, result.status))
      );
    }
  }
  const mapped = hindiPushErrorFor(result.status);
  return json({ error: mapped.error }, mapped.status);
}

export type PushAction = "vapidPublicKey" | "subscribe" | "prefs" | "unsubscribe";

export async function handlePush(
  req: NextRequest,
  action: PushAction
): Promise<NextResponse> {
  const token = readSessionToken(req.headers.get("cookie"));

  if (action === "vapidPublicKey") {
    // Env में key हो तो backend को जगाने की ज़रूरत नहीं.
    if (isValidVapidPublicKey(VAPID_PUBLIC_KEY)) {
      return json({ publicKey: VAPID_PUBLIC_KEY });
    }
    if (!backendReady() || (!API_KEY && !token)) return notReady();
    const result = await astroPushRequest({
      path: "/v1/app/push/vapid-public-key",
      method: "GET",
      token,
    });
    const publicKey =
      result.status !== null && result.status >= 200 && result.status < 300
        ? extractVapidPublicKey(result.data)
        : null;
    if (!publicKey || !isValidVapidPublicKey(publicKey)) return notReady();
    return json({ publicKey });
  }

  // Badlav वाले request पर Origin जाँच (app-auth वाला ही नियम).
  if (!originAllowed(req.headers.get("origin"), req.headers.get("host"))) {
    return json({ error: "अनुरोध सत्यापित नहीं हुआ — फिर से प्रयास करें।" }, 403);
  }
  if (!backendReady() || (!API_KEY && !token)) return notReady();

  if (action === "subscribe") {
    const parsed = await readJsonBody(req, 16_384);
    if (!parsed.ok) return parsed.res;
    const subscription = cleanPushSubscription(parsed.body.subscription);
    const prefs = cleanPushPrefs(parsed.body.prefs, { requireAll: true });
    if (!subscription || !prefs) {
      return json({ error: "सूचना जानकारी सही नहीं मिली — फिर से प्रयास करें।" }, 400);
    }
    // 201 (नया) / 200 (पहले से था) दोनों सफल — upstreamResponse संभालता है।
    return upstreamResponse(
      await astroPushRequest({
        path: "/v1/app/push/subscribe",
        method: "POST",
        token,
        body: buildBackendSubscribeBody({
          subscription,
          prefs,
          timezone: parsed.body.timezone,
          city: parsed.body.city,
        }),
      })
    );
  }

  if (action === "prefs") {
    const parsed = await readJsonBody(req, 8192);
    if (!parsed.ok) return parsed.res;
    const endpoint = cleanPushEndpoint(parsed.body.endpoint);
    const prefs = cleanPushPrefs(parsed.body.prefs);
    if (!endpoint || !prefs) {
      return json({ error: "सूचना जानकारी सही नहीं मिली — फिर से प्रयास करें।" }, 400);
    }
    // Client timezone/city भेजता रहे तो भी backend को नहीं जाते।
    return upstreamResponse(
      await astroPushRequest({
        path: "/v1/app/push/prefs",
        method: "PATCH",
        token,
        body: buildBackendPrefsBody({ endpoint, prefs }),
      })
    );
  }

  // unsubscribe
  const parsed = await readJsonBody(req, 4096);
  if (!parsed.ok) return parsed.res;
  const endpoint = cleanPushEndpoint(parsed.body.endpoint);
  if (!endpoint) {
    return json({ error: "सूचना जानकारी सही नहीं मिली — फिर से प्रयास करें।" }, 400);
  }
  return upstreamResponse(
    await astroPushRequest({
      path: "/v1/app/push/unsubscribe",
      method: "DELETE",
      token,
      body: buildBackendUnsubscribeBody({ endpoint }),
    })
  );
}
