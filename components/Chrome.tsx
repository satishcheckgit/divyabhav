"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";

const TABS = [
  { href: "/", label: "होम", ico: "🏠" },
  { href: "/panchang", label: "पंचांग", ico: "📅" },
  { href: "/puja", label: "पूजा", ico: "🪔" },
  { href: "/kundli", label: "कुंडली", ico: "🔮" },
  { href: "/profile", label: "प्रोफ़ाइल", ico: "👤" },
];

/**
 * Hide-on-scroll bottom navigation (Blinkit/Twitter jaisa vyavhaar):
 * neeche scroll → bar chhup jata hai, upar scroll ya scroll rukne par
 * wapas aa jata hai. Sirf transform badalta hai, layout nahi hilta.
 * Mini-player CSS mein html[data-tabbar] dekh kar apni jagah badalta hai.
 */
export function TabBar() {
  const path = usePathname();
  const router = useRouter();
  const [hidden, setHidden] = useState(false);
  // Optimistic active tab: dabate hi rang badle, page peeche se aaye —
  // native app jaisi turant pratikriya, intezaar ka ehsaas khatm.
  const [pending, setPending] = useState<string | null>(null);

  // Idle samay mein saare main tab pehle se taiyaar (prefetch) —
  // dabane par page cache se turant khulta hai, server ka intezaar nahi.
  useEffect(() => {
    let cancelled = false;
    const prefetchAll = () => {
      if (cancelled) return;
      for (const t of TABS) router.prefetch(t.href);
    };
    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const ric = w.requestIdleCallback?.bind(window);
    const id = ric ? ric(prefetchAll, { timeout: 2000 }) : window.setTimeout(prefetchAll, 600);
    return () => {
      cancelled = true;
      if (ric && w.cancelIdleCallback) w.cancelIdleCallback(id);
      else window.clearTimeout(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const navRef = useRef<HTMLElement>(null);
  const focusedRef = useRef(false);
  const [focused, setFocused] = useState(false);
  // Sheet khula ho (player/booking/city) toh nav chhupa rahe, takraav na ho
  const sheetOpen = useStore((s) => s.playerOpen || !!s.bookingPuja || s.cityPickerOpen);
  const sheetOpenRef = useRef(sheetOpen);
  sheetOpenRef.current = sheetOpen;

  // Route badle toh nav hamesha dikhe
  useEffect(() => { setHidden(false); setPending(null); }, [path]);

  // Mini-player coordination ke liye html par state
  useEffect(() => {
    document.documentElement.dataset.tabbar = (hidden || sheetOpen) && !focused ? "hidden" : "visible";
  }, [hidden, sheetOpen, focused]);

  // Chhupa nav keyboard/screen-reader ke liye inert — focus trap nahi hoga
  useEffect(() => {
    const nav = navRef.current as (HTMLElement & { inert?: boolean }) | null;
    if (nav) nav.inert = (hidden || sheetOpen) && !focused;
  }, [hidden, sheetOpen, focused]);

  useEffect(() => {
    // Reduced-motion walon ke liye nav hamesha dikhe
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) { setHidden(false); return; }

    let lastY = window.scrollY;
    let accum = 0; // ek disha mein jama scroll — jitter rokne ke liye hysteresis
    let ticking = false;
    let raf = 0;
    let idleTimer: ReturnType<typeof setTimeout> | undefined;

    const show = () => setHidden(false);

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      raf = requestAnimationFrame(() => {
        ticking = false;
        const y = window.scrollY;
        const maxY = document.documentElement.scrollHeight - window.innerHeight;
        const delta = y - lastY;
        lastY = y;

        // Scroll rukne par (200ms) nav wapas — sheet khula ho toh nahi
        clearTimeout(idleTimer);
        idleTimer = setTimeout(() => { if (!sheetOpenRef.current) show(); }, 200);

        if (sheetOpenRef.current) { setHidden(true); accum = 0; return; }
        if (focusedRef.current) { show(); accum = 0; return; }
        // Sabse upar ya sabse neeche — hamesha dikhe
        if (y <= 80 || y >= maxY - 24) { show(); accum = 0; return; }

        accum = Math.sign(delta) === Math.sign(accum) ? accum + delta : delta;
        if (accum > 16) setHidden(true);       // neeche scroll
        else if (accum < -12) show();          // upar scroll
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
      clearTimeout(idleTimer);
    };
  }, []);

  const effectiveHidden = (hidden || sheetOpen) && !focused;

  return (
    <nav
      ref={navRef}
      className={`tabbar${effectiveHidden ? " tabbar-hidden" : ""}`}
      aria-label="मुख्य नेविगेशन"
      aria-hidden={effectiveHidden || undefined}
      onFocus={() => { focusedRef.current = true; setFocused(true); setHidden(false); }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) { focusedRef.current = false; setFocused(false); } }}
    >
      {TABS.map((t) => {
        const active = t.href === "/" ? path === "/" : path.startsWith(t.href);
        const shownActive = pending ? pending === t.href : active;
        return (
          <Link key={t.href} href={t.href} prefetch={true} onClick={() => { if (!active) setPending(t.href); }} className={`tab${shownActive ? " active" : ""}`} aria-current={active ? "page" : undefined}>
            <span className="ico" aria-hidden>{t.ico}</span>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function Toast() {
  const toast = useStore((s) => s.toast);
  if (!toast) return null;
  return <div className="toast" role="status">{toast}</div>;
}

/** Login session jaanch + sync engine shuru (guest par kuch nahi hota). */
export function AuthSync() {
  useEffect(() => {
    let cancelled = false;
    import("@/lib/app-sync-client").then((m) => {
      if (!cancelled) m.initAuthSync();
    }).catch(() => { /* sync na chale toh guest app chalta rahe */ });
    return () => { cancelled = true; };
  }, []);
  return null;
}

export function ThemeSync() {
  const dark = useStore((s) => s.dark);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#141110" : "#f8cb46");
  }, [dark]);
  return null;
}

export function ServiceWorkerRegister() {
  const showToast = useStore((s) => s.showToast);
  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
    let refreshing = false;
    navigator.serviceWorker.register("/sw.js").then((reg) => {
      reg.addEventListener("updatefound", () => {
        const sw = reg.installing;
        if (!sw) return;
        sw.addEventListener("statechange", () => {
          if (sw.state === "installed" && navigator.serviceWorker.controller) {
            showToast("✨ नया संस्करण तैयार है — ऐप फिर से खोलें");
          }
        });
      });
    }).catch(() => {});
    const onChange = () => { if (!refreshing) { refreshing = true; } };
    navigator.serviceWorker.addEventListener("controllerchange", onChange);
    return () => navigator.serviceWorker.removeEventListener("controllerchange", onChange);
  }, [showToast]);
  return null;
}
