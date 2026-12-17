// Home search logic — header se search bar hataya gaya hai (Satya ke
// kehne par, us jagah tyohar banner aayega), par logic yahan surakshit
// rakha hai taaki search dobara jodna ho toh yahi kaam aaye.
import { PUJAS, TRACKS } from "./data.ts";

export type HomeSearchResult =
  | { label: string; sub: string; slug: string }
  | { label: string; sub: string; href: string };

export function searchHome(query: string): HomeSearchResult[] {
  const q = query.trim();
  if (q.length < 2) return [];
  const pujaHits: HomeSearchResult[] = PUJAS.filter(
    (p) => p.name.includes(q) || p.category.includes(q),
  ).map((p) => ({ label: `${p.emoji} ${p.name}`, sub: "पूजा", href: `/puja/${p.slug}` }));
  const trackHits: HomeSearchResult[] = TRACKS.filter(
    (t) =>
      t.title.includes(q) ||
      (q.includes("आरती") && t.kind === "aarti") ||
      (q.includes("भजन") && t.kind === "bhajan"),
  ).map((t) => ({
    label: `${t.emoji} ${t.title}`,
    sub: t.kind === "aarti" ? "आरती" : "भजन",
    slug: t.slug,
  }));
  return [...trackHits, ...pujaHits].slice(0, 6);
}
