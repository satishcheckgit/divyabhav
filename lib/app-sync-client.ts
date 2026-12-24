// ─────────────────────────────────────────────────────────────
// Login/sync engine — SIRF browser mein chalta hai (Chrome ka
// AuthSync ise ek baar shuru karta hai).
//
// Vyavhaar (plan section 6-7):
//  - Guest: kuch nahi hota, app pehle jaisa local chalta hai
//  - Login/restore: pehli baar phone ka data import, phir server
//    profile/activity local par (ginati badi wali, kabhi ghatti nahi)
//  - Naam/city/rashi/dark badlav: turant screen par, peeche
//    debounced PATCH; fail ho toh kataar (queue) mein, net aate hi chadhe
//  - Ghanti/jaap: badhaav kataar mein jama, batch mein POST
//  - Kundli bane (asli wali) toh PUT se server par save
// Token yahan kabhi nahi aata — woh HttpOnly cookie mein hai,
// saari call apne BFF (/api/app-auth/*) ko jaati hain.
// ─────────────────────────────────────────────────────────────
import { CITY_COOKIE, FALLBACK_CITIES, serializeCityCookie } from "./city";
import { RASHIS } from "./data";
import { useStore } from "./store";
import {
  createDebouncer,
  diffProfilePatch,
  emptyQueue,
  flushQueue,
  importPayloadFromLocal,
  jaapParts,
  kundliPayloadFromLocal,
  mergeActivity,
  normalizeActivity,
  normalizeMeData,
  parseQueue,
  profileApplyFromServer,
  profilePatchFromLocal,
  queueHasWork,
  totalJaapOf,
  type LocalSnapshot,
  type MeData,
  type SyncQueue,
} from "./app-sync";
import { autoSavePendingKundli } from "./kundli-save-client";

const QUEUE_KEY = "divya-bhakti-sync-queue";
const importFlagKey = (userId: string) => `divya-bhakti-imported-${userId}`;
const RASHI_SLUGS = RASHIS.map((r) => r.slug);

let initialized = false;
let establishedUserId: string | null = null;
let currentUserId: string | null = null;
let applyingServer = false;
let queue: SyncQueue | null = null;
let flushing: Promise<void> | null = null;
let retryTimer: ReturnType<typeof setTimeout> | undefined;

// Aakhri jaani hui sthiti — badlav pehchanna aur server se aaya
// data wapas server ko na bhejna, dono isi se hota hai.
let lastBell = 0;
let lastTotalJaap = 0;
let lastProfileJson = "";
let lastKundliJson = "";

type ApiResult = { ok: boolean; status: number; data: unknown };

async function api(path: string, init?: { method?: string; body?: unknown }): Promise<ApiResult> {
  try {
    const res = await fetch(path, {
      method: init?.method ?? "GET",
      credentials: "same-origin",
      headers: init?.body !== undefined ? { "content-type": "application/json" } : undefined,
      body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
    let data: unknown = null;
    try { data = await res.json(); } catch { data = null; }
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: null };
  }
}

function hindiError(data: unknown, fallback: string): string {
  if (data && typeof data === "object") {
    const e = (data as Record<string, unknown>).error;
    if (typeof e === "string" && e) return e;
  }
  return fallback;
}

function snapshot(): LocalSnapshot {
  const s = useStore.getState();
  return {
    userName: s.userName,
    city: s.city,
    myRashiSlug: s.myRashiSlug,
    dark: s.dark,
    profileKundli: s.profileKundli,
    bellCount: s.bellCount,
    jaap: s.jaap,
    jaapRounds: s.jaapRounds,
    activityDates: s.activityDates,
    bookings: s.bookings,
  };
}

function refreshTrackers(): void {
  const s = snapshot();
  lastBell = s.bellCount;
  lastTotalJaap = totalJaapOf(s.jaap, s.jaapRounds);
  lastProfileJson = JSON.stringify(profilePatchFromLocal(s));
  lastKundliJson = JSON.stringify(s.profileKundli);
}

function saveQueue(): void {
  if (!queue) return;
  try {
    if (queueHasWork(queue)) localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
    else localStorage.removeItem(QUEUE_KEY);
  } catch { /* storage band ho toh kataar sirf memory mein */ }
}

function loadQueue(userId: string): SyncQueue {
  let raw: string | null = null;
  try { raw = localStorage.getItem(QUEUE_KEY); } catch { raw = null; }
  return parseQueue(raw, userId);
}

function setSync(status: "idle" | "syncing" | "synced" | "pending" | "error"): void {
  useStore.getState().setSyncStatus(
    status,
    status === "synced" ? Date.now() : undefined
  );
}

function sessionExpired(): void {
  establishedUserId = null;
  currentUserId = null;
  useStore.getState().setAuth(null, "guest");
  setSync("idle");
  useStore.getState().showToast("लॉगिन की अवधि समाप्त हो गई है — फिर से लॉगिन करें।");
}

/** Server profile/activity ko local store par lagao (loop-safe). */
function applyServerData(me: MeData, opts: { applyProfile: boolean }): void {
  const s = useStore.getState();
  const local = snapshot();
  applyingServer = true;
  try {
    const partial: Record<string, unknown> = {};
    if (opts.applyProfile) {
      const nameIsDefault = !local.userName.trim() || local.userName.trim() === "सत्य";
      const applied = profileApplyFromServer(me.profile, {
        validRashiSlugs: RASHI_SLUGS,
        fallbackName: nameIsDefault ? me.user?.name : undefined,
      });
      // Kundli PUT kataar mein ho toh local kundli nayi hai — server
      // wali purani use na mitaaye.
      if (queue?.kundli) delete applied.profileKundli;
      Object.assign(partial, applied);
      if (applied.city) {
        document.cookie =
          `${CITY_COOKIE}=${serializeCityCookie(applied.city)}; path=/; ` +
          `max-age=${60 * 60 * 24 * 365}; samesite=lax`;
      }
    }
    const merged = mergeActivity(
      {
        bellCount: local.bellCount,
        totalJaap: totalJaapOf(local.jaap, local.jaapRounds),
        activityDates: local.activityDates,
      },
      me.activity
    );
    partial.bellCount = merged.bellCount;
    Object.assign(partial, jaapParts(merged.totalJaap));
    partial.activityDates = merged.activityDates;
    useStore.setState(partial as Partial<typeof s>);

    // Local ginati server se aage ho toh badhaav upar bhejo —
    // kataar mein pehle se pada hissa dobara na jude.
    if (queue) {
      queue.bell += Math.max(0, merged.pushBell - queue.bell);
      queue.jaap += Math.max(0, merged.pushJaap - queue.jaap);
      saveQueue();
    }
  } finally {
    applyingServer = false;
    refreshTrackers();
  }
}

async function flushQueueNow(): Promise<void> {
  if (!currentUserId || !queue || !queueHasWork(queue)) return;
  if (flushing) return flushing;
  const activeQueue = queue;
  const snapQ: SyncQueue = { ...activeQueue };
  setSync("syncing");
  let saw401 = false;
  flushing = (async () => {
    const left = await flushQueue(snapQ, async (kind, payload) => {
      const res =
        kind === "bell" || kind === "jaap"
          ? await api("/api/app-auth/activity", {
              method: "POST",
              body: { kind, count: (payload as { count: number }).count },
            })
          : kind === "profile"
            ? await api("/api/app-auth/profile", { method: "PATCH", body: payload })
            : await api("/api/app-auth/kundli", { method: "PUT", body: payload });
      if (res.status === 401) saw401 = true;
      return res.ok;
    });
    // Beech mein jude naye tap/edit bache rahein, bheja hua ghate.
    activeQueue.bell = Math.max(0, activeQueue.bell - (snapQ.bell - left.bell));
    activeQueue.jaap = Math.max(0, activeQueue.jaap - (snapQ.jaap - left.jaap));
    if (activeQueue.profile === snapQ.profile) activeQueue.profile = left.profile;
    if (activeQueue.kundli === snapQ.kundli) activeQueue.kundli = left.kundli;
    saveQueue();
  })();
  try {
    await flushing;
  } finally {
    flushing = null;
  }
  if (saw401) { sessionExpired(); return; }
  if (queue && queueHasWork(queue)) {
    setSync(typeof navigator !== "undefined" && !navigator.onLine ? "pending" : "error");
    clearTimeout(retryTimer);
    retryTimer = setTimeout(() => { void flushQueueNow(); }, 30_000);
  } else {
    setSync("synced");
  }
}

const flushSoon = createDebouncer(() => { void flushQueueNow(); }, 900);

/**
 * Session pakka hone par: pehli baar import, phir server data
 * local par, phir kataar khaali karne ki koshish.
 */
async function establishSession(me: MeData): Promise<void> {
  const user = me.user;
  if (!user) return;
  const userId = user.id || user.email;
  currentUserId = userId;
  useStore.getState().setAuth(user, "logged-in");
  queue = loadQueue(userId);
  setSync("syncing");

  let profile = me.profile;
  let activity = me.activity;
  let applyProfile = true;
  let importPending = false;

  let imported = false;
  try { imported = localStorage.getItem(importFlagKey(userId)) === "1"; } catch { imported = false; }

  if (!imported) {
    // Pehla login: phone ka purana data (apply se PEHLE ka snapshot)
    // server par chadhao; server samajhdaari se mila kar jawab dega.
    const res = await api("/api/app-auth/import", {
      method: "POST",
      body: importPayloadFromLocal(snapshot()),
    });
    if (res.status === 401) { sessionExpired(); return; }
    if (res.ok) {
      try { localStorage.setItem(importFlagKey(userId), "1"); } catch { /* ignore */ }
      const merged = normalizeMeData(res.data, FALLBACK_CITIES);
      profile = merged.profile ?? profile;
      activity = merged.activity ?? activity;
      // Import mein ginati/profile/kundli sab chadh gaya —
      // kataar ka purana hissa ab dobara na chadhe.
      queue = emptyQueue(userId);
      saveQueue();
    } else {
      importPending = true; // agli baar phir koshish hogi
    }
  } else if (queue.profile) {
    // Offline edit kataar mein hai: pehle woh chadhao, server ka
    // purana profile local edit ko na mitaaye.
    const res = await api("/api/app-auth/profile", { method: "PATCH", body: queue.profile });
    if (res.status === 401) { sessionExpired(); return; }
    if (res.ok) {
      queue.profile = null;
      saveQueue();
      profile = normalizeMeData(res.data, FALLBACK_CITIES).profile ?? profile;
    } else {
      applyProfile = false;
    }
  }

  if (!activity) {
    const res = await api("/api/app-auth/activity");
    if (res.status === 401) { sessionExpired(); return; }
    if (res.ok) activity = normalizeActivity(res.data);
  }

  applyServerData({ user, profile, activity, isNewUser: me.isNewUser }, { applyProfile });
  establishedUserId = userId;

  // Login se pehle bani kundli bina dobara banaye khate mein,
  // aur saved list taaza (peeche, screen nahi rukti).
  void autoSavePendingKundli();

  if (queue && queueHasWork(queue)) {
    setSync("pending");
    void flushQueueNow();
  } else {
    setSync(importPending ? "pending" : "synced");
  }
}

async function restoreSession(): Promise<void> {
  const res = await api("/api/app-auth/me");
  if (res.ok) {
    const me = normalizeMeData(res.data, FALLBACK_CITIES);
    if (me.user) { await establishSession(me); return; }
    useStore.getState().setAuth(null, "guest");
    return;
  }
  if (res.status === 401) {
    currentUserId = null;
    establishedUserId = null;
    useStore.getState().setAuth(null, "guest");
    setSync("idle");
    return;
  }
  // Backend band/net nahi: pehle se login dikh raha ho toh waisa hi
  // rakho (kataar mein badlav jama hote rahenge), warna guest.
  const s = useStore.getState();
  if (s.authUser) {
    currentUserId = s.authUser.id || s.authUser.email;
    queue = loadQueue(currentUserId);
    s.setAuth(s.authUser, "logged-in");
    setSync("pending");
  } else {
    s.setAuth(null, "guest");
  }
}

/** Store badlav dekho: ginati kataar mein, profile PATCH kataar mein. */
function watchStore(): void {
  useStore.subscribe((state) => {
    if (applyingServer) return;
    const loggedIn = !!currentUserId && state.authStatus === "logged-in";
    if (!loggedIn || !queue) { refreshTrackers(); return; }

    let queued = false;
    const bellDelta = state.bellCount - lastBell;
    if (bellDelta > 0) { queue.bell += bellDelta; queued = true; }
    lastBell = state.bellCount;

    const totalJaap = totalJaapOf(state.jaap, state.jaapRounds);
    const jaapDelta = totalJaap - lastTotalJaap;
    if (jaapDelta > 0) { queue.jaap += jaapDelta; queued = true; }
    lastTotalJaap = totalJaap;

    const snap = snapshot();
    const nextPatch = profilePatchFromLocal(snap);
    const profileJson = JSON.stringify(nextPatch);
    if (profileJson !== lastProfileJson) {
      const prevPatch = lastProfileJson
        ? (JSON.parse(lastProfileJson) as typeof nextPatch)
        : {};
      lastProfileJson = profileJson;
      // Sirf badla hua field kataar mein (purane pending ke upar jodkar)
      queue.profile = { ...queue.profile, ...diffProfilePatch(prevPatch, nextPatch) };
      queued = true;
    }

    const kundliJson = JSON.stringify(state.profileKundli);
    if (kundliJson !== lastKundliJson) {
      lastKundliJson = kundliJson;
      // Sirf asli kundli server par — namuna kundli khate mein nahi.
      if (state.profileKundli && state.profileKundli.source === "astroserv") {
        queue.kundli = kundliPayloadFromLocal(state.profileKundli, state.city);
        queued = true;
      }
    }

    if (queued) {
      saveQueue();
      setSync("pending");
      flushSoon.call();
    }
  });
}

/** Ek baar shuru karo (layout ke AuthSync se). Guest par halka hai. */
export function initAuthSync(): void {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  refreshTrackers();
  watchStore();
  window.addEventListener("online", () => {
    if (establishedUserId) { void flushQueueNow(); void autoSavePendingKundli(); }
    else void restoreSession();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && establishedUserId) {
      void flushQueueNow();
    }
  });
  void restoreSession();
}

/** Google button se mila idToken BFF ko do; galti par Hindi sandesh. */
export async function loginWithGoogleIdToken(idToken: string): Promise<void> {
  const res = await api("/api/app-auth/google", { method: "POST", body: { idToken } });
  if (!res.ok) {
    throw new Error(hindiError(res.data, "लॉगिन नहीं हो पाया — फिर से प्रयास करें।"));
  }
  const me = normalizeMeData(res.data, FALLBACK_CITIES);
  if (!me.user) throw new Error("लॉगिन सेवा से अधूरा जवाब मिला — फिर से प्रयास करें।");
  await establishSession(me);
  useStore.getState().showToast(
    me.isNewUser ? "🙏 स्वागत है! आपका खाता बन गया" : "🙏 फिर से स्वागत है!"
  );
}

/** Profile ke "फिर प्रयास करें" se: kataar chadhao ya session phir dekho. */
export function retrySync(): void {
  if (establishedUserId) void flushQueueNow();
  else void restoreSession();
}

export async function logout(): Promise<void> {
  await api("/api/app-auth/logout", { method: "POST", body: {} });
  establishedUserId = null;
  currentUserId = null;
  queue = null;
  useStore.getState().setSavedKundlis([]);
  useStore.getState().setAuth(null, "guest");
  setSync("idle");
  refreshTrackers();
  useStore.getState().showToast("लॉगआउट हो गया — डेटा इस फ़ोन में सुरक्षित है।");
}

export async function deleteAccount(): Promise<void> {
  const res = await api("/api/app-auth/me", { method: "DELETE" });
  if (!res.ok) {
    throw new Error(hindiError(res.data, "खाता नहीं मिट पाया — फिर से प्रयास करें।"));
  }
  const userId = currentUserId;
  establishedUserId = null;
  currentUserId = null;
  queue = null;
  try {
    localStorage.removeItem(QUEUE_KEY);
    if (userId) localStorage.removeItem(importFlagKey(userId));
  } catch { /* ignore */ }
  useStore.getState().setSavedKundlis([]);
  useStore.getState().setAuth(null, "guest");
  setSync("idle");
  refreshTrackers();
  useStore.getState().showToast("आपका खाता और सर्वर डेटा मिटा दिया गया है।");
}
