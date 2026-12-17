import Link from "next/link";
import AppBar from "@/components/AppBar";
import { SITE } from "@/lib/data";
import { jsonLd, pageMeta } from "@/lib/seo";
import { getTodayPanchang } from "@/lib/astroserv";
import { getDefaultCity } from "@/lib/city-server";

export async function generateMetadata() {
  const p = await getTodayPanchang(await getDefaultCity());
  return pageMeta({
    title: `आज का पंचांग — ${p.dateLabel}, तिथि व शुभ मुहूर्त`,
    description: `आज का पंचांग: ${p.tithi}, ${p.nakshatra} नक्षत्र, ${p.yoga}, सूर्योदय ${p.sunrise}, अभिजित मुहूर्त ${p.abhijit}, राहु काल ${p.rahuKaal}।${p.vrat ? ` आज ${p.vrat} है।` : ""}`,
    path: "/panchang/aaj",
    keywords: ["आज का पंचांग", "aaj ka panchang", "आज की तिथि", "शुभ मुहूर्त आज", "राहु काल आज", ...(p.vrat ? [p.vrat] : [])],
  });
}

export default async function Page() {
  const p = await getTodayPanchang(await getDefaultCity());
  const rows: [string, string][] = [
    ["तिथि", `${p.tithi} (${p.tithiEnd})`],
    ["नक्षत्र", `${p.nakshatra} (${p.nakshatraEnd})`],
    ["योग", p.yoga],
    ["करण", p.karana],
    ...(p.maasName ? [["मास", `${p.maasName} · ${p.pakshaName}`] as [string, string]] : []),
    ...(p.moonSign ? [["चंद्र राशि / सूर्य राशि", `${p.moonSign} / ${p.sunSign}`] as [string, string]] : []),
    ["सूर्योदय / सूर्यास्त", `${p.sunrise} / ${p.sunset}`],
    ["चंद्रोदय", p.moonrise],
    ["अभिजित मुहूर्त", p.abhijit],
    ["राहु काल", p.rahuKaal],
    ["गुलिक काल", p.gulikaKaal],
    ...(p.vrat ? [["आज का व्रत", p.vrat] as [string, string]] : []),
  ];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({
        "@type": "Article", headline: `आज का पंचांग — ${p.dateLabel}`,
        inLanguage: "hi-IN", author: { "@type": "Organization", name: SITE.name },
        mainEntityOfPage: `${SITE.url}/panchang/aaj`,
      })} />
      <AppBar title="आज का पंचांग" fallbackHref="/panchang" />
      <p className="crumb"><Link href="/">होम</Link> › <Link href="/panchang">पंचांग</Link> › आज का पंचांग</p>
      <article className="article">
        <h1>आज का पंचांग — {p.dateLabel}</h1>
        <p>
          {p.vrat ? `आज ${p.vrat} है। ` : ""}{p.tithi} {p.tithiEnd} रहेगी और नक्षत्र {p.nakshatra} है।
          शुभ कार्यों के लिए अभिजित मुहूर्त {p.abhijit} सर्वोत्तम है, जबकि राहु काल {p.rahuKaal} में शुभ कार्य टालने चाहिए।
        </p>
        <div className="card list-card" style={{ margin: "18px 0 0" }}>
          {rows.map(([k, v]) => (
            <div key={k} className="list-row"><span className="muted">{k}</span><span className="end"><b style={{ color: "var(--ink)" }}>{v}</b></span></div>
          ))}
        </div>
        <h2>आज की चौघड़िया</h2>
        <div className="card list-card" style={{ margin: 0 }}>
          {p.choghadiya.map((c, i) => (
            <div key={`${c.name}-${i}`} className="list-row"><b>{c.name}</b><span className="end">{c.time} · <span className={c.good ? "good" : "bad"}>{c.good ? "शुभ" : "अशुभ"}</span></span></div>
          ))}
        </div>
        {p.vrat ? (
          <>
            <h2>{p.vrat} पर क्या करें?</h2>
            <p>
              मासिक दुर्गाष्टमी पर माँ दुर्गा की पूजा, दुर्गा सप्तशती का पाठ और कन्या पूजन शुभ माना जाता है।
              आप घर बैठे <Link href="/puja/durga-saptashati-path" style={{ color: "var(--purple)", fontWeight: 600 }}>दुर्गा सप्तशती पाठ</Link> अपने
              नाम-गोत्र से बुक कर सकते हैं, या <Link href="/rashifal" style={{ color: "var(--purple)", fontWeight: 600 }}>आज का राशिफल</Link> पढ़ें।
            </p>
          </>
        ) : (
          <>
            <h2>आज का दिन कैसे बनाएँ शुभ?</h2>
            <p>
              अभिजित मुहूर्त {p.abhijit} में शुभ कार्य शुरू करें और राहु काल {p.rahuKaal} टालें।
              साथ में <Link href="/rashifal" style={{ color: "var(--purple)", fontWeight: 600 }}>आज का राशिफल</Link> पढ़कर
              अपनी राशि का उपाय भी जान लें।
            </p>
          </>
        )}
        <p className="small muted">
          स्थान: {p.place}{p.samvatLabel ? ` · ${p.samvatLabel}` : ""} ·{" "}
          {p.source === "astroserv" ? "AstroServ ज्योतिष गणना से अद्यतन।" : "यह नमूना पंचांग है, दैनिक अद्यतन जल्द जुड़ेगा।"}
        </p>
      </article>
    </>
  );
}
