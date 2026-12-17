import Link from "next/link";
import { PANCHANG, SITE } from "@/lib/data";
import { jsonLd, pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: `आज का पंचांग — ${PANCHANG.dateLabel}, तिथि व शुभ मुहूर्त`,
  description: `आज का पंचांग: ${PANCHANG.tithi}, ${PANCHANG.nakshatra} नक्षत्र, ${PANCHANG.yoga}, सूर्योदय ${PANCHANG.sunrise}, अभिजित मुहूर्त ${PANCHANG.abhijit}, राहु काल ${PANCHANG.rahuKaal}। आज ${PANCHANG.vrat} है।`,
  path: "/panchang/aaj",
  keywords: ["आज का पंचांग", "aaj ka panchang", "आज की तिथि", "शुभ मुहूर्त आज", "राहु काल आज", PANCHANG.vrat],
});

export default function Page() {
  const rows: [string, string][] = [
    ["तिथि", `${PANCHANG.tithi} (${PANCHANG.tithiEnd})`],
    ["नक्षत्र", `${PANCHANG.nakshatra} (${PANCHANG.nakshatraEnd})`],
    ["योग", PANCHANG.yoga],
    ["करण", PANCHANG.karana],
    ["सूर्योदय / सूर्यास्त", `${PANCHANG.sunrise} / ${PANCHANG.sunset}`],
    ["चंद्रोदय", PANCHANG.moonrise],
    ["अभिजित मुहूर्त", PANCHANG.abhijit],
    ["राहु काल", PANCHANG.rahuKaal],
    ["आज का व्रत", PANCHANG.vrat],
  ];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({
        "@type": "Article", headline: `आज का पंचांग — ${PANCHANG.dateLabel}`,
        inLanguage: "hi-IN", author: { "@type": "Organization", name: SITE.name },
        mainEntityOfPage: `${SITE.url}/panchang/aaj`,
      })} />
      <p className="crumb"><Link href="/">होम</Link> › <Link href="/panchang">पंचांग</Link> › आज का पंचांग</p>
      <article className="article">
        <h1>आज का पंचांग — {PANCHANG.dateLabel}</h1>
        <p>
          आज {PANCHANG.vrat} है। {PANCHANG.tithi} {PANCHANG.tithiEnd} रहेगी और नक्षत्र {PANCHANG.nakshatra} है।
          शुभ कार्यों के लिए अभिजित मुहूर्त {PANCHANG.abhijit} सर्वोत्तम है, जबकि राहु काल {PANCHANG.rahuKaal} में शुभ कार्य टालने चाहिए।
        </p>
        <div className="card list-card" style={{ margin: "18px 0 0" }}>
          {rows.map(([k, v]) => (
            <div key={k} className="list-row"><span className="muted">{k}</span><span className="end"><b style={{ color: "var(--ink)" }}>{v}</b></span></div>
          ))}
        </div>
        <h2>आज की चौघड़िया</h2>
        <div className="card list-card" style={{ margin: 0 }}>
          {PANCHANG.choghadiya.map((c) => (
            <div key={c.name} className="list-row"><b>{c.name}</b><span className="end">{c.time} · <span className={c.good ? "good" : "bad"}>{c.good ? "शुभ" : "अशुभ"}</span></span></div>
          ))}
        </div>
        <h2>{PANCHANG.vrat} पर क्या करें?</h2>
        <p>
          मासिक दुर्गाष्टमी पर माँ दुर्गा की पूजा, दुर्गा सप्तशती का पाठ और कन्या पूजन शुभ माना जाता है।
          आप घर बैठे <Link href="/puja/durga-saptashati-path" style={{ color: "var(--purple)", fontWeight: 600 }}>दुर्गा सप्तशती पाठ</Link> अपने
          नाम-गोत्र से बुक कर सकते हैं, या <Link href="/rashifal" style={{ color: "var(--purple)", fontWeight: 600 }}>आज का राशिफल</Link> पढ़ें।
        </p>
        <p className="small muted">स्थान: {PANCHANG.place} · यह नमूना पंचांग है, दैनिक अद्यतन जल्द जुड़ेगा।</p>
      </article>
    </>
  );
}
