import Link from "next/link";
import AppBar from "@/components/AppBar";
import { RASHIS, SITE } from "@/lib/data";
import { jsonLd, pageMeta } from "@/lib/seo";
import { getTodayRashifal } from "@/lib/astroserv";

export const revalidate = 1800;

export const metadata = pageMeta({
  title: "आज का राशिफल — सभी 12 राशियों का दैनिक राशिफल",
  description: "मेष से मीन तक सभी 12 राशियों का आज का राशिफल — करियर, प्रेम, सेहत, शुभ अंक, शुभ रंग और आज का उपाय।",
  path: "/rashifal",
  keywords: ["आज का राशिफल", "aaj ka rashifal", "दैनिक राशिफल", "राशि भविष्य"],
});

export default async function Page() {
  const rashis = await getTodayRashifal();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({
        "@type": "ItemList", name: "आज का राशिफल", inLanguage: "hi-IN",
        itemListElement: rashis.map((r, i) => ({ "@type": "ListItem", position: i + 1, name: `${r.name} राशिफल`, url: `${SITE.url}/rashifal/${r.slug}` })),
      })} />
      <AppBar title="आज का राशिफल" fallbackHref="/" />
      <p className="crumb"><Link href="/">होम</Link> › राशिफल</p>
      <article className="article">
        <h1>आज का राशिफल</h1>
        <p>अपनी राशि चुनें और आज का करियर, प्रेम व सेहत राशिफल, शुभ अंक-रंग और उपाय पढ़ें।</p>
      </article>
      <div className="puja-grid" style={{ marginTop: 8 }}>
        {rashis.map((r) => (
          <Link key={r.slug} href={`/rashifal/${r.slug}`} className="puja-card" style={{ padding: 16 }}>
            <span style={{ fontSize: 36 }} aria-hidden>{r.emoji}</span>
            <b style={{ fontSize: 17, marginTop: 6 }}>{r.name} राशि</b>
            <span className="muted small">{r.dates}</span>
            <span className="small" style={{ marginTop: 6 }}>शुभ अंक {r.luckyNumber} · {r.luckyColor}{r.verdictLabel ? ` · ${r.verdictLabel}` : ""}</span>
          </Link>
        ))}
      </div>
    </>
  );
}
