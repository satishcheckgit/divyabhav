"use client";
// Login flow: pehli baar swagat sheet, sahi samay par halka prompt.
// Zabardasti nahi — pehle darshan, phir pehchan. Mana kare toh
// 7 din chup (lib/login-prompt.ts ke niyam). Ek samay par ek prompt.
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import { decideLoginPrompt, type LoginPromptTrigger } from "@/lib/login-prompt";
import { bhaktiStreak } from "@/lib/profile-dynamic";
import { istParts } from "@/lib/greeting";
import { trackLoginEvent } from "@/lib/login-analytics";
import { useSheetDrag } from "@/lib/use-sheet-drag";
import GoogleLoginButton, { GOOGLE_CLIENT_ID } from "./GoogleLoginButton";

const COPY: Record<Exclude<LoginPromptTrigger, "kundli">, {
  title: string; sub: string; skip: string;
}> = {
  welcome: {
    title: "दिव्य भाव में स्वागत है",
    sub: "अपनी भक्ति यात्रा सुरक्षित रखें",
    skip: "अभी नहीं, पहले दर्शन करें",
  },
  booking: {
    title: "बुकिंग सुरक्षित रखें",
    sub: "लॉगिन करने पर पूजा बुकिंग हर फोन पर मिलेगी",
    skip: "बाद में",
  },
  streak: {
    title: "भक्ति स्ट्रीक सुरक्षित रखें",
    sub: "लगातार भक्ति की गिनती हर फोन पर साथ रहेगी",
    skip: "बाद में",
  },
};

const BENEFITS = [
  "कुंडली हर फोन पर सुरक्षित",
  "भक्ति स्ट्रीक और जाप गिनती साथ रहेगी",
  "पूजा बुकिंग एक ही खाते में",
];

export default function LoginPrompt() {
  const pathname = usePathname();
  const authStatus = useStore((s) => s.authStatus);
  const loginPrompt = useStore((s) => s.loginPrompt);
  const dismiss = useStore((s) => s.dismissLoginPrompt);
  const bookings = useStore((s) => s.bookings.length);
  const activityDates = useStore((s) => s.activityDates);
  const sheetOpen = useStore((s) => s.playerOpen || !!s.bookingPuja || s.cityPickerOpen);
  const [ready, setReady] = useState(false);
  const [closed, setClosed] = useState<LoginPromptTrigger | null>(null);
  const shownRef = useRef<string>("");
  const visibleRef = useRef<LoginPromptTrigger | null>(null);
  const closeFromDrag = useCallback(() => {
    const v = visibleRef.current;
    if (!v) return;
    trackLoginEvent("login_prompt_dismissed", { trigger: v });
    dismiss(v);
    setClosed(v);
  }, [dismiss]);
  const { sheetRef, scrimRef, sheetDragProps } = useSheetDrag(closeFromDrag);

  // Thoda ruk kar — pehli screen pehle dikhe, phir swagat.
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 700);
    return () => clearTimeout(t);
  }, []);

  const streak = bhaktiStreak(activityDates, istParts(new Date()).dateIso).streak;
  const trigger = ready && pathname === "/" && !sheetOpen
    ? decideLoginPrompt({
        authStatus,
        hasClientId: !!GOOGLE_CLIENT_ID,
        state: loginPrompt,
        now: Date.now(),
        streak,
        bookings,
      })
    : null;
  const visible = trigger && trigger !== "kundli" && trigger !== closed ? trigger : null;
  visibleRef.current = visible;

  useEffect(() => {
    if (!visible) return;
    const key = `${visible}:${loginPrompt.dismissedUntil}`;
    if (shownRef.current !== key) {
      shownRef.current = key;
      trackLoginEvent("login_prompt_shown", { trigger: visible });
    }
    const prevFocus = document.activeElement as HTMLElement | null;
    sheetRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        trackLoginEvent("login_prompt_dismissed", { trigger: visible });
        dismiss(visible);
        setClosed(visible);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      prevFocus?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  if (!visible) return null;
  const copy = COPY[visible];
  const close = () => {
    trackLoginEvent("login_prompt_dismissed", { trigger: visible });
    dismiss(visible);
    setClosed(visible);
  };

  return (
    <>
      <div ref={scrimRef} className="scrim login-scrim" onClick={close} aria-hidden />
      <div
        ref={sheetRef as React.RefObject<HTMLDivElement>}
        {...sheetDragProps}
        className="sheet login-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={copy.title}
        tabIndex={-1}
      >
        <div className="grabber" aria-hidden />
        <div className="login-sheet-diya" aria-hidden>🪔</div>
        <h2 className="login-sheet-title">{copy.title}</h2>
        <p className="login-sheet-sub">{copy.sub}</p>
        <ul className="login-benefits">
          {BENEFITS.map((b) => (
            <li key={b}><span aria-hidden>✓</span>{b}</li>
          ))}
        </ul>
        <GoogleLoginButton source={`prompt-${visible}`} />
        <button type="button" className="login-skip" onClick={close}>
          {copy.skip}
        </button>
      </div>
    </>
  );
}

const KUNDLI_BENEFITS = [
  "परिवार की 5 कुंडली तक सुरक्षित",
  "हर फोन पर वही कुंडली",
  "दोबारा बनाना नहीं पड़ेगा",
];

/**
 * Guest dusri alag kundli banane jaye toh gate sheet.
 * "अभी नहीं" par pehli kundli/form jaise ka taisa — kuch nahi mitta.
 * Login hote hi sheet khud band (pending kundli khate mein chadh jati hai).
 */
export function KundliGateSheet({
  onClose,
  onAuthenticated,
}: {
  onClose: () => void;
  onAuthenticated?: () => void;
}) {
  const authStatus = useStore((s) => s.authStatus);
  const sheetRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef(false);

  useEffect(() => {
    if (authStatus === "logged-in" && !doneRef.current) {
      doneRef.current = true;
      if (onAuthenticated) onAuthenticated();
      else onClose();
    }
  }, [authStatus, onClose, onAuthenticated]);

  useEffect(() => {
    trackLoginEvent("login_prompt_shown", { trigger: "kundli" });
    const prevFocus = document.activeElement as HTMLElement | null;
    sheetRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      prevFocus?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <div className="scrim login-scrim" onClick={onClose} aria-hidden />
      <div
        ref={sheetRef}
        className="sheet login-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="एक कुंडली बन चुकी है"
        tabIndex={-1}
      >
        <div className="grabber" aria-hidden />
        <div className="login-sheet-diya" aria-hidden>🔒</div>
        <h2 className="login-sheet-title">एक कुंडली बन चुकी है</h2>
        <p className="login-sheet-sub">और कुंडली बनाने के लिए लॉगिन करें</p>
        <ul className="login-benefits">
          {KUNDLI_BENEFITS.map((b) => (
            <li key={b}><span aria-hidden>✓</span>{b}</li>
          ))}
        </ul>
        {GOOGLE_CLIENT_ID ? (
          <GoogleLoginButton source="prompt-kundli-gate" />
        ) : (
          <p className="muted small" style={{ marginTop: 18 }}>
            Google लॉगिन जल्द आ रहा है — तब तक आपकी पहली कुंडली इसी फोन में सुरक्षित है।
          </p>
        )}
        <button type="button" className="login-skip" onClick={onClose}>
          अभी नहीं
        </button>
      </div>
    </>
  );
}

/** Kundli result ke neeche sahi-samay wala card (sirf asli kundli, guest). */
export function KundliLoginPrompt() {
  const authStatus = useStore((s) => s.authStatus);
  const loginPrompt = useStore((s) => s.loginPrompt);
  const dismiss = useStore((s) => s.dismissLoginPrompt);
  const [closed, setClosed] = useState(false);
  const shownRef = useRef(false);

  const visible = !closed && decideLoginPrompt({
    authStatus,
    hasClientId: !!GOOGLE_CLIENT_ID,
    state: loginPrompt,
    now: Date.now(),
    trigger: "kundli",
    hasRealKundli: true,
  }) === "kundli";

  useEffect(() => {
    if (visible && !shownRef.current) {
      shownRef.current = true;
      trackLoginEvent("login_prompt_shown", { trigger: "kundli" });
    }
  }, [visible]);

  if (!visible) return null;
  const close = () => {
    trackLoginEvent("login_prompt_dismissed", { trigger: "kundli" });
    dismiss("kundli");
    setClosed(true);
  };
  return (
    <div className="login-kundli-prompt" role="group" aria-label="कुंडली सुरक्षित रखें">
      <b>इसे सुरक्षित रखें, हर फोन पर पाएँ</b>
      <span className="muted small">
        लॉगिन करते ही यह कुंडली आपके खाते में सुरक्षित हो जाएगी — दोबारा बनाना नहीं पड़ेगा।
      </span>
      <div className="login-kundli-actions">
        <div className="login-kundli-btn">
          <GoogleLoginButton source="prompt-kundli" />
        </div>
        <button type="button" className="login-skip login-skip-inline" onClick={close}>
          बाद में
        </button>
      </div>
    </div>
  );
}
