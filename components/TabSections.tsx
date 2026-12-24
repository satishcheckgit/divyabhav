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
import KundliResultView from "./KundliResultView";
import { KundliGateSheet, KundliLoginPrompt } from "./LoginPrompt";
import {
  decideGuestKundli, guestCacheFrom, pendingFrom, type KundliBirth,
} from "@/lib/kundli-save";
import { saveKundliToAccount } from "@/lib/kundli-save-client";
import { RASHIS } from "@/lib/data";
import {
  DAY_PARTS, buildBirthDate, buildBirthTime, onlyDigits,
  splitBirthDate, splitBirthTime, timeSummary,
  type BirthDateParts, type BirthTimeParts, type DayPart,
} from "@/lib/kundli-form";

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
 * Chart North Indian diamond style mein hai, design system ke rangon mein. */
export function KundliForm({ idPrefix = "k" }: { idPrefix?: string }) {
  const defaultCity = useStore((s) => s.city);
  const profileKundli = useStore((s) => s.profileKundli);
  const showToast = useStore((s) => s.showToast);
  const setProfileKundli = useStore((s) => s.setProfileKundli);
  const setMyRashiSlug = useStore((s) => s.setMyRashiSlug);
  const [name, setName] = useState("");
  // Tareekh/samay ke aasan dabbe — server ko wahi purana
  // YYYY-MM-DD / HH:MM jaata hai (lib/kundli-form.ts).
  const [dateParts, setDateParts] = useState<BirthDateParts>({ day: "", month: "", year: "" });
  const [timeParts, setTimeParts] = useState<BirthTimeParts>({ hour: "", minute: "", part: "subah" });
  const [attempted, setAttempted] = useState(false);
  const boxRefs = useRef<(HTMLInputElement | null)[]>([]);
  const touchedRef = useRef(false);
  const prefilledRef = useRef(false);
  const [placeQuery, setPlaceQuery] = useState("");
  const [birthCity, setBirthCity] = useState<City | null>(null);
  const [suggestions, setSuggestions] = useState<City[]>([]);
  const [result, setResult] = useState<KundliResult | null>(null);
  const [resultBirth, setResultBirth] = useState<KundliBirth | null>(null);
  const [saveNote, setSaveNote] = useState("");
  const [gateOpen, setGateOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Ek baar bhara hua yaad rahe: saved kundli se form pehle se bhara
  // aaye. User ne kuch badal diya ho toh uski marzi, upar nahi likhte.
  useEffect(() => {
    if (!profileKundli || prefilledRef.current || touchedRef.current) return;
    const d = splitBirthDate(profileKundli.birthDate);
    const t = splitBirthTime(profileKundli.birthTime);
    if (!d && !t) return;
    prefilledRef.current = true;
    if (profileKundli.name) setName(profileKundli.name);
    if (d) setDateParts(d);
    if (t) setTimeParts(t);
    if (profileKundli.place) {
      setPlaceQuery(profileKundli.place);
      if (typeof profileKundli.lat === "number" && typeof profileKundli.lon === "number") {
        setBirthCity({
          id: "saved-birth-place", nameHi: profileKundli.place, nameEn: profileKundli.place,
          state: "", country: "IN", lat: profileKundli.lat, lon: profileKundli.lon,
          timezone: profileKundli.timezone || "Asia/Kolkata",
        });
      }
    }
  }, [profileKundli]);

  const todayIso = new Date().toISOString().slice(0, 10);
  const dateResult = buildBirthDate(dateParts, todayIso);
  const timeResult = buildBirthTime(timeParts);
  const dateComplete = Boolean(dateParts.day && dateParts.month && dateParts.year);
  const timeComplete = Boolean(timeParts.hour && timeParts.minute);
  const dateError = !dateResult.ok && (attempted || dateComplete) ? dateResult.error : "";
  const timeError = !timeResult.ok && (attempted || timeComplete) ? timeResult.error : "";
  const summary = timeSummary(timeParts);
  const allReady = dateResult.ok && timeResult.ok;

  // Dabba bharte hi agle par — din 4–9 / mahina 2–9 / ghanta 2–9 /
  // minute 6–9 par dusra ank aa hi nahi sakta, isliye turant aage.
  const focusBox = (i: number) => boxRefs.current[i]?.focus();
  const shouldAdvance = (index: number, value: string) => {
    if (index === 2 || index === 4) return false; // saal / minute aakhri
    if (value.length >= 2) return true;
    if (value.length !== 1) return false;
    const n = Number(value);
    if (index === 0) return n >= 4; // din
    if (index === 1) return n >= 2; // mahina
    if (index === 3) return n >= 2; // ghanta
    return false;
  };

  const setBox = (index: number, raw: string) => {
    touchedRef.current = true;
    const digits = raw.replace(/\D/g, "");
    // Poori tareekh/samay chipka diya (15081995 / 0730) toh baant do.
    if (index === 0 && digits.length > 2) {
      setDateParts({ day: digits.slice(0, 2), month: digits.slice(2, 4), year: digits.slice(4, 8) });
      focusBox(3);
      return;
    }
    if (index === 3 && digits.length > 2) {
      setTimeParts((p) => ({ ...p, hour: digits.slice(0, 2), minute: digits.slice(2, 4) }));
      return;
    }
    const maxLen = index === 2 ? 4 : 2;
    const value = onlyDigits(raw, maxLen);
    if (index < 3) {
      const key = (["day", "month", "year"] as const)[index];
      setDateParts((p) => ({ ...p, [key]: value }));
    } else {
      const key = index === 3 ? "hour" : "minute";
      setTimeParts((p) => ({ ...p, [key]: value }));
    }
    if (shouldAdvance(index, value)) focusBox(index + 1);
  };

  const boxKeyDown = (index: number) => (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Khaali dabbe par backspace — pichle dabbe par wapas.
    if (e.key === "Backspace" && !e.currentTarget.value && index > 0) {
      e.preventDefault();
      focusBox(index - 1);
    }
  };

  const boxProps = (index: number, value: string) => ({
    ref: (el: HTMLInputElement | null) => { boxRefs.current[index] = el; },
    value,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setBox(index, e.target.value),
    onKeyDown: boxKeyDown(index),
    inputMode: "numeric" as const,
    autoComplete: "off",
  });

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

  // Result screen par lagao + profile saar taaza (pehle jaisa).
  const showResult = (data: KundliResult, birth: KundliBirth, city: City) => {
    setResult(data);
    setResultBirth(birth);
    setProfileKundli({ name: birth.name ?? "", birthDate: birth.birthDate, birthTime: birth.birthTime, place: birth.birthPlace, lagna: data.lagna, moonSign: data.moonSign, nakshatra: data.nakshatra, source: data.source, lat: city.lat, lon: city.lon, timezone: city.timezone });
    const rashi = RASHIS.find((r) => r.name === data.moonSign);
    if (rashi) setMyRashiSlug(rashi.slug);
  };

  const generate = async () => {
    if (loading) return;
    setAttempted(true);
    if (!dateResult.ok) { focusBox(0); return; }
    if (!timeResult.ok) { focusBox(3); return; }
    const dob = dateResult.value;
    const tob = timeResult.value;
    const city = birthCity ?? defaultCity;
    const birth: KundliBirth = {
      ...(name.trim() ? { name: name.trim() } : {}),
      birthDate: dob,
      birthTime: tob,
      birthPlace: city.nameHi,
      lat: city.lat,
      lon: city.lon,
    };
    const store = useStore.getState();
    const decision = decideGuestKundli({
      authStatus: store.authStatus,
      guest: store.guestKundli,
      nextBirth: birth,
    });
    // Wahi janm dobara: phone wali kundli turant, API call nahi.
    if (decision === "cached" && store.guestKundli) {
      setError("");
      setSaveNote("");
      showResult(store.guestKundli.result, store.guestKundli.birth, city);
      showToast("🔮 आपकी कुंडली तैयार है");
      return;
    }
    // Guest ki dusri alag kundli: login gate, pehli kundli/form surakshit.
    if (decision === "gate") {
      setGateOpen(true);
      return;
    }
    setError("");
    setSaveNote("");
    setLoading(true);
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
      showResult(data, birth, city);
      showToast(data.source === "astroserv" ? "🔮 कुंडली तैयार है" : "🔮 नमूना कुंडली तैयार है");
      // Namuna na ginati mein, na save mein (guestCacheFrom/pendingFrom null).
      const pending = pendingFrom(birth, data);
      if (!pending) return;
      if (useStore.getState().authStatus === "logged-in") {
        // Logged-in: khate mein auto-save (wahi janm update, dup nahi).
        const outcome = await saveKundliToAccount(pending);
        if (outcome.status === "saved" || outcome.status === "updated") {
          setSaveNote("✓ कुंडली आपके खाते में सुरक्षित है — प्रोफ़ाइल में परिवार की कुंडली में देखें।");
        } else {
          // 5 poori / galti: result dikhta rahega, sandesh saath mein.
          setSaveNote(outcome.message);
          if (outcome.status === "error") useStore.getState().setPendingKundliSave(pending);
        }
      } else {
        // Guest ki muft kundli: phone par poori + login par chadhne ko taiyaar.
        const cache = guestCacheFrom(birth, data);
        if (cache) useStore.getState().setGuestKundli(cache);
        useStore.getState().setPendingKundliSave(pending);
      }
    } catch {
      setError("संपर्क नहीं हो पाया, थोड़ी देर बाद फिर प्रयास करें।");
    } finally {
      setLoading(false);
    }
  };

  const placeLabel = birthCity
    ? `${birthCity.nameHi}${birthCity.state ? `, ${birthCity.state}` : ""}`
    : defaultCity.nameHi;

  return (
    <section aria-label="जन्म कुंडली बनाएँ">
      <div className="section"><div className="section-head"><h2>जन्म कुंडली बनाएँ</h2></div></div>
      <div className="card kundli-chart">
        <div className="field" style={{ marginTop: 0 }}><label htmlFor={`${idPrefix}-name`}>नाम</label>
          <input id={`${idPrefix}-name`} value={name} onChange={(e) => { touchedRef.current = true; setName(e.target.value); }} placeholder="आपका नाम" autoComplete="name" /></div>
        <fieldset className="field kundli-fieldset">
          <legend className="kundli-legend">
            <span>जन्म तिथि</span>
            <span className="kundli-example">जैसे 15/08/1995</span>
          </legend>
          <div className="kundli-date-row">
            <div className="kundli-box">
              <label htmlFor={`${idPrefix}-dob-day`}>दिन</label>
              <input id={`${idPrefix}-dob-day`} {...boxProps(0, dateParts.day)} placeholder="15"
                aria-invalid={Boolean(dateError)} aria-describedby={dateError ? `${idPrefix}-dob-error` : undefined} />
            </div>
            <div className="kundli-box">
              <label htmlFor={`${idPrefix}-dob-month`}>महीना</label>
              <input id={`${idPrefix}-dob-month`} {...boxProps(1, dateParts.month)} placeholder="08"
                aria-invalid={Boolean(dateError)} aria-describedby={dateError ? `${idPrefix}-dob-error` : undefined} />
            </div>
            <div className="kundli-box kundli-box-year">
              <label htmlFor={`${idPrefix}-dob-year`}>साल</label>
              <input id={`${idPrefix}-dob-year`} {...boxProps(2, dateParts.year)} placeholder="1995"
                aria-invalid={Boolean(dateError)} aria-describedby={dateError ? `${idPrefix}-dob-error` : undefined} />
            </div>
          </div>
          {dateError && <p className="kundli-field-error" id={`${idPrefix}-dob-error`} role="alert">{dateError}</p>}
        </fieldset>
        <fieldset className="field kundli-fieldset">
          <legend className="kundli-legend"><span>जन्म समय</span></legend>
          <div className="kundli-time-row">
            <div className="kundli-box">
              <label htmlFor={`${idPrefix}-tob-hour`}>घंटा</label>
              <input id={`${idPrefix}-tob-hour`} {...boxProps(3, timeParts.hour)} placeholder="7"
                aria-invalid={Boolean(timeError)} aria-describedby={timeError ? `${idPrefix}-tob-error` : undefined} />
            </div>
            <span className="kundli-colon" aria-hidden="true">:</span>
            <div className="kundli-box">
              <label htmlFor={`${idPrefix}-tob-minute`}>मिनट</label>
              <input id={`${idPrefix}-tob-minute`} {...boxProps(4, timeParts.minute)} placeholder="30"
                aria-invalid={Boolean(timeError)} aria-describedby={timeError ? `${idPrefix}-tob-error` : undefined} />
            </div>
            {summary && <span className="kundli-time-summary" aria-live="polite">{summary}</span>}
          </div>
          <div className="kundli-part-row" role="radiogroup" aria-label="समय का हिस्सा">
            {DAY_PARTS.map((part) => (
              <button
                key={part.id}
                type="button"
                role="radio"
                aria-checked={timeParts.part === part.id}
                className={`kundli-part-chip${timeParts.part === part.id ? " active" : ""}`}
                onClick={() => { touchedRef.current = true; setTimeParts((p) => ({ ...p, part: part.id as DayPart })); }}
              >
                {part.label}
              </button>
            ))}
          </div>
          {timeError && <p className="kundli-field-error" id={`${idPrefix}-tob-error`} role="alert">{timeError}</p>}
        </fieldset>
        <div className="field"><label htmlFor={`${idPrefix}-place`}>जन्म स्थान</label>
          <input
            id={`${idPrefix}-place`}
            value={placeQuery}
            onChange={(e) => { touchedRef.current = true; setPlaceQuery(e.target.value); setBirthCity(null); }}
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
        <p className="small muted" style={{ marginTop: 8 }}>एक बार भरें, अगली बार यही याद रहेगा।</p>
        {allReady && !result && (
          <p className="kundli-ready" role="status">सब तैयार है — बटन दबाकर कुंडली बनाएँ</p>
        )}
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
            <KundliResultView
              result={result}
              name={(resultBirth?.name || name.trim()) || "जातक"}
              placeLabel={resultBirth?.birthPlace || placeLabel}
            />
            {result.source === "astroserv" && (
              <>
                {saveNote && <p className="kundli-save-note" role="status">{saveNote}</p>}
                <KundliLoginPrompt />
              </>
            )}
          </>
        )}
        {gateOpen && (
          <KundliGateSheet
            onClose={() => setGateOpen(false)}
            onAuthenticated={() => { setGateOpen(false); void generate(); }}
          />
        )}
      </div>
    </section>
  );
}

