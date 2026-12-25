"use client";
// रोज़ की सूचना permission sheet — LoginPrompt जैसी bottom sheet.
// सही समय पर ही: logged-in / कुंडली सहेजी / streak >= 3.
// एक समय पर एक ही prompt: login prompt दिख सकता हो तो यह
// चुप रहता है (login पहले). "अभी नहीं" पर 7 दिन snooze.
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import { decideLoginPrompt } from "@/lib/login-prompt";
import { bhaktiStreak } from "@/lib/profile-dynamic";
import { istParts } from "@/lib/greeting";
import { useSheetDrag } from "@/lib/use-sheet-drag";
import {
  ALL_PUSH_PREFS_ON,
  decidePushPrompt,
  getPushPermission,
  anyPushPrefOn,
  getPushSupport,
  isStandaloneApp,
  subscribeToPush,
  type PushPermission,
  type PushSupport,
} from "@/lib/push-client";
import { GOOGLE_CLIENT_ID } from "./GoogleLoginButton";

const BENEFITS = [
  { title: "सुबह का पंचांग", sub: "तिथि, व्रत और शुभ मुहूर्त — सुबह 7 बजे" },
  { title: "व्रत-त्योहार याद", sub: "एक दिन पहले शाम को सूचना" },
  { title: "संध्या आरती", sub: "शाम 6:30 बजे आरती की याद" },
];

export default function PushPrompt() {
  const pathname = usePathname();
  const authStatus = useStore((s) => s.authStatus);
  const loginPrompt = useStore((s) => s.loginPrompt);
  const bookings = useStore((s) => s.bookings.length);
  const activityDates = useStore((s) => s.activityDates);
  const hasSavedKundli = useStore(
    (s) =>
      s.savedKundlis.length > 0 ||
      !!s.guestKundli ||
      s.profileKundli?.source === "astroserv"
  );
  const snoozeUntil = useStore((s) => s.pushPromptSnoozeUntil);
  const snoozePushPrompt = useStore((s) => s.snoozePushPrompt);
  const setPushPrefs = useStore((s) => s.setPushPrefs);
  const setPushSubscribed = useStore((s) => s.setPushSubscribed);
  const city = useStore((s) => s.city);
  const pushPrefs = useStore((s) => s.pushPrefs);
  const pushSubscribed = useStore((s) => s.pushSubscribed);
  const showToast = useStore((s) => s.showToast);
  const sheetOpen = useStore(
    (s) => s.playerOpen || !!s.bookingPuja || s.cityPickerOpen
  );

  const [ready, setReady] = useState(false);
  const [closed, setClosed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [support, setSupport] = useState<PushSupport>("unsupported");
  const [standalone, setStandalone] = useState(true);
  const [permission, setPermission] = useState<PushPermission>("unsupported");
  const close = useCallback(() => {
    snoozePushPrompt();
    setClosed(true);
  }, [snoozePushPrompt]);
  const { sheetRef, scrimRef, sheetDragProps } = useSheetDrag(close);
  // इस session में login sheet दिख चुकी हो तो push sheet नहीं —
  // दो sheet एक के पीछे एक नहीं, अगली बार सही समय पर.
  const loginShownRef = useRef(false);

  // Login sheet (700ms) के बाद — पहले दर्शन, फिर सूचना की बात.
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 1600);
    return () => clearTimeout(t);
  }, []);

  // App khulne par subscription taaza karo: anumati mili ho aur
  // koi switch chalu ho toh wahi endpoint server par upsert ho
  // jaata hai — login ke baad khate se jud jaata hai, purani/
  // ghumti pehchan bhi theek ho jaati hai. Chup-chaap, ek baar.
  const refreshedRef = useRef(false);
  useEffect(() => {
    if (refreshedRef.current) return;
    if (authStatus === "unknown") return;
    if (!pushSubscribed || !anyPushPrefOn(pushPrefs)) return;
    if (getPushPermission() !== "granted") return;
    refreshedRef.current = true;
    void subscribeToPush({ prefs: pushPrefs, city }).catch(() => undefined);
  }, [authStatus, pushSubscribed, pushPrefs, city]);

  // Home पर हर बार ताज़ा हालत (profile से अनुमति मिली हो तो
  // पुरानी "default" हालत पर sheet फिर न दिखे).
  useEffect(() => {
    if (pathname !== "/") return;
    setSupport(getPushSupport());
    setPermission(getPushPermission());
    setStandalone(isStandaloneApp());
  }, [pathname]);

  const streak = bhaktiStreak(activityDates, istParts(new Date()).dateIso).streak;
  // Login prompt इस समय दिख सकता हो तो push चुप — एक समय पर एक.
  const loginPromptVisible =
    pathname === "/" &&
    !sheetOpen &&
    decideLoginPrompt({
      authStatus,
      hasClientId: !!GOOGLE_CLIENT_ID,
      state: loginPrompt,
      now: Date.now(),
      streak,
      bookings,
    }) !== null;

  useEffect(() => {
    if (loginPromptVisible) loginShownRef.current = true;
  }, [loginPromptVisible]);

  const visible =
    ready &&
    !closed &&
    !loginShownRef.current &&
    pathname === "/" &&
    !sheetOpen &&
    authStatus !== "unknown" &&
    decidePushPrompt({
      support,
      permission,
      snoozeUntil,
      now: Date.now(),
      loggedIn: authStatus === "logged-in",
      hasSavedKundli,
      streak,
      loginPromptVisible,
    });

  useEffect(() => {
    if (!visible) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    sheetRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        snoozePushPrompt();
        setClosed(true);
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

  const enable = async () => {
    if (busy) return;
    setBusy(true);
    const result = await subscribeToPush({ prefs: ALL_PUSH_PREFS_ON, city });
    setBusy(false);
    setPermission(getPushPermission());
    if (result.ok) {
      setPushPrefs(ALL_PUSH_PREFS_ON);
      setPushSubscribed(true);
      showToast("🔔 सूचना चालू हो गई — सुबह पंचांग मिलेगा");
      setClosed(true);
      return;
    }
    if (result.reason === "not-configured") {
      // पसंद सहेज लो, सेवा जुड़ते ही profile से चालू हो जाएगी;
      // तब तक 7 दिन फिर नहीं पूछेंगे.
      setPushPrefs(ALL_PUSH_PREFS_ON);
      showToast(result.message);
      close();
      return;
    }
    // मना/टाला गया — snooze करके चुप, profile से कभी भी चालू करें.
    showToast(result.message);
    close();
  };

  return (
    <>
      <div ref={scrimRef} className="scrim login-scrim" onClick={close} aria-hidden />
      <div
        ref={sheetRef as React.RefObject<HTMLDivElement>}
        {...sheetDragProps}
        className="sheet login-sheet push-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="रोज़ की सूचना पाएँ?"
        tabIndex={-1}
      >
        <div className="grabber" aria-hidden />
        <div className="push-sheet-diya" aria-hidden>🪔</div>
        <h2 className="login-sheet-title">रोज़ की सूचना पाएँ?</h2>
        <ul className="login-benefits push-benefits">
          {BENEFITS.map((b) => (
            <li key={b.title}>
              <span aria-hidden>✓</span>
              <span className="push-benefit-text">
                <b>{b.title}</b>
                <small>{b.sub}</small>
              </span>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="btn btn-purple push-enable-btn"
          onClick={enable}
          disabled={busy}
          aria-busy={busy}
        >
          {busy ? "चालू हो रहा है…" : "सूचना चालू करें"}
        </button>
        <button type="button" className="login-skip" onClick={close} disabled={busy}>
          अभी नहीं
        </button>
        <p className="push-sheet-note">
          बिना आपकी अनुमति कोई सूचना नहीं जाएगी। कभी भी प्रोफ़ाइल से बंद कर सकते हैं।
          {!standalone &&
            " सूचना समय पर मिले, इसके लिए ऐप को होम स्क्रीन पर जोड़कर वहाँ से चालू करना सबसे अच्छा रहेगा — ब्राउज़र से भी चालू कर सकते हैं।"}
        </p>
      </div>
    </>
  );
}
