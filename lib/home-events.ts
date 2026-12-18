// ─────────────────────────────────────────────────────────────
// Dynamic tyohar theme — Blinkit-style header background jo event ke
// hisaab se badalta hai. Aam din koi event nahi, toh header bilkul
// waisa hi peela rehta hai jaisa approved design hai.
//
// Naya tyohar jodna ho toh HOME_EVENTS mein ek entry badhao: id,
// Hindi title, greeting line, tareekh ranges (IST, dono din shaamil),
// theme rang, motif. Tasveer chaaho toh public/events/ mein rakh ke
// image path de do — banner mein dikhegi, warna halka SVG motif hi
// kaafi hai. Code aur kahin chhedna nahi padega.
//
// Preview (Satya ke test ke liye): /?theme=navratri, /?theme=diwali
// aadi — tareekh jo bhi ho, woh theme dikhega. Galat id = aam header.
//
// Tareekhein (Delhi panchang; sthan/parampara se ek din idhar-udhar
// ho sakta hai, isliye theme window mukhya din ke aas-paas rakhi hai):
//   https://panchangdaily.com/festivals/
//   https://findmyastro.com/festivals/
//   https://granthvani.com/festivals
// ─────────────────────────────────────────────────────────────

export type MotifId =
  | "sun-kite" | "lotus" | "trishul" | "colours" | "bow" | "mace"
  | "rakhi" | "peacock" | "modak" | "marigold" | "diya"
  | "sun-river" | "moon-diya" | "christmas-tree" | "fireworks";

export type EventThemeTokens = {
  gradientFrom: string;
  gradientTo: string;
  /** Mukhya text — gradient par AA contrast */
  text: string;
  /** Halki line (abhivadan, city) — ye bhi AA contrast mein */
  muted: string;
  accent: string;
  iconBg: string;
  underline: string;
};

export type DateRange = { startDate: string; endDate: string };

export type HomeEventTheme = {
  id: string;
  title: string;
  greetingLine: string;
  motif: MotifId;
  theme: EventThemeTokens;
  ranges: DateRange[];
  /** Optional tasveer public/ mein, e.g. "/events/navratri.jpg" */
  image?: string;
  imageAlt?: string;
  href?: string;
};

/** Purana banner shape — activeEvent dono shape samajhta hai. */
type LegacyEvent = { startDate: string; endDate: string };

const dark = (gradientFrom: string, gradientTo: string, accent: string): EventThemeTokens => ({
  gradientFrom, gradientTo, accent,
  text: "#ffffff", muted: "rgba(255,255,255,0.88)",
  iconBg: "rgba(255,255,255,0.18)", underline: "#ffffff",
});

const light = (gradientFrom: string, gradientTo: string, accent: string): EventThemeTokens => ({
  gradientFrom, gradientTo, accent,
  text: "#1c1917", muted: "rgba(28,25,23,0.78)",
  iconBg: "rgba(255,255,255,0.55)", underline: "#1c1917",
});

export const HOME_EVENTS: HomeEventTheme[] = [

  { id: "makar-sankranti", title: "मकर संक्रांति", greetingLine: "सूर्य देव की कृपा · तिल-गुड़ की मिठास बनी रहे", motif: "sun-kite", theme: light("#fde68a", "#f59e0b", "#b45309"), ranges: [{ startDate: "2026-01-13", endDate: "2026-01-15" }, { startDate: "2027-01-14", endDate: "2027-01-16" }], href: "/panchang" },
  { id: "basant-panchami", title: "बसंत पंचमी", greetingLine: "माँ सरस्वती की कृपा · विद्या और वाणी सिद्ध हो", motif: "lotus", theme: light("#fef3c7", "#fbbf24", "#92400e"), ranges: [{ startDate: "2026-01-22", endDate: "2026-01-24" }, { startDate: "2027-02-10", endDate: "2027-02-12" }], href: "/panchang" },
  { id: "mahashivratri", title: "महाशिवरात्रि", greetingLine: "ॐ नमः शिवाय · भोलेनाथ की कृपा बनी रहे", motif: "trishul", theme: dark("#1e293b", "#334155", "#93c5fd"), ranges: [{ startDate: "2026-02-14", endDate: "2026-02-16" }, { startDate: "2027-03-05", endDate: "2027-03-07" }], href: "/panchang" },
  { id: "holi", title: "होली", greetingLine: "रंगों का त्योहार · जीवन में भक्ति के रंग घुलें", motif: "colours", theme: light("#fce7f3", "#fde68a", "#be185d"), ranges: [{ startDate: "2026-03-02", endDate: "2026-03-04" }, { startDate: "2027-03-21", endDate: "2027-03-23" }], href: "/panchang" },
  { id: "ram-navami", title: "राम नवमी", greetingLine: "जय श्री राम · मर्यादा और धर्म का मार्ग मिले", motif: "bow", theme: dark("#7c2d12", "#9a3412", "#fcd34d"), ranges: [{ startDate: "2026-03-25", endDate: "2026-03-27" }, { startDate: "2027-04-14", endDate: "2027-04-16" }], href: "/panchang" },
  { id: "hanuman-jayanti", title: "हनुमान जयंती", greetingLine: "जय बजरंगबली · संकट मोचन की कृपा बनी रहे", motif: "mace", theme: dark("#7f1d1d", "#b91c1c", "#fca5a5"), ranges: [{ startDate: "2026-04-01", endDate: "2026-04-03" }, { startDate: "2027-04-19", endDate: "2027-04-21" }], href: "/panchang" },
  { id: "raksha-bandhan", title: "रक्षा बंधन", greetingLine: "भाई-बहन का स्नेह · रक्षा का धागा बना रहे", motif: "rakhi", theme: light("#fce7f3", "#f9a8d4", "#9d174d"), ranges: [{ startDate: "2026-08-27", endDate: "2026-08-29" }, { startDate: "2027-08-16", endDate: "2027-08-18" }], href: "/panchang" },
  { id: "janmashtami", title: "कृष्ण जन्माष्टमी", greetingLine: "हाथी घोड़ा पालकी · जय कन्हैया लाल की", motif: "peacock", theme: dark("#134e4a", "#0f766e", "#5eead4"), ranges: [{ startDate: "2026-09-03", endDate: "2026-09-05" }, { startDate: "2027-08-24", endDate: "2027-08-26" }], href: "/panchang" },
  { id: "ganesh-chaturthi", title: "गणेश चतुर्थी", greetingLine: "गणपति बप्पा मोरया · विघ्नहर्ता की कृपा बनी रहे", motif: "modak", theme: light("#ffedd5", "#fdba74", "#9a3412"), ranges: [{ startDate: "2026-09-14", endDate: "2026-09-23" }, { startDate: "2027-09-04", endDate: "2027-09-13" }], href: "/panchang" },
  { id: "navratri", title: "शारदीय नवरात्रि", greetingLine: "माँ दुर्गा की नौ रातें · शक्ति की कृपा बनी रहे", motif: "marigold", theme: dark("#7f1d1d", "#991b1b", "#fbbf24"), ranges: [{ startDate: "2026-10-11", endDate: "2026-10-19" }, { startDate: "2027-09-30", endDate: "2027-10-08" }], href: "/panchang" },
  { id: "dussehra", title: "दशहरा · विजयादशमी", greetingLine: "अधर्म पर धर्म की विजय · जय श्री राम", motif: "bow", theme: dark("#78350f", "#92400e", "#fde68a"), ranges: [{ startDate: "2026-10-20", endDate: "2026-10-20" }, { startDate: "2027-10-09", endDate: "2027-10-09" }], href: "/panchang" },
  { id: "diwali", title: "दीपावली", greetingLine: "धनतेरस से भाई दूज · घर-आँगन दीपों से जगमगाए", motif: "diya", theme: dark("#1e1b4b", "#312e81", "#fbbf24"), ranges: [{ startDate: "2026-11-06", endDate: "2026-11-11" }, { startDate: "2027-10-27", endDate: "2027-11-01" }], href: "/panchang" },
  { id: "chhath", title: "छठ पूजा", greetingLine: "छठी मैया की कृपा · सूर्य देव को अर्घ्य", motif: "sun-river", theme: light("#ffedd5", "#fcd34d", "#9a3412"), ranges: [{ startDate: "2026-11-13", endDate: "2026-11-16" }, { startDate: "2027-11-02", endDate: "2027-11-05" }], href: "/panchang" },
  { id: "dev-deepawali", title: "देव दीपावली · कार्तिक पूर्णिमा", greetingLine: "देवों की दीपावली · घाट दीपों से जगमगाए", motif: "moon-diya", theme: dark("#172554", "#1e3a8a", "#fcd34d"), ranges: [{ startDate: "2026-11-23", endDate: "2026-11-25" }, { startDate: "2027-11-13", endDate: "2027-11-15" }], href: "/panchang" },
  { id: "christmas", title: "क्रिसमस", greetingLine: "शांति और प्रेम का त्योहार · घर में सुख-समृद्धि रहे", motif: "christmas-tree", theme: dark("#052e16", "#14532d", "#fbbf24"), ranges: [{ startDate: "2026-12-24", endDate: "2026-12-26" }, { startDate: "2027-12-24", endDate: "2027-12-26" }], href: "/panchang" },
  { id: "naya-saal", title: "नया साल", greetingLine: "नए वर्ष की हार्दिक शुभकामनाएँ · नया साल मंगलमय हो", motif: "fireworks", theme: dark("#2e1065", "#4c1d95", "#f0abfc"), ranges: [{ startDate: "2026-12-31", endDate: "2027-01-02" }, { startDate: "2027-12-31", endDate: "2028-01-02" }], href: "/panchang" },
];

function rangesOf(event: HomeEventTheme | LegacyEvent): DateRange[] {
  return "ranges" in event ? event.ranges : [event];
}

/** Aaj (IST YYYY-MM-DD) chal raha pehla event, warna null — koi gap nahi. */
export function activeEvent(todayIso: string): HomeEventTheme | null;
export function activeEvent<T extends HomeEventTheme | LegacyEvent>(events: readonly T[], todayIso: string): T | null;
export function activeEvent<T extends HomeEventTheme | LegacyEvent>(
  eventsOrToday: readonly T[] | string,
  maybeToday?: string,
): T | HomeEventTheme | null {
  const events = (typeof eventsOrToday === "string" ? HOME_EVENTS : eventsOrToday) as readonly (HomeEventTheme | LegacyEvent)[];
  const todayIso = typeof eventsOrToday === "string" ? eventsOrToday : (maybeToday as string);
  return (events.find((e) => rangesOf(e).some((r) => r.startDate <= todayIso && todayIso <= r.endDate)) ?? null) as T | HomeEventTheme | null;
}

/**
 * Aaj ka theme, ya preview id diya ho toh wahi theme (tareekh jo bhi ho).
 * Galat preview id = aam peela header (null), kabhi tootega nahi.
 */
export function resolveEventTheme(
  todayIso: string,
  previewId?: string | null,
  events: readonly HomeEventTheme[] = HOME_EVENTS,
): HomeEventTheme | null {
  if (previewId) return events.find((e) => e.id === previewId.trim().toLowerCase()) ?? null;
  return activeEvent(events, todayIso);
}
