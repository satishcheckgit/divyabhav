// ─────────────────────────────────────────────────────────────
// AstroServ response → PWA UI shape mapping (pure functions).
// Response shapes AstroServ repo (satishcheckgit/astroserv) se liye gaye:
//  - GET /v1/panchang  → DailyPanchangResponse (src/astro/panchang.ts)
//  - GET /v1/rashifal  → RashifalResponse (src/astro/transits.ts)
// Dono response bina wrapper ke seedha JSON aate hain.
// Ye file client-safe hai (koi secret/env nahi) taaki mapping test ho sake.
// ─────────────────────────────────────────────────────────────
import { PANCHANG, RASHIS, type PanchangData, type Rashi } from "./data.ts";
import type { City } from "./city.ts";

export interface AstroPanchangResponse {
  date: string;
  locale: "hi" | "en";
  location: { cityId: string | null; nameHi: string; nameEn: string; lat: number; lon: number; timezone: string };
  weekday: { index: number; name: string };
  samvat: { vikram: number; shaka: number; label: string };
  maas: { index: number; name: string; isAdhik: boolean };
  paksha: "shukla" | "krishna";
  pakshaName: string;
  tithi: { number: number; name: string; fullName: string; endsAt: string; endsAtIso: string };
  nakshatra: { number: number; pada: number; name: string; endsAt: string; endsAtIso: string };
  yog: { number: number; name: string; endsAt: string; endsAtIso: string };
  karan: { number: number; name: string; endsAt: string; endsAtIso: string };
  moonSign: { index: number; name: string };
  sunSign: { index: number; name: string };
  ritu: string;
  ayana: string;
  sunrise: string;
  sunset: string;
  moonrise: string;
  moonset: string;
  muhurat: {
    brahmaMuhurat: string;
    abhijitMuhurat: string;
    amritKaal: string;
    rahukaal: string;
    yamaganda: string;
    gulikaKaal: string;
  };
  dishaShool: string;
  dayChoghadiya: { label: string; timeRange: string; quality: "shubh" | "labh" | "normal" | "ashubh"; note: string }[];
  nightChoghadiya: { label: string; timeRange: string; quality: "shubh" | "labh" | "normal" | "ashubh"; note: string }[];
}

export interface AstroRashiForecast {
  rashiNumber: number;
  rashiName: string;
  overallScore: number;
  verdict: "excellent" | "favorable" | "mixed" | "caution";
  verdictLabel: string;
  transitHouses: { moon: number; sun: number; mars: number; jupiter: number; saturn: number };
  luckyColor: string;
  luckyNumber: number;
  overview: string;
  career: string;
  finance: string;
  health: string;
  remedy: string;
}

export interface AstroRashifalResponse {
  date: string;
  period: "daily" | "monthly";
  locale: "hi" | "en";
  forecasts: AstroRashiForecast[];
}

/** "07:07 AM" → "7:07 AM" (UI ka purana format) */
export const clock = (t: string) => t.replace(/^0(\d:)/, "$1");

/** "11:56 AM - 12:38 PM" → "11:56 AM – 12:38 PM" */
export const range = (t: string) => t.split(" - ").map(clock).join(" – ");

/** Strip ke liye chhota range: "01:34 PM - 02:52 PM" → "1:34–2:52 PM" */
export const compactRange = (t: string) => {
  const [a, b] = t.split(" - ");
  if (!a || !b) return range(t);
  const mer = (x: string) => x.trim().slice(-2);
  const start = mer(a) === mer(b) ? clock(a).replace(/\s?(AM|PM)$/, "") : clock(a);
  return `${start}–${clock(b)}`;
};

const WEEKDAY_SHORT_HI = ["रवि", "सोम", "मंगल", "बुध", "गुरु", "शुक्र", "शनि"];

/**
 * selectedIso wale hafte ka Somvaar–Ravivaar strip.
 * Har din apni ISO tareekh rakhta hai (click → /panchang?date=...);
 * `selected` chuna hua din hai, `today` asal aaj — dono alag ho sakte hain.
 */
export function weekStrip(selectedIso: string, todayIso: string = selectedIso): PanchangData["week"] {
  const base = new Date(`${selectedIso}T12:00:00Z`);
  const dow = base.getUTCDay(); // 0=Ravivaar
  const mondayOffset = dow === 0 ? -6 : 1 - dow;
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(base);
    d.setUTCDate(base.getUTCDate() + mondayOffset + i);
    const iso = d.toISOString().slice(0, 10);
    return {
      day: WEEKDAY_SHORT_HI[d.getUTCDay()],
      date: d.getUTCDate(),
      iso,
      ...(iso === todayIso ? { today: true } : {}),
      ...(iso === selectedIso ? { selected: true } : {}),
    };
  });
}

export interface WeekDayState {
  selected: boolean;
  isToday: boolean;
  className: string;
}

/**
 * Week strip ke visual state — ek samay par sirf EK din selected (peela bhara).
 * `selected` flag hi chuna din hai; aaj (today) selected se alag hai — aaj
 * chuna na ho toh sirf ring/dot dikhta hai, peela bharav nahi. Kisi din par
 * selected flag na ho (purana static data) toh aaj hi selected maana jata hai.
 */
export function weekDayStates(week: PanchangData["week"]): WeekDayState[] {
  const hasSelected = week.some((d) => d.selected === true);
  return week.map((d) => {
    const selected = hasSelected ? d.selected === true : d.today === true;
    const isToday = d.today === true;
    return {
      selected,
      isToday,
      className: `week-day${selected ? " selected" : ""}${isToday ? " is-today" : ""}`,
    };
  });
}

export function mapPanchang(r: AstroPanchangResponse, todayIso: string = r.date): PanchangData {
  const dateLabel = `${r.weekday.name}, ${new Intl.DateTimeFormat("hi-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${r.date}T12:00:00Z`))}`;
  return {
    source: "astroserv",
    dateIso: r.date,
    isToday: r.date === todayIso,
    dateLabel,
    place: r.location.nameHi,
    tithi: r.tithi.fullName,
    tithiEnd: clock(r.tithi.endsAt),
    nakshatra: r.nakshatra.name,
    nakshatraEnd: `पाद ${r.nakshatra.pada} · ${clock(r.nakshatra.endsAt)}`,
    yoga: `${r.yog.name} योग`,
    karana: `${r.karan.name} करण`,
    sunrise: clock(r.sunrise),
    sunset: clock(r.sunset),
    moonrise: clock(r.moonrise),
    abhijit: range(r.muhurat.abhijitMuhurat),
    rahuKaal: range(r.muhurat.rahukaal),
    gulikaKaal: range(r.muhurat.gulikaKaal),
    pakshaName: r.pakshaName,
    moonSign: r.moonSign.name,
    sunSign: r.sunSign.name,
    maasName: r.maas.name,
    samvatLabel: r.samvat.label,
    vrat: "", // /v1/panchang mein vrat nahi aata; vrat-calendar alag endpoint hai
    strip: [
      { label: "तिथि", value: `${r.pakshaName.replace(/ पक्ष$/, "")} ${r.tithi.name}` },
      { label: "नक्षत्र", value: r.nakshatra.name },
      { label: "सूर्योदय", value: clock(r.sunrise) },
      { label: "राहु काल", value: compactRange(r.muhurat.rahukaal), danger: true },
    ],
    choghadiya: r.dayChoghadiya.map((c) => ({
      name: c.label,
      time: range(c.timeRange),
      good: c.quality !== "ashubh",
    })),
    week: weekStrip(r.date, todayIso),
  };
}

export function mapRashifal(r: AstroRashifalResponse): Rashi[] {
  if (!r.forecasts?.length) return RASHIS;
  const byNumber = new Map(r.forecasts.map((f) => [f.rashiNumber, f]));
  return RASHIS.map((base, i) => {
    const f = byNumber.get(i + 1);
    if (!f) return base;
    return {
      ...base,
      name: f.rashiName || base.name,
      prediction: f.overview,
      // Meters ke liye AstroServ overallScore deta hai; करियर/धन/सेहत
      // text ke roop mein aata hai, isliye number invent nahi karte.
      career: f.overallScore,
      prem: f.overallScore,
      sehat: f.overallScore,
      luckyNumber: f.luckyNumber,
      luckyColor: f.luckyColor,
      upaay: f.remedy,
      source: "astroserv" as const,
      overallScore: f.overallScore,
      verdictLabel: f.verdictLabel,
      careerText: f.career,
      financeText: f.finance,
      healthText: f.health,
    };
  });
}

/**
 * Panchang request ke query params — date + lat/lon URL mein hain,
 * isliye Next fetch cache har city+tareekh ke liye alag hai;
 * ek city ka cached panchang dusre city ko kabhi nahi milta.
 */
export function panchangQuery(city: City, dateIso: string): Record<string, string> {
  return {
    date: dateIso,
    lat: String(city.lat),
    lon: String(city.lon),
    locale: "hi",
    timezone: city.timezone,
  };
}

/**
 * Sample fallback imaandaar rakho: tithi aadi namuna hai (UI mein
 * "नमूना" note dikhta hai), par date label, jagah aur week strip
 * HAMESHA chuni tareekh + chune city ke honge. Pehle aaj ke liye
 * bandha hua PANCHANG (17 Dec, Delhi) seedha laut jata tha — isliye
 * Ayodhya chunne par bhi "17 दिसंबर · दिल्ली" dikhta tha.
 */
export function samplePanchang(city: City, dateIso: string, todayIso: string): PanchangData {
  const dateLabel = new Intl.DateTimeFormat("hi-IN", {
    timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long", year: "numeric",
  }).format(new Date(`${dateIso}T12:00:00Z`));
  return {
    ...PANCHANG,
    source: "sample",
    dateIso,
    isToday: dateIso === todayIso,
    dateLabel,
    place: city.nameHi,
    // Vrat sirf namuna wale din ka sach hai; dusre din daava nahi.
    vrat: dateIso === PANCHANG.dateIso ? PANCHANG.vrat : "",
    week: weekStrip(dateIso, todayIso),
  };
}
