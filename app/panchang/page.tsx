import AppBar from "@/components/AppBar";
import { PanchangScreen } from "@/components/Screens";
import { pageMeta } from "@/lib/seo";
import { getTodayPanchang } from "@/lib/astroserv";
import { getDefaultCity } from "@/lib/city-server";

export const metadata = pageMeta({
  title: "पंचांग — तिथि, नक्षत्र, शुभ मुहूर्त व राहु काल",
  description: "आज का पंचांग देखें — तिथि, नक्षत्र, योग, सूर्योदय-सूर्यास्त, अभिजित मुहूर्त, राहु काल और चौघड़िया।",
  path: "/panchang",
  keywords: ["पंचांग", "आज का पंचांग", "शुभ मुहूर्त", "राहु काल", "चौघड़िया", "तिथि"],
});
export default async function Page() { return (<><AppBar title="पंचांग" fallbackHref="/" /><PanchangScreen panchang={await getTodayPanchang(await getDefaultCity())} /></>); }
