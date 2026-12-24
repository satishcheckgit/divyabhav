// ─────────────────────────────────────────────────────────────
// Dynamic profile — pure helpers (client-safe, testable).
// Streak asal activity dates se banta hai (ghanti/jaap wale din),
// shubh ank/rang backend data ho toh wahi, warna tareekh+rashi
// se parampara-anusar sthir (deterministic) — roz wahi, har din alag.
// Sujhav din ke devta / aaj ke theme deity se, maujooda routes par.
// ─────────────────────────────────────────────────────────────

const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

function isIsoDate(v: unknown): v is string {
  if (typeof v !== "string" || !ISO_RE.test(v)) return false;
  const [y, m, d] = v.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

function shiftIso(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return t.toISOString().slice(0, 10);
}

/** Aaj ki activity jodo — duplicate nahi, purani tareekhein surakshit, cap 370 din. */
export function recordActivityDate(dates: readonly string[] | undefined, todayIso: string): string[] {
  const clean = [...new Set((dates ?? []).filter(isIsoDate))].sort();
  if (!isIsoDate(todayIso) || clean.includes(todayIso)) return clean.slice(-370);
  return [...clean, todayIso].sort().slice(-370);
}

/**
 * Lagatar bhakti streak — aaj activity ho toh aaj se peeche,
 * na ho toh kal tak ki streak abhi bhi zinda maani jati hai
 * (aaj ka din bacha hai). Usse purani ho toh streak 0.
 */
export function bhaktiStreak(
  dates: readonly string[] | undefined,
  todayIso: string,
): { streak: number; activeToday: boolean } {
  if (!isIsoDate(todayIso)) return { streak: 0, activeToday: false };
  const set = new Set((dates ?? []).filter(isIsoDate));
  const activeToday = set.has(todayIso);
  let cursor = activeToday ? todayIso : shiftIso(todayIso, -1);
  if (!set.has(cursor)) return { streak: 0, activeToday };
  let streak = 0;
  while (set.has(cursor)) {
    streak += 1;
    cursor = shiftIso(cursor, -1);
  }
  return { streak, activeToday };
}

const SHUBH_RANG = ["लाल", "सफ़ेद", "हरा", "पीला", "गुलाबी", "केसरिया", "नीला", "सुनहरा", "मैरून"];

/**
 * Shubh ank/rang — backend (astroserv) ka data ho toh bilkul wahi;
 * warna tareekh + rashi se deterministic paramparik chunav
 * (ek hi din mein baar-baar nahi badalta, agle din badal sakta hai).
 */
export function shubhAnkRang(input: {
  rashiSlug: string;
  todayIso: string;
  source?: "astroserv" | "sample";
  luckyNumber?: number;
  luckyColor?: string;
}): { ank: number; rang: string; fromBackend: boolean } {
  if (
    input.source === "astroserv" &&
    typeof input.luckyNumber === "number" && input.luckyNumber > 0 &&
    typeof input.luckyColor === "string" && input.luckyColor.trim()
  ) {
    return { ank: input.luckyNumber, rang: input.luckyColor.trim(), fromBackend: true };
  }
  const seed = `${input.todayIso}|${input.rashiSlug}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return { ank: (hash % 9) + 1, rang: SHUBH_RANG[Math.floor(hash / 9) % SHUBH_RANG.length], fromBackend: false };
}

export type ProfileRecommendation = {
  kind: "आरती" | "पूजा" | "मंत्र";
  title: string;
  href: string;
  initial: string;
  tint: string;
};

type RecoSet = { aarti: [string, string]; puja: [string, string]; mantra: string };

// Din ke devta ke hisaab se (index 0 = Ravivaar … 6 = Shanivaar)
const WEEKDAY_RECO: RecoSet[] = [
  { aarti: ["ॐ जय जगदीश हरे", "/aarti/om-jai-jagdish-hare"], puja: ["सत्यनारायण कथा", "/puja/satyanarayan-katha"], mantra: "ॐ सूर्याय नमः" },
  { aarti: ["शिव तांडव", "/bhajan/shiv-tandav"], puja: ["रुद्राभिषेक पूजा", "/puja/rudrabhishek-puja"], mantra: "ॐ नमः शिवाय" },
  { aarti: ["हनुमान चालीसा", "/bhajan/hanuman-chalisa"], puja: ["गणेश पूजा", "/puja/ganesh-puja"], mantra: "ॐ हनुमते नमः" },
  { aarti: ["जय गणेश", "/aarti/jai-ganesh"], puja: ["गणेश पूजा", "/puja/ganesh-puja"], mantra: "ॐ गं गणपतये" },
  { aarti: ["ॐ जय जगदीश हरे", "/aarti/om-jai-jagdish-hare"], puja: ["सत्यनारायण कथा", "/puja/satyanarayan-katha"], mantra: "ॐ नमो भगवते वासुदेवाय" },
  { aarti: ["ॐ जय जगदीश हरे", "/aarti/om-jai-jagdish-hare"], puja: ["लक्ष्मी पूजा", "/puja/lakshmi-puja"], mantra: "ॐ श्रीं महालक्ष्म्यै नमः" },
  { aarti: ["हनुमान चालीसा", "/bhajan/hanuman-chalisa"], puja: ["नवग्रह शांति पूजा", "/puja/navgraha-shanti"], mantra: "ॐ शं शनैश्चराय नमः" },
];

// Aaj theme wala din ho toh sujhav usi deity ke — weekday se upar
const DEITY_RECO: Record<string, RecoSet> = {
  vishnu: WEEKDAY_RECO[4],
  shiv: WEEKDAY_RECO[1],
  ganesh: WEEKDAY_RECO[3],
  durga: { aarti: ["लाइव आरती", "/?cat=aarti"], puja: ["दुर्गा सप्तशती पाठ", "/puja/durga-saptashati-path"], mantra: "ॐ दुं दुर्गायै नमः" },
  lakshmi: WEEKDAY_RECO[5],
  krishna: { aarti: ["अच्युतं केशवं", "/bhajan/achyutam-keshavam"], puja: ["सत्यनारायण कथा", "/puja/satyanarayan-katha"], mantra: "ॐ कृष्णाय नमः" },
  ram: { aarti: ["हनुमान चालीसा", "/bhajan/hanuman-chalisa"], puja: ["सत्यनारायण कथा", "/puja/satyanarayan-katha"], mantra: "ॐ श्री रामाय नमः" },
  hanuman: WEEKDAY_RECO[2],
  surya: WEEKDAY_RECO[0],
  saraswati: { aarti: ["जय गणेश", "/aarti/jai-ganesh"], puja: ["गणेश पूजा", "/puja/ganesh-puja"], mantra: "ॐ ऐं सरस्वत्यै नमः" },
  chandra: { aarti: ["लाइव आरती", "/?cat=aarti"], puja: ["रुद्राभिषेक पूजा", "/puja/rudrabhishek-puja"], mantra: "ॐ सोमाय नमः" },
  kartikeya: { aarti: ["लाइव आरती", "/?cat=aarti"], puja: ["गणेश पूजा", "/puja/ganesh-puja"], mantra: "ॐ शरवणभवाय नमः" },
};

/** Tumhare liye aaj — theme deity pehle, warna din ke devta. */
export function profileRecommendations(weekday: number, deity?: string | null): ProfileRecommendation[] {
  const set = (deity && DEITY_RECO[deity]) || WEEKDAY_RECO[((weekday % 7) + 7) % 7];
  return [
    { kind: "आरती", title: set.aarti[0], href: set.aarti[1], initial: "आ", tint: "#fdeee9" },
    { kind: "पूजा", title: set.puja[0], href: set.puja[1], initial: "पू", tint: "#fde7ef" },
    { kind: "मंत्र", title: set.mantra, href: "/?cat=jaap", initial: "मं", tint: "#e7f6ec" },
  ];
}

export type ProfileBadge = {
  id: string;
  label: string;
  symbol: string;
  unlocked: boolean;
  progress: string;
};

/** Uplabdhiyan asal stats se — locked par pragati dikhti hai, jhootha badge nahi. */
export function profileBadges(stats: {
  jaapRounds: number;
  bellCount: number;
  streak: number;
  bookings: number;
}): ProfileBadge[] {
  return [
    { id: "pehli-mala", label: "पहली माला", symbol: "✓", unlocked: stats.jaapRounds >= 1, progress: `${Math.min(stats.jaapRounds, 1)}/1 माला` },
    { id: "ghanti-108", label: "108 घंटी", symbol: "★", unlocked: stats.bellCount >= 108, progress: `${Math.min(stats.bellCount, 108)}/108` },
    { id: "streak-7", label: "7 दिन लगातार", symbol: "7", unlocked: stats.streak >= 7, progress: `${Math.min(stats.streak, 7)}/7 दिन` },
    { id: "pehli-booking", label: "पहली बुकिंग", symbol: "✓", unlocked: stats.bookings >= 1, progress: `${Math.min(stats.bookings, 1)}/1 बुकिंग` },
  ];
}
