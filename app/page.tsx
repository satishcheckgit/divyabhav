import Home from "@/components/Home";
import { SITE } from "@/lib/data";
import { jsonLd, pageMeta } from "@/lib/seo";
import { getTodayPanchang, getTodayRashifal } from "@/lib/astroserv";
import { getDefaultCity } from "@/lib/city-server";
import { getGreeting, istParts } from "@/lib/greeting";
import { resolveEventTheme } from "@/lib/home-events";

export const metadata = pageMeta({
  title: "दिव्य भक्ति — पूजा बुक करें, पंचांग, राशिफल व लाइव आरती",
  description:
    "10 मिनट में पंडित जी! घर बैठे ऑनलाइन पूजा बुक करें, आज का पंचांग और राशिफल देखें, कुंडली बनाएँ और लाइव आरती-भजन सुनें — दिव्य भक्ति ऐप में।",
  path: "/",
  keywords: ["भक्ति ऐप", "ऑनलाइन पूजा बुकिंग", "आज का पंचांग", "आज का राशिफल", "लाइव आरती", "हनुमान चालीसा", "कुंडली"],
});

export default async function Page({ searchParams }: { searchParams: Promise<{ theme?: string }> }) {
  const [panchang, rashis] = await Promise.all([getTodayPanchang(await getDefaultCity()), getTodayRashifal()]);
  const now = new Date();
  const todayIso = istParts(now).dateIso;
  // Tyohar theme server par IST tareekh se; /?theme=navratri preview ke liye.
  const themePreview = (await searchParams).theme;
  const eventTheme = resolveEventTheme(todayIso, themePreview);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({
        "@type": "WebApplication",
        name: SITE.name, alternateName: SITE.nameEn, url: SITE.url,
        applicationCategory: "LifestyleApplication", operatingSystem: "Any",
        inLanguage: "hi-IN", offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
      })} />
      <Home panchang={panchang} rashis={rashis} greeting={getGreeting(now)} todayIso={todayIso} eventTheme={eventTheme} themePreview={themePreview} />
    </>
  );
}
