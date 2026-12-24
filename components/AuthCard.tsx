"use client";
// Profile ka khata card: Google login (Google Identity Services),
// login sthiti, sync sthiti, logout aur khata mitana.
// NEXT_PUBLIC_GOOGLE_CLIENT_ID na ho toh login band rehta hai aur
// guest app pehle jaisa chalta hai — card sirf soochna deta hai.
import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { deleteAccount, logout, retrySync } from "@/lib/app-sync-client";
import GoogleLoginButton, { GOOGLE_CLIENT_ID } from "./GoogleLoginButton";
import { bhaktiStreak } from "@/lib/profile-dynamic";
import { istParts } from "@/lib/greeting";

const SYNC_TEXT: Record<string, string> = {
  idle: "डेटा सुरक्षित है",
  syncing: "सिंक हो रहा है…",
  synced: "सब सुरक्षित है — सिंक हो गया",
  pending: "कुछ बदलाव बाकी हैं — नेट आते ही सिंक हो जाएँगे",
  error: "सिंक नहीं हो पाया — बदलाव फ़ोन में सुरक्षित हैं",
};

export default function AuthCard() {
  const authUser = useStore((s) => s.authUser);
  const authStatus = useStore((s) => s.authStatus);
  const syncStatus = useStore((s) => s.syncStatus);
  const lastSyncedAt = useStore((s) => s.lastSyncedAt);
  const profileKundli = useStore((s) => s.profileKundli);
  const activityDates = useStore((s) => s.activityDates);
  const bookings = useStore((s) => s.bookings);
  const streak = bhaktiStreak(activityDates, istParts(new Date()).dateIso).streak;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const loggedIn = authStatus === "logged-in" && authUser;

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
                <b>{authUser.name || "दिव्य भाव उपयोगकर्ता"}</b>
                {authUser.email ? <span className="muted small auth-email">{authUser.email}</span> : null}
                <span className="muted small" aria-live="polite">
                  {SYNC_TEXT[syncStatus] ?? SYNC_TEXT.idle}
                  {syncStatus === "synced" && lastSyncedAt
                    ? ` · ${new Date(lastSyncedAt).toLocaleTimeString("hi-IN", { hour: "numeric", minute: "2-digit" })}`
                    : ""}
                </span>
              </span>
            </div>
            <div className="auth-rows">
              <div className="auth-row">
                <span className="auth-row-ico" aria-hidden>कु</span>
                <span className="auth-row-text"><b>मेरी कुंडली</b>
                  <span className="muted small">{profileKundli ? `${profileKundli.lagna} लग्न · ${profileKundli.nakshatra} नक्षत्र` : "अभी नहीं बनी"}</span></span>
              </div>
              <div className="auth-row">
                <span className="auth-row-ico" aria-hidden>🔥</span>
                <span className="auth-row-text"><b>भक्ति स्ट्रीक</b>
                  <span className="muted small">{streak} दिन लगातार</span></span>
              </div>
              <div className="auth-row">
                <span className="auth-row-ico" aria-hidden>पू</span>
                <span className="auth-row-text"><b>मेरी पूजा बुकिंग</b>
                  <span className="muted small">{bookings.length} बुकिंग</span></span>
              </div>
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
            <ul className="login-benefits login-benefits-card">
              <li><span aria-hidden>✓</span>कुंडली हर फोन पर सुरक्षित</li>
              <li><span aria-hidden>✓</span>भक्ति स्ट्रीक और जाप गिनती साथ रहेगी</li>
              <li><span aria-hidden>✓</span>पूजा बुकिंग एक ही खाते में</li>
            </ul>
            {GOOGLE_CLIENT_ID ? (
              <GoogleLoginButton source="profile" />
            ) : (
              <p className="muted small auth-login-soon">
                Google लॉगिन जल्द आ रहा है — तब तक आपका डेटा इसी फ़ोन में सुरक्षित है।
              </p>
            )}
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
