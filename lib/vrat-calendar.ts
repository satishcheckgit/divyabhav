// ─────────────────────────────────────────────────────────────
// Vrat-tyohar calendar — pure mapping/filter (client-safe, testable).
// AstroServ contract:
//   GET /v1/vrat-calendar?year=&month=&locale=hi&detail=full
//     → { events: [{ id, date, type, title, maas, paksha, muhuratHint }] }
//   GET /v1/festivals?year=&month=&locale=hi&detail=full&region=north
//     → { festivals: [{ id, date, title, maas, tithi, category, description }] }
// Backend band/key na ho toh sample list, hamesha "नमूना" label ke saath —
// namuna kabhi asli data ban kar nahi dikhta.
// ─────────────────────────────────────────────────────────────
import { deityForName, hindiDateLabel, type ApiFestivalEvent, type ApiVratEvent, type DeityId } from "./daily-theme.ts";

export type VratFilterId = "sabhi" | "ekadashi" | "purnima" | "pradosh" | "chaturthi" | "tyohar";

export const VRAT_FILTERS: { id: VratFilterId; label: string }[] = [
  { id: "sabhi", label: "सभी" },
  { id: "ekadashi", label: "एकादशी" },
  { id: "purnima", label: "पूर्णिमा" },
  { id: "pradosh", label: "प्रदोष" },
  { id: "chaturthi", label: "चतुर्थी" },
  { id: "tyohar", label: "त्योहार" },
];

export type VratCalendarItem = {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  kind: "vrat" | "tyohar";
  type: string; // ekadashi/pradosh/... ya festival category
  maas?: string;
  paksha?: string; // shukla | krishna (API) — Hindi mein badla jata hai
  tithi?: string;
  detail?: string; // muhuratHint ya description
  deity: DeityId;
  emoji: string;
};

export type VratCalendarData = {
  month: string; // YYYY-MM
  items: VratCalendarItem[];
  source: "api" | "sample";
};

const DEITY_EMOJI: Record<DeityId, string> = {
  vishnu: "🪷", shiv: "🔱", ganesh: "🐘", durga: "🌺", lakshmi: "🪔",
  krishna: "🪈", ram: "🏹", hanuman: "🚩", surya: "☀️",
  saraswati: "🦢", chandra: "🌕", kartikeya: "🦚", "generic-vrat": "📿",
};

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_RE = /^\d{4}-\d{2}$/;

function isRealDate(iso: string): boolean {
  if (!ISO_DATE_RE.test(iso)) return false;
  const [y, m, d] = iso.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

/**
 * ?month=YYYY-MM validation — galat format/nakli mahina/±12 mahine se
 * door ho toh is mahine par gir jao, page kabhi tootta nahi.
 */
export function resolveCalendarMonth(
  param: string | string[] | undefined,
  todayIso: string,
): string {
  const current = todayIso.slice(0, 7);
  const value = Array.isArray(param) ? param[0] : param;
  if (!value || !MONTH_RE.test(value)) return current;
  const [y, m] = value.split("-").map(Number);
  if (m < 1 || m > 12) return current;
  const [cy, cm] = current.split("-").map(Number);
  const diff = (y - cy) * 12 + (m - cm);
  if (diff < -12 || diff > 12) return current;
  return value;
}

/** Mahina aage-peeche: "2026-12" + 1 → "2027-01". */
export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Aaj se aage ke unique vrat-tyohar tareekh kram mein (Home aur Profile ke liye). */
export function pickUpcomingVrats(
  items: VratCalendarItem[],
  todayIso: string,
  limit = 4,
): VratCalendarItem[] {
  const seen = new Set<string>();
  return items
    .filter((i) => i.date >= todayIso)
    .sort((a, b) => a.date.localeCompare(b.date))
    .filter((i) => {
      const key = `${i.date}|${i.title.trim()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, limit);
}

const HINDI_MONTHS = ["जनवरी", "फरवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];

/** "2026-12" → "दिसंबर 2026". */
export function hindiMonthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return `${HINDI_MONTHS[m - 1]} ${y}`;
}

const HINDI_WEEKDAYS = ["रविवार", "सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार"];
const HINDI_WEEKDAYS_SHORT = ["रवि", "सोम", "मंगल", "बुध", "गुरु", "शुक्र", "शनि"];

/** Tareekh badge ke liye dinank + vaar (UTC hisaab, timezone jhanjhat nahi). */
export function dateBadge(iso: string): { day: number; weekday: string; weekdayShort: string } {
  const [y, m, d] = iso.split("-").map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return { day: d, weekday: HINDI_WEEKDAYS[wd], weekdayShort: HINDI_WEEKDAYS_SHORT[wd] };
}

/** Aaj/kal/kitne din baad — beete din par null. */
export function daysLeftLabel(dateIso: string, todayIso: string): string | null {
  const diff = Math.round((Date.parse(dateIso) - Date.parse(todayIso)) / 86_400_000);
  if (Number.isNaN(diff) || diff < 0) return null;
  if (diff === 0) return "आज";
  if (diff === 1) return "कल";
  return `${diff} दिन बाद`;
}

export function isPast(dateIso: string, todayIso: string): boolean {
  return dateIso < todayIso;
}

function pakshaHi(paksha?: string): string | undefined {
  if (!paksha) return undefined;
  const p = paksha.toLowerCase();
  if (p === "shukla" || p.includes("शुक्ल")) return "शुक्ल पक्ष";
  if (p === "krishna" || p.includes("कृष्ण")) return "कृष्ण पक्ष";
  return paksha;
}

/** Card ki dusri line: "मार्गशीर्ष · शुक्ल पक्ष" / "कार्तिक · अमावस्या". */
export function itemSubline(item: VratCalendarItem): string {
  return [item.maas, pakshaHi(item.paksha) ?? item.tithi].filter(Boolean).join(" · ");
}

/**
 * API response → calendar items. Kharab entry chhod di jati hai,
 * maas_start jaise halke sanket calendar mein nahi aate.
 * Ek hi din ek hi naam do baar (vrat + festival) ho toh tyohar rakho.
 * Kram: tareekh, phir tyohar pehle.
 */
export function mapVratCalendar(
  input: { vratEvents?: readonly ApiVratEvent[] | null; festivals?: readonly ApiFestivalEvent[] | null },
  month: string,
): VratCalendarItem[] {
  const items: VratCalendarItem[] = [];
  for (const f of input.festivals ?? []) {
    if (!f?.date || !isRealDate(f.date) || !f.date.startsWith(month)) continue;
    const title = typeof f.title === "string" ? f.title.trim() : "";
    if (!title) continue;
    const deity = deityForName(title);
    items.push({
      id: `tyohar-${f.id || `${f.date}-${title}`}`,
      date: f.date, title, kind: "tyohar",
      type: f.category?.trim() || "tyohar",
      maas: f.maas?.trim() || undefined,
      tithi: f.tithi?.trim() || undefined,
      detail: f.description?.trim() || undefined,
      deity, emoji: DEITY_EMOJI[deity],
    });
  }
  for (const e of input.vratEvents ?? []) {
    if (!e?.date || !isRealDate(e.date) || !e.date.startsWith(month)) continue;
    if (e.type === "maas_start") continue;
    const title = typeof e.title === "string" ? e.title.trim() : "";
    if (!title) continue;
    const deity = deityForName(title, e.type);
    items.push({
      id: `vrat-${e.id || `${e.date}-${e.type || title}`}`,
      date: e.date, title, kind: "vrat",
      type: e.type?.trim() || "vrat",
      maas: e.maas?.trim() || undefined,
      paksha: e.paksha?.trim() || undefined,
      detail: e.muhuratHint?.trim() || undefined,
      deity, emoji: DEITY_EMOJI[deity],
    });
  }
  const seen = new Set<string>();
  return items
    .sort((a, b) => a.date.localeCompare(b.date) || (a.kind === b.kind ? a.title.localeCompare(b.title, "hi") : a.kind === "tyohar" ? -1 : 1))
    .filter((item) => {
      const key = `${item.date}|${item.title}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

/** Filter chips ka hisaab — tyohar chip sirf festival, baaki vrat type se. */
export function filterVratItems(items: readonly VratCalendarItem[], filter: VratFilterId): VratCalendarItem[] {
  if (filter === "sabhi") return [...items];
  if (filter === "tyohar") return items.filter((i) => i.kind === "tyohar");
  return items.filter((i) => i.kind === "vrat" && i.type === filter);
}

/** Backend query — cache URL isi se banta hai (saal-mahina-locale). */
export function vratCalendarQueries(month: string): { vrat: Record<string, string>; festivals: Record<string, string> } {
  const [year, m] = month.split("-");
  const base = { year, month: String(Number(m)), locale: "hi", detail: "full" };
  return { vrat: base, festivals: { ...base, region: "north" } };
}

/**
 * Namuna list — backend band/key na ho tab. Aane wale jaane-maane
 * vrat-tyohar (Delhi-adharit), hamesha "नमूना" label ke saath.
 * Sirf chune mahine ke item; us mahine namuna na ho toh khaali list
 * (jhoothi tareekh kabhi nahi banate).
 */
const SAMPLE_ITEMS: Omit<VratCalendarItem, "deity" | "emoji">[] = [
  { id: "sample-2026-12-20-ekadashi", date: "2026-12-20", title: "मोक्षदा एकादशी / गीता जयंती", kind: "vrat", type: "ekadashi", maas: "मार्गशीर्ष", paksha: "shukla", detail: "प्रातः स्नान व विष्णु पूजन" },
  { id: "sample-2026-12-21-pradosh", date: "2026-12-21", title: "सोम प्रदोष व्रत", kind: "vrat", type: "pradosh", maas: "मार्गशीर्ष", paksha: "shukla", detail: "संध्या काल में शिव पूजन" },
  { id: "sample-2026-12-23-purnima", date: "2026-12-23", title: "मार्गशीर्ष पूर्णिमा", kind: "vrat", type: "purnima", maas: "मार्गशीर्ष", paksha: "shukla", detail: "सत्यनारायण कथा व चंद्र दर्शन" },
  { id: "sample-2026-12-25-christmas", date: "2026-12-25", title: "क्रिसमस", kind: "tyohar", type: "tyohar", detail: "शांति और प्रेम का त्योहार" },
  { id: "sample-2026-12-26-chaturthi", date: "2026-12-26", title: "संकष्टी चतुर्थी", kind: "vrat", type: "chaturthi", maas: "पौष", paksha: "krishna", detail: "रात्रि चंद्र दर्शन के बाद व्रत पारण" },
  { id: "sample-2027-01-01-naya-saal", date: "2027-01-01", title: "नया साल", kind: "tyohar", type: "tyohar", detail: "नए वर्ष की हार्दिक शुभकामनाएँ" },
  { id: "sample-2027-01-03-ekadashi", date: "2027-01-03", title: "सफला एकादशी", kind: "vrat", type: "ekadashi", maas: "पौष", paksha: "krishna", detail: "विष्णु पूजन व व्रत" },
  { id: "sample-2027-01-14-sankranti", date: "2027-01-14", title: "मकर संक्रांति", kind: "tyohar", type: "sankranti", maas: "पौष", detail: "सूर्य अर्घ्य, तिल-गुड़ दान" },
];

export function sampleVratCalendar(month: string): VratCalendarData {
  const items = SAMPLE_ITEMS
    .filter((i) => i.date.startsWith(month))
    .map((i) => {
      const deity = deityForName(i.title, i.type);
      return { ...i, deity, emoji: DEITY_EMOJI[deity] };
    });
  return { month, items, source: "sample" };
}

export { hindiDateLabel };
