"use client";
// City picker bottom sheet — header location ya Profile "मेरा शहर" se khulta hai.
// Search /api/cities se (server proxy), popular cities turant dikhte hain.
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { POPULAR_CITIES, type City } from "@/lib/city";
import { useSheetDrag } from "@/lib/use-sheet-drag";
import { useStore } from "@/lib/store";
import { CloseGlyph } from "./Icons";

export default function CityPicker() {
  const router = useRouter();
  const { city, setCity, cityPickerOpen, setCityPickerOpen } = useStore();
  const closeCity = useCallback(() => setCityPickerOpen(false), [setCityPickerOpen]);
  const { sheetRef, scrimRef, sheetDragProps } = useSheetDrag(closeCity);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<City[]>(POPULAR_CITIES);
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (!cityPickerOpen) return;
    setQuery("");
    setResults(POPULAR_CITIES);
  }, [cityPickerOpen]);

  useEffect(() => {
    if (!cityPickerOpen) return;
    clearTimeout(timer.current);
    const q = query.trim();
    if (!q) {
      setResults(POPULAR_CITIES);
      setLoading(false);
      return;
    }
    setLoading(true);
    timer.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/cities?q=${encodeURIComponent(q)}`);
        const data = (await res.json()) as { cities?: City[] };
        setResults(data.cities ?? []);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300); // debounce — har akshar par call nahi
    return () => clearTimeout(timer.current);
  }, [query, cityPickerOpen]);

  if (!cityPickerOpen) return null;

  const choose = (c: City) => {
    setCity(c); // persist + cookie + sheet band + toast
    router.refresh(); // server panchang naye city ke hisaab se dobara aaye
  };

  return (
    <>
      <div ref={scrimRef} className="scrim" onClick={closeCity} aria-hidden />
      <div ref={sheetRef as React.RefObject<HTMLDivElement>} {...sheetDragProps} className="sheet city-sheet" role="dialog" aria-modal="true" aria-label="अपना शहर चुनें">
        <div className="grabber" aria-hidden />
        <button className="sheet-close" onClick={closeCity} aria-label="बंद करें"><CloseGlyph size={18} /></button>
        <h2 className="city-title">अपना शहर चुनें</h2>
        <p className="muted small">पंचांग, सूर्योदय और मुहूर्त इसी शहर के हिसाब से दिखेंगे।</p>
        <form className="city-search" role="search" onSubmit={(e) => e.preventDefault()}>
          <span aria-hidden>🔍</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="शहर खोजें — जैसे लखनऊ या lucknow"
            aria-label="शहर खोजें"
            autoFocus
          />
        </form>
        {!query.trim() && <p className="city-label">लोकप्रिय शहर</p>}
        <div className="city-list" role="listbox" aria-label="शहरों की सूची">
          {results.map((c) => {
            const selected = c.id === city.id;
            return (
              <button
                key={c.id}
                className={`city-row${selected ? " selected" : ""}`}
                onClick={() => choose(c)}
                role="option"
                aria-selected={selected}
              >
                <span aria-hidden>📍</span>
                <span className="city-names">
                  <b>{c.nameHi}</b>
                  <span className="muted small">{c.nameEn}{c.state ? ` · ${c.state}` : ""}</span>
                </span>
                {selected && <span className="city-check" aria-label="चुना हुआ शहर">✓</span>}
              </button>
            );
          })}
          {loading && <p className="muted small city-empty">खोज रहे हैं…</p>}
          {!loading && results.length === 0 && (
            <p className="muted small city-empty">कोई शहर नहीं मिला — दूसरा नाम आज़माएँ।</p>
          )}
        </div>
      </div>
    </>
  );
}
