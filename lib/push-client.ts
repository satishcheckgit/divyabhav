// ─────────────────────────────────────────────────────────────
// Web-push client: अनुमति, subscription और पसंद (prefs) का
// एक ही दरवाज़ा। Pure helpers (नियम/रूपांतरण) ऊपर हैं ताकि
// node test सीधे परख सकें; browser वाले काम नीचे, सब guarded —
// unsupported / iOS (install नहीं) पर app टूटता नहीं, साफ़
// Hindi संदेश मिलता है। असली सूचना AstroServ भेजता है;
// यहाँ सिर्फ़ subscription BFF (/api/push/*) तक जाता है।
// ─────────────────────────────────────────────────────────────

export type PushPrefs = {
  /** सुबह का पंचांग — रोज़ सुबह 7:00 */
  panchang: boolean;
  /** व्रत-त्योहार याद — एक दिन पहले शाम 7:00 */
  vrat: boolean;
  /** संध्या आरती — रोज़ शाम 6:30 */
  aarti: boolean;
};

export const PUSH_PREF_KEYS = ["panchang", "vrat", "aarti"] as const;
export type PushPrefKey = (typeof PUSH_PREF_KEYS)[number];

/** शुरुआत में सब बंद — बिना अनुमति/चुनाव कोई सूचना नहीं। */
export const DEFAULT_PUSH_PREFS: PushPrefs = {
  panchang: false,
  vrat: false,
  aarti: false,
};

/** Permission sheet से "सूचना चालू करें" = तीनों चालू। */
export const ALL_PUSH_PREFS_ON: PushPrefs = {
  panchang: true,
  vrat: true,
  aarti: true,
};

export function normalizePushPrefs(v: unknown): PushPrefs {
  if (!v || typeof v !== "object" || Array.isArray(v)) {
    return { ...DEFAULT_PUSH_PREFS };
  }
  const p = v as Partial<Record<PushPrefKey, unknown>>;
  return {
    panchang: p.panchang === true,
    vrat: p.vrat === true,
    aarti: p.aarti === true,
  };
}

export function anyPushPrefOn(prefs: PushPrefs): boolean {
  return PUSH_PREF_KEYS.some((k) => prefs[k]);
}

export function withPushPref(prefs: PushPrefs, key: PushPrefKey, on: boolean): PushPrefs {
  return { ...prefs, [key]: on };
}

/** "अभी नहीं" पर 7 दिन चुप — बार-बार नहीं पूछेंगे। */
export const PUSH_PROMPT_SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;

export function pushPromptSnoozeUntil(now: number): number {
  return now + PUSH_PROMPT_SNOOZE_MS;
}

export type PushSupport = "supported" | "unsupported" | "ios-not-installed";
export type PushPermission = "granted" | "denied" | "default" | "unsupported";

/**
 * Support का नियम, injectable ताकि test हो सके।
 * iOS पर web-push सिर्फ़ होम-स्क्रीन से install किए ऐप में चलता
 * है (Safari tab में PushManager नहीं मिलता) — उसे अलग हालत
 * रखते हैं ताकि सही मार्गदर्शन दिखे, "unsupported" न कहें।
 */
export function detectPushSupport(env: {
  hasServiceWorker: boolean;
  hasPushManager: boolean;
  hasNotification: boolean;
  isIOS: boolean;
  isStandalone: boolean;
}): PushSupport {
  if (env.hasServiceWorker && env.hasPushManager && env.hasNotification) {
    return "supported";
  }
  if (env.isIOS && !env.isStandalone) return "ios-not-installed";
  return "unsupported";
}

/**
 * Permission sheet कब दिखे — सही समय पर ही:
 * logged-in हो, या कुंडली सहेजी हो, या streak >= 3 हो।
 * अनुमति पहले से मिली/मना हो, support न हो, snooze चल रहा हो,
 * या login prompt दिख रहा हो (एक समय पर एक ही prompt,
 * login पहले) तो कभी नहीं।
 */
export function decidePushPrompt(input: {
  support: PushSupport;
  permission: PushPermission;
  snoozeUntil: number;
  now: number;
  loggedIn: boolean;
  hasSavedKundli: boolean;
  streak: number;
  loginPromptVisible: boolean;
}): boolean {
  if (input.support !== "supported") return false;
  if (input.permission !== "default") return false;
  if (input.now < input.snoozeUntil) return false;
  if (input.loginPromptVisible) return false;
  return input.loggedIn || input.hasSavedKundli || input.streak >= 3;
}

/** VAPID public key (base64url) -> applicationServerKey के bytes. */
export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const cleaned = base64String.trim();
  if (!cleaned || !/^[A-Za-z0-9\-_]+={0,2}$/.test(cleaned)) {
    throw new Error("VAPID key सही नहीं है");
  }
  const padding = "=".repeat((4 - (cleaned.length % 4)) % 4);
  const base64 = (cleaned + padding).replace(/-/g, "+").replace(/_/g, "/");
  let raw: string;
  try {
    raw = atob(base64);
  } catch {
    throw new Error("VAPID key सही नहीं है");
  }
  const output = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) output[i] = raw.charCodeAt(i);
  return output;
}

/** असली VAPID public key: 65 byte, uncompressed EC point (0x04…). */
export function isValidVapidPublicKey(key: unknown): key is string {
  if (typeof key !== "string" || !key.trim()) return false;
  try {
    const bytes = urlBase64ToUint8Array(key);
    return bytes.length === 65 && bytes[0] === 0x04;
  } catch {
    return false;
  }
}

// ── Browser वाले काम (सिर्फ़ client पर बुलाएँ) ─────────────────

export type PushCityInput = {
  id?: string;
  nameHi?: string;
  nameEn?: string;
  state?: string;
  lat: number;
  lon: number;
  timezone?: string;
} | null;

export type PushResult =
  | { ok: true }
  | {
      ok: false;
      reason:
        | "unsupported"
        | "ios-not-installed"
        | "denied"
        | "dismissed"
        | "not-configured"
        | "server"
        | "error";
      message: string;
    };

const MSG = {
  unsupported:
    "इस ब्राउज़र में सूचना समर्थित नहीं है — Chrome में ऐप खोलकर या होम स्क्रीन पर जोड़कर प्रयास करें।",
  ios: "iPhone पर सूचना के लिए ऐप को होम स्क्रीन पर जोड़ें, फिर वहाँ से खोलकर सूचना चालू करें।",
  denied:
    "सूचना की अनुमति बंद है — फोन/ब्राउज़र की सेटिंग में इस साइट के लिए सूचना अनुमति चालू करें।",
  dismissed: "अनुमति नहीं मिली — जब चाहें प्रोफ़ाइल से सूचना चालू कर सकते हैं।",
  notConfigured: "सूचना सेवा जल्द चालू होगी — आपकी पसंद सहेज ली गई है।",
  server: "सर्वर से संपर्क नहीं हो पाया — थोड़ी देर बाद फिर प्रयास करें।",
} as const;

export function getPushSupport(): PushSupport {
  if (typeof window === "undefined") return "unsupported";
  const nav = navigator as Navigator & { standalone?: boolean };
  return detectPushSupport({
    hasServiceWorker: "serviceWorker" in navigator,
    hasPushManager: "PushManager" in window,
    hasNotification: "Notification" in window,
    isIOS: /iphone|ipad|ipod/i.test(navigator.userAgent),
    isStandalone:
      window.matchMedia("(display-mode: standalone)").matches ||
      nav.standalone === true,
  });
}

/** Install kiya hua app (standalone) hai ya browser tab — push
 *  delivery install wale app mein zyada pakki hoti hai, isliye
 *  permission card wahi salah deta hai. */
export function isStandaloneApp(): boolean {
  if (typeof window === "undefined") return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    nav.standalone === true
  );
}

export function getPushPermission(): PushPermission {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

function deviceTimezone(city: PushCityInput): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || city?.timezone || "Asia/Kolkata";
  } catch {
    return city?.timezone || "Asia/Kolkata";
  }
}

function cityPayload(city: PushCityInput): Record<string, unknown> | null {
  if (!city) return null;
  return {
    ...(city.id ? { id: city.id } : {}),
    ...(city.nameHi ? { nameHi: city.nameHi } : {}),
    ...(city.nameEn ? { nameEn: city.nameEn } : {}),
    ...(city.state ? { state: city.state } : {}),
    lat: city.lat,
    lon: city.lon,
    ...(city.timezone ? { timezone: city.timezone } : {}),
  };
}

async function postPush(
  path: string,
  body: Record<string, unknown>
): Promise<PushResult> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    return { ok: false, reason: "server", message: MSG.server };
  }
  if (res.ok) return { ok: true };
  let message: string = MSG.server;
  try {
    const data = (await res.json()) as { error?: unknown };
    if (typeof data.error === "string" && data.error.trim()) message = data.error;
  } catch {
    /* Hindi default ही रहेगा */
  }
  return {
    ok: false,
    reason: res.status === 503 || res.status === 501 ? "not-configured" : "server",
    message,
  };
}

/**
 * VAPID public key: पहले build-time env, वरना BFF से।
 * Key public होती है (secret नहीं) — private key AstroServ पर रहती है।
 */
export async function fetchVapidPublicKey(): Promise<string | null> {
  const fromEnv = (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "").trim();
  if (isValidVapidPublicKey(fromEnv)) return fromEnv;
  try {
    const res = await fetch("/api/push/vapid-public-key", { cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()) as Record<string, unknown>;
    for (const key of ["publicKey", "vapidPublicKey", "key"]) {
      if (isValidVapidPublicKey(data[key])) return data[key] as string;
    }
    return null;
  } catch {
    return null;
  }
}

async function pushRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (!("serviceWorker" in navigator)) return null;
  const existing = await navigator.serviceWorker.getRegistration("/");
  if (existing) return existing;
  // User ने खुद सूचना चालू की है, इसलिए SW यहीं register करना
  // ठीक है (production में Chrome पहले से register करता है)।
  try {
    return await navigator.serviceWorker.register("/sw.js");
  } catch {
    return null;
  }
}

export async function getExistingPushSubscription(): Promise<PushSubscription | null> {
  if (getPushSupport() !== "supported") return null;
  try {
    const reg = await navigator.serviceWorker.getRegistration("/");
    if (!reg) return null;
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

function sameKey(a: ArrayBuffer | null | undefined, b: Uint8Array): boolean {
  if (!a || a.byteLength !== b.length) return false;
  const bytes = new Uint8Array(a);
  return bytes.every((v, i) => v === b[i]);
}

/**
 * अनुमति माँगकर (ज़रूरत हो तो) subscribe करें और subscription +
 * prefs + timezone + default शहर BFF को भेजें।
 * Server अभी तैयार न हो (503) तो browser subscription बना रहता
 * है — बाद में यही call दोबारा चलने पर जुड़ जाएगा।
 */
export async function subscribeToPush(input: {
  prefs: PushPrefs;
  city: PushCityInput;
}): Promise<PushResult> {
  const support = getPushSupport();
  if (support === "ios-not-installed") {
    return { ok: false, reason: "ios-not-installed", message: MSG.ios };
  }
  if (support !== "supported") {
    return { ok: false, reason: "unsupported", message: MSG.unsupported };
  }

  let permission = Notification.permission;
  if (permission === "default") {
    try {
      permission = await Notification.requestPermission();
    } catch {
      return { ok: false, reason: "error", message: MSG.dismissed };
    }
  }
  if (permission === "denied") {
    return { ok: false, reason: "denied", message: MSG.denied };
  }
  if (permission !== "granted") {
    return { ok: false, reason: "dismissed", message: MSG.dismissed };
  }

  const vapidKey = await fetchVapidPublicKey();
  if (!vapidKey) {
    return { ok: false, reason: "not-configured", message: MSG.notConfigured };
  }

  const reg = await pushRegistration();
  if (!reg) return { ok: false, reason: "error", message: MSG.server };
  await navigator.serviceWorker.ready.catch(() => undefined);

  const applicationServerKey = urlBase64ToUint8Array(vapidKey);
  let subscription: PushSubscription;
  try {
    const existing = await reg.pushManager.getSubscription();
    if (existing && !sameKey(existing.options.applicationServerKey, applicationServerKey)) {
      // VAPID key बदल गई हो तो पुराना subscription हटाकर नया बनाएँ।
      await existing.unsubscribe().catch(() => false);
    }
    subscription =
      (existing && sameKey(existing.options.applicationServerKey, applicationServerKey)
        ? existing
        : null) ??
      (await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey,
      }));
  } catch {
    return {
      ok: false,
      reason: "error",
      message: "सूचना चालू नहीं हो पाई — थोड़ी देर बाद फिर प्रयास करें।",
    };
  }

  return postPush("/api/push/subscribe", {
    subscription: subscription.toJSON(),
    prefs: input.prefs,
    timezone: deviceTimezone(input.city),
    city: cityPayload(input.city),
  });
}

/**
 * Prefs बदलना: कोई एक चालू हो तो subscription पक्का करके भेजें;
 * सब बंद हों तो subscription रखा रहता है, सिर्फ़ prefs बंद
 * जाते हैं (फिर चालू करना आसान, सूचना फिर भी नहीं आएगी)।
 */
export async function updatePushPrefs(input: {
  prefs: PushPrefs;
  city: PushCityInput;
}): Promise<PushResult> {
  if (anyPushPrefOn(input.prefs) && getPushPermission() === "granted") {
    return subscribeToPush(input);
  }
  const existing = await getExistingPushSubscription();
  if (!existing) return { ok: true }; // server पर कुछ है ही नहीं
  return postPush("/api/push/prefs", {
    endpoint: existing.endpoint,
    prefs: input.prefs,
    timezone: deviceTimezone(input.city),
    city: cityPayload(input.city),
  });
}

/** पूरी तरह हटाना: server को बताकर browser subscription भी हटाएँ। */
export async function unsubscribeFromPush(): Promise<PushResult> {
  const existing = await getExistingPushSubscription();
  if (!existing) return { ok: true };
  const server = await postPush("/api/push/unsubscribe", {
    endpoint: existing.endpoint,
  });
  // User की इच्छा सबसे ऊपर — server न मिले तब भी browser से हटाएँ।
  await existing.unsubscribe().catch(() => false);
  return server;
}
