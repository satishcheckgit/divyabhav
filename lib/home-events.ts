// ─────────────────────────────────────────────────────────────
// Dynamic tyohar theme — Blinkit-style header background jo event ke
// hisaab se badalta hai. Aam din koi event nahi, toh header bilkul
// waisa hi peela rehta hai jaisa approved design hai.
//
// Naya tyohar jodna ho toh HOME_EVENTS mein ek entry badhao: id,
// Hindi title, greeting line, tareekh ranges (IST, dono din shaamil),
// theme rang, motif, aur tyohar section ke cards. Page background,
// animation strip aur section — teeno isi ek entry se chalte hain. Tasveer chaaho toh public/events/ mein rakh ke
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

/** Saaf ek-rang wallpaper — sajawat kam, mahaul pakka (AI slop nahi).
 *  pattern "snow" sirf Christmas; baaki par halka motif hi kaafi hai. */
export type ThemeWallpaper = {
  from: string;
  to: string;
  pattern: "snow" | "motif" | "none";
};

export type EventThemeTokens = {
  wallpaper: ThemeWallpaper;
  gradientFrom: string;
  gradientTo: string;
  /** Page background wash (header se neeche poora page) — Blinkit-style */
  pageFrom: string;
  pageTo: string;
  /** Page par seedha likha text (section heading) — page rangon par AA */
  pageText: string;
  pageMuted: string;
  /** Page par link/accent text — page rangon par AA */
  pageAccent: string;
  /** Mukhya text — gradient par AA contrast */
  text: string;
  /** Halki line (abhivadan, city) — ye bhi AA contrast mein */
  muted: string;
  accent: string;
  iconBg: string;
  underline: string;
};

export type DateRange = { startDate: string; endDate: string };

/** Tyohar section ka ek reusable card — maujooda route par hi le jata hai. */
export type FestivalCard = {
  title: string;
  subtitle: string;
  emoji: string;
  href: string;
};

export type HomeEventTheme = {
  id: string;
  title: string;
  greetingLine: string;
  motif: MotifId;
  theme: EventThemeTokens;
  ranges: DateRange[];
  /** Tyohar section ke 3-4 cards (reusable bandobast) */
  cards: FestivalCard[];
  /** Baayein chhoti saathi aakriti (jaise Christmas par Santa) —
   *  file na ho toh chup-chaap chhup jaati hai, layout nahi hilta */
  leftArt?: { src: string; alt: string };
  /** Optional tasveer public/ mein, e.g. "/events/navratri.jpg" */
  image?: string;
  /** Optional transparent animated video (webm/mp4) hero ke liye */
  video?: string;
  /** "deity" (default right cutout) ya "banner" (full-width animated strip) */
  heroLayout?: "deity" | "banner";
  imageAlt?: string;
  href?: string;
  /** Bhagwan pehchan — hero tasveer /events/<deity>.webp (lib/daily-theme.ts) */
  deity?: string;
  /** Hero ki tareekh line, e.g. "20 दिसंबर 2026" */
  dateLabel?: string;
  /** Theme kahan se aaya: static config, backend API, ya preview */
  source?: "static" | "api" | "preview";
};

/** Purana banner shape — activeEvent dono shape samajhta hai. */
type LegacyEvent = { startDate: string; endDate: string };

const dark = (gradientFrom: string, gradientTo: string, accent: string, pageAccent = accent): EventThemeTokens => ({
  gradientFrom, gradientTo, accent,
  wallpaper: { from: gradientTo, to: gradientFrom, pattern: "motif" },
  text: "#ffffff", muted: "rgba(255,255,255,0.88)",
  iconBg: "rgba(255,255,255,0.18)", underline: "#ffffff",
  // Themed block ka rang header se hi gehra rehta hai, safed card uspar tairte hain
  pageFrom: gradientTo, pageTo: gradientFrom,
  pageText: "#ffffff", pageMuted: "rgba(255,255,255,0.88)", pageAccent,
});

const light = (gradientFrom: string, gradientTo: string, accent: string, pageAccent = accent): EventThemeTokens => ({
  gradientFrom, gradientTo, accent,
  wallpaper: { from: gradientFrom, to: gradientFrom, pattern: "motif" },
  text: "#1c1917", muted: "rgba(28,25,23,0.78)",
  iconBg: "rgba(255,255,255,0.55)", underline: "#1c1917",
  // Halke theme mein block naram tint, text gehra — AA contrast
  pageFrom: gradientFrom, pageTo: gradientFrom,
  pageText: "#1c1917", pageMuted: "rgba(28,25,23,0.78)", pageAccent,
});

export const HOME_EVENTS: HomeEventTheme[] = [

  { id: "makar-sankranti", title: "मकर संक्रांति", greetingLine: "सूर्य देव की कृपा · तिल-गुड़ की मिठास बनी रहे", motif: "sun-kite", theme: light("#fde68a", "#f59e0b", "#b45309", "#92400e"), ranges: [{ startDate: "2026-01-13", endDate: "2026-01-15" }, { startDate: "2027-01-14", endDate: "2027-01-16" }], cards: [{ title: "सूर्य अर्घ्य व पंचांग", subtitle: "आज का शुभ समय देखें", emoji: "☀️", href: "/panchang/aaj" }, { title: "सत्यनारायण कथा", subtitle: "दान-पुण्य का संकल्प", emoji: "📖", href: "/puja/satyanarayan-katha" }, { title: "आज का राशिफल", subtitle: "सूर्य गोचर का प्रभाव", emoji: "♌", href: "/rashifal" }, { title: "मंत्र जाप", subtitle: "ॐ सूर्याय नमः", emoji: "📿", href: "/?cat=jaap" }], href: "/panchang" },
  { id: "basant-panchami", title: "बसंत पंचमी", greetingLine: "माँ सरस्वती की कृपा · विद्या और वाणी सिद्ध हो", motif: "lotus", theme: light("#fef3c7", "#fbbf24", "#92400e"), ranges: [{ startDate: "2026-01-22", endDate: "2026-01-24" }, { startDate: "2027-02-10", endDate: "2027-02-12" }], cards: [{ title: "माँ सरस्वती पूजा", subtitle: "विद्या व वाणी की कृपा", emoji: "🪷", href: "/puja" }, { title: "आज का पंचांग", subtitle: "शुभ मुहूर्त देखें", emoji: "🌙", href: "/panchang/aaj" }, { title: "गणेश पूजा", subtitle: "शुभ शुरुआत के लिए", emoji: "🐘", href: "/puja/ganesh-puja" }, { title: "आज का राशिफल", subtitle: "वसंत का नया उत्साह", emoji: "♒", href: "/rashifal" }], href: "/panchang" },
  { id: "mahashivratri", title: "महाशिवरात्रि", greetingLine: "ॐ नमः शिवाय · भोलेनाथ की कृपा बनी रहे", motif: "trishul", theme: dark("#1e293b", "#334155", "#93c5fd", "#bfdbfe"), ranges: [{ startDate: "2026-02-14", endDate: "2026-02-16" }, { startDate: "2027-03-05", endDate: "2027-03-07" }], cards: [{ title: "रुद्राभिषेक पूजा", subtitle: "दूध-शहद-बेलपत्र से अभिषेक", emoji: "🔱", href: "/puja/rudrabhishek-puja" }, { title: "शिव तांडव स्तोत्र", subtitle: "बोल सहित सुनें", emoji: "🎵", href: "/bhajan/shiv-tandav" }, { title: "महामृत्युंजय जाप", subtitle: "स्वास्थ्य व शांति के लिए", emoji: "🌿", href: "/puja/maha-mrityunjaya-jaap" }, { title: "आज का पंचांग", subtitle: "निशीथ काल व मुहूर्त", emoji: "🌙", href: "/panchang/aaj" }], href: "/panchang" },
  { id: "holi", title: "होली", greetingLine: "रंगों का त्योहार · जीवन में भक्ति के रंग घुलें", motif: "colours", theme: light("#fce7f3", "#fde68a", "#be185d"), ranges: [{ startDate: "2026-03-02", endDate: "2026-03-04" }, { startDate: "2027-03-21", endDate: "2027-03-23" }], cards: [{ title: "होलिका दहन मुहूर्त", subtitle: "आज का पंचांग देखें", emoji: "🔥", href: "/panchang/aaj" }, { title: "कृष्ण भजन", subtitle: "अच्युतं केशवं सुनें", emoji: "🪈", href: "/bhajan/achyutam-keshavam" }, { title: "आज का राशिफल", subtitle: "रंगों भरा दिन कैसा रहेगा", emoji: "♓", href: "/rashifal" }, { title: "लक्ष्मी पूजा", subtitle: "घर में बरकत के लिए", emoji: "🪔", href: "/puja/lakshmi-puja" }], href: "/panchang" },
  { id: "ram-navami", title: "राम नवमी", greetingLine: "जय श्री राम · मर्यादा और धर्म का मार्ग मिले", motif: "bow", theme: dark("#7c2d12", "#9a3412", "#fcd34d"), ranges: [{ startDate: "2026-03-25", endDate: "2026-03-27" }, { startDate: "2027-04-14", endDate: "2027-04-16" }], cards: [{ title: "हनुमान चालीसा", subtitle: "राम भक्त का पाठ", emoji: "🚩", href: "/bhajan/hanuman-chalisa" }, { title: "सत्यनारायण कथा", subtitle: "घर में सुख-समृद्धि", emoji: "📖", href: "/puja/satyanarayan-katha" }, { title: "आज का पंचांग", subtitle: "जन्मोत्सव का मुहूर्त", emoji: "🌙", href: "/panchang/aaj" }, { title: "आज का राशिफल", subtitle: "धर्म मार्ग का दिन", emoji: "♈", href: "/rashifal" }], href: "/panchang" },
  { id: "hanuman-jayanti", title: "हनुमान जयंती", greetingLine: "जय बजरंगबली · संकट मोचन की कृपा बनी रहे", motif: "mace", theme: dark("#7f1d1d", "#b91c1c", "#fca5a5", "#fee2e2"), ranges: [{ startDate: "2026-04-01", endDate: "2026-04-03" }, { startDate: "2027-04-19", endDate: "2027-04-21" }], cards: [{ title: "हनुमान चालीसा", subtitle: "संकट मोचन का पाठ", emoji: "🚩", href: "/bhajan/hanuman-chalisa" }, { title: "महामृत्युंजय जाप", subtitle: "भय मुक्ति के लिए", emoji: "🌿", href: "/puja/maha-mrityunjaya-jaap" }, { title: "आज का पंचांग", subtitle: "शुभ समय देखें", emoji: "🌙", href: "/panchang/aaj" }, { title: "मंत्र जाप", subtitle: "ॐ हनुमते नमः", emoji: "📿", href: "/?cat=jaap" }], href: "/panchang" },
  { id: "raksha-bandhan", title: "रक्षा बंधन", greetingLine: "भाई-बहन का स्नेह · रक्षा का धागा बना रहे", motif: "rakhi", theme: light("#fce7f3", "#f9a8d4", "#9d174d"), ranges: [{ startDate: "2026-08-27", endDate: "2026-08-29" }, { startDate: "2027-08-16", endDate: "2027-08-18" }], cards: [{ title: "आज का पंचांग", subtitle: "राखी बाँधने का मुहूर्त", emoji: "🌙", href: "/panchang/aaj" }, { title: "लक्ष्मी पूजा", subtitle: "परिवार में बरकत", emoji: "🪔", href: "/puja/lakshmi-puja" }, { title: "आज का राशिफल", subtitle: "स्नेह भरा दिन", emoji: "♌", href: "/rashifal" }, { title: "कृष्ण भजन", subtitle: "मधुर भजन सुनें", emoji: "🪈", href: "/bhajan/achyutam-keshavam" }], href: "/panchang" },
  { id: "janmashtami", title: "कृष्ण जन्माष्टमी", greetingLine: "हाथी घोड़ा पालकी · जय कन्हैया लाल की", motif: "peacock", theme: dark("#134e4a", "#0f766e", "#5eead4", "#ccfbf1"), ranges: [{ startDate: "2026-09-03", endDate: "2026-09-05" }, { startDate: "2027-08-24", endDate: "2027-08-26" }], cards: [{ title: "कृष्ण भजन", subtitle: "अच्युतं केशवं सुनें", emoji: "🪈", href: "/bhajan/achyutam-keshavam" }, { title: "सत्यनारायण कथा", subtitle: "कन्हैया के जन्म की कथा", emoji: "📖", href: "/puja/satyanarayan-katha" }, { title: "आज का पंचांग", subtitle: "मध्यरात्रि जन्म मुहूर्त", emoji: "🌙", href: "/panchang/aaj" }, { title: "आज का राशिफल", subtitle: "कान्हा की कृपा", emoji: "♉", href: "/rashifal" }], href: "/panchang" },
  { id: "ganesh-chaturthi", title: "गणेश चतुर्थी", greetingLine: "गणपति बप्पा मोरया · विघ्नहर्ता की कृपा बनी रहे", motif: "modak", theme: light("#ffedd5", "#fdba74", "#9a3412"), ranges: [{ startDate: "2026-09-14", endDate: "2026-09-23" }, { startDate: "2027-09-04", endDate: "2027-09-13" }], cards: [{ title: "गणेश पूजा", subtitle: "विघ्नहर्ता की विशेष पूजा", emoji: "🐘", href: "/puja/ganesh-puja" }, { title: "जय गणेश आरती", subtitle: "बोल सहित सुनें", emoji: "🎵", href: "/aarti/jai-ganesh" }, { title: "आज का पंचांग", subtitle: "स्थापना का शुभ मुहूर्त", emoji: "🌙", href: "/panchang/aaj" }, { title: "आज का राशिफल", subtitle: "नई शुरुआत का दिन", emoji: "♍", href: "/rashifal" }], href: "/panchang" },
  { id: "navratri", title: "शारदीय नवरात्रि", greetingLine: "माँ दुर्गा की नौ रातें · शक्ति की कृपा बनी रहे", motif: "marigold", theme: dark("#7f1d1d", "#991b1b", "#fbbf24"), ranges: [{ startDate: "2026-10-11", endDate: "2026-10-19" }, { startDate: "2027-09-30", endDate: "2027-10-08" }], cards: [{ title: "दुर्गा सप्तशती पाठ", subtitle: "माँ दुर्गा की कृपा के लिए", emoji: "🌺", href: "/puja/durga-saptashati-path" }, { title: "आज का पंचांग", subtitle: "घट स्थापना व व्रत समय", emoji: "🌙", href: "/panchang/aaj" }, { title: "लाइव आरती", subtitle: "माँ की आरती में शामिल हों", emoji: "🪔", href: "/?cat=aarti" }, { title: "आज का राशिफल", subtitle: "शक्ति का आशीर्वाद", emoji: "♎", href: "/rashifal" }], href: "/panchang" },
  { id: "dussehra", title: "दशहरा · विजयादशमी", greetingLine: "अधर्म पर धर्म की विजय · जय श्री राम", motif: "bow", theme: dark("#78350f", "#92400e", "#fde68a"), ranges: [{ startDate: "2026-10-20", endDate: "2026-10-20" }, { startDate: "2027-10-09", endDate: "2027-10-09" }], cards: [{ title: "हनुमान चालीसा", subtitle: "विजय का पाठ", emoji: "🚩", href: "/bhajan/hanuman-chalisa" }, { title: "आज का पंचांग", subtitle: "विजय मुहूर्त देखें", emoji: "🌙", href: "/panchang/aaj" }, { title: "दुर्गा सप्तशती पाठ", subtitle: "बाधा निवारण के लिए", emoji: "🌺", href: "/puja/durga-saptashati-path" }, { title: "आज का राशिफल", subtitle: "धर्म की जीत का दिन", emoji: "♐", href: "/rashifal" }], href: "/panchang" },
  { id: "diwali", title: "दीपावली", greetingLine: "धनतेरस से भाई दूज · घर-आँगन दीपों से जगमगाए", motif: "diya", theme: dark("#1e1b4b", "#312e81", "#fbbf24"), ranges: [{ startDate: "2026-11-06", endDate: "2026-11-11" }, { startDate: "2027-10-27", endDate: "2027-11-01" }], cards: [{ title: "लक्ष्मी पूजा", subtitle: "धन-समृद्धि की विशेष पूजा", emoji: "🪔", href: "/puja/lakshmi-puja" }, { title: "आज का पंचांग", subtitle: "धनतेरस व लक्ष्मी मुहूर्त", emoji: "🌙", href: "/panchang/aaj" }, { title: "ॐ जय जगदीश हरे", subtitle: "आरती बोल सहित सुनें", emoji: "🎵", href: "/aarti/om-jai-jagdish-hare" }, { title: "आज का राशिफल", subtitle: "दीपों भरा दिन", emoji: "♏", href: "/rashifal" }], href: "/panchang" },
  { id: "chhath", title: "छठ पूजा", greetingLine: "छठी मैया की कृपा · सूर्य देव को अर्घ्य", motif: "sun-river", theme: light("#ffedd5", "#fcd34d", "#9a3412"), ranges: [{ startDate: "2026-11-13", endDate: "2026-11-16" }, { startDate: "2027-11-02", endDate: "2027-11-05" }], cards: [{ title: "आज का पंचांग", subtitle: "सूर्योदय-सूर्यास्त अर्घ्य समय", emoji: "☀️", href: "/panchang/aaj" }, { title: "सत्यनारायण कथा", subtitle: "छठी मैया की कृपा", emoji: "📖", href: "/puja/satyanarayan-katha" }, { title: "आज का राशिफल", subtitle: "सूर्य देव का आशीर्वाद", emoji: "♏", href: "/rashifal" }, { title: "मंत्र जाप", subtitle: "ॐ सूर्याय नमः", emoji: "📿", href: "/?cat=jaap" }], href: "/panchang" },
  { id: "dev-deepawali", title: "देव दीपावली · कार्तिक पूर्णिमा", greetingLine: "देवों की दीपावली · घाट दीपों से जगमगाए", motif: "moon-diya", theme: dark("#172554", "#1e3a8a", "#fcd34d"), ranges: [{ startDate: "2026-11-23", endDate: "2026-11-25" }, { startDate: "2027-11-13", endDate: "2027-11-15" }], cards: [{ title: "लाइव आरती", subtitle: "घाट की आरती में शामिल हों", emoji: "🪔", href: "/?cat=aarti" }, { title: "रुद्राभिषेक पूजा", subtitle: "काशी के देव की पूजा", emoji: "🔱", href: "/puja/rudrabhishek-puja" }, { title: "आज का पंचांग", subtitle: "कार्तिक पूर्णिमा मुहूर्त", emoji: "🌙", href: "/panchang/aaj" }, { title: "ॐ जय जगदीश हरे", subtitle: "आरती सुनें", emoji: "🎵", href: "/aarti/om-jai-jagdish-hare" }], href: "/panchang" },
  { id: "christmas", title: "क्रिसमस", greetingLine: "शांति और प्रेम का त्योहार · घर में सुख-समृद्धि रहे", motif: "christmas-tree", theme: { ...dark("#052e16", "#14532d", "#fbbf24"), wallpaper: { from: "#14532d", to: "#052e16", pattern: "snow" as const } }, leftArt: { src: "/events/christmas-santa.webp", alt: "सांता क्लॉज़" }, ranges: [{ startDate: "2026-12-24", endDate: "2026-12-25" }, { startDate: "2027-12-24", endDate: "2027-12-25" }], cards: [{ title: "आज का पंचांग", subtitle: "दिन का शुभ समय", emoji: "🌙", href: "/panchang/aaj" }, { title: "लाइव आरती व भजन", subtitle: "शांति भरे भजन सुनें", emoji: "🎵", href: "/?cat=aarti" }, { title: "आज का राशिफल", subtitle: "प्रेम भरा दिन", emoji: "♑", href: "/rashifal" }, { title: "मंत्र जाप", subtitle: "मन की शांति के लिए", emoji: "📿", href: "/?cat=jaap" }], href: "/panchang" },
  { id: "naya-saal", title: "नया साल", greetingLine: "नए वर्ष की हार्दिक शुभकामनाएँ · नया साल मंगलमय हो", motif: "fireworks", theme: dark("#2e1065", "#4c1d95", "#f0abfc"), ranges: [{ startDate: "2026-12-31", endDate: "2027-01-02" }, { startDate: "2027-12-31", endDate: "2028-01-02" }], cards: [{ title: "आज का राशिफल", subtitle: "नए साल की शुरुआत", emoji: "♑", href: "/rashifal" }, { title: "आज का पंचांग", subtitle: "साल का पहला शुभ दिन", emoji: "🌙", href: "/panchang/aaj" }, { title: "कुंडली बनाएँ", subtitle: "नए साल का संकल्प", emoji: "🔮", href: "/?cat=kundli" }, { title: "लाइव आरती", subtitle: "शुभ शुरुआत आरती से", emoji: "🪔", href: "/?cat=aarti" }], href: "/panchang" },
];

const PREVIEW_EVENTS: readonly HomeEventTheme[] = [
  { id: "new-year-banner", title: "नव वर्ष विशेष", greetingLine: "नई शुरुआत, नई ऊर्जा · घर में सुख-शांति और समृद्धि रहे", motif: "fireworks", theme: dark("#0d2864", "#184296", "#fde047"), heroLayout: "banner", image: "https://cdn1.jiomartjcp.com/v2/jiomart-fynd/jio-pd/original/company/1/applications/685945f46c8c7aee3f3af605/theme/pictures/free/original/Celebrate-New-Beginnings-clean-under-1MB-1798222438910.gif.gif", ranges: [], cards: [{ title: "आज का राशिफल", subtitle: "नए साल की शुरुआत", emoji: "♑", href: "/rashifal" }, { title: "आज का पंचांग", subtitle: "साल का पहला शुभ दिन", emoji: "🌙", href: "/panchang/aaj" }, { title: "कुंडली बनाएँ", subtitle: "नए साल का संकल्प", emoji: "🔮", href: "/?cat=kundli" }, { title: "लाइव आरती", subtitle: "शुभ शुरुआत आरती से", emoji: "🪔", href: "/?cat=aarti" }], href: "/panchang" },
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
  if (previewId) {
    const id = previewId.trim().toLowerCase();
    return events.find((e) => e.id === id) ?? PREVIEW_EVENTS.find((e) => e.id === id) ?? null;
  }
  return activeEvent(events, todayIso);
}
