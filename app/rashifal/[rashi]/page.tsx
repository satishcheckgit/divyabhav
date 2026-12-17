import Link from "next/link";
import AppBar from "@/components/AppBar";
import { notFound } from "next/navigation";
import { RASHIS, SITE } from "@/lib/data";
import { jsonLd, pageMeta } from "@/lib/seo";
import { getTodayRashifal } from "@/lib/astroserv";

export const revalidate = 1800;

export function generateStaticParams() {
  return RASHIS.map((r) => ({ rashi: r.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ rashi: string }> }) {
  const { rashi } = await params;
  const r = (await getTodayRashifal()).find((x) => x.slug === rashi);
  if (!r) return {};
  return pageMeta({
    title: `${r.name} राशिफल आज — करियर, प्रेम, सेहत व उपाय`,
    description: `${r.name} राशि (${r.dates}) का आज का राशिफल: ${r.prediction} शुभ अंक ${r.luckyNumber}, शुभ रंग ${r.luckyColor}।`,
    path: `/rashifal/${r.slug}`,
    keywords: [`${r.name} राशिफल`, `${r.name} राशि आज`, "आज का राशिफल", `${r.slug} rashifal`],
  });
}

export default async function Page({ params }: { params: Promise<{ rashi: string }> }) {
  const { rashi } = await params;
  const rashis = await getTodayRashifal();
  const r = rashis.find((x) => x.slug === rashi);
  if (!r) notFound();
  const others = rashis.filter((x) => x.slug !== r.slug);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({
        "@type": "Article", headline: `${r.name} राशिफल आज`, inLanguage: "hi-IN",
        author: { "@type": "Organization", name: SITE.name }, mainEntityOfPage: `${SITE.url}/rashifal/${r.slug}`,
      })} />
      <AppBar title={`${r.name} राशिफल`} fallbackHref="/rashifal" />
      <p className="crumb"><Link href="/">होम</Link> › <Link href="/rashifal">राशिफल</Link> › {r.name}</p>
      <article className="article">
        <h1>{r.emoji} {r.name} राशिफल — आज का दिन</h1>
        <p className="muted">{r.dates} · शुभ अंक <b>{r.luckyNumber}</b> · शुभ रंग <b>{r.luckyColor}</b></p>
        <p>{r.prediction}</p>
        {r.overallScore !== undefined ? (
          <>
            <div style={{ marginTop: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 600 }}><span>आज का शुभ स्कोर{r.verdictLabel ? ` · ${r.verdictLabel}` : ""}</span><span>{r.overallScore}%</span></div>
              <div className="meter"><i style={{ width: `${r.overallScore}%` }} /></div>
            </div>
            {r.careerText && <><h2>करियर</h2><p>{r.careerText}</p></>}
            {r.financeText && <><h2>धन</h2><p>{r.financeText}</p></>}
            {r.healthText && <><h2>सेहत</h2><p>{r.healthText}</p></>}
          </>
        ) : (
          ([["करियर", r.career], ["प्रेम", r.prem], ["सेहत", r.sehat]] as const).map(([k, v]) => (
            <div key={k} style={{ marginTop: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 600 }}><span>{k}</span><span>{v}%</span></div>
              <div className="meter"><i style={{ width: `${v}%` }} /></div>
            </div>
          ))
        )}
        <h2>आज का उपाय</h2>
        <p>{r.upaay} साथ ही <Link href="/panchang/aaj" style={{ color: "var(--purple)", fontWeight: 600 }}>आज का पंचांग</Link> देखकर शुभ मुहूर्त में कार्य शुरू करें।</p>
        <h2>अन्य राशियाँ</h2>
        <div className="rashi-scroll" style={{ padding: "2px 0 8px" }}>
          {others.map((o) => (
            <Link key={o.slug} href={`/rashifal/${o.slug}`} className="rashi-chip">
              <span className="e" aria-hidden>{o.emoji}</span>{o.name}
            </Link>
          ))}
        </div>
      </article>
    </>
  );
}
