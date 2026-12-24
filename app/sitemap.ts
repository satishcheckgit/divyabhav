import type { MetadataRoute } from "next";
import { PUJAS, RASHIS, SITE, TRACKS } from "@/lib/data";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const entry = (path: string, priority: number, freq: MetadataRoute.Sitemap[number]["changeFrequency"] = "daily") => ({
    url: `${SITE.url}${path}`, lastModified: now, changeFrequency: freq, priority,
  });
  return [
    entry("/", 1),
    entry("/panchang/aaj", 0.95),
    entry("/panchang", 0.8),
    entry("/vrat-tyohar", 0.85),
    entry("/rashifal", 0.9),
    entry("/puja", 0.9),
    entry("/kundli", 0.8),
    entry("/privacy", 0.5, "monthly"),
    ...RASHIS.map((r) => entry(`/rashifal/${r.slug}`, 0.85)),
    ...TRACKS.map((t) => entry(`/${t.kind}/${t.slug}`, 0.85, "weekly")),
    ...PUJAS.map((p) => entry(`/puja/${p.slug}`, 0.8, "weekly")),
  ];
}
