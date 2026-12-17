// ─────────────────────────────────────────────────────────────
// City type + default city + cookie parse/serialize + fallback list.
// Ye file server aur client dono par chalti hai (koi secret nahi).
// AstroServ geo shape: { id, nameHi, nameEn, state, country, lat, lon,
// timezone, ... } — hum wahi fields rakhte hain jo UI/panchang ko chahiye.
// ─────────────────────────────────────────────────────────────

export type City = {
  id: string;
  nameHi: string;
  nameEn: string;
  state: string;
  country: string;
  lat: number;
  lon: number;
  timezone: string;
};

export const CITY_COOKIE = "db_city";

export const DEFAULT_CITY: City = {
  id: "delhi",
  nameHi: "नई दिल्ली",
  nameEn: "New Delhi",
  state: "Delhi",
  country: "IN",
  lat: 28.6139,
  lon: 77.209,
  timezone: "Asia/Kolkata",
};

// Backend/key na ho toh picker inhi se chalta hai (sample mode).
// Coordinates AstroServ presets se milte-julte rakhe hain.
export const FALLBACK_CITIES: City[] = [
  DEFAULT_CITY,
  { id: "varanasi", nameHi: "वाराणसी (काशी)", nameEn: "Varanasi", state: "Uttar Pradesh", country: "IN", lat: 25.3176, lon: 82.9739, timezone: "Asia/Kolkata" },
  { id: "lucknow", nameHi: "लखनऊ", nameEn: "Lucknow", state: "Uttar Pradesh", country: "IN", lat: 26.8467, lon: 80.9462, timezone: "Asia/Kolkata" },
  { id: "ayodhya", nameHi: "अयोध्या धाम", nameEn: "Ayodhya", state: "Uttar Pradesh", country: "IN", lat: 26.7922, lon: 82.1998, timezone: "Asia/Kolkata" },
  { id: "prayagraj", nameHi: "प्रयागराज", nameEn: "Prayagraj", state: "Uttar Pradesh", country: "IN", lat: 25.4358, lon: 81.8463, timezone: "Asia/Kolkata" },
  { id: "mathura", nameHi: "मथुरा", nameEn: "Mathura", state: "Uttar Pradesh", country: "IN", lat: 27.4924, lon: 77.6737, timezone: "Asia/Kolkata" },
  { id: "haridwar", nameHi: "हरिद्वार", nameEn: "Haridwar", state: "Uttarakhand", country: "IN", lat: 29.9457, lon: 78.1642, timezone: "Asia/Kolkata" },
  { id: "ujjain", nameHi: "उज्जैन", nameEn: "Ujjain", state: "Madhya Pradesh", country: "IN", lat: 23.1765, lon: 75.7885, timezone: "Asia/Kolkata" },
  { id: "mumbai", nameHi: "मुंबई", nameEn: "Mumbai", state: "Maharashtra", country: "IN", lat: 19.076, lon: 72.8777, timezone: "Asia/Kolkata" },
  { id: "jaipur", nameHi: "जयपुर", nameEn: "Jaipur", state: "Rajasthan", country: "IN", lat: 26.9124, lon: 75.7873, timezone: "Asia/Kolkata" },
  { id: "patna", nameHi: "पटना", nameEn: "Patna", state: "Bihar", country: "IN", lat: 25.5941, lon: 85.1376, timezone: "Asia/Kolkata" },
  { id: "kolkata", nameHi: "कोलकाता", nameEn: "Kolkata", state: "West Bengal", country: "IN", lat: 22.5726, lon: 88.3639, timezone: "Asia/Kolkata" },
  { id: "bengaluru", nameHi: "बेंगलुरु", nameEn: "Bengaluru", state: "Karnataka", country: "IN", lat: 12.9716, lon: 77.5946, timezone: "Asia/Kolkata" },
  { id: "chennai", nameHi: "चेन्नई", nameEn: "Chennai", state: "Tamil Nadu", country: "IN", lat: 13.0827, lon: 80.2707, timezone: "Asia/Kolkata" },
  { id: "ahmedabad", nameHi: "अहमदाबाद", nameEn: "Ahmedabad", state: "Gujarat", country: "IN", lat: 23.0225, lon: 72.5714, timezone: "Asia/Kolkata" },
  { id: "bhopal", nameHi: "भोपाल", nameEn: "Bhopal", state: "Madhya Pradesh", country: "IN", lat: 23.2599, lon: 77.4126, timezone: "Asia/Kolkata" },
  { id: "indore", nameHi: "इंदौर", nameEn: "Indore", state: "Madhya Pradesh", country: "IN", lat: 22.7196, lon: 75.8577, timezone: "Asia/Kolkata" },
  { id: "kanpur", nameHi: "कानपुर", nameEn: "Kanpur", state: "Uttar Pradesh", country: "IN", lat: 26.4499, lon: 80.3319, timezone: "Asia/Kolkata" },
  { id: "gorakhpur", nameHi: "गोरखपुर", nameEn: "Gorakhpur", state: "Uttar Pradesh", country: "IN", lat: 26.7606, lon: 83.3732, timezone: "Asia/Kolkata" },
  { id: "agra", nameHi: "आगरा", nameEn: "Agra", state: "Uttar Pradesh", country: "IN", lat: 27.1767, lon: 78.0081, timezone: "Asia/Kolkata" },
  { id: "noida", nameHi: "नोएडा", nameEn: "Noida", state: "Uttar Pradesh", country: "IN", lat: 28.5355, lon: 77.391, timezone: "Asia/Kolkata" },
  { id: "chandigarh", nameHi: "चंडीगढ़", nameEn: "Chandigarh", state: "Chandigarh", country: "IN", lat: 30.7333, lon: 76.7794, timezone: "Asia/Kolkata" },
  { id: "amritsar", nameHi: "अमृतसर", nameEn: "Amritsar", state: "Punjab", country: "IN", lat: 31.634, lon: 74.8723, timezone: "Asia/Kolkata" },
  { id: "hyderabad", nameHi: "हैदराबाद", nameEn: "Hyderabad", state: "Telangana", country: "IN", lat: 17.385, lon: 78.4867, timezone: "Asia/Kolkata" },
  { id: "pune", nameHi: "पुणे", nameEn: "Pune", state: "Maharashtra", country: "IN", lat: 18.5204, lon: 73.8567, timezone: "Asia/Kolkata" },
];

export const POPULAR_CITIES: City[] = FALLBACK_CITIES.slice(0, 8);

const TZ_RE = /^[A-Za-z_]+\/[A-Za-z_]+(?:\/[A-Za-z_]+)?$/;

function isValidCity(v: unknown): v is City {
  if (!v || typeof v !== "object") return false;
  const c = v as Record<string, unknown>;
  return (
    typeof c.id === "string" && c.id.length > 0 && c.id.length <= 80 &&
    typeof c.nameHi === "string" && c.nameHi.length > 0 && c.nameHi.length <= 80 &&
    typeof c.nameEn === "string" && c.nameEn.length <= 80 &&
    typeof c.state === "string" && c.state.length <= 80 &&
    typeof c.country === "string" && c.country.length <= 4 &&
    typeof c.lat === "number" && Number.isFinite(c.lat) && c.lat >= -66 && c.lat <= 66 &&
    typeof c.lon === "number" && Number.isFinite(c.lon) && c.lon >= -180 && c.lon <= 180 &&
    typeof c.timezone === "string" && TZ_RE.test(c.timezone)
  );
}

/** Cookie value → City; kuch bhi gadbad ho toh Delhi default. */
export function parseCityCookie(raw: string | undefined | null): City {
  if (!raw) return DEFAULT_CITY;
  try {
    const parsed: unknown = JSON.parse(decodeURIComponent(raw));
    return isValidCity(parsed) ? parsed : DEFAULT_CITY;
  } catch {
    return DEFAULT_CITY;
  }
}

export function serializeCityCookie(city: City): string {
  return encodeURIComponent(JSON.stringify(city));
}

/** Fallback list mein khoj — Hindi, English, state, id sab chalta hai. */
export function filterCities(query: string, list: City[] = FALLBACK_CITIES): City[] {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  return list.filter((c) =>
    [c.nameHi, c.nameEn, c.state, c.id].some((f) => f.toLowerCase().includes(q))
  );
}

/** AstroServ geo response item → City (extra fields chhod dete hain). */
export function toCity(raw: unknown): City | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const city: City = {
    id: String(r.id ?? ""),
    nameHi: String(r.nameHi ?? r.nameEn ?? ""),
    nameEn: String(r.nameEn ?? ""),
    state: String(r.state ?? ""),
    country: String(r.country ?? "IN"),
    lat: Number(r.lat),
    lon: Number(r.lon),
    timezone: String(r.timezone ?? "Asia/Kolkata"),
  };
  return isValidCity(city) ? city : null;
}
