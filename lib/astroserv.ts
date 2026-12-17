// ─────────────────────────────────────────────────────────────
// AstroServ client — SIRF SERVER par chalta hai (BFF pattern).
// API key browser mein kabhi nahi jaati: ye file sirf Server
// Components / Route Handlers se import karo, client component se nahi.
// Backend band ho ya key na ho toh sample data fallback milta hai,
// app kabhi tootta nahi.
// ─────────────────────────────────────────────────────────────
import { cache } from "react";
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
 * Aaj ka asli panchang user ke default city ke liye, ya sample fallback.
 * city preset ki jagah lat/lon bhejte hain: AstroServ /v1/panchang unknown
 * city id par 400 deta hai, par lat/lon har geo-search city ke liye chalta hai.
 */
// cache() — ek hi request mein metadata + page dono maangein toh ek hi call/credit lage
export const getTodayPanchang = cache(async (city: City = DEFAULT_CITY): Promise<PanchangData> => {
  const data = await astroGet<AstroPanchangResponse>("/v1/panchang", {
    date: todayIn(city.timezone),
    lat: String(city.lat),
    lon: String(city.lon),
    locale: "hi",
    timezone: city.timezone,
  });
  if (!data?.tithi || !data?.muhurat) return PANCHANG;
  try {
    // lat/lon wale response mein jagah ka naam generic ho sakta hai —
    // user ke chune city ka Hindi naam hi dikhao.
    return { ...mapPanchang(data), place: city.nameHi };
  } catch {
    return PANCHANG;
  }
});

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
