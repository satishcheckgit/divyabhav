// ─────────────────────────────────────────────────────────────
// API-driven daily vrat/tyohar theme — AstroServ ke vrat-calendar
// aur festivals response se aaj ka theme banta hai, taaki har
// Ekadashi/Pradosh/Chaturthi/Purnima par bhi header tyohar wala
// ho, sirf 16 static tyoharon par nahi.
//
// Contract (astroserv src/routes/vrat.routes.ts + src/astro/*):
//   GET /v1/vrat-calendar?year=&month=&locale=hi&detail=full (scope vrat)
//     → { year, month, locale, events: [{ id, date, type, title,
//         maas, paksha, muhuratHint }] }
//       type: ekadashi|pradosh|purnima|amavasya|chaturthi|
//             shivaratri|sankranti|sashti|ashtami|nakshatra_vrat|
//             chandra_darshan|vedic_rite|maas_start
//   GET /v1/festivals?year=&month=&locale=hi&detail=full&region=north
//     → { year, month, total, festivals: [{ id, date, title, maas,
//         tithi, category, region?, description }] }
// City lat/lon in endpoints mein nahi jaata (backend apna ref
// city use karta hai), isliye cache saal-mahina ke hisaab se hai.
//
// Kram (fallback chain): preview ?theme= > API aaj ka vrat/tyohar
// > static 16 tyohar > aam peela header. Backend band/key na ho
// toh static theme, woh bhi na ho toh aam din — Home kabhi tootta nahi.
// ─────────────────────────────────────────────────────────────
import {
  HOME_EVENTS,
  resolveEventTheme,
  type EventThemeTokens,
  type FestivalCard,
  type HomeEventTheme,
  type MotifId,
} from "./home-events.ts";

export type ApiVratEvent = {
  id?: string;
  date?: string;
  type?: string;
  title?: string;
  maas?: string;
  paksha?: string;
  muhuratHint?: string;
};

export type ApiFestivalEvent = {
  id?: string;
  date?: string;
  title?: string;
  maas?: string;
  tithi?: string;
  category?: string;
  description?: string;
};

export type DailyThemeInput = {
  vratEvents?: readonly ApiVratEvent[] | null;
  festivals?: readonly ApiFestivalEvent[] | null;
};

/** Bhagwan/deity pehchan — tasveer public/events/<deity>.webp */
export type DeityId =
  | "vishnu" | "shiv" | "ganesh" | "durga" | "lakshmi" | "krishna"
  | "ram" | "hanuman" | "surya" | "saraswati" | "chandra"
  | "kartikeya" | "generic-vrat";

type DeityTemplate = {
  deity: DeityId;
  deityNameHi: string;
  greetingLine: string;
  motif: MotifId;
  theme: EventThemeTokens;
  cards: FestivalCard[];
};

const dark = (gradientFrom: string, gradientTo: string, accent: string, pageAccent = accent): EventThemeTokens => ({
  gradientFrom, gradientTo, accent,
  wallpaper: { from: gradientTo, to: gradientFrom, pattern: "motif" },
  text: "#ffffff", muted: "rgba(255,255,255,0.88)",
  iconBg: "rgba(255,255,255,0.18)", underline: "#ffffff",
  pageFrom: gradientTo, pageTo: gradientFrom,
  pageText: "#ffffff", pageMuted: "rgba(255,255,255,0.88)", pageAccent,
});

const light = (gradientFrom: string, gradientTo: string, accent: string, pageAccent = accent): EventThemeTokens => ({
  gradientFrom, gradientTo, accent,
  wallpaper: { from: gradientFrom, to: gradientFrom, pattern: "motif" },
  text: "#1c1917", muted: "rgba(28,25,23,0.78)",
  iconBg: "rgba(255,255,255,0.55)", underline: "#1c1917",
  pageFrom: gradientFrom, pageTo: gradientFrom,
  pageText: "#1c1917", pageMuted: "rgba(28,25,23,0.78)", pageAccent,
});

const panchangCard: FestivalCard = { title: "आज का पंचांग", subtitle: "व्रत का शुभ समय देखें", emoji: "🌙", href: "/panchang/aaj" };
const rashifalCard: FestivalCard = { title: "आज का राशिफल", subtitle: "दिन कैसा रहेगा", emoji: "♈", href: "/rashifal" };
const jaapCard = (mantra: string): FestivalCard => ({ title: "मंत्र जाप", subtitle: mantra, emoji: "📿", href: "/?cat=jaap" });

export const DEITY_TEMPLATES: Record<DeityId, DeityTemplate> = {
  vishnu: {
    deity: "vishnu", deityNameHi: "भगवान विष्णु",
    greetingLine: "ॐ नमो भगवते वासुदेवाय · सभी मनोकामनाओं की पूर्ति हो",
    motif: "lotus", theme: dark("#172554", "#1e40af", "#fcd34d"),
    cards: [
      { title: "सत्यनारायण कथा", subtitle: "विष्णु कृपा के लिए", emoji: "📖", href: "/puja/satyanarayan-katha" },
      { title: "ॐ जय जगदीश हरे", subtitle: "आरती बोल सहित सुनें", emoji: "🎵", href: "/aarti/om-jai-jagdish-hare" },
      panchangCard, jaapCard("ॐ नमो नारायणाय"),
    ],
  },
  shiv: {
    deity: "shiv", deityNameHi: "भगवान शिव",
    greetingLine: "ॐ नमः शिवाय · भोलेनाथ की कृपा बनी रहे",
    motif: "trishul", theme: dark("#1e293b", "#334155", "#93c5fd", "#bfdbfe"),
    cards: [
      { title: "रुद्राभिषेक पूजा", subtitle: "दूध-शहद-बेलपत्र से अभिषेक", emoji: "🔱", href: "/puja/rudrabhishek-puja" },
      { title: "शिव तांडव स्तोत्र", subtitle: "बोल सहित सुनें", emoji: "🎵", href: "/bhajan/shiv-tandav" },
      panchangCard, jaapCard("ॐ नमः शिवाय"),
    ],
  },
  ganesh: {
    deity: "ganesh", deityNameHi: "श्री गणेश",
    greetingLine: "गणपति बप्पा मोरया · विघ्नहर्ता की कृपा बनी रहे",
    motif: "modak", theme: light("#ffedd5", "#fdba74", "#9a3412"),
    cards: [
      { title: "गणेश पूजा", subtitle: "विघ्नहर्ता की विशेष पूजा", emoji: "🐘", href: "/puja/ganesh-puja" },
      { title: "जय गणेश आरती", subtitle: "बोल सहित सुनें", emoji: "🎵", href: "/aarti/jai-ganesh" },
      panchangCard, jaapCard("ॐ गं गणपतये नमः"),
    ],
  },
  durga: {
    deity: "durga", deityNameHi: "माँ दुर्गा",
    greetingLine: "माँ दुर्गा की कृपा बनी रहे · शक्ति और साहस मिले",
    motif: "marigold", theme: dark("#7f1d1d", "#991b1b", "#fbbf24"),
    cards: [
      { title: "दुर्गा सप्तशती पाठ", subtitle: "माँ दुर्गा की कृपा के लिए", emoji: "🌺", href: "/puja/durga-saptashati-path" },
      panchangCard,
      { title: "लाइव आरती", subtitle: "माँ की आरती में शामिल हों", emoji: "🪔", href: "/?cat=aarti" },
      rashifalCard,
    ],
  },
  lakshmi: {
    deity: "lakshmi", deityNameHi: "माँ लक्ष्मी",
    greetingLine: "धन-समृद्धि और बरकत · घर-आँगन दीपों से जगमगाए",
    motif: "diya", theme: dark("#1e1b4b", "#312e81", "#fbbf24"),
    cards: [
      { title: "लक्ष्मी पूजा", subtitle: "धन-समृद्धि की विशेष पूजा", emoji: "🪔", href: "/puja/lakshmi-puja" },
      panchangCard,
      { title: "ॐ जय जगदीश हरे", subtitle: "आरती बोल सहित सुनें", emoji: "🎵", href: "/aarti/om-jai-jagdish-hare" },
      rashifalCard,
    ],
  },
  krishna: {
    deity: "krishna", deityNameHi: "श्री कृष्ण",
    greetingLine: "हाथी घोड़ा पालकी · जय कन्हैया लाल की",
    motif: "peacock", theme: dark("#134e4a", "#0f766e", "#5eead4", "#ccfbf1"),
    cards: [
      { title: "कृष्ण भजन", subtitle: "अच्युतं केशवं सुनें", emoji: "🪈", href: "/bhajan/achyutam-keshavam" },
      { title: "सत्यनारायण कथा", subtitle: "कन्हैया की कथा", emoji: "📖", href: "/puja/satyanarayan-katha" },
      panchangCard, rashifalCard,
    ],
  },
  ram: {
    deity: "ram", deityNameHi: "श्री राम",
    greetingLine: "जय श्री राम · मर्यादा और धर्म का मार्ग मिले",
    motif: "bow", theme: dark("#7c2d12", "#9a3412", "#fcd34d"),
    cards: [
      { title: "हनुमान चालीसा", subtitle: "राम भक्त का पाठ", emoji: "🚩", href: "/bhajan/hanuman-chalisa" },
      { title: "सत्यनारायण कथा", subtitle: "घर में सुख-समृद्धि", emoji: "📖", href: "/puja/satyanarayan-katha" },
      panchangCard, rashifalCard,
    ],
  },
  hanuman: {
    deity: "hanuman", deityNameHi: "श्री हनुमान",
    greetingLine: "जय बजरंगबली · संकट मोचन की कृपा बनी रहे",
    motif: "mace", theme: dark("#7f1d1d", "#b91c1c", "#fca5a5", "#fee2e2"),
    cards: [
      { title: "हनुमान चालीसा", subtitle: "संकट मोचन का पाठ", emoji: "🚩", href: "/bhajan/hanuman-chalisa" },
      panchangCard, jaapCard("ॐ हनुमते नमः"), rashifalCard,
    ],
  },
  surya: {
    deity: "surya", deityNameHi: "सूर्य देव",
    greetingLine: "सूर्य देव की कृपा · जीवन में तेज और ऊर्जा बनी रहे",
    motif: "sun-kite", theme: light("#fde68a", "#f59e0b", "#b45309", "#92400e"),
    cards: [panchangCard, { title: "सत्यनारायण कथा", subtitle: "दान-पुण्य का संकल्प", emoji: "📖", href: "/puja/satyanarayan-katha" }, jaapCard("ॐ सूर्याय नमः"), rashifalCard],
  },
  saraswati: {
    deity: "saraswati", deityNameHi: "माँ सरस्वती",
    greetingLine: "माँ सरस्वती की कृपा · विद्या और वाणी सिद्ध हो",
    motif: "lotus", theme: light("#fef3c7", "#fbbf24", "#92400e"),
    cards: [panchangCard, { title: "गणेश पूजा", subtitle: "शुभ शुरुआत के लिए", emoji: "🐘", href: "/puja/ganesh-puja" }, jaapCard("ॐ ऐं सरस्वत्यै नमः"), rashifalCard],
  },
  chandra: {
    deity: "chandra", deityNameHi: "चंद्र देव",
    greetingLine: "चंद्र देव की शीतल कृपा · मन को शांति मिले",
    motif: "moon-diya", theme: dark("#172554", "#1e3a8a", "#fcd34d"),
    cards: [panchangCard, { title: "लाइव आरती", subtitle: "आरती में शामिल हों", emoji: "🪔", href: "/?cat=aarti" }, jaapCard("ॐ सोमाय नमः"), rashifalCard],
  },
  kartikeya: {
    deity: "kartikeya", deityNameHi: "भगवान कार्तिकेय",
    greetingLine: "स्कंद देव की कृपा · साहस और विजय मिले",
    motif: "marigold", theme: dark("#7c2d12", "#c2410c", "#fde68a"),
    cards: [panchangCard, jaapCard("ॐ शरवणभवाय नमः"), rashifalCard,
      { title: "लाइव आरती", subtitle: "आरती में शामिल हों", emoji: "🪔", href: "/?cat=aarti" }],
  },
  "generic-vrat": {
    deity: "generic-vrat", deityNameHi: "व्रत-त्योहार",
    greetingLine: "आज का व्रत शुभ हो · भक्ति और संकल्प सिद्ध हो",
    motif: "marigold", theme: dark("#7c2d12", "#9a3412", "#fcd34d"),
    cards: [panchangCard, jaapCard("ॐ नमः शिवाय"), rashifalCard,
      { title: "लाइव आरती", subtitle: "आरती में शामिल हों", emoji: "🪔", href: "/?cat=aarti" }],
  },
};

/** Static 16 tyoharon ki deity tasveer pehchan (hero image ke liye). */
export const STATIC_EVENT_DEITY: Record<string, DeityId | "christmas" | "naya-saal"> = {
  "makar-sankranti": "surya",
  "basant-panchami": "saraswati",
  mahashivratri: "shiv",
  holi: "krishna",
  "ram-navami": "ram",
  "hanuman-jayanti": "hanuman",
  "raksha-bandhan": "krishna",
  janmashtami: "krishna",
  "ganesh-chaturthi": "ganesh",
  navratri: "durga",
  dussehra: "ram",
  diwali: "lakshmi",
  chhath: "surya",
  "dev-deepawali": "shiv",
  christmas: "christmas",
  "naya-saal": "naya-saal",
};

const DEITY_VIDEOS: Partial<Record<DeityId, string>> = {};

const DEITY_IMAGE_OVERRIDES: Partial<Record<DeityId, string>> = {};

/** Hero tasveer ka path — file na ho toh component motif par girta hai. */
export function heroImageFor(event: HomeEventTheme): string {
  if (event.image) return event.image;
  const deity = event.deity ?? STATIC_EVENT_DEITY[event.id] ?? "generic-vrat";
  return `/events/${deity}.webp`;
}

/** Optional animated hero video (.webm/.mp4) — na ho toh static image chalti hai. */
export function heroVideoFor(event: HomeEventTheme): string | null {
  if (event.video) return event.video;
  const deity = event.deity ?? STATIC_EVENT_DEITY[event.id];
  return deity && deity in DEITY_VIDEOS ? DEITY_VIDEOS[deity as DeityId] ?? null : null;
}

export function heroAltFor(event: HomeEventTheme): string {
  if (event.imageAlt) return event.imageAlt;
  const deity = event.deity;
  return deity && deity in DEITY_TEMPLATES
    ? DEITY_TEMPLATES[deity as DeityId].deityNameHi
    : event.title;
}

// Naam/type se deity pehchan — Hindi + English dono keyword.
// Kram mahatvapurna hai: pehla match jeet-ta hai (jaise "देवउठनी
// एकादशी" mein ekadashi pehle, "करवा चौथ" mein chaturthi se pehle
// lakshmi/chandra nahi — karwa chauth chandra ko jaata hai).
const KEYWORD_MAP: { deity: DeityId; keywords: string[] }[] = [
  { deity: "vishnu", keywords: ["एकादशी", "ekadashi", "वैकुण्ठ", "वैकुंठ", "vaikunth", "विष्णु", "vishnu", "नारायण", "narayan", "तुलसी विवाह", "देवउठनी", "देवोत्थान", "अनंत चतुर्दशी", "anant chaturdashi", "परशुराम", "parashuram", "नृसिंह", "narasimha", "वामन", "vaman", "मोहिनी"] },
  { deity: "krishna", keywords: ["जन्माष्टमी", "janmashtami", "कृष्ण", "krishna", "गोवर्धन", "govardhan", "होली", "holi", "राधा", "radha", "झूलन", "रथ यात्रा", "rath yatra", "जगन्नाथ", "jagannath"] },
  { deity: "ram", keywords: ["राम नवमी", "ram navami", "दशहरा", "dussehra", "विजयादशमी", "vijayadashami", "राम", "rama"] },
  { deity: "hanuman", keywords: ["हनुमान", "hanuman", "बजरंग", "bajrang"] },
  { deity: "shiv", keywords: ["शिवरात्रि", "shivaratri", "shivratri", "प्रदोष", "pradosh", "शिव", "shiva", "महाशिव", "कालाष्टमी", "kalashtami", "हरतालिका", "hartalika", "तीज", "teej", "सोमवार", "somvar", "monday", "श्रावण", "shravan", "कांवड़", "kanwar", "देव दीपावली", "dev deepawali"] },
  { deity: "ganesh", keywords: ["गणेश", "ganesh", "चतुर्थी", "chaturthi", "विनायक", "vinayaka", "संकष्टी", "sankashti"] },
  { deity: "durga", keywords: ["नवरात्रि", "navratri", "दुर्गा", "durga", "अष्टमी", "ashtami", "महानवमी", "maha navami", "कन्या", "गुड़ी पड़वा", "gudi padwa", "उगादि", "ugadi"] },
  { deity: "lakshmi", keywords: ["दीपावली", "दिवाली", "diwali", "deepawali", "लक्ष्मी", "lakshmi", "धनतेरस", "dhanteras", "धनवंतरि", "dhanvantari", "अक्षय तृतीया", "akshaya tritiya", "वरलक्ष्मी", "varalakshmi"] },
  { deity: "saraswati", keywords: ["सरस्वती", "saraswati", "बसंत पंचमी", "basant panchami", "vasant", "नाग पंचमी", "nag panchami"] },
  { deity: "surya", keywords: ["संक्रांति", "sankranti", "छठ", "chhath", "सूर्य", "surya", "रथ सप्तमी", "ratha saptami"] },
  { deity: "kartikeya", keywords: ["स्कंद", "skanda", "कार्तिकेय", "kartikeya", "षष्ठी", "sashti", "shashthi"] },
  { deity: "chandra", keywords: ["पूर्णिमा", "purnima", "अमावस्या", "amavasya", "चंद्र", "chandra", "करवा चौथ", "karwa chauth", "गुरु पूर्णिमा", "guru purnima", "रक्षा बंधन", "रक्षाबंधन", "raksha bandhan", "rakhi"] },
];

/** Vrat type (API) se seedha deity — title keyword se pehle ye pakka sanket hai. */
const VRAT_TYPE_DEITY: Record<string, DeityId> = {
  ekadashi: "vishnu",
  pradosh: "shiv",
  shivaratri: "shiv",
  chaturthi: "ganesh",
  purnima: "chandra",
  amavasya: "chandra",
  sankranti: "surya",
  sashti: "kartikeya",
  ashtami: "durga",
  chandra_darshan: "chandra",
};

export function deityForName(name: string, type?: string): DeityId {
  const hay = ` ${name.toLowerCase()} `;
  // Karwa Chauth chaturthi hai par chandra vrat hai — keyword pehle.
  if (hay.includes("करवा चौथ") || hay.includes("karwa chauth")) return "chandra";
  if (type && VRAT_TYPE_DEITY[type]) return VRAT_TYPE_DEITY[type];
  for (const row of KEYWORD_MAP) {
    if (row.keywords.some((k) => hay.includes(k.toLowerCase()))) return row.deity;
  }
  return "generic-vrat";
}

const HINDI_MONTHS = ["जनवरी", "फरवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];

/** "2026-12-20" → "20 दिसंबर 2026" (hero ki tareekh line). */
export function hindiDateLabel(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  return `${Number(m[3])} ${HINDI_MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}

function themeFromDeity(
  deity: DeityId,
  opts: { id: string; title: string; greetingLine?: string; dateIso: string },
): HomeEventTheme {
  const t = DEITY_TEMPLATES[deity];
  return {
    id: opts.id,
    title: opts.title,
    greetingLine: opts.greetingLine?.trim() || t.greetingLine,
    motif: t.motif,
    theme: t.theme,
    ranges: [{ startDate: opts.dateIso, endDate: opts.dateIso }],
    cards: t.cards,
    deity,
    dateLabel: hindiDateLabel(opts.dateIso),
    image: DEITY_IMAGE_OVERRIDES[deity] ?? `/events/${deity}.webp`,
    video: DEITY_VIDEOS[deity],
    imageAlt: t.deityNameHi,
    href: "/panchang/aaj",
    source: "api",
  };
}

// Ek din mein kai event hon toh pehle bada tyohar, phir vrat
// mahatva ke kram mein (Ekadashi sabse upar).
const VRAT_PRIORITY = ["ekadashi", "shivaratri", "pradosh", "purnima", "amavasya", "sankranti", "chaturthi", "ashtami", "sashti", "chandra_darshan", "nakshatra_vrat", "vedic_rite", "maas_start"];

/**
 * Aaj ka API theme — festivals pehle (bada tyohar), phir vrat.
 * Aaj kuch na ho / data kharab ho toh null (caller static par girega).
 * maas_start jaise halke sanket theme nahi banate.
 */
export function dailyThemeFromApi(input: DailyThemeInput, todayIso: string): HomeEventTheme | null {
  const festivals = (input.festivals ?? []).filter(
    (f) => f?.date === todayIso && typeof f.title === "string" && f.title.trim(),
  );
  if (festivals.length) {
    const f = festivals[0];
    const title = (f.title as string).trim();
    return themeFromDeity(deityForName(title), {
      id: `api-${f.id || title}`,
      title,
      greetingLine: f.description,
      dateIso: todayIso,
    });
  }
  const vrats = (input.vratEvents ?? [])
    .filter((e) => e?.date === todayIso && typeof e.title === "string" && e.title.trim() && e.type !== "maas_start")
    .sort((a, b) => {
      const pa = VRAT_PRIORITY.indexOf(a.type ?? "");
      const pb = VRAT_PRIORITY.indexOf(b.type ?? "");
      return (pa === -1 ? 99 : pa) - (pb === -1 ? 99 : pb);
    });
  if (!vrats.length) return null;
  const v = vrats[0];
  const title = (v.title as string).trim();
  // Ekadashi par Shri Mandir jaisa hero: "वैकुण्ठ एकादशी विशेष पूजा"
  // sirf Margashirsha shukla (Mokshada/Geeta Jayanti) ke liye nahi —
  // har Ekadashi par Vishnu hero, title API wala hi rehta hai.
  return themeFromDeity(deityForName(title, v.type), {
    id: `api-${v.id || `${todayIso}-${v.type || title}`}`,
    title,
    greetingLine: v.muhuratHint ? `${v.muhuratHint} · ${DEITY_TEMPLATES[deityForName(title, v.type)].greetingLine}` : undefined,
    dateIso: todayIso,
  });
}

/**
 * Poora fallback kram ek jagah: preview > API > static > aam din.
 * Galat preview id par bhi aam header (purana vyavhaar barkarar).
 */
export function resolveDailyTheme(opts: {
  todayIso: string;
  previewId?: string | null;
  apiTheme?: HomeEventTheme | null;
}): HomeEventTheme | null {
  if (opts.previewId) {
    const preview = resolveEventTheme(opts.todayIso, opts.previewId);
    return preview ? { ...preview, source: "preview", deity: preview.deity ?? STATIC_EVENT_DEITY[preview.id], dateLabel: preview.dateLabel ?? hindiDateLabel(opts.todayIso) } : null;
  }
  if (opts.apiTheme) return opts.apiTheme;
  const staticTheme = resolveEventTheme(opts.todayIso);
  return staticTheme ? { ...staticTheme, source: "static", deity: staticTheme.deity ?? STATIC_EVENT_DEITY[staticTheme.id], dateLabel: staticTheme.dateLabel ?? hindiDateLabel(opts.todayIso) } : null;
}

/** Backend query — cache URL isi se banta hai (saal-mahina-locale). */
export function dailyThemeQueries(todayIso: string): { vrat: Record<string, string>; festivals: Record<string, string> } {
  const [year, month] = todayIso.split("-");
  const base = { year, month: String(Number(month)), locale: "hi", detail: "full" };
  return { vrat: base, festivals: { ...base, region: "north" } };
}

export { HOME_EVENTS };
