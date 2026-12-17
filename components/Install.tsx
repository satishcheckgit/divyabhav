"use client";
import Image from "next/image";
import { useEffect, useState } from "react";

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export default function Install() {
  const [deferred, setDeferred] = useState<BIPEvent | null>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [standalone, setStandalone] = useState(true);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    setStandalone(window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true);
    setIsIOS(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const onBIP = (e: Event) => { e.preventDefault(); setDeferred(e as BIPEvent); };
    window.addEventListener("beforeinstallprompt", onBIP);
    return () => window.removeEventListener("beforeinstallprompt", onBIP);
  }, []);

  if (standalone || dismissed || (!deferred && !isIOS)) return null;
  return (
    <div className="install-bar" role="region" aria-label="ऐप इंस्टॉल करें">
      <Image src="/icons/icon-192.png" alt="दिव्य भक्ति ऐप आइकन" width={54} height={54} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <b>दिव्य भक्ति ऐप इंस्टॉल करें</b>
        <p className="small" style={{ opacity: 0.8 }}>
          {isIOS && !deferred
            ? "Safari में Share ⬆ दबाएँ, फिर “Add to Home Screen” चुनें।"
            : "होम स्क्रीन पर आइकन, ऑफ़लाइन पूजा-पंचांग और तेज़ अनुभव।"}
        </p>
      </div>
      {deferred && (
        <button className="btn" onClick={async () => { await deferred.prompt(); const c = await deferred.userChoice; if (c.outcome === "accepted") setDismissed(true); }}>
          इंस्टॉल
        </button>
      )}
      <button onClick={() => setDismissed(true)} aria-label="बंद करें" style={{ width: 44, height: 44, fontSize: 16 }}>✕</button>
    </div>
  );
}
