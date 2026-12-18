import Link from "next/link";
import AppBar from "@/components/AppBar";
import VratTyoharList from "@/components/VratTyohar";
import { jsonLd, pageMeta } from "@/lib/seo";
import { getVratTyoharMonth, todayIn } from "@/lib/astroserv";
import { getDefaultCity } from "@/lib/city-server";
import {
  hindiDateLabel,
  hindiMonthLabel,
  resolveCalendarMonth,
  shiftMonth,
} from "@/lib/vrat-calendar";

export const metadata = pageMeta({
  title: "व्रत-त्योहार कैलेंडर — एकादशी, पूर्णिमा, प्रदोष व त्योहार",
  description:
    "इस महीने के सभी व्रत और त्योहार एक जगह — एकादशी, पूर्णिमा, प्रदोष, चतुर्थी और बड़े त्योहार, तारीख व शुभ समय सहित। किसी भी दिन को दबाकर उस दिन का पंचांग देखें।",
  path: "/vrat-tyohar",
  keywords: ["व्रत त्योहार", "एकादशी व्रत", "पूर्णिमा व्रत", "प्रदोष व्रत", "हिंदू त्योहार कैलेंडर", "व्रत सूची"],
});

// Mahina ?month=YYYY-MM mein aata hai; galat/door ka mahina ho toh
// resolveCalendarMonth is mahine par gira deta hai. Data server par
// AstroServ se (BFF, key server-only), 6 ghante cache.
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ month?: string | string[] }>;
}) {
  const city = await getDefaultCity();
  const todayIso = todayIn(city.timezone);
  const { month: monthParam } = await searchParams;
  const month = resolveCalendarMonth(monthParam, todayIso);
  const data = await getVratTyoharMonth(month);
  const prev = shiftMonth(month, -1);
  const next = shiftMonth(month, 1);
  const isCurrentMonth = month === todayIso.slice(0, 7);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd({
          "@type": "ItemList",
          name: `व्रत-त्योहार — ${hindiMonthLabel(month)}`,
          itemListElement: data.items.map((item, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: `${item.title} — ${hindiDateLabel(item.date)}`,
          })),
        })}
      />
      <AppBar title="व्रत-त्योहार" fallbackHref="/" />
      <div className="page-head">
        <h1>व्रत-त्योहार</h1>
        <p>एकादशी, पूर्णिमा, प्रदोष, चतुर्थी और त्योहार — दिन दबाकर पंचांग देखें</p>
      </div>

      <nav className="vrat-month-nav" aria-label="महीना बदलें">
        <Link
          href={`/vrat-tyohar?month=${prev}`}
          className="vrat-month-btn"
          aria-label={`पिछला महीना, ${hindiMonthLabel(prev)}`}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden focusable="false">
            <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
        <p className="vrat-month-label" aria-live="polite">
          {hindiMonthLabel(month)}
          {isCurrentMonth && <span className="vrat-month-now"> · यह महीना</span>}
        </p>
        <Link
          href={`/vrat-tyohar?month=${next}`}
          className="vrat-month-btn"
          aria-label={`अगला महीना, ${hindiMonthLabel(next)}`}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden focusable="false">
            <path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      </nav>

      <VratTyoharList items={data.items} todayIso={todayIso} />

      {data.source === "sample" && (
        <p className="sample-note" style={{ padding: "0 16px" }}>
          नमूना व्रत-त्योहार सूची — AstroServ जुड़ते ही असली मासिक डेटा आएगा।
        </p>
      )}
    </>
  );
}
