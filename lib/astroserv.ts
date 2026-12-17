// ─────────────────────────────────────────────────────────────
// AstroServ client — SIRF SERVER par chalta hai (BFF pattern).
// API key browser mein kabhi nahi jaati: ye file sirf Server
// Components / Route Handlers se import karo, client component se nahi.
// Backend band ho ya key na ho toh sample data fallback milta hai,
// app kabhi tootta nahi.
// ─────────────────────────────────────────────────────────────
import { cache } from "react";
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

/** Aaj ki tareekh IST mein, YYYY-MM-DD */
export function todayIst(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

async function astroGet<T>(path: string, params: Record<string, string>): Promise<T | null> {
  if (!API_KEY) return null; // key nahi → seedha fallback, bekaar call nahi
  const url = `${BASE_URL}${path}?${new URLSearchParams(params).toString()}`;
  try {
    const res = await fetch(url, {
      headers: { "x-api-key": API_KEY, accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next: { revalidate: REVALIDATE_SEC, tags: ["astroserv"] },
    });
    if (!res.ok) {
      console.warn(`[astroserv] ${path} → HTTP ${res.status}, sample data fallback`);
      return null;
    }
    return (await res.json()) as T;
  } catch (err) {
    console.warn(`[astroserv] ${path} nahi mila (${(err as Error).name}), sample data fallback`);
    return null;
  }
}

/** Aaj ka asli panchang (Delhi, Hindi) ya sample fallback */
// cache() — ek hi request mein metadata + page dono maangein toh ek hi call/credit lage
export const getTodayPanchang = cache(async (): Promise<PanchangData> => {
  const data = await astroGet<AstroPanchangResponse>("/v1/panchang", {
    date: todayIst(),
    city: "delhi",
    locale: "hi",
    timezone: "Asia/Kolkata",
  });
  if (!data?.tithi || !data?.muhurat) return PANCHANG;
  try {
    return mapPanchang(data);
  } catch {
    return PANCHANG;
  }
});

/** Aaj ka asli rashifal (12 rashi, Hindi) ya sample fallback */
export const getTodayRashifal = cache(async (): Promise<Rashi[]> => {
  const data = await astroGet<AstroRashifalResponse>("/v1/rashifal", {
    date: todayIst(),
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
