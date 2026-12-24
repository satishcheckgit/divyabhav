"use client";
// Profile ka khata card: Google login (Google Identity Services),
// login sthiti, sync sthiti, logout aur khata mitana.
// NEXT_PUBLIC_GOOGLE_CLIENT_ID na ho toh login band rehta hai aur
// guest app pehle jaisa chalta hai — card sirf soochna deta hai.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import {
  deleteAccount,
  loginWithGoogleIdToken,
  logout,
  retrySync,
} from "@/lib/app-sync-client";

const GOOGLE_CLIENT_ID = (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "").trim();
const GIS_SRC = "https://accounts.google.com/gsi/client";

type GisId = {
  initialize: (cfg: {
    client_id: string;
    callback: (res: { credential?: string }) => void;
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
  }) => void;
  renderButton: (
    el: HTMLElement,
    opts: Record<string, string | number>
  ) => void;
};

declare global {
  interface Window {
    google?: { accounts: { id: GisId } };
  }
}

let gisPromise: Promise<GisId> | null = null;
function loadGis(): Promise<GisId> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  gisPromise ??= new Promise<GisId>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = GIS_SRC;
    script.async = true;
    script.onload = () => {
      if (window.google?.accounts?.id) resolve(window.google.accounts.id);
      else reject(new Error("gis"));
    };
    script.onerror = () => { gisPromise = null; reject(new Error("gis")); };
    document.head.appendChild(script);
  });
  return gisPromise;
}

const SYNC_TEXT: Record<string, string> = {
  idle: "डेटा सुरक्षित है",
  syncing: "सिंक हो रहा है…",
  synced: "सब कुछ सहेजा गया है",
  pending: "कुछ बदलाव बाकी हैं — नेट आते ही सिंक हो जाएँगे",
  error: "सिंक नहीं हो पाया — बदलाव फ़ोन में सुरक्षित हैं",
};

export default function AuthCard() {
  const authUser = useStore((s) => s.authUser);
  const authStatus = useStore((s) => s.authStatus);
  const syncStatus = useStore((s) => s.syncStatus);
  const lastSyncedAt = useStore((s) => s.lastSyncedAt);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const buttonRef = useRef<HTMLDivElement>(null);

  const loggedIn = authStatus === "logged-in" && authUser;
  const showGoogleButton = !loggedIn && authStatus === "guest" && !!GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!showGoogleButton || !buttonRef.current) return;
    let cancelled = false;
    loadGis()
      .then((gis) => {
        if (cancelled || !buttonRef.current) return;
        gis.initialize({
          client_id: GOOGLE_CLIENT_ID,
          auto_select: false,
          cancel_on_tap_outside: true,
          callback: (res) => {
            if (!res.credential) {
              setError("Google लॉगिन पूरा नहीं हुआ — फिर से प्रयास करें।");
              return;
            }
            setBusy(true);
            setError("");
            loginWithGoogleIdToken(res.credential)
              .catch((e: Error) => setError(e.message))
              .finally(() => setBusy(false));
          },
        });
        const width = Math.max(
          220,
          Math.min(400, Math.floor(buttonRef.current.clientWidth) || 280)
        );
        buttonRef.current.replaceChildren();
        gis.renderButton(buttonRef.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "pill",
          logo_alignment: "left",
          locale: "hi",
          width,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setError("Google लॉगिन लोड नहीं हो पाया — नेट देखकर फिर खोलें।");
        }
      });
    return () => { cancelled = true; };
  }, [showGoogleButton]);

  const run = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await fn();
      setConfirmDelete(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "कुछ गड़बड़ हुई — फिर से प्रयास करें।");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="profile-section" aria-label="मेरा खाता">
      <div className="section">
        <div className="section-head"><h2>मेरा खाता</h2></div>
      </div>
      <div className="card auth-card">
        {authStatus === "unknown" ? (
          <p className="muted small" aria-live="polite">खाते की जानकारी देख रहे हैं…</p>
        ) : loggedIn ? (
          <>
            <div className="auth-user-row">
              <span className="auth-avatar" aria-hidden>
                {(authUser.name.trim() || authUser.email || "भ").slice(0, 1).toUpperCase()}
              </span>
              <span className="auth-user-text">
                <b>{authUser.name || "दिव्य भक्ति उपयोगकर्ता"}</b>
                {authUser.email ? <span className="muted small auth-email">{authUser.email}</span> : null}
                <span className="muted small" aria-live="polite">
                  {SYNC_TEXT[syncStatus] ?? SYNC_TEXT.idle}
                  {syncStatus === "synced" && lastSyncedAt
                    ? ` · ${new Date(lastSyncedAt).toLocaleTimeString("hi-IN", { hour: "numeric", minute: "2-digit" })}`
                    : ""}
                </span>
              </span>
            </div>
            {error ? <p className="auth-error" role="alert">{error}</p> : null}
            {confirmDelete ? (
              <div className="auth-delete-confirm" role="alertdialog" aria-label="खाता मिटाने की पुष्टि">
                <p>
                  <b>खाता सच में मिटाएँ?</b>
                  <span className="muted small">
                    सर्वर पर सहेजा प्रोफ़ाइल, कुंडली और भक्ति गिनती हमेशा के लिए मिट जाएगी।
                    इस फ़ोन का डेटा अतिथि (guest) रूप में रहेगा।
                  </span>
                </p>
                <div className="auth-actions">
                  <button
                    className="btn auth-btn-danger"
                    disabled={busy}
                    onClick={() => void run(deleteAccount)}
                  >
                    {busy ? "मिटा रहे हैं…" : "हाँ, खाता मिटाएँ"}
                  </button>
                  <button
                    className="btn auth-btn-ghost"
                    disabled={busy}
                    onClick={() => setConfirmDelete(false)}
                  >
                    रहने दें
                  </button>
                </div>
              </div>
            ) : (
              <div className="auth-actions">
                {(syncStatus === "error" || syncStatus === "pending") && (
                  <button className="btn auth-btn-ghost" disabled={busy} onClick={retrySync}>
                    फिर सिंक करें
                  </button>
                )}
                <button
                  className="btn auth-btn-ghost"
                  disabled={busy}
                  onClick={() => void run(logout)}
                >
                  {busy ? "कृपया रुकें…" : "लॉगआउट"}
                </button>
                <button
                  className="btn auth-btn-danger-ghost"
                  disabled={busy}
                  onClick={() => setConfirmDelete(true)}
                >
                  खाता मिटाएँ
                </button>
              </div>
            )}
          </>
        ) : (
          <>
            <p className="auth-guest-text">
              <b>Google से लॉगिन करें</b>
              <span className="muted small">
                नाम, शहर, कुंडली और भक्ति गिनती सुरक्षित सहेजी जाएगी —
                फ़ोन बदलने पर भी सब वैसा ही मिलेगा। बिना लॉगिन भी ऐप चलता रहेगा।
              </span>
            </p>
            {GOOGLE_CLIENT_ID ? (
              <div
                ref={buttonRef}
                className="auth-google-btn"
                aria-label="Google से लॉगिन करें"
                aria-busy={busy}
              />
            ) : (
              <p className="muted small auth-login-soon">
                Google लॉगिन जल्द आ रहा है — तब तक आपका डेटा इसी फ़ोन में सुरक्षित है।
              </p>
            )}
            {busy ? <p className="muted small" aria-live="polite">लॉगिन हो रहा है…</p> : null}
            {error ? <p className="auth-error" role="alert">{error}</p> : null}
          </>
        )}
        <p className="auth-privacy-line muted small">
          आपका डेटा कैसे सुरक्षित रहता है —{" "}
          <Link href="/privacy">गोपनीयता नीति</Link> पढ़ें।
        </p>
      </div>
    </section>
  );
}
