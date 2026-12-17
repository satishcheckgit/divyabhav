import Link from "next/link";
import { activeEvent, HOME_EVENTS, type HomeEvent } from "@/lib/home-events";

/**
 * Tyohar/event banner slot — header mein greeting ke neeche, category
 * row ke upar. Config (lib/home-events.ts) mein aaj koi event na ho
 * toh kuch render nahi hota, layout mein gap bhi nahi banta.
 */
export default function EventBanner({
  todayIso,
  events = HOME_EVENTS,
}: {
  todayIso: string;
  events?: HomeEvent[];
}) {
  const event = activeEvent(events, todayIso);
  if (!event) return null;

  const inner = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- config-driven public image */}
      <img src={event.image} alt={event.imageAlt} className="event-banner-img" loading="lazy" />
      <span className="event-banner-text">
        <b>{event.title}</b>
        {event.subtitle && <span>{event.subtitle}</span>}
      </span>
    </>
  );

  return event.href ? (
    <Link href={event.href} className="event-banner" aria-label={event.title}>
      {inner}
    </Link>
  ) : (
    <div className="event-banner" role="img" aria-label={event.title}>
      {inner}
    </div>
  );
}
