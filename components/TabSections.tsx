"use client";
// Panchang details + Kundli form — ek hi jagah, do jagah reuse:
// Panchang/Kundli screens aur Home ke पंचांग/कुंडली category tabs.
// Design/classes bilkul existing wale hain, kuch naya nahi banaya.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { PanchangData } from "@/lib/data";
import type { City } from "@/lib/city";
import type { KundliResult } from "@/lib/kundli-map";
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

/* ── Janm kundli form + chart ──
 * Asli ganana AstroServ se, apne server ke raaste (/api/kundli) —
 * API key browser mein kabhi nahi aati. Backend na mile toh namuna
 * chart, hamesha saaf "नमूना" soochna ke saath.
 * Chart grid ka layout/design bilkul pehle jaisa hai. */
export function KundliForm({ idPrefix = "k" }: { idPrefix?: string }) {
  const defaultCity = useStore((s) => s.city);
  const showToast = useStore((s) => s.showToast);
  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const [tob, setTob] = useState("");
  const [placeQuery, setPlaceQuery] = useState("");
  const [birthCity, setBirthCity] = useState<City | null>(null);
  const [suggestions, setSuggestions] = useState<City[]>([]);
  const [result, setResult] = useState<KundliResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Janm sthan khoj — wahi /api/cities proxy jo city picker use karta hai.
  useEffect(() => {
    clearTimeout(timer.current);
    const q = placeQuery.trim();
    if (!q || birthCity) { setSuggestions([]); return; }
    timer.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/cities?q=${encodeURIComponent(q)}`);
        const data = (await res.json()) as { cities?: City[] };
        setSuggestions((data.cities ?? []).slice(0, 6));
      } catch {
        setSuggestions([]);
      }
    }, 300); // debounce — har akshar par call nahi
    return () => clearTimeout(timer.current);
  }, [placeQuery, birthCity]);

  const choosePlace = (city: City) => {
    setBirthCity(city);
    setPlaceQuery(`${city.nameHi}${city.state ? `, ${city.state}` : ""}`);
    setSuggestions([]);
  };

  const generate = async () => {
    if (loading) return;
    if (!dob) { setError("जन्म तिथि भरें।"); return; }
    if (!tob) { setError("जन्म समय भरें — कुंडली के लिए समय ज़रूरी है।"); return; }
    setError("");
    setLoading(true);
    const city = birthCity ?? defaultCity;
    try {
      const res = await fetch("/api/kundli", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          birthDate: dob,
          birthTime: tob,
          place: city.nameEn || city.nameHi,
          lat: city.lat,
          lon: city.lon,
          timezone: city.timezone,
        }),
      });
      const data = (await res.json()) as KundliResult & { error?: string };
      if (!res.ok || data.error) {
        setError(data.error || "कुंडली नहीं बन पाई, थोड़ी देर बाद फिर प्रयास करें।");
        return;
      }
      setResult(data);
      showToast(data.source === "astroserv" ? "🔮 कुंडली तैयार है" : "🔮 नमूना कुंडली तैयार है");
    } catch {
      setError("संपर्क नहीं हो पाया, थोड़ी देर बाद फिर प्रयास करें।");
    } finally {
      setLoading(false);
    }
  };

  const placeLabel = birthCity
    ? `${birthCity.nameHi}${birthCity.state ? `, ${birthCity.state}` : ""}`
    : defaultCity.nameHi;
  const cells = result?.houses ?? [];

  return (
    <section aria-label="जन्म कुंडली बनाएँ">
      <div className="section"><div className="section-head"><h2>जन्म कुंडली बनाएँ</h2></div></div>
      <div className="card kundli-chart">
        <div className="field" style={{ marginTop: 0 }}><label htmlFor={`${idPrefix}-name`}>नाम</label>
          <input id={`${idPrefix}-name`} value={name} onChange={(e) => setName(e.target.value)} placeholder="आपका नाम" autoComplete="name" /></div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div className="field"><label htmlFor={`${idPrefix}-dob`}>जन्म तिथि</label>
            <input id={`${idPrefix}-dob`} type="date" value={dob} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDob(e.target.value)} /></div>
          <div className="field"><label htmlFor={`${idPrefix}-tob`}>जन्म समय</label>
            <input id={`${idPrefix}-tob`} type="time" value={tob} onChange={(e) => setTob(e.target.value)} /></div>
        </div>
        <div className="field"><label htmlFor={`${idPrefix}-place`}>जन्म स्थान</label>
          <input
            id={`${idPrefix}-place`}
            value={placeQuery}
            onChange={(e) => { setPlaceQuery(e.target.value); setBirthCity(null); }}
            placeholder={`जैसे — हिसार (डिफ़ॉल्ट: ${defaultCity.nameHi})`}
            role="combobox"
            aria-expanded={suggestions.length > 0}
            aria-controls={`${idPrefix}-place-list`}
            autoComplete="off"
          />
          {suggestions.length > 0 && (
            <div className="city-list" id={`${idPrefix}-place-list`} role="listbox" aria-label="जन्म स्थान चुनें">
              {suggestions.map((c) => (
                <button key={c.id} type="button" role="option" aria-selected={birthCity?.id === c.id} className="city-row" onClick={() => choosePlace(c)}>
                  <span className="city-names"><b>{c.nameHi}</b><span className="small muted">{c.nameEn}{c.state ? ` · ${c.state}` : ""}</span></span>
                </button>
              ))}
            </div>
          )}
          <p className="small muted" style={{ marginTop: 6 }}>
            {birthCity
              ? `चुना स्थान: ${placeLabel}`
              : `स्थान न चुनें तो आपका डिफ़ॉल्ट शहर (${defaultCity.nameHi}) लगेगा।`}
          </p>
        </div>
        {error && <p className="small" role="alert" style={{ color: "var(--danger, #b91c1c)", marginTop: 10 }}>{error}</p>}
        <button
          className="btn btn-purple"
          style={{ marginTop: 18, minHeight: 54, opacity: loading ? 0.7 : 1 }}
          onClick={generate}
          disabled={loading}
          aria-busy={loading}
        >
          {loading ? "कुंडली बन रही है…" : "कुंडली बनाएँ"}
        </button>
        {result && (
          <>
            <div className="chart-grid" aria-label="जन्म कुंडली चार्ट">
              {cells.slice(0, 4).map((h) => <ChartCell key={h.houseNumber} house={h} />)}
              <ChartCell house={cells[4]} />
              <div className="chart-cell center">🪔<br />{name.trim() || "जातक"}<br /><span className="small muted">{placeLabel}</span></div>
              <ChartCell house={cells[5]} />
              <ChartCell house={cells[6]} />
              <ChartCell house={cells[7]} />
              {cells.slice(8).map((h) => <ChartCell key={h.houseNumber} house={h} />)}
            </div>
            {result.source === "astroserv" ? (
              <div className="card list-card" style={{ marginTop: 12 }}>
                <div className="list-row"><b>लग्न</b><span className="end">{result.lagna}</span></div>
                {result.moonSign && <div className="list-row"><b>चंद्र राशि</b><span className="end">{result.moonSign}</span></div>}
                {result.sunSign && <div className="list-row"><b>सूर्य राशि</b><span className="end">{result.sunSign}</span></div>}
                {result.nakshatra && <div className="list-row"><b>जन्म नक्षत्र</b><span className="end">{result.nakshatra}</span></div>}
                {result.currentDasha && (
                  <div className="list-row"><b>वर्तमान महादशा</b>
                    <span className="end">{result.currentDasha.lord} · {result.currentDasha.endDate} तक</span></div>
                )}
                {result.mangalDosha && <div className="list-row"><b>मंगल दोष</b><span className="end">{result.mangalDosha}</span></div>}
              </div>
            ) : (
              <p className="sample-note">{result.notice || "यह नमूना कुंडली है।"}</p>
            )}
          </>
        )}
      </div>
    </section>
  );
}

/** Chart ka ek ghar: rashi ka naam + usmein baithe grah. Lagna ghar alag dikhta hai. */
function ChartCell({ house }: { house?: KundliResult["houses"][number] }) {
  if (!house) return <div className="chart-cell" />;
  const isLagna = house.grahas.includes("लग्न");
  return (
    <div
      className="chart-cell"
      style={isLagna ? { borderColor: "var(--purple)", background: "var(--purple-soft)" } : undefined}
      aria-label={`${house.houseNumber}वाँ भाव, ${house.signName}${house.grahas.length ? `, ${house.grahas.join(", ")}` : ""}`}
    >
      <span>
        <span className="small muted" style={{ display: "block", fontWeight: 500 }}>{house.signName}</span>
        {house.grahas.join(" ") || "—"}
      </span>
    </div>
  );
}
