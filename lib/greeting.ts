// Header abhivadan — samay ke hisaab se greeting + din ke devta ka mantra.
// Pure helpers: server pehle render karta hai, client minute-minute taaza
// rakhta hai, isliye hydration mismatch nahi hota. Sab IST (Asia/Kolkata)
// mein ginna hai, chahe server kahin bhi ho.

export type Greeting = {
  /** सुप्रभात / नमस्कार / शुभ संध्या / शुभ रात्रि */
  salutation: string;
  /** e.g. "🙏 गुरुवार · ॐ नमो भगवते वासुदेवाय" */
  abhivadan: string;
  weekdayHi: string;
  deityHi: string;
};

type WeekdayInfo = { day: string; deity: string; mantra: string };

// Index = JS weekday (0 = Ravivaar … 6 = Shanivaar)
export const WEEKDAY_ABHIVADAN: WeekdayInfo[] = [
  { day: "रविवार", deity: "सूर्य देव", mantra: "ॐ सूर्याय नमः" },
  { day: "सोमवार", deity: "भगवान शिव", mantra: "ॐ नमः शिवाय" },
  { day: "मंगलवार", deity: "हनुमान जी", mantra: "ॐ हनुमते नमः" },
  { day: "बुधवार", deity: "भगवान गणेश", mantra: "ॐ गं गणपतये नमः" },
  { day: "गुरुवार", deity: "भगवान विष्णु", mantra: "ॐ नमो भगवते वासुदेवाय" },
  { day: "शुक्रवार", deity: "माँ लक्ष्मी", mantra: "ॐ श्रीं महालक्ष्म्यै नमः" },
  { day: "शनिवार", deity: "शनि देव", mantra: "ॐ शं शनैश्चराय नमः" },
];

/** IST ghante (0–23) ke hisaab se abhivadan shabd. */
export function salutationForHour(hour: number): string {
  if (hour >= 4 && hour < 11) return "सुप्रभात";
  if (hour >= 11 && hour < 16) return "नमस्कार";
  if (hour >= 16 && hour < 20) return "शुभ संध्या";
  return "शुभ रात्रि";
}

const IST = "Asia/Kolkata";

/** Diye gaye pal ke IST hisse: ghanta, weekday (0=Ravivaar), tareekh ISO. */
export function istParts(now: Date): { hour: number; weekday: number; dateIso: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: IST,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
    weekday: "short",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const weekdayMap: Record<string, number> = {
    Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6,
  };
  return {
    hour: Number(get("hour")) % 24,
    weekday: weekdayMap[get("weekday")] ?? 0,
    dateIso: `${get("year")}-${get("month")}-${get("day")}`,
  };
}

export function getGreeting(now: Date = new Date()): Greeting {
  const { hour, weekday } = istParts(now);
  const info = WEEKDAY_ABHIVADAN[weekday];
  return {
    salutation: salutationForHour(hour),
    abhivadan: `🙏 ${info.day} · ${info.mantra}`,
    weekdayHi: info.day,
    deityHi: info.deity,
  };
}

/** Naam na ho toh sammanjanak default — kabhi khaali greeting nahi. */
export function displayName(userName?: string | null): string {
  const name = userName?.trim();
  return name ? name : "भक्त";
}

export function greetingTitle(greeting: Greeting, userName?: string | null): string {
  return `${greeting.salutation}, ${displayName(userName)} 🙏`;
}
