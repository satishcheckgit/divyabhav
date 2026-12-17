import type { Metadata } from "next";
import { SITE } from "./data";

export function pageMeta(opts: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
}): Metadata {
  const url = `${SITE.url}${opts.path}`;
  return {
    title: opts.title,
    description: opts.description,
    keywords: opts.keywords ?? ["भक्ति", "पूजा", "पंचांग", "आरती", "भजन", "कुंडली", "राशिफल"],
    alternates: { canonical: url },
    openGraph: {
      title: opts.title,
      description: opts.description,
      url,
      siteName: `${SITE.name} · ${SITE.nameEn}`,
      locale: "hi_IN",
      type: "website",
      images: [{ url: `${SITE.url}/icons/icon-512.png`, width: 512, height: 512, alt: SITE.name }],
    },
    twitter: {
      card: "summary_large_image",
      title: opts.title,
      description: opts.description,
      images: [`${SITE.url}/icons/icon-512.png`],
    },
  };
}

export const jsonLd = (obj: Record<string, unknown>) => ({
  __html: JSON.stringify({ "@context": "https://schema.org", ...obj }),
});
