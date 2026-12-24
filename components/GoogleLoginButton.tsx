"use client";
// Google login button — ek hi jagah (profile, welcome sheet,
// kundli prompt). Kal OTP/Apple jodein toh yahi darwaza badhega,
// khata wahi rahega. Client-id na ho toh kuch render nahi hota.
import { useEffect, useRef, useState } from "react";
import { loginWithGoogleIdToken } from "@/lib/app-sync-client";
import { trackLoginEvent } from "@/lib/login-analytics";

export const GOOGLE_CLIENT_ID = (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "").trim();
const GIS_SRC = "https://accounts.google.com/gsi/client";

type GisId = {
  initialize: (cfg: {
    client_id: string;
    callback: (res: { credential?: string }) => void;
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
  }) => void;
  renderButton: (el: HTMLElement, opts: Record<string, string | number>) => void;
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

export default function GoogleLoginButton({
  source,
  onSuccess,
}: {
  source: string;
  onSuccess?: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const buttonRef = useRef<HTMLDivElement>(null);
  const successRef = useRef(onSuccess);
  successRef.current = onSuccess;

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !buttonRef.current) return;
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
              .then(() => {
                trackLoginEvent("login_success", { source });
                successRef.current?.();
              })
              .catch((e: Error) => setError(e.message))
              .finally(() => setBusy(false));
          },
        });
        const width = Math.max(
          220,
          Math.min(400, Math.floor(buttonRef.current.clientWidth) || 280),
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
        if (!cancelled) setError("Google लॉगिन लोड नहीं हो पाया — नेट देखकर फिर खोलें।");
      });
    return () => { cancelled = true; };
  }, [source]);

  if (!GOOGLE_CLIENT_ID) return null;
  return (
    <>
      <div
        ref={buttonRef}
        className="auth-google-btn"
        aria-label="Google से लॉगिन करें"
        aria-busy={busy}
      />
      {busy ? <p className="muted small" aria-live="polite">लॉगिन हो रहा है…</p> : null}
      {error ? <p className="auth-error" role="alert">{error}</p> : null}
    </>
  );
}
