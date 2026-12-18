"use client";
// Vrat-tyohar calendar ki list — filter chips in-place (reload nahi),
// card dabate hi us din ka panchang khulta hai.
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  VRAT_FILTERS,
  dateBadge,
  daysLeftLabel,
  filterVratItems,
  isPast,
  itemSubline,
  type VratCalendarItem,
  type VratFilterId,
} from "@/lib/vrat-calendar";

export default function VratTyoharList({
  items,
  todayIso,
}: {
  items: VratCalendarItem[];
  todayIso: string;
}) {
  const [filter, setFilter] = useState<VratFilterId>("sabhi");
  const shown = useMemo(() => filterVratItems(items, filter), [items, filter]);

  return (
    <>
      <div className="vrat-chips" role="tablist" aria-label="व्रत-त्योहार छाँटें">
        {VRAT_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={filter === f.id}
            className={`chip vrat-chip${filter === f.id ? " active" : ""}`}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="vrat-list" role="tabpanel" aria-label="व्रत और त्योहार सूची">
        {shown.length === 0 && (
          <p className="vrat-empty muted">
            इस महीने इस श्रेणी में कोई व्रत-त्योहार नहीं है।
          </p>
        )}
        {shown.map((item) => {
          const badge = dateBadge(item.date);
          const left = daysLeftLabel(item.date, todayIso);
          const past = isPast(item.date, todayIso);
          const sub = itemSubline(item);
          return (
            <Link
              key={item.id}
              href={`/panchang?date=${item.date}`}
              className={`card vrat-card${past ? " past" : ""}`}
              aria-label={`${item.title}, ${badge.weekday} ${badge.day} — उस दिन का पंचांग देखें`}
            >
              <span className={`vrat-date${left === "आज" ? " today" : ""}`} aria-hidden>
                <b>{badge.day}</b>
                <small>{badge.weekdayShort}</small>
              </span>
              <span className="vrat-body">
                <span className="vrat-title">
                  <span aria-hidden>{item.emoji}</span> {item.title}
                </span>
                {sub && <span className="vrat-sub muted">{sub}</span>}
                {item.detail && <span className="vrat-detail">{item.detail}</span>}
              </span>
              {left && (
                <span className={`vrat-left${left === "आज" ? " today" : ""}`}>{left}</span>
              )}
            </Link>
          );
        })}
      </div>
    </>
  );
}
