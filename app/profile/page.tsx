import AppBar from "@/components/AppBar";
import { ProfileScreen } from "@/components/Screens";
import { pageMeta } from "@/lib/seo";
import { getDailyApiTheme, getTodayRashifal, getVratTyoharMonth } from "@/lib/astroserv";
import { getGreeting, istParts } from "@/lib/greeting";
import { resolveDailyTheme } from "@/lib/daily-theme";
import { shiftMonth } from "@/lib/vrat-calendar";

export const metadata = { ...pageMeta({ title: "प्रोफ़ाइल — मेरी बुकिंग व सेटिंग्स", description: "आपकी पूजा बुकिंग, जाप और ऐप सेटिंग्स।", path: "/profile" }), robots: { index: false, follow: false } };

export default async function Page() {
  const now = new Date();
  const todayIso = istParts(now).dateIso;
  const month = todayIso.slice(0, 7);
  const [rashis, apiTheme, thisMonth, nextMonth] = await Promise.all([
    getTodayRashifal(),
    getDailyApiTheme(todayIso),
    getVratTyoharMonth(month),
    getVratTyoharMonth(shiftMonth(month, 1)),
  ]);
  const eventTheme = resolveDailyTheme({ todayIso, apiTheme });
  const seen = new Set<string>();
  const nextVrats = [...thisMonth.items, ...nextMonth.items]
    .filter((i) => i.date >= todayIso)
    .sort((a, b) => a.date.localeCompare(b.date))
    .filter((i) => {
      const key = `${i.date}|${i.title.trim()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 4);
  return (
    <>
      <AppBar title="प्रोफ़ाइल" fallbackHref="/" />
      <ProfileScreen rashis={rashis} greeting={getGreeting(now)} eventTheme={eventTheme} nextVrats={nextVrats} todayIso={todayIso} />
    </>
  );
}
