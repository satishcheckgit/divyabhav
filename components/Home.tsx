"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PANCHANG, PUJAS, RASHIS, TRACKS, type PanchangData, type Rashi } from "@/lib/data";
import { HOME_CATEGORIES, homeCategoryById, type HomeSectionId } from "@/lib/home-categories";
import { useStore } from "@/lib/store";
import Install from "./Install";
import PujaCard from "./PujaCard";
import { KundliForm, PanchangDetails } from "./TabSections";

export default function Home({ panchang = PANCHANG, rashis = RASHIS }: { panchang?: PanchangData; rashis?: Rashi[] }) {
  const router = useRouter();
  const { playTrack, ringBell, reminder, toggleReminder, jaap, jaapRounds, incJaap, resetJaap, showToast, city, setCityPickerOpen } = useStore();
  const [query, setQuery] = useState("");
  const [pill, setPill] = useState("भक्ति");
  // Category tab — in-place state, page reload/navigation bilkul nahi.
  const [catId, setCatId] = useState("sabhi");
  const cat = homeCategoryById(catId);
  const show = (id: HomeSectionId) => cat.sections.includes(id);
  const contentRef = useRef<HTMLDivElement>(null);

  // Deep-link: /?cat=puja se seedha wahi tab khule; back/forward bhi sane rahe.
  useEffect(() => {
    const fromUrl = () => setCatId(homeCategoryById(new URLSearchParams(window.location.search).get("cat")).id);
    fromUrl();
    window.addEventListener("popstate", fromUrl);
    return () => window.removeEventListener("popstate", fromUrl);
  }, []);

  const selectCat = useCallback((id: string) => {
    setCatId(id);
    // Shallow URL sync — history.replaceState, reload/scroll-jump nahi.
    const url = new URL(window.location.href);
    if (id === "sabhi") url.searchParams.delete("cat"); else url.searchParams.set("cat", id);
    window.history.replaceState(null, "", url);
    // Blinkit jaisa: content ke upar le jao, header wahi rahe.
    contentRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);
  const live = TRACKS[0];
  const bhajans = TRACKS.slice(1);

  const results = useMemo(() => {
    const q = query.trim();
    if (q.length < 2) return [];
    const pujaHits = PUJAS.filter((p) => p.name.includes(q) || p.category.includes(q)).map((p) => ({ label: `${p.emoji} ${p.name}`, sub: "पूजा", href: `/puja/${p.slug}` }));
    const trackHits = TRACKS.filter((t) => t.title.includes(q) || (q.includes("आरती") && t.kind === "aarti") || (q.includes("भजन") && t.kind === "bhajan"))
      .map((t) => ({ label: `${t.emoji} ${t.title}`, sub: t.kind === "aarti" ? "आरती" : "भजन", slug: t.slug }));
    return [...trackHits, ...pujaHits].slice(0, 6);
  }, [query]);

  const pills = [
    { label: "भक्ति", href: "/" }, { label: "पूजा", href: "/puja" },
    { label: "कुंडली", href: "/kundli" }, { label: "पंचांग", href: "/panchang" },
  ];

  return (
    <>
      <header className="header">
        <div className="header-top">
          <div>
            <h1>⚡ 10 मिनट में पंडित जी</h1>
            <button className="loc" onClick={() => setCityPickerOpen(true)} aria-label="शहर बदलें">
              घर — {city.nameHi}{city.state ? `, ${city.state}` : ""} <span aria-hidden>⌄</span>
            </button>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button className="icon-btn" onClick={ringBell} aria-label="सूचनाएँ">🔔<span className="dot" /></button>
            <Link href="/profile" className="icon-btn avatar" aria-label="प्रोफ़ाइल">स</Link>
          </div>
        </div>
        <nav className="pill-tabs" aria-label="श्रेणी">
          {pills.map((p) => (
            <button key={p.label} className={`pill-tab${pill === p.label ? " active" : ""}`}
              onClick={() => { setPill(p.label); if (p.href !== "/") router.push(p.href); }}>
              {p.label}
            </button>
          ))}
        </nav>
        <form className="searchbar" role="search" onSubmit={(e) => e.preventDefault()}>
          <span aria-hidden>🔍</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="पूजा खोजें…" aria-label="पूजा, आरती या भजन खोजें" />
          <button type="button" aria-label="आवाज़ से खोजें" onClick={() => showToast("🎙️ आवाज़ खोज जल्द आ रही है")} style={{ width: 44, height: 44, fontSize: 19 }}>🎙️</button>
        </form>
        <nav className="cat-row" role="tablist" aria-label="श्रेणियाँ"
          onKeyDown={(e) => {
            if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
            const i = HOME_CATEGORIES.findIndex((c) => c.id === catId);
            const next = HOME_CATEGORIES[(i + (e.key === "ArrowRight" ? 1 : HOME_CATEGORIES.length - 1)) % HOME_CATEGORIES.length];
            selectCat(next.id);
            document.getElementById(`cat-tab-${next.id}`)?.focus();
          }}>
          {HOME_CATEGORIES.map((c) => (
            <button key={c.id} id={`cat-tab-${c.id}`} type="button" role="tab"
              aria-selected={catId === c.id} aria-controls="home-cat-panel"
              className={`cat-item${catId === c.id ? " active" : ""}`}
              onClick={() => selectCat(c.id)}>
              <span className="cat-ico" aria-hidden>{c.emoji}</span>{c.label}
            </button>
          ))}
        </nav>
      </header>

      {results.length > 0 && (
        <div className="search-results" role="listbox" aria-label="खोज परिणाम">
          {results.map((r, i) =>
            "slug" in r && r.slug ? (
              <button key={i} onClick={() => { playTrack(r.slug as string); setQuery(""); }}>
                <span style={{ flex: 1 }}>{r.label}</span><span className="muted small">{r.sub} ▶</span>
              </button>
            ) : (
              <Link key={i} href={(r as { href: string }).href}>
                <span style={{ flex: 1 }}>{r.label}</span><span className="muted small">{r.sub}</span>
              </Link>
            )
          )}
        </div>
      )}

      <Install />

      <div ref={contentRef} id="home-cat-panel" role="tabpanel" aria-label={cat.label} key={catId} className="home-cat-panel">
      {show("banner") && (<section className="banner" aria-label="लाइव दर्शन">
        <span className="live-badge">लाइव दर्शन</span>
        <h2>प्रातः आरती · आज का संकल्प</h2>
        <p className="mantra">ॐ नमः शिवाय</p>
        <div className="banner-actions">
          <button className="btn btn-white" onClick={ringBell}>घंटी बजाएँ</button>
          <Link href="/puja" className="btn btn-ghost">पूजा बुक करें</Link>
        </div>
      </section>)}

      {show("panchang") && (<Link href="/panchang/aaj" className="panchang-strip" aria-label="आज का पंचांग देखें" style={{ display: "grid" }}>
        {panchang.strip.map((s) => (
          <div key={s.label}>
            <div className="k">{s.label}</div>
            <div className={`v${s.danger ? " danger" : ""}`}>{s.value}</div>
          </div>
        ))}
      </Link>)}

      {show("panchang-full") && (<section aria-label="आज का पंचांग">
        <div className="section">
          <div className="section-head"><h2>आज का पंचांग</h2><Link href="/panchang">पूरा पंचांग</Link></div>
          <p className="muted small">{panchang.dateLabel} · {panchang.place}</p>
        </div>
        <PanchangDetails panchang={panchang} />
        {panchang.source === "sample" && <p className="sample-note" style={{ padding: "0 16px" }}>नमूना पंचांग डेटा — AstroServ जुड़ते ही असली दैनिक डेटा आएगा।</p>}
      </section>)}

      {show("kundli") && <KundliForm idPrefix="home-k" />}

      {show("aarti") && (<section id="live-aarti" aria-label="लाइव आरती और भजन">
        <div className="section">
          <div className="section-head">
            <h2>लाइव आरती और भजन</h2>
            <button className="link-btn" onClick={toggleReminder} aria-pressed={reminder}>{reminder ? "रिमाइंडर लगा ✓" : "रिमाइंडर"}</button>
          </div>
        </div>
        <article className="card live-card">
          <div className="live-card-top">
            <span className="thumb" style={{ background: live.tint }} aria-hidden>{live.emoji}</span>
            <div>
              <span className="live-badge">LIVE · लाइव</span>
              <h3>मध्याह्न आरती · काशी विश्वनाथ</h3>
              <p className="muted small">{live.temple} · शुरू हुई {live.startedAt}</p>
            </div>
          </div>
          <p className="viewers"><b>● अभी चल रही है</b><span className="muted">{live.viewers} भक्त जुड़े हैं</span></p>
          <button className="btn btn-purple" onClick={() => playTrack(live.slug)}>आरती में शामिल हों</button>
          <p className="next-aarti">अगली आरती: <b>वैष्णो देवी अटका आरती · शाम 7:00 बजे</b><br /><span className="muted">· 11 घंटे 51 मिनट में</span></p>
        </article>

        <div className="card bhajan-list">
          {bhajans.map((t) => (
            <button key={t.slug} className="bhajan-row" onClick={() => playTrack(t.slug)} aria-label={`${t.title} चलाएँ`}>
              <span className="thumb" style={{ background: t.tint }} aria-hidden>{t.emoji}</span>
              <span>
                <span className="t" style={{ display: "block" }}>{t.title}</span>
                <span className="s">{t.subtitle} · {Math.floor(t.durationSec / 60)}:{String(t.durationSec % 60).padStart(2, "0")}</span>
              </span>
              <span className="play-btn" aria-hidden>▶</span>
            </button>
          ))}
        </div>
      </section>)}

      {show("rashifal") && (<section aria-label="आज का राशिफल">
        <div className="section">
          <div className="section-head"><h2>आज का राशिफल</h2><Link href="/rashifal">सभी राशियाँ</Link></div>
        </div>
        <div className="rashi-scroll">
          {rashis.map((r) => (
            <Link key={r.slug} href={`/rashifal/${r.slug}`} className="rashi-chip">
              <span className="e" aria-hidden>{r.emoji}</span>{r.name}
            </Link>
          ))}
        </div>
      </section>)}

      {show("jaap") && (<section id="jaap" aria-label="मंत्र जाप">
        <div className="section"><div className="section-head"><h2>मंत्र जाप · ॐ नमः शिवाय</h2>
          <button className="link-btn" onClick={resetJaap}>फिर से शुरू</button></div></div>
        <div className="card jaap-card">
          <div className="jaap-ring" style={{ "--p": (jaap / 108) * 100 } as React.CSSProperties} role="progressbar" aria-valuenow={jaap} aria-valuemin={0} aria-valuemax={108} aria-label="जाप गिनती">
            <div><div className="n">{jaap}</div><div className="of">/ 108 {jaapRounds > 0 ? `· ${jaapRounds} माला पूर्ण` : ""}</div></div>
          </div>
          <button className="jaap-btn" onClick={incJaap}>📿 जाप करें</button>
        </div>
      </section>)}

      {show("puja") && (<section aria-label="लोकप्रिय पूजा">
        <div className="section">
          <div className="section-head"><h2>लोकप्रिय पूजा</h2><Link href="/puja">सभी देखें</Link></div>
        </div>
        <div className="puja-grid">
          {PUJAS.slice(0, 4).map((p) => <PujaCard key={p.slug} puja={p} />)}
        </div>
      </section>)}
      </div>
    </>
  );
}
