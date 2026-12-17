import AppBar from "@/components/AppBar";
import { PanchangScreen } from "@/components/Screens";
import { pageMeta } from "@/lib/seo";
import { getPanchang, todayIn } from "@/lib/astroserv";
import { getDefaultCity } from "@/lib/city-server";
import { resolvePanchangDate } from "@/lib/panchang-date";

export const metadata = pageMeta({
  title: "पंचांग — तिथि, नक्षत्र, शुभ मुहूर्त व राहु काल",
  description: "आज का पंचांग देखें — तिथि, नक्षत्र, योग, सूर्योदय-सूर्यास्त, अभिजित मुहूर्त, राहु काल और चौघड़िया।",
  path: "/panchang",
  keywords: ["पंचांग", "आज का पंचांग", "शुभ मुहूर्त", "राहु काल", "चौघड़िया", "तिथि"],
});

// Week strip se chuni tareekh ?date=YYYY-MM-DD mein aati hai; server
// usi din ka panchang user ke default city ke liye AstroServ se laata hai.
// Galat/door ki tareekh par resolvePanchangDate aaj par gira deta hai.
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ date?: string | string[] }>;
}) {
  const city = await getDefaultCity();
  const { date } = await searchParams;
  const dateIso = resolvePanchangDate(date, todayIn(city.timezone));
  return (
    <>
      <AppBar title="पंचांग" fallbackHref="/" />
      <PanchangScreen panchang={await getPanchang(city, dateIso)} />
    </>
  );
}
