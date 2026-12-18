// Panchang date param validation (pure, client-safe, testable).
// ?date=YYYY-MM-DD — galat format / nakli tareekh / bahut door ki
// tareekh ho toh aaj par gir jao, page kabhi tootta nahi.
const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Aaj ki tareekh diye gaye timezone mein, YYYY-MM-DD (IST default). */
export function todayIn(timeZone = "Asia/Kolkata", now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
const MAX_OFFSET_DAYS = 366; // ek saal aage-peeche tak hi

function parseIso(iso: string): number | null {
  if (!ISO_RE.test(iso)) return null;
  const [y, m, d] = iso.split("-").map(Number);
  const t = Date.UTC(y, m - 1, d);
  const dt = new Date(t);
  // 2026-02-31 jaisi nakli tareekh Date aage badha deta hai — pakdo.
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return t;
}

export function resolvePanchangDate(
  param: string | string[] | undefined,
  todayIso: string
): string {
  const raw = Array.isArray(param) ? param[0] : param;
  if (!raw) return todayIso;
  const t = parseIso(raw);
  const today = parseIso(todayIso);
  if (t === null || today === null) return todayIso;
  const diffDays = Math.abs(t - today) / 86_400_000;
  return diffDays <= MAX_OFFSET_DAYS ? raw : todayIso;
}
