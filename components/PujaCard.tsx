"use client";
import Link from "next/link";
import { inr, type Puja } from "@/lib/data";
import { useStore } from "@/lib/store";

export default function PujaCard({ puja }: { puja: Puja }) {
  const openBooking = useStore((s) => s.openBooking);
  const off = Math.round((1 - puja.price / puja.mrp) * 100);
  return (
    <article className="puja-card">
      <Link href={`/puja/${puja.slug}`} aria-label={`${puja.name} विवरण`}>
        <div className="puja-art" style={{ background: puja.tint }}>
          <span className="off-tag">{off}%<br />छूट</span>
          <span aria-hidden>{puja.emoji}</span>
        </div>
      </Link>
      <div className="puja-body">
        <h3><Link href={`/puja/${puja.slug}`}>{puja.name}</Link></h3>
        <p className="d">{puja.desc}</p>
        <p className="rating"><span className="star">★ {puja.rating}</span> <span className="muted">({puja.bookings}) · {puja.duration}</span></p>
        <div className="price-row">
          <span className="price">{inr(puja.price)}</span>
          <span className="mrp">{inr(puja.mrp)}</span>
          <button className="add-btn" onClick={() => openBooking(puja)} aria-label={`${puja.name} बुक करें`}>+</button>
        </div>
      </div>
    </article>
  );
}
