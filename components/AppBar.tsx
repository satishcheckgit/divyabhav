"use client";
// Native-mobile-app jaisa top app bar — sub/detail pages ke liye.
// Home ka peela header isse bilkul alag hai, wo chhua nahi gaya.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const STACK_KEY = "db:nav-stack";

function readStack(): string[] {
  try {
    const raw = sessionStorage.getItem(STACK_KEY);
    const arr = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(arr) ? arr.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/**
 * In-app navigation ka halka record (sessionStorage) — taaki back button
 * deep-link par app se bahar na le jaye: in-app history ho toh asli back,
 * na ho toh page ka parent/home fallback.
 */
export function NavTracker() {
  const pathname = usePathname();
  useEffect(() => {
    try {
      const stack = readStack();
      if (stack[stack.length - 1] === pathname) return;
      if (stack[stack.length - 2] === pathname) stack.pop();
      else stack.push(pathname);
      sessionStorage.setItem(STACK_KEY, JSON.stringify(stack.slice(-50)));
    } catch {
      /* sessionStorage band ho toh back fallback par chalega */
    }
  }, [pathname]);
  return null;
}

export default function AppBar({
  title,
  fallbackHref = "/",
}: {
  title: string;
  fallbackHref?: string;
}) {
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const goBack = () => {
    // Sirf tabhi asli history-back jab user app ke andar se aaya ho;
    // deep-link / nayi tab par parent page par le jao, app se bahar nahi.
    if (readStack().length > 1) router.back();
    else router.push(fallbackHref);
  };

  return (
    <header className={`appbar${scrolled ? " scrolled" : ""}`}>
      <button type="button" className="appbar-btn" onClick={goBack} aria-label="वापस जाएँ">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden focusable="false">
          <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <p className="appbar-title">{title}</p>
      <Link href="/" className="appbar-btn" aria-label="होम पर जाएँ">
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden focusable="false">
          <path d="M4 11.5L12 4l8 7.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M6.5 9.5V20h11V9.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>
    </header>
  );
}
