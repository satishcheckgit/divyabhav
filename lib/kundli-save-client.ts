// ─────────────────────────────────────────────────────────────
// Saved kundli ka client engine — sirf browser. Saari call apne
// BFF (/api/app-auth/kundlis*) ko, token HttpOnly cookie mein.
// Server list asal hai; phone cache offline/fallback ke liye.
// ─────────────────────────────────────────────────────────────
import { useStore } from "./store";
import {
  birthHash, decideSave, parseKundliResponse, parseKundlisResponse,
  primaryKundli, upsertSavedKundli,
  type PendingKundliSave, type SavedKundli,
} from "./kundli-save";

export const KUNDLI_FULL_MESSAGE =
  "5 कुंडली पूरी हो गईं — नई जोड़ने के लिए पहले कोई एक हटाएँ। आपकी यह कुंडली नीचे दिख रही है।";

type ApiResult = { ok: boolean; status: number; data: unknown };

async function api(
  path: string,
  init?: { method?: string; body?: unknown }
): Promise<ApiResult> {
  try {
    const res = await fetch(path, {
      method: init?.method ?? "GET",
      credentials: "same-origin",
      headers: init?.body !== undefined ? { "content-type": "application/json" } : undefined,
      body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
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

/** Server list laakar cache taaza karo; fail ho toh cache hi jawab. */
export async function fetchSavedKundlis(): Promise<SavedKundli[]> {
  const res = await api("/api/app-auth/kundlis");
  if (!res.ok) return useStore.getState().savedKundlis;
  const list = parseKundlisResponse(res.data);
  useStore.getState().setSavedKundlis(list);
  return list;
}

export type SaveOutcome =
  | { status: "saved"; kundli: SavedKundli | null }
  | { status: "updated"; kundli: SavedKundli | null }
  | { status: "full"; message: string }
  | { status: "error"; message: string };

/**
 * Kundli khate mein save karo. Wahi janm pehle se ho toh PATCH se
 * taaza (dup nahi); 5 bhare hon toh "full" — result phir bhi
 * screen par rehta hai, caller sandesh dikhata hai.
 */
export async function saveKundliToAccount(
  pending: PendingKundliSave
): Promise<SaveOutcome> {
  const list = await fetchSavedKundlis();
  const decision = decideSave(list, pending.birth);
  if (decision.action === "full") {
    return { status: "full", message: KUNDLI_FULL_MESSAGE };
  }
  const res =
    decision.action === "update"
      ? await api(`/api/app-auth/kundlis/${encodeURIComponent(decision.id)}`, {
          method: "PATCH",
          body: { label: pending.label, birth: pending.birth, result: pending.result },
        })
      : await api("/api/app-auth/kundlis", {
          method: "POST",
          body: {
            label: pending.label,
            birth: pending.birth,
            result: pending.result,
            ...(pending.isPrimary !== undefined ? { isPrimary: pending.isPrimary } : {}),
          },
        });
  if (!res.ok) {
    // Backend ne 5-poori kaha (cache purana tha) — wahi sandesh.
    if (res.status === 409 || res.status === 422) {
      return { status: "full", message: hindiError(res.data, KUNDLI_FULL_MESSAGE) };
    }
    return {
      status: "error",
      message: hindiError(res.data, "कुंडली सुरक्षित नहीं हो पाई — फिर से प्रयास करें।"),
    };
  }
  const saved = parseKundliResponse(res.data);
  if (saved) {
    useStore.getState().setSavedKundlis(
      upsertSavedKundli(useStore.getState().savedKundlis, saved)
    );
  } else {
    await fetchSavedKundlis();
  }
  // Pending wahi kundli thi toh kataar saaf.
  const current = useStore.getState().pendingKundliSave;
  if (current && birthHash(current.birth) === birthHash(pending.birth)) {
    useStore.getState().setPendingKundliSave(null);
  }
  return { status: decision.action === "update" ? "updated" : "saved", kundli: saved };
}

/**
 * Login pakka hote hi: pending kundli bina dobara banaye khate
 * mein, phir list taaza. Fail ho toh pending rehti hai (agli baar
 * phir koshish), 5-poori ho toh sandesh dekar kataar saaf.
 */
export async function autoSavePendingKundli(): Promise<void> {
  const s = useStore.getState();
  if (s.authStatus !== "logged-in") return;
  const pending = s.pendingKundliSave;
  if (!pending) {
    await fetchSavedKundlis();
    return;
  }
  const outcome = await saveKundliToAccount(pending);
  if (outcome.status === "saved" || outcome.status === "updated") {
    useStore.getState().showToast("🙏 कुंडली सुरक्षित हो गई");
  } else if (outcome.status === "full") {
    useStore.getState().setPendingKundliSave(null);
    useStore.getState().showToast(outcome.message);
  }
  // error: pending rehti hai, net aane par agli baar chadh jayegi
}

export async function makePrimaryKundli(id: string): Promise<boolean> {
  const res = await api(`/api/app-auth/kundlis/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: { isPrimary: true },
  });
  const s = useStore.getState();
  if (!res.ok) {
    s.showToast(hindiError(res.data, "मुख्य कुंडली नहीं बदल पाई — फिर से प्रयास करें।"));
    return false;
  }
  const saved = parseKundliResponse(res.data);
  if (saved) s.setSavedKundlis(upsertSavedKundli(s.savedKundlis, saved));
  else await fetchSavedKundlis();
  syncProfileFromPrimary();
  s.showToast("मुख्य कुंडली बदल गई");
  return true;
}

export async function deleteSavedKundli(id: string): Promise<boolean> {
  const res = await api(`/api/app-auth/kundlis/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  const s = useStore.getState();
  if (!res.ok) {
    s.showToast(hindiError(res.data, "कुंडली नहीं हट पाई — फिर से प्रयास करें।"));
    return false;
  }
  s.setSavedKundlis(s.savedKundlis.filter((k) => k.id !== id));
  await fetchSavedKundlis();
  syncProfileFromPrimary();
  s.showToast("कुंडली हटा दी गई");
  return true;
}

/** Mukhya kundli ka saar profile/rashifal par bhi dikhe. */
export function syncProfileFromPrimary(): void {
  const s = useStore.getState();
  const primary = primaryKundli(s.savedKundlis);
  if (!primary) return;
  s.setProfileKundli({
    name: primary.birth.name ?? primary.label,
    birthDate: primary.birth.birthDate,
    birthTime: primary.birth.birthTime,
    place: primary.birth.birthPlace,
    lagna: primary.result.lagna,
    moonSign: primary.result.moonSign,
    nakshatra: primary.result.nakshatra,
    source: "astroserv",
    lat: primary.birth.lat,
    lon: primary.birth.lon,
  });
}
