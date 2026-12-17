"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useStore } from "@/lib/store";

const TABS = [
  { href: "/", label: "होम", ico: "🏠" },
  { href: "/panchang", label: "पंचांग", ico: "📅" },
  { href: "/puja", label: "पूजा", ico: "🪔" },
  { href: "/kundli", label: "कुंडली", ico: "🔮" },
  { href: "/profile", label: "प्रोफ़ाइल", ico: "👤" },
];

export function TabBar() {
  const path = usePathname();
  return (
    <nav className="tabbar" aria-label="मुख्य नेविगेशन">
      {TABS.map((t) => {
        const active = t.href === "/" ? path === "/" : path.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} className={`tab${active ? " active" : ""}`} aria-current={active ? "page" : undefined}>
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
