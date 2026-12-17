"use client";
// Panchang details + Kundli form — ek hi jagah, do jagah reuse:
// Panchang/Kundli screens aur Home ke पंचांग/कुंडली category tabs.
// Design/classes bilkul existing wale hain, kuch naya nahi banaya.
import Link from "next/link";
import { useState } from "react";
import type { PanchangData } from "@/lib/data";
import { useStore } from "@/lib/store";

/* ── Panchang ki poori jaankari: info-grid + चौघड़िया ── */
export function PanchangDetails({ panchang, isToday = true }: { panchang: PanchangData; isToday?: boolean }) {
  return (
    <>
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
    </>
  );
}

/* ── Janm kundli form + chart (namuna, jaisa pehle se labelled hai) ── */
export function KundliForm({ idPrefix = "k" }: { idPrefix?: string }) {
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
    <section aria-label="जन्म कुंडली बनाएँ">
      <div className="section"><div className="section-head"><h2>जन्म कुंडली बनाएँ</h2></div></div>
      <div className="card kundli-chart">
        <div className="field" style={{ marginTop: 0 }}><label htmlFor={`${idPrefix}-name`}>नाम</label>
          <input id={`${idPrefix}-name`} value={name} onChange={(e) => setName(e.target.value)} placeholder="आपका नाम" /></div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div className="field"><label htmlFor={`${idPrefix}-dob`}>जन्म तिथि</label>
            <input id={`${idPrefix}-dob`} type="date" value={dob} onChange={(e) => setDob(e.target.value)} /></div>
          <div className="field"><label htmlFor={`${idPrefix}-tob`}>जन्म समय</label>
            <input id={`${idPrefix}-tob`} type="time" value={tob} onChange={(e) => setTob(e.target.value)} /></div>
        </div>
        <div className="field"><label htmlFor={`${idPrefix}-place`}>जन्म स्थान</label>
          <input id={`${idPrefix}-place`} value={place} onChange={(e) => setPlace(e.target.value)} placeholder="जैसे — वाराणसी" /></div>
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
  );
}
