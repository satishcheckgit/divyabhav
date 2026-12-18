import Link from "next/link";
import type { HomeEventTheme } from "@/lib/home-events";

/**
 * Reusable tyohar section — Blinkit ke laal gole wala bandobast.
 * Ek hi section, har tyohar par config se alag cards. Sirf active/
 * preview theme par dikhta hai; aam din kuch render nahi, gap bhi nahi.
 * Cards maujooda route par hi le jate hain, design Home sections jaisa.
 */
export default function FestivalSection({ event }: { event: HomeEventTheme | null }) {
  if (!event || event.cards.length === 0) return null;
  return (
    <section className="fest-section" aria-label={`${event.title} विशेष`} data-fest-section={event.id}>
      <div className="section">
        <div className="section-head">
          <h2>{event.title} विशेष</h2>
          {event.href && <Link href={event.href}>पंचांग देखें</Link>}
        </div>
        <p className="fest-section-line">{event.greetingLine}</p>
      </div>
      <div className="fest-cards">
        {event.cards.map((c) => (
          <Link key={`${c.href}-${c.title}`} href={c.href} className="fest-card">
            <span className="fest-card-ico" aria-hidden>{c.emoji}</span>
            <span className="fest-card-title">{c.title}</span>
            <span className="fest-card-sub">{c.subtitle}</span>
            <span className="fest-card-go" aria-hidden>आगे बढ़ें ›</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
