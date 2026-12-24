"use client";
// Profile: मेरी कुंडली (mukhya) + परिवार की कुंडली (adhiktam 5).
// Dekhna turant — rakhi hui result se, /api/kundli call nahi.
// Logged-in par server list taaza, net na ho toh phone cache.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import {
  MAX_SAVED_KUNDLIS, birthLabel, primaryKundli, type SavedKundli,
} from "@/lib/kundli-save";
import {
  deleteSavedKundli, fetchSavedKundlis, makePrimaryKundli,
} from "@/lib/kundli-save-client";
import KundliResultView from "./KundliResultView";

type Viewing = {
  label: string;
  birthDate: string;
  birthTime: string;
  birthPlace: string;
  result: SavedKundli["result"];
  savedId?: string;
  isPrimary?: boolean;
};

export default function SavedKundlis() {
  const authStatus = useStore((s) => s.authStatus);
  const savedKundlis = useStore((s) => s.savedKundlis);
  const guestKundli = useStore((s) => s.guestKundli);
  const profileKundli = useStore((s) => s.profileKundli);
  const [viewing, setViewing] = useState<Viewing | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const loggedIn = authStatus === "logged-in";

  // Profile khulte hi server list taaza (cache pehle se dikhta hai).
  useEffect(() => {
    if (loggedIn) void fetchSavedKundlis();
  }, [loggedIn]);

  useEffect(() => {
    if (!viewing) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    sheetRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setViewing(null);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      prevFocus?.focus?.();
    };
  }, [viewing]);

  const primary = loggedIn ? primaryKundli(savedKundlis) : null;
  const family = primary
    ? savedKundlis.filter((k) => k.id !== primary.id)
    : savedKundlis;
  const full = loggedIn && savedKundlis.length >= MAX_SAVED_KUNDLIS;

  const viewSaved = (k: SavedKundli) => {
    setConfirmDelete(false);
    setViewing({
      label: k.label,
      birthDate: k.birth.birthDate,
      birthTime: k.birth.birthTime,
      birthPlace: k.birth.birthPlace,
      result: k.result,
      savedId: k.id,
      isPrimary: k.isPrimary || k.id === primary?.id,
    });
  };

  const viewGuest = () => {
    if (!guestKundli) return;
    setConfirmDelete(false);
    setViewing({
      label: guestKundli.label,
      birthDate: guestKundli.birth.birthDate,
      birthTime: guestKundli.birth.birthTime,
      birthPlace: guestKundli.birth.birthPlace,
      result: guestKundli.result,
    });
  };

  const run = async (fn: () => Promise<boolean>, closeOnOk = false) => {
    if (busy) return;
    setBusy(true);
    try {
      const ok = await fn();
      if (ok && closeOnOk) setViewing(null);
      if (ok) setConfirmDelete(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className="profile-section" aria-label="मेरी कुंडली">
        <div className="section"><div className="section-head"><h2>मेरी कुंडली</h2><Link href="/kundli">कुंडली देखें</Link></div></div>
        {primary ? (
          <div className="card profile-info-card saved-kundli-primary">
            <span className="profile-info-ico" aria-hidden>🔮</span>
            <span className="profile-info-text">
              <b>{primary.label} <span className="saved-kundli-check" aria-label="मुख्य कुंडली">✓</span></b>
              <span className="muted small">
                {birthLabel(primary.birth)} · {primary.birth.birthPlace}
                <br />लग्न {primary.result.lagna || "—"} · चंद्र राशि {primary.result.moonSign || "—"}
              </span>
            </span>
            <button type="button" className="btn btn-purple end" onClick={() => viewSaved(primary)}>
              देखें
            </button>
          </div>
        ) : guestKundli && !loggedIn ? (
          <div className="card profile-info-card saved-kundli-primary">
            <span className="profile-info-ico" aria-hidden>🔮</span>
            <span className="profile-info-text">
              <b>{guestKundli.label}</b>
              <span className="muted small">
                {birthLabel(guestKundli.birth)} · {guestKundli.birth.birthPlace}
                <br />लग्न {guestKundli.result.lagna || "—"} · चंद्र राशि {guestKundli.result.moonSign || "—"}
              </span>
            </span>
            <button type="button" className="btn btn-purple end" onClick={viewGuest}>
              देखें
            </button>
          </div>
        ) : profileKundli ? (
          <Link href="/kundli" className="card profile-info-card">
            <span className="profile-info-ico" aria-hidden>🔮</span>
            <span className="profile-info-text">
              <b>लग्न {profileKundli.lagna || "—"} · चंद्र राशि {profileKundli.moonSign || "—"}</b>
              <span className="muted small">जन्म नक्षत्र {profileKundli.nakshatra || "—"} · {profileKundli.birthDate} · {profileKundli.place}{profileKundli.source === "sample" ? " · नमूना" : ""}</span>
            </span>
            <span className="end" aria-hidden>›</span>
          </Link>
        ) : (
          <div className="card profile-info-card profile-cta-card">
            <span className="profile-info-ico" aria-hidden>🔮</span>
            <span className="profile-info-text"><b>अपनी जन्म कुंडली बनाएँ</b><span className="muted small">एक बार बनाएँ, लग्न-राशि-नक्षत्र यहाँ दिखेगा</span></span>
            <Link href="/kundli" className="btn btn-purple end">बनाएँ</Link>
          </div>
        )}
      </section>

      {loggedIn && (
        <section className="profile-section" aria-label="परिवार की कुंडली">
          <div className="section"><div className="section-head"><h2>परिवार की कुंडली</h2><span className="muted small">{savedKundlis.length}/{MAX_SAVED_KUNDLIS}</span></div></div>
          <div className="saved-kundli-list">
            {family.map((k) => (
              <button
                key={k.id}
                type="button"
                className="card saved-kundli-row"
                onClick={() => viewSaved(k)}
                aria-label={`${k.label} की कुंडली देखें`}
              >
                <span className="saved-kundli-avatar" aria-hidden>
                  {(k.label.trim() || "क").slice(0, 1)}
                </span>
                <span className="profile-info-text">
                  <b>{k.label}</b>
                  <span className="muted small">{birthLabel(k.birth)} · {k.birth.birthPlace}</span>
                </span>
                <span className="end" aria-hidden>›</span>
              </button>
            ))}
            {full ? (
              <p className="saved-kundli-full" role="status">
                5 कुंडली पूरी हो गईं — नई जोड़ने के लिए पहले कोई एक हटाएँ।
              </p>
            ) : (
              <Link href="/kundli" className="saved-kundli-add">
                + नई कुंडली जोड़ें
              </Link>
            )}
          </div>
        </section>
      )}

      {viewing && (
        <>
          <div className="scrim login-scrim" onClick={() => setViewing(null)} aria-hidden />
          <div
            ref={sheetRef}
            className="sheet saved-kundli-sheet"
            role="dialog"
            aria-modal="true"
            aria-label={`${viewing.label} की कुंडली`}
            tabIndex={-1}
          >
            <div className="grabber" aria-hidden />
            <button type="button" className="sheet-close" onClick={() => setViewing(null)} aria-label="बंद करें">✕</button>
            <h2 className="saved-kundli-sheet-title">{viewing.label} की कुंडली</h2>
            <p className="muted small">
              {birthLabel({
                birthDate: viewing.birthDate,
                birthTime: viewing.birthTime,
                birthPlace: viewing.birthPlace,
                lat: 0,
                lon: 0,
              })} · {viewing.birthPlace}
              {viewing.isPrimary ? " · मुख्य कुंडली ✓" : ""}
            </p>
            <KundliResultView
              result={viewing.result}
              name={viewing.label}
              placeLabel={viewing.birthPlace}
            />
            {viewing.savedId && loggedIn && (
              confirmDelete ? (
                <div className="saved-kundli-confirm" role="alertdialog" aria-label="कुंडली हटाएँ?">
                  <b>यह कुंडली खाते से हट जाएगी। पक्का हटाएँ?</b>
                  <div className="saved-kundli-actions">
                    <button
                      type="button"
                      className="btn saved-kundli-delete"
                      disabled={busy}
                      onClick={() => void run(() => deleteSavedKundli(viewing.savedId as string), true)}
                    >
                      हाँ, हटाएँ
                    </button>
                    <button type="button" className="btn saved-kundli-soft" disabled={busy} onClick={() => setConfirmDelete(false)}>
                      नहीं
                    </button>
                  </div>
                </div>
              ) : (
                <div className="saved-kundli-actions">
                  {!viewing.isPrimary && (
                    <button
                      type="button"
                      className="btn btn-purple"
                      disabled={busy}
                      onClick={() => void run(async () => {
                        const ok = await makePrimaryKundli(viewing.savedId as string);
                        if (ok) setViewing({ ...viewing, isPrimary: true });
                        return ok;
                      })}
                    >
                      मुख्य बनाएँ
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn saved-kundli-soft"
                    disabled={busy}
                    onClick={() => setConfirmDelete(true)}
                  >
                    हटाएँ
                  </button>
                </div>
              )
            )}
            {!viewing.savedId && !loggedIn && (
              <p className="muted small" style={{ marginTop: 14, textAlign: "center" }}>
                यह कुंडली अभी इसी फोन में है — लॉगिन करने पर हर फोन पर मिलेगी।
              </p>
            )}
          </div>
        </>
      )}
    </>
  );
}
