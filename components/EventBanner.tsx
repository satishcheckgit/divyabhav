import Link from "next/link";
import type { HomeEventTheme } from "@/lib/home-events";

/**
 * Tyohar banner — sirf active/preview theme par greeting ke neeche
 * dikhta hai. Aam din kuch render nahi hota, gap bhi nahi banta.
 * Config mein tasveer ho toh woh, warna saaf text banner.
 */
export default function EventBanner({ event }: { event: HomeEventTheme | null }) {
  if (!event) return null;

  const inner = event.image ? (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- config-driven public image */}
      <img src={event.image} alt={event.imageAlt ?? event.title} className="event-banner-img" loading="lazy" />
      <span className="event-banner-text">
        <b>{event.title}</b>
        <span>{event.greetingLine}</span>
      </span>
    </>
  ) : (
    <span className="event-banner-plain">
      <b>{event.title}</b>
      <span>{event.greetingLine}</span>
    </span>
  );

  const className = `event-banner${event.image ? "" : " event-banner--plain"}`;
  return event.href ? (
    <Link href={event.href} className={className} aria-label={`${event.title} — पंचांग देखें`}>
      {inner}
    </Link>
  ) : (
    <div className={className}>{inner}</div>
  );
}
