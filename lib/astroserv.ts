// ─────────────────────────────────────────────────────────────
// AstroServ client — SIRF SERVER par chalta hai (BFF pattern).
// API key browser mein kabhi nahi jaati: ye file sirf Server
// Components / Route Handlers se import karo, client component se nahi.
// Backend band ho ya key na ho toh sample data fallback milta hai,
// app kabhi tootta nahi.
// ─────────────────────────────────────────────────────────────
import { cache } from "react";
import { weekStrip } from "./astro-map";
import { DEFAULT_CITY, toCity, type City } from "./city";
import { PANCHANG, RASHIS, type PanchangData, type Rashi } from "./data";
import {
  mapPanchang,
  mapRashifal,
  type AstroPanchangResponse,
  type AstroRashifalResponse,
} from "./astro-map";

if (typeof window !== "undefined") {
  throw new Error("lib/astroserv.ts server-only hai — client component se import mat karo");
}

const BASE_URL = (process.env.ASTROSERV_API_URL || "http://127.0.0.1:4010").replace(/\/$/, "");
const API_KEY = process.env.ASTROSERV_API_KEY || "";
const TIMEOUT_MS = 4000;
// Panchang/rashifal din mein ek baar badalta hai; 30 min cache se
// AstroServ credits bhi bachte hain (har call 1 credit).
const REVALIDATE_SEC = 1800;

/** Aaj ki tareekh diye gaye timezone mein, YYYY-MM-DD */
export function todayIn(timeZone = "Asia/Kolkata"): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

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
/**
 * Sample fallback chuni hui tareekh ke saath imaandaar rakho:
 * date label/week strip chune din ke, par tithi aadi namuna hi hai
 * (sample note UI mein dikhta hai) aur vrat dusre din ka daava nahi karta.
 */
function samplePanchang(city: City, dateIso: string, todayIso: string): PanchangData {
  if (dateIso === todayIso) return PANCHANG;
  const dateLabel = new Intl.DateTimeFormat("hi-IN", {
    timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long", year: "numeric",
  }).format(new Date(`${dateIso}T12:00:00Z`));
  return {
    ...PANCHANG,
    dateIso,
    isToday: false,
    dateLabel,
    place: city.nameHi,
    vrat: "",
    week: weekStrip(dateIso, todayIso),
  };
}

// cache() — ek hi request mein metadata + page dono maangein toh ek hi call/credit lage.
// Fetch cache URL (date+lat/lon) ke hisaab se alag hai, isliye har tareekh
// ka panchang 30 min ISR cache mein apni jagah rakhta hai.
export const getPanchang = cache(async (city: City, dateIso: string): Promise<PanchangData> => {
  const todayIso = todayIn(city.timezone);
  const data = await astroGet<AstroPanchangResponse>("/v1/panchang", {
    date: dateIso,
    lat: String(city.lat),
    lon: String(city.lon),
    locale: "hi",
    timezone: city.timezone,
  });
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
    false
  );
  if (!data?.cities) return null;
  const cities = data.cities.map(toCity).filter((c): c is City => c !== null);
  return cities.length ? cities : null;
}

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
