import type { Viewport } from "next";
import Home from "@/components/Home";
import { BRAND_THEME_COLOR_LIGHT } from "@/lib/brand";
import { SITE } from "@/lib/data";
import { jsonLd, pageMeta } from "@/lib/seo";
import { getDailyApiTheme, getTodayPanchang, getTodayRashifal, getVratTyoharMonth } from "@/lib/astroserv";
import { getDefaultCity } from "@/lib/city-server";
import { getGreeting, istParts } from "@/lib/greeting";
import { resolveDailyTheme } from "@/lib/daily-theme";
import { pickUpcomingVrats, shiftMonth } from "@/lib/vrat-calendar";

export const metadata = pageMeta({
  title: "दिव्य भाव — पूजा बुक करें, पंचांग, राशिफल व लाइव आरती",
  description:
    "घर बैठे ऑनलाइन पूजा बुक करें, आज का पंचांग और राशिफल देखें, कुंडली बनाएँ और लाइव आरती-भजन सुनें — दिव्य भाव ऐप में।",
  path: "/",
  keywords: ["भक्ति ऐप", "ऑनलाइन पूजा बुकिंग", "आज का पंचांग", "आज का राशिफल", "लाइव आरती", "हनुमान चालीसा", "कुंडली"],
});

export async function generateViewport({ searchParams }: { searchParams: Promise<{ theme?: string }> }): Promise<Viewport> {
  const todayIso = istParts(new Date()).dateIso;
  const themePreview = (await searchParams).theme;
  const apiTheme = themePreview ? null : await getDailyApiTheme(todayIso);
  const eventTheme = resolveDailyTheme({ todayIso, previewId: themePreview, apiTheme });
  return {
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
    themeColor: eventTheme?.theme.pageFrom || eventTheme?.theme.gradientFrom || BRAND_THEME_COLOR_LIGHT,
  };
}

export default async function Page({ searchParams }: { searchParams: Promise<{ theme?: string }> }) {
  const now = new Date();
  const todayIso = istParts(now).dateIso;
  // Daily theme kram: preview ?theme= > backend API ka aaj ka
  // vrat/tyohar > static 16 tyohar > aam peela header.
  // Teeno data call ek saath (parallel) — pehle theme call panchang
  // ke baad sequential thi, Home khulne mein bekaar der lagti thi.
  const [city, themePreview] = await Promise.all([
    getDefaultCity(),
    searchParams.then((s) => s.theme),
  ]);
  const [panchang, rashis, apiTheme] = await Promise.all([
    getTodayPanchang(city),
    getTodayRashifal(),
    themePreview ? Promise.resolve(null) : getDailyApiTheme(todayIso),
  ]);
  const eventTheme = resolveDailyTheme({ todayIso, previewId: themePreview, apiTheme });
  const month = todayIso.slice(0, 7);
  const thisMonth = await getVratTyoharMonth(month);
  let nextVrats = pickUpcomingVrats(thisMonth.items, todayIso);
  if (nextVrats.length < 4) {
    const nextMonth = await getVratTyoharMonth(shiftMonth(month, 1));
    nextVrats = pickUpcomingVrats([...thisMonth.items, ...nextMonth.items], todayIso);
  }
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({
        "@type": "WebApplication",
        name: SITE.name, alternateName: SITE.nameEn, url: SITE.url,
        applicationCategory: "LifestyleApplication", operatingSystem: "Any",
        inLanguage: "hi-IN", offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
      })} />
      <Home panchang={panchang} rashis={rashis} greeting={getGreeting(now)} todayIso={todayIso} eventTheme={eventTheme} themePreview={themePreview} nextVrats={nextVrats} />
    </>
  );
}
