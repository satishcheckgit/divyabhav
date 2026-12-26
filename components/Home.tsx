"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { BRAND_THEME_COLOR_DARK, BRAND_THEME_COLOR_LIGHT } from "@/lib/brand";
import { PANCHANG, PUJAS, RASHIS, TRACKS, type PanchangData, type Rashi } from "@/lib/data";
import { getGreeting, greetingTitle, istParts, type Greeting } from "@/lib/greeting";
import { HOME_CATEGORIES, homeCategoryById, type HomeSectionId } from "@/lib/home-categories";
import { useStore } from "@/lib/store";
import EventBanner from "./EventBanner";
import FestivalSection from "./FestivalSection";
import FestivalStrip from "./FestivalStrip";
import HeaderMotif from "./HeaderMotif";
import { resolveEventTheme, type HomeEventTheme } from "@/lib/home-events";
import { hindiDateLabel } from "@/lib/daily-theme";
import type { VratCalendarItem } from "@/lib/vrat-calendar";
import { PlayGlyph } from "./Icons";
import Install from "./Install";
import PujaCard from "./PujaCard";
// Kundli form / poora panchang sirf apne category tab par chahiye —
// "sabhi" home ke pehle paint aur pehle tap par inka bojh nahi.
// Jagah pehle se rakhi hai taaki load hote samay layout na hile.
const KundliForm = dynamic(
  () => import("./TabSections").then((m) => m.KundliForm),
  { ssr: false, loading: () => <div aria-hidden style={{ minHeight: 420 }} /> },
);
const PanchangDetails = dynamic(
  () => import("./TabSections").then((m) => m.PanchangDetails),
  { ssr: false, loading: () => <div aria-hidden style={{ minHeight: 320 }} /> },
);

/**
 * Tyohar animation patti (category tabs ke neeche wale gole/motif)
 * Satya ke kehne par 2026-12-24 se UI mein BAND hai — "future mein
 * kisi aur cheez ke liye use karenge". Component (FestivalStrip.tsx)
 * aur uski CSS (.fest-strip) jaan-bujh kar surakshit rakhi hai;
 * dobara chalu karna ho toh sirf is flag ko true kar do.
 */
const SHOW_FESTIVAL_STRIP = false;

export default function Home({
  panchang = PANCHANG,
  rashis = RASHIS,
  greeting: serverGreeting,
  todayIso: serverTodayIso,
  eventTheme: serverEventTheme,
  themePreview,
  nextVrats = [],
}: {
  panchang?: PanchangData;
  rashis?: Rashi[];
  /** Server par IST se ginna abhivadan — hydration mismatch na ho isliye prop */
  greeting?: Greeting;
  todayIso?: string;
  /** Server par IST tareekh se chuna tyohar theme; null = aam peela header */
  eventTheme?: HomeEventTheme | null;
  /** /?theme=navratri preview id (Satya ke test ke liye) */
  themePreview?: string;
  /** Aane wale 3-4 vrat-tyohar swipeable cards ke liye */
  nextVrats?: VratCalendarItem[];
}) {
  const { playTrack, ringBell, reminder, toggleReminder, jaap, jaapRounds, incJaap, resetJaap, city, setCityPickerOpen, userName, dark } = useStore();
  // Greeting: server wala pehle, phir client har minute taaza karta hai
  // (subah→dopahar badle toh bina reload sahi abhivadan dikhe).
  const [greeting, setGreeting] = useState<Greeting>(() => serverGreeting ?? getGreeting());
  const [todayIso, setTodayIso] = useState(() => serverTodayIso ?? istParts(new Date()).dateIso);
  const [eventTheme, setEventTheme] = useState<HomeEventTheme | null>(
    () => serverEventTheme ?? resolveEventTheme(serverTodayIso ?? istParts(new Date()).dateIso, themePreview),
  );
  // Active festival theme ke hisaab se iOS/Android status bar + Safari chrome rang sync karo
  // (sirf .setAttribute — kabhi .remove() mat karo, warna React 19 head reconciliation toot-ta hai)
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    const color = eventTheme?.theme.pageFrom || eventTheme?.theme.gradientFrom || "";
    if (color) {
      document.documentElement.dataset.eventThemeColor = color;
      if (meta) meta.setAttribute("content", color);
    } else {
      delete document.documentElement.dataset.eventThemeColor;
      if (meta) meta.setAttribute("content", dark ? BRAND_THEME_COLOR_DARK : BRAND_THEME_COLOR_LIGHT);
    }
    return () => {
      delete document.documentElement.dataset.eventThemeColor;
      const m = document.querySelector('meta[name="theme-color"]');
      if (m) m.setAttribute("content", useStore.getState().dark ? BRAND_THEME_COLOR_DARK : BRAND_THEME_COLOR_LIGHT);
    };
  }, [eventTheme, dark]);
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setGreeting(getGreeting(now));
      const iso = istParts(now).dateIso;
      // Server wala API/static theme din bhar waisa hi rahe; sirf
      // tareekh badle (aadhi raat) toh static theme par jao — naya
      // API theme agle page load par server se aayega.
      setTodayIso((prev) => {
        if (iso !== prev) setEventTheme(resolveEventTheme(iso, themePreview));
        return iso;
      });
    };
    tick();
    const t = setInterval(tick, 60_000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [themePreview]);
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



  return (
    <div className="home-page">
      {/* Tyohar theme sirf is upar wale block tak — header, category
          tabs, install bar aur tyohar section (animation patti abhi
          band hai, SHOW_FESTIVAL_STRIP dekho).
          Iske neeche ka page hamesha aam safed/normal rehta hai.
          Aam din wrapper par koi theme nahi, layout jaisa tha waisa. */}
      <div
        className="home-themed-block"
        data-event-theme={eventTheme?.id}
        data-wallpaper={eventTheme?.theme.wallpaper.pattern}
        style={eventTheme ? ({
          "--wallpaper-from": eventTheme.theme.wallpaper.from,
          "--wallpaper-to": eventTheme.theme.wallpaper.to,
          "--page-from": eventTheme.theme.pageFrom,
          "--page-to": eventTheme.theme.pageTo,
          "--page-text": eventTheme.theme.pageText,
          "--page-muted": eventTheme.theme.pageMuted,
          "--page-accent": eventTheme.theme.pageAccent,
        } as React.CSSProperties) : undefined}
      >
      {eventTheme?.theme.wallpaper.pattern === "snow" && (
        <span className="theme-snow" aria-hidden="true" />
      )}
      <header
        className="header"
        data-event-theme={eventTheme?.id}
        style={eventTheme ? ({
          "--header-from": eventTheme.theme.gradientFrom,
          "--header-to": eventTheme.theme.gradientTo,
          "--header-text": eventTheme.theme.text,
          "--header-muted": eventTheme.theme.muted,
          "--header-accent": eventTheme.theme.accent,
          "--header-icon-bg": eventTheme.theme.iconBg,
          "--header-underline": eventTheme.theme.underline,
        } as React.CSSProperties) : undefined}
      >
        {/* Hero tasveer ke peeche wahi motif dohra lagta hai (Christmas ped ke peeche ped) —
            wallpaper pattern wale theme par motif nahi */}
        {eventTheme && eventTheme.theme.wallpaper.pattern !== "snow" && <HeaderMotif motif={eventTheme.motif} accent={eventTheme.theme.accent} />}
        <div className="header-top">
          <div>
            <h1>{greetingTitle(greeting, userName)}</h1>
            <p className="greeting-sub">{greeting.abhivadan}</p>
            <button className="loc" onClick={() => setCityPickerOpen(true)} aria-label="शहर बदलें">
              <span className="loc-text">घर — {city.nameHi}{city.state ? `, ${city.state}` : ""}</span>
              <svg className="loc-chevron" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
            </button>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button className="icon-btn" onClick={ringBell} aria-label="सूचनाएँ">🔔<span className="dot" /></button>
            <Link href="/profile" className="icon-btn avatar" aria-label="प्रोफ़ाइल">{[...(userName.trim() || "भ")][0]}</Link>
          </div>
        </div>
        {/* Tyohar/event banner slot — config mein active event ho tabhi dikhta hai */}
        <EventBanner event={eventTheme} />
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
        {/* Tyohar animation patti — abhi band (SHOW_FESTIVAL_STRIP),
            future ke liye code surakshit hai */}
        {SHOW_FESTIVAL_STRIP && eventTheme && <FestivalStrip motif={eventTheme.motif} accent={eventTheme.theme.accent} />}
      </header>


      <Install />

      {/* Reusable tyohar section — config cards, aam din kuch nahi */}
      <FestivalSection event={eventTheme} />
      </div>

      <div ref={contentRef} id="home-cat-panel" role="tabpanel" aria-label={cat.label} key={catId} className="home-cat-panel">
      {show("banner") && (<section className="banner" aria-label="लाइव दर्शन">
        <svg className="banner-art" viewBox="0 0 140 120" fill="none" aria-hidden="true" focusable="false">
          <circle cx="88" cy="56" r="46" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1.5" strokeDasharray="4 4" />
          <circle cx="88" cy="56" r="32" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1.2" />
          <path d="M88 16v10M88 26l-18 22h36L88 26Zm-22 22v44h44V48H66Zm-10 18v26h10V66H56Zm54 0v26h10V66h-10ZM80 70a8 8 0 0 1 16 0v22H80V70Z" fill="currentColor" fillOpacity="0.22" />
        </svg>
        <div className="banner-badges">
          <span className="live-badge">लाइव दर्शन</span>
          <span className="banner-tag">विशेष · आज की आरती</span>
        </div>
        <h2>प्रातः आरती · आज का संकल्प</h2>
        <p className="mantra">ॐ नमः शिवाय 🔱</p>
        <div className="banner-actions">
          <button className="btn btn-white" onClick={ringBell}>🔔 घंटी बजाएँ</button>
          <Link href="/puja" className="btn btn-gold">🪔 पूजा बुक करें</Link>
        </div>
      </section>)}

      {show("panchang") && (
        <section aria-label="आज का पंचांग सारांश">
          <div className="section">
            <div className="section-head">
              <h2>आज का पंचांग 📅</h2>
              <Link href="/panchang/aaj">विस्तार से देखें ›</Link>
            </div>
          </div>
          <Link href="/panchang/aaj" className="panchang-strip panchang-2x2" aria-label="आज का पंचांग देखें">
            {panchang.strip.map((s, i) => {
              const icons = ["🌙", "⭐", "🌅", "🕒"];
              const pills = ["● आज", "✨ शुभ", "", "⚠ अशुभ समय"];
              const pillKinds = ["good", "gold", "", "warn"];
              return (
                <div key={s.label} className={`panchang-cell${s.danger ? " is-danger" : ""}`}>
                  <span className="panchang-ico" aria-hidden>{icons[i] ?? "✨"}</span>
                  <span className="panchang-meta">
                    <span className="panchang-top">
                      <span className="k">{s.label}</span>
                      {pills[i] && <span className={`panchang-pill is-${pillKinds[i]}`}>{pills[i]}</span>}
                    </span>
                    <span className={`v${s.danger ? " danger" : ""}`}>{s.value}</span>
                  </span>
                </div>
              );
            })}
          </Link>
        </section>
      )}

      {/* Vrat-tyohar calendar pravesh — aane wale swipeable cards (fallback: single card) */}
      {show("panchang") && (nextVrats.length > 0 ? (
        <div className="home-vrat-swipe" role="list" aria-label="आगामी व्रत-त्योहार, बाएँ खिसकाकर देखें">
          {nextVrats.map((item, index) => {
            const daysLeft = Math.round((Date.parse(item.date) - Date.parse(todayIso)) / 86400000);
            const badge = daysLeft === 0 ? "● आज" : daysLeft === 1 ? "● कल" : daysLeft > 1 ? `${daysLeft} दिन बाद` : "";
            return (
              <Link key={`${item.date}-${item.title}`} href="/vrat-tyohar" role="listitem" className="vrat-entry home-vrat-card" aria-label={`${item.title} — व्रत-त्योहार कैलेंडर देखें`}>
                <span className="vrat-entry-ico" aria-hidden>{item.emoji ?? "📅"}</span>
                <span className="vrat-entry-body">
                  <span className="home-vrat-top">
                    <b>{index === 0 ? `अगला व्रत · ${item.title}` : item.title}</b>
                    {badge && <span className={`home-vrat-badge${daysLeft <= 1 ? " is-soon" : ""}`}>{badge}</span>}
                  </span>
                  <small>{hindiDateLabel(item.date)}{item.detail ? ` · ${item.detail}` : " · एकादशी, पूर्णिमा व त्योहार"}</small>
                </span>
              </Link>
            );
          })}
        </div>
      ) : (
        <Link href="/vrat-tyohar" className="vrat-entry" aria-label="व्रत-त्योहार कैलेंडर देखें">
          <span className="vrat-entry-ico" aria-hidden>📅</span>
          <span className="vrat-entry-body">
            <b>व्रत-त्योहार कैलेंडर</b>
            <small>एकादशी, पूर्णिमा, प्रदोष और आने वाले त्योहार</small>
          </span>
          <span className="vrat-entry-go">देखें ›</span>
        </Link>
      ))}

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
            <span className="thumb live-thumb" aria-hidden>
              <span className="live-thumb-pill">● LIVE</span>
              <span>{live.emoji}</span>
              {live.viewers && <span className="live-thumb-count">{live.viewers}</span>}
            </span>
            <div>
              <h3>मध्याह्न आरती · काशी विश्वनाथ</h3>
              <p className="muted small">{live.temple} · शुरू हुई {live.startedAt}</p>
              <p className="viewers"><b className="good">● अभी चल रही है</b><span className="muted">· {live.viewers} भक्त जुड़े हैं</span></p>
            </div>
          </div>
          <button className="btn btn-purple btn-live-cta" onClick={() => playTrack(live.slug)}>
            <PlayGlyph size={16} /> आरती में शामिल हों
          </button>
          <p className="next-aarti">अगली आरती: <b>वैष्णो देवी अटका आरती · शाम 7:00 बजे</b> <span className="muted">(11 घंटे 51 मिनट में)</span></p>
        </article>

        <div className="bhajan-list bhajan-cards">
          {bhajans.map((t) => (
            <button key={t.slug} className="card bhajan-row" onClick={() => playTrack(t.slug)} aria-label={`${t.title} चलाएँ`}>
              <span className="thumb" style={{ background: t.tint }} aria-hidden>{t.emoji}</span>
              <span>
                <span className="t" style={{ display: "block" }}>{t.title}</span>
                <span className="s">{t.subtitle} · {Math.floor(t.durationSec / 60)}:{String(t.durationSec % 60).padStart(2, "0")}</span>
              </span>
              <span className="bhajan-wave" aria-hidden><i /><i /><i /><i /></span>
              <span className="play-btn play-btn-solid" aria-hidden><PlayGlyph size={15} /></span>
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
              <span className="e rashi-ico" aria-hidden>{r.emoji}</span>{r.name}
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
    </div>
  );
}
