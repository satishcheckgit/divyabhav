// ─────────────────────────────────────────────────────────────
// AstroServ client — SIRF SERVER par chalta hai (BFF pattern).
// API key browser mein kabhi nahi jaati: ye file sirf Server
// Components / Route Handlers se import karo, client component se nahi.
// Backend band ho ya key na ho toh sample data fallback milta hai,
// app kabhi tootta nahi.
// ─────────────────────────────────────────────────────────────
import { cache } from "react";
import { DEFAULT_CITY, toCity, type City } from "./city";
import { RASHIS, type PanchangData, type Rashi } from "./data";
import {
  mapPanchang,
  mapRashifal,
  panchangQuery,
  samplePanchang,
  type AstroPanchangResponse,
  type AstroRashifalResponse,
} from "./astro-map";
import { todayIn } from "./panchang-date";
import {
  dailyThemeFromApi,
  type ApiFestivalEvent,
  type ApiVratEvent,
} from "./daily-theme";
import type { HomeEventTheme } from "./home-events";
import {
  mapVratCalendar,
  sampleVratCalendar,
  vratCalendarQueries,
  type VratCalendarData,
} from "./vrat-calendar";
import {
  mapKundali,
  sampleKundali,
  timezoneOffsetMinutes,
  type AstroKundaliResponse,
  type KundliInput,
  type KundliResult,
} from "./kundli-map";

if (typeof window !== "undefined") {
  throw new Error("lib/astroserv.ts server-only hai — client component se import mat karo");
}

// Hosted backend default hai; local astroserv chalana ho toh
// .env.local mein ASTROSERV_API_URL=http://127.0.0.1:4010 daal do.
const BASE_URL = (process.env.ASTROSERV_API_URL || "https://api.divyabhav.tech").trim().replace(/\/+$/, "");
const API_KEY = process.env.ASTROSERV_API_KEY || "";
// Hosted backend ki latency ~1s+ hai (2026-12-18 naapa), isliye 8s.
const TIMEOUT_MS = 8000;
// Panchang/rashifal tareekh ke liye fixed hai aur tareekh URL mein
// jaati hai — din badalte hi nayi call apne aap hoti hai. Isliye
// 6 ghante cache surakshit hai: din bhar mein ek sheher-tareekh par
// zyada se zyada ~4 call, pehle 30-min par ~48 hoti thi (har call
// 1 credit). Cache key URL hai, matlab sheher (lat/lon) + tareekh.
const REVALIDATE_SEC = 6 * 60 * 60;

export { todayIn };

async function astroGet<T>(path: string, params: Record<string, string>, revalidate: number | false = REVALIDATE_SEC): Promise<T | null> {
  if (!API_KEY) return null; // key nahi → seedha fallback, bekaar call nahi
  const url = `${BASE_URL}${path}?${new URLSearchParams(params).toString()}`;
  try {
    const res = await fetch(url, {
      headers: { "x-api-key": API_KEY, accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      ...(revalidate === false ? { cache: "no-store" as const } : { next: { revalidate, tags: ["astroserv"] } }),
    });
    if (!res.ok) {
      // Error body se wajah batao (scope_forbidden / insufficient_credits /
      // invalid_api_key) taaki fallback ki asal wajah terminal mein dikhe.
      let code = "";
      try {
        const body = (await res.json()) as { error?: { code?: string }; code?: string };
        code = body?.error?.code || body?.code || "";
      } catch { /* body JSON nahi hai */ }
      console.warn(
        `[astroserv] ${path} → HTTP ${res.status}${code ? ` (${code})` : ""}, sample data fallback` +
          (code === "scope_forbidden"
            ? " — API key mein is endpoint ka scope nahi hai; AstroServ mein nayi seed key banao (saare scopes milte hain) aur .env.local update karke PWA restart karo"
            : "")
      );
      return null;
    }
    return (await res.json()) as T;
  } catch (err) {
    console.warn(`[astroserv] ${path} nahi mila (${(err as Error).name}), sample data fallback`);
    return null;
  }
}

/**
 * Chuni hui tareekh ka asli panchang user ke default city ke liye, ya sample fallback.
 * city preset ki jagah lat/lon bhejte hain: AstroServ /v1/panchang unknown
 * city id par 400 deta hai, par lat/lon har geo-search city ke liye chalta hai.
 */
// cache() — ek hi request mein metadata + page dono maangein toh ek hi call/credit lage.
// Fetch cache URL (date+lat/lon) ke hisaab se alag hai, isliye har tareekh
// ka panchang 6 ghante ISR cache mein apni jagah rakhta hai.
export const getPanchang = cache(async (city: City, dateIso: string): Promise<PanchangData> => {
  const todayIso = todayIn(city.timezone);
  const data = await astroGet<AstroPanchangResponse>("/v1/panchang", panchangQuery(city, dateIso));
  if (!data?.tithi || !data?.muhurat) return samplePanchang(city, dateIso, todayIso);
  try {
    // lat/lon wale response mein jagah ka naam generic ho sakta hai —
    // user ke chune city ka Hindi naam hi dikhao.
    return { ...mapPanchang(data, todayIso), place: city.nameHi };
  } catch {
    return samplePanchang(city, dateIso, todayIso);
  }
});

export const getTodayPanchang = cache(async (city: City = DEFAULT_CITY): Promise<PanchangData> =>
  getPanchang(city, todayIn(city.timezone))
);

/**
 * City search — AstroServ GET /v1/geo/cities?q=&country=IN&limit=
 * (scope: geo). Backend/key na ho toh null, caller fallback list use kare.
 * Geo data lagbhag kabhi nahi badalta, isliye 1 din cache (credits bhi bache).
 */
export async function searchCities(query: string): Promise<City[] | null> {
  const data = await astroGet<{ cities?: unknown[] }>(
    "/v1/geo/cities",
    { ...(query.trim() ? { q: query.trim() } : {}), country: "IN", limit: "20" },
    24 * 60 * 60
  );
  if (!data?.cities) return null;
  const cities = data.cities.map(toCity).filter((c): c is City => c !== null);
  return cities.length ? cities : null;
}

/* ── Daily vrat/tyohar theme ─────────────────────────────────
 * GET /v1/vrat-calendar + /v1/festivals (scope: vrat, 1-1 credit).
 * Mahina bhar ka data ek call mein aata hai; 6 ghante cache se
 * credits bhi bachte hain aur theme din bhar sthir rehta hai.
 * Backend band/key na ho toh null — caller static theme par girta
 * hai, Home kabhi tootta nahi. City lat/lon in endpoints mein
 * nahi jaata (backend apna ref city use karta hai).
 */
const DAILY_THEME_REVALIDATE_SEC = 6 * 60 * 60;

/* Ek mahine ka kachcha vrat+tyohar data — daily theme aur
 * vrat-tyohar calendar dono yahi use karte hain. Pehle dono alag-alag
 * wahi do endpoint mangate the (profile par theme + calendar ek
 * saath = dohari call ka khatra); ab cache() se ek hi request mein
 * ek baar, aur fetch cache se 6 ghante tak dobara call hi nahi. */
const getVratFestivalsRaw = cache(async (month: string) => {
  const q = vratCalendarQueries(month);
  const [vrat, festivals] = await Promise.all([
    astroGet<{ events?: ApiVratEvent[] }>("/v1/vrat-calendar", q.vrat, DAILY_THEME_REVALIDATE_SEC),
    astroGet<{ festivals?: ApiFestivalEvent[] }>("/v1/festivals", q.festivals, DAILY_THEME_REVALIDATE_SEC),
  ]);
  return { vratEvents: vrat?.events, festivals: festivals?.festivals };
});

export const getDailyApiTheme = cache(async (todayIso: string): Promise<HomeEventTheme | null> => {
  const raw = await getVratFestivalsRaw(todayIso.slice(0, 7));
  if (!raw.vratEvents && !raw.festivals) return null;
  try {
    return dailyThemeFromApi(raw, todayIso);
  } catch {
    return null;
  }
});

/**
 * Vrat-tyohar calendar — chune mahine ke vrat + tyohar ek saath.
 * Wahi endpoint jo daily theme use karta hai; 6 ghante cache
 * (saal-mahina-locale key), credits bachte hain. Backend band/key
 * na ho toh namuna list, source "sample" ke saath saaf labelled.
 */
export const getVratTyoharMonth = cache(async (month: string): Promise<VratCalendarData> => {
  const raw = await getVratFestivalsRaw(month);
  if (!raw.vratEvents && !raw.festivals) return sampleVratCalendar(month);
  try {
    return {
      month,
      items: mapVratCalendar(raw, month),
      source: "api",
    };
  } catch {
    return sampleVratCalendar(month);
  }
});

/** Aaj ka asli rashifal (12 rashi, Hindi) ya sample fallback */
export const getTodayRashifal = cache(async (): Promise<Rashi[]> => {
  const data = await astroGet<AstroRashifalResponse>("/v1/rashifal", {
    date: todayIn(),
    period: "daily",
    locale: "hi",
  });
  if (!data?.forecasts?.length) return RASHIS;
  try {
    return mapRashifal(data);
  } catch {
    return RASHIS;
  }
});

/* ── Kundli ───────────────────────────────────────────────────
 * POST /v1/kundali/birth-chart (scope: kundali, 5 credits/call).
 * Personal janm data hai — cache bilkul nahi (no-store), retry bhi nahi
 * (retry = dobara credits). Backend na mile toh namuna + saaf soochna.
 */
const KUNDLI_TIMEOUT_MS = 15000;

export async function fetchKundali(input: KundliInput): Promise<KundliResult> {
  const fallback = (notice: string) => sampleKundali(input, notice);
  if (!API_KEY) {
    return fallback("ज्योतिष गणना सेवा अभी जुड़ी नहीं है — यह नमूना कुंडली है।");
  }
  try {
    const res = await fetch(`${BASE_URL}/v1/kundali/birth-chart`, {
      method: "POST",
      headers: {
        "x-api-key": API_KEY,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        name: input.name,
        birthDate: input.birthDate,
        birthTime: input.birthTime,
        place: input.place,
        lat: input.lat,
        lon: input.lon,
        timezoneOffsetMinutes: timezoneOffsetMinutes(input.timezone, input.birthDate, input.birthTime),
        locale: "hi",
        detail: "basic",
      }),
      signal: AbortSignal.timeout(KUNDLI_TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) {
      let code = "";
      try {
        const body = (await res.json()) as { error?: { code?: string }; code?: string };
        code = body?.error?.code || body?.code || "";
      } catch { /* body JSON nahi hai */ }
      console.warn(`[astroserv] /v1/kundali/birth-chart → HTTP ${res.status}${code ? ` (${code})` : ""}, namuna fallback`);
      return fallback(
        code === "insufficient_credits"
          ? "गणना सेवा के क्रेडिट समाप्त हैं — यह नमूना कुंडली है, थोड़ी देर बाद फिर प्रयास करें।"
          : code === "scope_forbidden" || code === "invalid_api_key"
            ? "गणना सेवा की कुंजी में kundali अनुमति नहीं है — यह नमूना कुंडली है।"
            : "गणना सेवा अभी उपलब्ध नहीं है — यह नमूना कुंडली है, थोड़ी देर बाद फिर प्रयास करें।"
      );
    }
    const data = (await res.json()) as AstroKundaliResponse;
    return mapKundali(data, todayIn(input.timezone))
      ?? fallback("गणना सेवा से अधूरा जवाब मिला — यह नमूना कुंडली है।");
  } catch (err) {
    console.warn(`[astroserv] kundali nahi mili (${(err as Error).name}), namuna fallback`);
    return fallback("गणना सेवा से संपर्क नहीं हो पाया — यह नमूना कुंडली है, थोड़ी देर बाद फिर प्रयास करें।");
  }
}
