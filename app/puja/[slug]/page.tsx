import Link from "next/link";
import AppBar from "@/components/AppBar";
import { notFound } from "next/navigation";
import { BookPujaButton } from "@/components/PlayButton";
import { PUJAS, SITE, inr } from "@/lib/data";
import { jsonLd, pageMeta } from "@/lib/seo";

export function generateStaticParams() {
  return PUJAS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = PUJAS.find((x) => x.slug === slug);
  if (!p) return {};
  return pageMeta({
    title: `${p.name} ऑनलाइन बुक करें — ${inr(p.price)} में लाइव पूजा`,
    description: `${p.desc} आपके नाम-गोत्र से लाइव वीडियो पर पंडित जी पूजा कराएँगे। मूल्य ${inr(p.price)} (MRP ${inr(p.mrp)}), अवधि ${p.duration}, रेटिंग ${p.rating}★।`,
    path: `/puja/${p.slug}`,
    keywords: [p.name, "ऑनलाइन पूजा", `${p.name} बुकिंग`, "पंडित जी", p.category],
  });
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = PUJAS.find((x) => x.slug === slug);
  if (!p) notFound();
  const off = Math.round((1 - p.price / p.mrp) * 100);
  const others = PUJAS.filter((x) => x.slug !== p.slug).slice(0, 4);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({
        "@type": "Product", name: p.name, description: p.longDesc, inLanguage: "hi-IN",
        aggregateRating: { "@type": "AggregateRating", ratingValue: p.rating, reviewCount: 1000 },
        offers: { "@type": "Offer", price: p.price, priceCurrency: "INR", availability: "https://schema.org/InStock", url: `${SITE.url}/puja/${p.slug}` },
      })} />
      <AppBar title={p.name} fallbackHref="/puja" />
      <p className="crumb"><Link href="/">होम</Link> › <Link href="/puja">पूजा</Link> › {p.name}</p>
      <article className="article">
        <div className="player-art" style={{ background: p.tint, height: 170, marginBottom: 16 }}>
          <span className="off-tag" style={{ fontSize: 14, padding: "7px 12px" }}>{off}% छूट</span>
          <span aria-hidden>{p.emoji}</span>
        </div>
        <h1>{p.name}</h1>
        <p className="rating" style={{ marginTop: 6 }}><span className="star">★ {p.rating}</span> <span className="muted">({p.bookings} बुकिंग) · {p.duration} · {p.category}</span></p>
        <p>{p.longDesc}</p>
        <h2>पूजा के लाभ</h2>
        <div className="card list-card" style={{ margin: 0 }}>
          {p.benefits.map((b) => <div key={b} className="list-row">🙏 {b}</div>)}
        </div>
        <div className="bill" style={{ marginTop: 18 }}>
          <div><span>पूजा शुल्क</span><span className="mrp">{inr(p.mrp)}</span></div>
          <div><span>छूट ({off}%)</span><span className="good">− {inr(p.mrp - p.price)}</span></div>
          <div><span>प्रसाद डिलीवरी</span><span className="good">मुफ़्त</span></div>
          <div style={{ borderTop: "1px solid var(--line)", marginTop: 6, paddingTop: 8, fontWeight: 700, fontSize: 17 }}>
            <span>कुल</span><span>{inr(p.price)}</span>
          </div>
        </div>
        <div style={{ marginTop: 18 }}><BookPujaButton slug={p.slug} /></div>
        <p className="small muted" style={{ marginTop: 10 }}>नमूना बुकिंग — अभी भुगतान नहीं लिया जाता। पूजा आपके नाम व गोत्र से लाइव वीडियो पर होगी।</p>
        <h2>अन्य पूजा</h2>
        <div className="card bhajan-list" style={{ margin: 0 }}>
          {others.map((o) => (
            <Link key={o.slug} href={`/puja/${o.slug}`} className="bhajan-row">
              <span className="thumb" style={{ background: o.tint }} aria-hidden>{o.emoji}</span>
              <span>
                <span className="t" style={{ display: "block" }}>{o.name}</span>
                <span className="s">{inr(o.price)} · ★ {o.rating} · {o.duration}</span>
              </span>
              <span className="play-btn" aria-hidden>+</span>
            </Link>
          ))}
        </div>
      </article>
    </>
  );
}
