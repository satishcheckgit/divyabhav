"use client";
import { useStore } from "@/lib/store";

export function PlayTrackButton({ slug, label }: { slug: string; label: string }) {
  const playTrack = useStore((s) => s.playTrack);
  return (
    <button className="btn btn-purple" style={{ minHeight: 56, fontSize: 17 }} onClick={() => playTrack(slug)}>
      ▶ {label}
    </button>
  );
}

export function BookPujaButton({ slug }: { slug: string }) {
  const openBooking = useStore((s) => s.openBooking);
  return (
    <button className="btn btn-purple" style={{ minHeight: 56, fontSize: 17 }}
      onClick={async () => {
        const { PUJAS } = await import("@/lib/data");
        const p = PUJAS.find((x) => x.slug === slug);
        if (p) openBooking(p);
      }}>
      पूजा बुक करें
    </button>
  );
}
