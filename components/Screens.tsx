"use client";
import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PANCHANG, PUJAS, PUJA_CATEGORIES, RASHIS, TEMPLES, inr, type PanchangData, type Rashi } from "@/lib/data";
import { weekDayStates } from "@/lib/astro-map";
import { useStore } from "@/lib/store";
import Install from "./Install";
import PujaCard from "./PujaCard";
import { KundliForm, PanchangDetails } from "./TabSections";
import type { Greeting } from "@/lib/greeting";
import type { HomeEventTheme } from "@/lib/home-events";
import type { VratCalendarItem } from "@/lib/vrat-calendar";

/* ── Panchang tab ── */
export function PanchangScreen({ panchang = PANCHANG }: { panchang?: PanchangData }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const isToday = panchang.isToday !== false;
  // Hafte ke din pehle se prefetch — click par data turant aaye.
  useEffect(() => {
    panchang.week.forEach((d) => { if (d.iso && !d.selected) router.prefetch(`/panchang?date=${d.iso}`); });
  }, [panchang.week, router]);
  const dayStates = weekDayStates(panchang.week);
  const goDay = (iso?: string) => {
    if (!iso || pending) return;
    startTransition(() => router.push(`/panchang?date=${iso}`));
  };
  return (
    <div aria-busy={pending} style={pending ? { opacity: 0.55, pointerEvents: "none" } : undefined}>
      <div className="page-head">
        <h1>पंचांग</h1>
        <p>{panchang.dateLabel} · {panchang.place}</p>
      </div>
      <div className="week-strip" role="tablist" aria-label="सप्ताह">
        {panchang.week.map((d, i) => {
          const state = dayStates[i];
          return (
            <button key={d.iso ?? `${d.day}-${d.date}`}
              className={state.className}
              onClick={() => goDay(d.iso)} aria-pressed={state.selected}
              aria-current={state.isToday ? "date" : undefined}
              aria-label={`${d.day} ${d.date}${state.isToday ? " (आज)" : ""}`}>
              {d.day}<b>{d.date}</b>
            </button>
          );
        })}
      </div>
      <div className="offer" style={{ background: "#fff8e1", border: "1px solid #ffe082" }}>
        <div><b style={{ color: "#b45309" }}>🪔 {panchang.vrat && isToday ? `आज का व्रत: ${panchang.vrat}` : isToday ? `आज: ${panchang.tithi}` : panchang.tithi}</b>
          <p className="small muted">{panchang.vrat ? "माँ दुर्गा की पूजा का शुभ दिन" : `${panchang.nakshatra} नक्षत्र · अभिजित ${panchang.abhijit}`}</p></div>
        <Link href={panchang.vrat ? "/puja/durga-saptashati-path" : "/panchang/aaj"} className="coupon" style={{ borderColor: "#b45309", color: "#b45309" }}>{panchang.vrat ? "पूजा बुक करें" : "पूरा पंचांग"}</Link>
      </div>
      <PanchangDetails panchang={panchang} isToday={isToday} />
      {/* Vrat-tyohar calendar pravesh — additive, panchang layout waisa hi */}
      <Link href="/vrat-tyohar" className="vrat-entry" aria-label="व्रत-त्योहार कैलेंडर देखें">
        <span className="vrat-entry-ico" aria-hidden>📅</span>
        <span className="vrat-entry-body">
          <b>व्रत-त्योहार कैलेंडर</b>
          <small>इस महीने के एकादशी, पूर्णिमा, प्रदोष व त्योहार</small>
        </span>
        <span className="vrat-entry-go">देखें ›</span>
      </Link>
      {panchang.source === "sample" && <p className="sample-note" style={{ padding: "0 16px" }}>नमूना पंचांग डेटा — AstroServ जुड़ते ही असली दैनिक डेटा आएगा।</p>}
    </div>
  );
}

/* ── Kundli tab ── */
export function KundliScreen({ rashis = RASHIS }: { rashis?: Rashi[] }) {
  const [rashi, setRashi] = useState(rashis[0]);

  return (
    <>
      <div className="page-head"><h1>कुंडली व राशिफल</h1><p>आज का राशिफल और अपनी जन्म कुंडली बनाएँ</p></div>
      <div className="rashi-scroll" style={{ paddingTop: 12 }}>
        {rashis.map((r) => (
          <button key={r.slug} className="rashi-chip" onClick={() => setRashi(r)} aria-pressed={rashi.slug === r.slug}
            style={rashi.slug === r.slug ? { background: "var(--purple-soft)", borderColor: "var(--purple-bright)", color: "var(--purple)" } : undefined}>
            <span className="e" aria-hidden>{r.emoji}</span>{r.name}
          </button>
        ))}
      </div>
      <article className="card" style={{ margin: "6px 16px 0", padding: 18 }}>
        <h2 style={{ fontSize: 19 }}>{rashi.emoji} {rashi.name} राशि · आज</h2>
        <p className="muted small">{rashi.dates} · शुभ अंक {rashi.luckyNumber} · शुभ रंग {rashi.luckyColor}</p>
        <p style={{ marginTop: 10, lineHeight: 1.65 }}>{rashi.prediction}</p>
        {rashi.overallScore !== undefined ? (
          <>
            <div style={{ marginTop: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, fontWeight: 600 }}><span>आज का शुभ स्कोर{rashi.verdictLabel ? ` · ${rashi.verdictLabel}` : ""}</span><span>{rashi.overallScore}%</span></div>
              <div className="meter"><i style={{ width: `${rashi.overallScore}%` }} /></div>
            </div>
            {rashi.careerText && <p style={{ marginTop: 12, lineHeight: 1.6 }}><b>करियर:</b> {rashi.careerText}</p>}
            {rashi.financeText && <p style={{ marginTop: 8, lineHeight: 1.6 }}><b>धन:</b> {rashi.financeText}</p>}
            {rashi.healthText && <p style={{ marginTop: 8, lineHeight: 1.6 }}><b>सेहत:</b> {rashi.healthText}</p>}
          </>
        ) : (
          ([["करियर", rashi.career], ["प्रेम", rashi.prem], ["सेहत", rashi.sehat]] as const).map(([k, v]) => (
            <div key={k} style={{ marginTop: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, fontWeight: 600 }}><span>{k}</span><span>{v}%</span></div>
              <div className="meter"><i style={{ width: `${v}%` }} /></div>
            </div>
          ))
        )}
        <p style={{ marginTop: 14 }}><b>आज का उपाय:</b> {rashi.upaay}</p>
        <Link href={`/rashifal/${rashi.slug}`} className="link-btn">पूरा {rashi.name} राशिफल पढ़ें →</Link>
      </article>

      <KundliForm />
    </>
  );
}

/* ── Puja tab ── */
export function PujaScreen() {
  const [cat, setCat] = useState("सभी");
  const playTrack = useStore((s) => s.playTrack);
  const list = useMemo(() => (cat === "सभी" ? PUJAS : PUJAS.filter((p) => p.category === cat)), [cat]);
  return (
    <>
      <div className="page-head"><h1>पूजा बुक करें</h1><p>आपके नाम और गोत्र से, लाइव वीडियो पर</p></div>
      <div className="offer">
        <div><b>पहली पूजा पर 50% छूट</b><p className="small muted">पूजा के बाद प्रसाद घर भेजा जाएगा</p></div>
        <span className="coupon">BHAKTI50</span>
      </div>
      <div className="chips" style={{ marginTop: 16 }} role="tablist" aria-label="पूजा श्रेणी">
        {PUJA_CATEGORIES.map((c) => (
          <button key={c} className={`chip${cat === c ? " active" : ""}`} onClick={() => setCat(c)} aria-pressed={cat === c}>{c}</button>
        ))}
      </div>
      <div className="puja-grid" style={{ marginTop: 16 }}>
        {list.map((p) => <PujaCard key={p.slug} puja={p} />)}
      </div>
      <section aria-label="मंदिर लाइव दर्शन">
        <div className="section"><div className="section-head"><h2>मंदिर लाइव दर्शन</h2></div></div>
        <div className="card bhajan-list" style={{ marginTop: 0 }}>
          {TEMPLES.map((t) => (
            <button key={t.name} className="bhajan-row" onClick={() => playTrack(t.track)} aria-label={`${t.name} आरती चलाएँ`}>
              <span className="thumb" style={{ background: t.tint }} aria-hidden>{t.emoji}</span>
              <span>
                <span className="t" style={{ display: "block" }}>{t.name} · {t.place}</span>
                <span className="s">{t.aarti}</span>
              </span>
              <span className="play-btn" aria-hidden>▶</span>
            </button>
          ))}
        </div>
      </section>
    </>
  );
}

/* ── Profile tab ──
 * Umda profile: themed header, meri kundli, aaj ka rashifal,
 * bhakti yatra stats, aane wala vrat, booking + settings.
 * Booking/settings/city/dark-mode bandobast pehle jaisa hi hai. */
export function ProfileScreen({
  rashis = RASHIS,
  greeting,
  eventTheme = null,
  nextVrat = null,
  todayIso,
}: {
  rashis?: Rashi[];
  greeting?: Greeting;
  eventTheme?: HomeEventTheme | null;
  nextVrat?: VratCalendarItem | null;
  todayIso?: string;
}) {
  const { bookings, dark, toggleDark, jaapRounds, jaap, bellCount, showToast, city, setCityPickerOpen, userName, setUserName, profileKundli, myRashiSlug, setMyRashiSlug } = useStore();
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(userName);
  const myRashi = rashis.find((r) => r.slug === myRashiSlug) ?? null;
  const t = eventTheme?.theme;
  const headerStyle = t
    ? { background: `linear-gradient(160deg, ${t.gradientFrom}, ${t.gradientTo})`, color: t.text }
    : undefined;
  const mutedStyle = t ? { color: t.muted } : undefined;
  const daysLeft = nextVrat && todayIso
    ? Math.round((Date.parse(nextVrat.date) - Date.parse(todayIso)) / 86400000)
    : null;
  const vratBadge = daysLeft === 0 ? "आज" : daysLeft === 1 ? "कल" : daysLeft !== null ? `${daysLeft} दिन बाद` : "";
  const saveName = () => {
    const name = nameDraft.trim();
    if (name) setUserName(name);
    setEditingName(false);
  };
  return (
    <>
      <div className="profile-head" style={headerStyle} data-profile-theme={eventTheme?.id ?? "normal"}>
        <div className="profile-avatar" aria-hidden>{(userName.trim() || "भ").slice(0, 1)}</div>
        <div className="profile-head-text">
          {editingName ? (
            <form className="profile-name-form" onSubmit={(e) => { e.preventDefault(); saveName(); }}>
              <input value={nameDraft} onChange={(e) => setNameDraft(e.target.value)} aria-label="आपका नाम" autoFocus maxLength={40} />
              <button type="submit" className="btn btn-purple">सहेजें</button>
            </form>
          ) : (
            <h1>{greeting ? `${greeting.salutation}, ` : "नमस्ते, "}{userName} 🙏
              <button className="profile-edit" onClick={() => { setNameDraft(userName); setEditingName(true); }} aria-label="नाम बदलें">✏️</button>
            </h1>
          )}
          <p style={mutedStyle}>{greeting ? greeting.abhivadan : "ॐ नमः शिवाय"}</p>
          <p style={mutedStyle}>📍 {city.nameHi}{city.state ? `, ${city.state}` : ""}{myRashi ? ` · ${myRashi.emoji} ${myRashi.name} राशि` : ""}</p>
          {eventTheme ? <p className="profile-theme-line" style={mutedStyle}>{eventTheme.title} · {eventTheme.greetingLine}</p> : null}
        </div>
      </div>
      <div className="profile-install"><Install /></div>

      <section className="profile-section" aria-label="मेरी कुंडली">
        <div className="section"><div className="section-head"><h2>मेरी कुंडली</h2><Link href="/kundli">कुंडली देखें</Link></div></div>
        {profileKundli ? (
          <Link href="/kundli" className="card profile-info-card">
            <span className="profile-info-ico" aria-hidden>🔮</span>
            <span className="profile-info-text">
              <b>लग्न {profileKundli.lagna || "—"} · चंद्र राशि {profileKundli.moonSign || "—"}</b>
              <span className="muted small">जन्म नक्षत्र {profileKundli.nakshatra || "—"} · {profileKundli.birthDate} · {profileKundli.place}{profileKundli.source === "sample" ? " · नमूना" : ""}</span>
            </span>
            <span className="end" aria-hidden>›</span>
          </Link>
        ) : (
          <div className="card profile-info-card profile-cta-card">
            <span className="profile-info-ico" aria-hidden>🔮</span>
            <span className="profile-info-text"><b>अपनी जन्म कुंडली बनाएँ</b><span className="muted small">एक बार बनाएँ, लग्न-राशि-नक्षत्र यहाँ दिखेगा</span></span>
            <Link href="/kundli" className="btn btn-purple end">बनाएँ</Link>
          </div>
        )}
      </section>

      <section className="profile-section" aria-label="आज का मेरा राशिफल">
        <div className="section"><div className="section-head"><h2>आज का मेरा राशिफल</h2><Link href="/rashifal">सभी राशियाँ</Link></div></div>
        {myRashi ? (
          <Link href={`/rashifal/${myRashi.slug}`} className="card profile-info-card">
            <span className="profile-info-ico" aria-hidden>{myRashi.emoji}</span>
            <span className="profile-info-text"><b>{myRashi.name} राशि{myRashi.source === "sample" ? " · नमूना" : ""}</b><span className="muted small">{myRashi.prediction}</span></span>
            <span className="end" aria-hidden>›</span>
          </Link>
        ) : (
          <div className="card profile-rashi-picker">
            <p><b>अपनी राशि चुनें</b> <span className="muted small">— रोज़ का राशिफल यहाँ दिखेगा</span></p>
            <div className="profile-rashi-grid">
              {rashis.map((r) => (
                <button key={r.slug} onClick={() => setMyRashiSlug(r.slug)} aria-label={`${r.name} राशि चुनें`}>
                  <span aria-hidden>{r.emoji}</span>{r.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="profile-section" aria-label="मेरी भक्ति यात्रा">
        <div className="section"><div className="section-head"><h2>मेरी भक्ति यात्रा</h2></div></div>
        <div className="profile-stats">
          <div className="card profile-stat"><span aria-hidden>🔔</span><b>{bellCount}</b><span className="muted small">बजाई घंटी</span></div>
          <div className="card profile-stat"><span aria-hidden>📿</span><b>{jaapRounds}</b><span className="muted small">पूर्ण माला{jaap ? ` · ${jaap}/108` : ""}</span></div>
          <div className="card profile-stat"><span aria-hidden>🪔</span><b>{bookings.length}</b><span className="muted small">पूजा बुकिंग</span></div>
          <Link href="/vrat-tyohar" className="card profile-stat"><span aria-hidden>📅</span><b>व्रत</b><span className="muted small">कैलेंडर देखें</span></Link>
        </div>
      </section>

      <section className="profile-section" aria-label="आने वाला व्रत">
        <div className="section"><div className="section-head"><h2>आने वाला व्रत-त्योहार</h2><Link href="/vrat-tyohar">कैलेंडर</Link></div></div>
        <Link href="/vrat-tyohar" className="card profile-info-card">
          <span className="profile-info-ico" aria-hidden>{nextVrat?.emoji ?? "📅"}</span>
          <span className="profile-info-text">
            <b>{nextVrat ? nextVrat.title : "व्रत-त्योहार कैलेंडर"}</b>
            <span className="muted small">{nextVrat ? `${nextVrat.date}${vratBadge ? ` · ${vratBadge}` : ""}` : "आने वाले व्रत और त्योहार देखें"}</span>
          </span>
          <span className="end" aria-hidden>›</span>
        </Link>
      </section>

      <section className="profile-section" aria-label="मेरी बुकिंग">
        <div className="section"><div className="section-head"><h2>मेरी पूजा बुकिंग</h2><Link href="/puja">नई पूजा</Link></div></div>
        {bookings.length === 0 ? (
          <div className="card" style={{ margin: "0 16px", padding: 22, textAlign: "center" }}>
            <div style={{ fontSize: 42 }}>🪔</div>
            <p style={{ fontWeight: 600, marginTop: 8 }}>अभी कोई बुकिंग नहीं है</p>
            <p className="muted small">पहली पूजा पर 50% छूट — BHAKTI50</p>
            <Link href="/puja" className="btn btn-purple" style={{ marginTop: 16 }}>पूजा देखें</Link>
          </div>
        ) : (
          <div className="card list-card profile-bookings">
            {bookings.map((b) => (
              <div key={b.id} className="list-row">
                <span style={{ fontSize: 26 }} aria-hidden>{b.emoji}</span>
                <span className="profile-booking-text">
                  <b style={{ display: "block" }}>{b.pujaName}</b>
                  <span className="muted small">{b.date} · {b.time} · {b.name}{b.gotra ? ` · ${b.gotra} गोत्र` : ""}</span>
                </span>
                <span className="end"><b style={{ color: "var(--ink)" }}>{inr(b.price)}</b><br /><span className="small">#{b.id}</span></span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="profile-section" aria-label="सेटिंग्स">
        <div className="section"><div className="section-head"><h2>सेटिंग्स</h2></div></div>
        <div className="card list-card profile-settings">
          <div className="list-row">🌙 डार्क थीम
            <span className="end">
              <button className={`switch${dark ? " on" : ""}`} onClick={toggleDark} role="switch" aria-checked={dark} aria-label="डार्क थीम" />
            </span>
          </div>
          <button className="list-row" onClick={() => setCityPickerOpen(true)}>📍 मेरा शहर<span className="end">{city.nameHi} ›</span></button>
          <button className="list-row" onClick={() => showToast("भाषा: हिंदी (English जल्द आएगी)")}>🌐 भाषा<span className="end">हिंदी ›</span></button>
          <button className="list-row" onClick={() => showToast("🔔 आरती रिमाइंडर सेटिंग जल्द आएगी")}>🔔 सूचनाएँ<span className="end">›</span></button>
          <Link href="/panchang/aaj" className="list-row">📅 आज का पंचांग<span className="end">›</span></Link>
          <Link href="/rashifal" className="list-row">✨ आज का राशिफल<span className="end">›</span></Link>
        </div>
      </section>
      <p className="sample-note" style={{ padding: "0 16px" }}>दिव्य भक्ति v1.0 · नमूना संस्करण — बुकिंग इसी फ़ोन में सहेजी जाती है।</p>
    </>
  );
}
