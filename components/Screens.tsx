"use client";
import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PANCHANG, PUJAS, PUJA_CATEGORIES, RASHIS, TEMPLES, inr, type PanchangData, type Rashi } from "@/lib/data";
import { useStore } from "@/lib/store";
import Install from "./Install";
import PujaCard from "./PujaCard";

/* ── Panchang tab ── */
export function PanchangScreen({ panchang = PANCHANG }: { panchang?: PanchangData }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const isToday = panchang.isToday !== false;
  // Hafte ke din pehle se prefetch — click par data turant aaye.
  useEffect(() => {
    panchang.week.forEach((d) => { if (d.iso && !d.selected) router.prefetch(`/panchang?date=${d.iso}`); });
  }, [panchang.week, router]);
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
        {panchang.week.map((d) => {
          const selected = d.selected ?? d.today ?? false;
          return (
            <button key={d.iso ?? `${d.day}-${d.date}`}
              className={`week-day${selected ? " today" : ""}${d.today && !selected ? " is-today" : ""}`}
              onClick={() => goDay(d.iso)} aria-pressed={selected}
              aria-label={`${d.day} ${d.date}${d.today ? " (आज)" : ""}`}>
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
      <div className="info-grid">
        <div className="info-cell"><div className="k">तिथि</div><div className="v">{panchang.tithi}</div><div className="s">{panchang.tithiEnd}</div></div>
        <div className="info-cell"><div className="k">नक्षत्र</div><div className="v">{panchang.nakshatra}</div><div className="s">{panchang.nakshatraEnd}</div></div>
        <div className="info-cell"><div className="k">योग</div><div className="v">{panchang.yoga}</div><div className="s">{panchang.karana}</div></div>
        <div className="info-cell"><div className="k">चंद्रोदय</div><div className="v">{panchang.moonrise}</div><div className="s">{panchang.pakshaName}</div></div>
        <div className="info-cell"><div className="k">🌅 सूर्योदय</div><div className="v">{panchang.sunrise}</div><div className="s">सूर्यास्त {panchang.sunset}</div></div>
        <div className="info-cell"><div className="k">शुभ मुहूर्त (अभिजित)</div><div className="v" style={{ color: "var(--green)" }}>{panchang.abhijit}</div><div className="s">सभी कार्यों के लिए शुभ</div></div>
        <div className="info-cell"><div className="k">⚠️ राहु काल</div><div className="v danger">{panchang.rahuKaal}</div><div className="s">इस समय शुभ कार्य टालें</div></div>
        <div className="info-cell"><div className="k">गुलिक काल</div><div className="v">{panchang.gulikaKaal}</div><div className="s">सामान्य</div></div>
      </div>
      <section aria-label="चौघड़िया">
        <div className="section"><div className="section-head"><h2>{isToday ? "आज की चौघड़िया" : "चौघड़िया"}</h2><Link href="/panchang/aaj">पूरा पंचांग</Link></div></div>
        <div className="card list-card">
          {panchang.choghadiya.map((c, i) => (
            <div key={`${c.name}-${c.time}-${i}`} className="list-row">
              <span className={c.good ? "good" : "bad"}>{c.good ? "●" : "●"}</span>
              <b>{c.name}</b>
              <span className="end">{c.time} · {c.good ? "शुभ" : "अशुभ"}</span>
            </div>
          ))}
        </div>
      </section>
      {panchang.source === "sample" && <p className="sample-note" style={{ padding: "0 16px" }}>नमूना पंचांग डेटा — AstroServ जुड़ते ही असली दैनिक डेटा आएगा।</p>}
    </div>
  );
}

/* ── Kundli tab ── */
export function KundliScreen({ rashis = RASHIS }: { rashis?: Rashi[] }) {
  const [rashi, setRashi] = useState(rashis[0]);
  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const [tob, setTob] = useState("");
  const [place, setPlace] = useState("");
  const [chart, setChart] = useState<string[] | null>(null);
  const showToast = useStore((s) => s.showToast);

  const generate = () => {
    if (!name.trim() || !dob) { showToast("नाम और जन्म तिथि भरें"); return; }
    const seed = [...(name + dob + tob)].reduce((a, c) => a + c.charCodeAt(0), 0);
    const grahas = ["सूर्य", "चंद्र", "मंगल", "बुध", "गुरु", "शुक्र", "शनि", "राहु", "केतु", "लग्न", "—", "—"];
    const cells = Array.from({ length: 12 }, (_, i) => grahas[(seed + i * 5) % grahas.length]);
    setChart(cells);
    showToast("🔮 कुंडली तैयार है (नमूना)");
  };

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

      <section aria-label="जन्म कुंडली बनाएँ">
        <div className="section"><div className="section-head"><h2>जन्म कुंडली बनाएँ</h2></div></div>
        <div className="card kundli-chart">
          <div className="field" style={{ marginTop: 0 }}><label htmlFor="k-name">नाम</label>
            <input id="k-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="आपका नाम" /></div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div className="field"><label htmlFor="k-dob">जन्म तिथि</label>
              <input id="k-dob" type="date" value={dob} onChange={(e) => setDob(e.target.value)} /></div>
            <div className="field"><label htmlFor="k-tob">जन्म समय</label>
              <input id="k-tob" type="time" value={tob} onChange={(e) => setTob(e.target.value)} /></div>
          </div>
          <div className="field"><label htmlFor="k-place">जन्म स्थान</label>
            <input id="k-place" value={place} onChange={(e) => setPlace(e.target.value)} placeholder="जैसे — वाराणसी" /></div>
          <button className="btn btn-purple" style={{ marginTop: 18, minHeight: 54 }} onClick={generate}>कुंडली बनाएँ</button>
          {chart && (
            <>
              <div className="chart-grid" aria-label="जन्म कुंडली चार्ट">
                {chart.slice(0, 4).map((g, i) => <div key={i} className="chart-cell">{g}</div>)}
                <div className="chart-cell">{chart[4]}</div>
                <div className="chart-cell center">🪔<br />{name}<br /><span className="small muted">{place || "भारत"}</span></div>
                <div className="chart-cell">{chart[5]}</div>
                <div className="chart-cell">{chart[6]}</div>
                <div className="chart-cell">{chart[7]}</div>
                {chart.slice(8).map((g, i) => <div key={i} className="chart-cell">{g}</div>)}
              </div>
              <p className="sample-note">यह नमूना कुंडली है — सटीक ग्रह स्थिति के लिए ज्योतिष गणना जल्द जुड़ेगी।</p>
            </>
          )}
        </div>
      </section>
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

/* ── Profile tab ── */
export function ProfileScreen() {
  const { bookings, dark, toggleDark, jaapRounds, bellCount, showToast, city, setCityPickerOpen } = useStore();
  return (
    <>
      <div className="page-head"><h1>प्रोफ़ाइल</h1><p>नमस्ते, सत्य 🙏</p></div>
      <Install />
      <section aria-label="मेरी बुकिंग">
        <div className="section"><div className="section-head"><h2>मेरी पूजा बुकिंग</h2><Link href="/puja">नई पूजा</Link></div></div>
        {bookings.length === 0 ? (
          <div className="card" style={{ margin: "0 16px", padding: 22, textAlign: "center" }}>
            <div style={{ fontSize: 42 }}>🪔</div>
            <p style={{ fontWeight: 600, marginTop: 8 }}>अभी कोई बुकिंग नहीं है</p>
            <p className="muted small">पहली पूजा पर 50% छूट — BHAKTI50</p>
            <Link href="/puja" className="btn btn-purple" style={{ marginTop: 16 }}>पूजा देखें</Link>
          </div>
        ) : (
          <div className="card list-card">
            {bookings.map((b) => (
              <div key={b.id} className="list-row">
                <span style={{ fontSize: 26 }} aria-hidden>{b.emoji}</span>
                <span>
                  <b style={{ display: "block" }}>{b.pujaName}</b>
                  <span className="muted small">{b.date} · {b.time} · {b.name}{b.gotra ? ` · ${b.gotra} गोत्र` : ""}</span>
                </span>
                <span className="end"><b style={{ color: "var(--ink)" }}>{inr(b.price)}</b><br /><span className="small">#{b.id}</span></span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section aria-label="मेरी भक्ति">
        <div className="section"><div className="section-head"><h2>मेरी भक्ति</h2></div></div>
        <div className="card list-card">
          <div className="list-row">📿 पूर्ण माला (108 जाप)<span className="end"><b style={{ color: "var(--ink)" }}>{jaapRounds}</b></span></div>
          <div className="list-row">🔔 बजाई गई घंटी<span className="end"><b style={{ color: "var(--ink)" }}>{bellCount}</b></span></div>
        </div>
      </section>

      <section aria-label="सेटिंग्स">
        <div className="section"><div className="section-head"><h2>सेटिंग्स</h2></div></div>
        <div className="card list-card">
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
