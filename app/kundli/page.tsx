import AppBar from "@/components/AppBar";
import { KundliScreen } from "@/components/Screens";
import { pageMeta } from "@/lib/seo";
import { getTodayRashifal } from "@/lib/astroserv";

export const revalidate = 1800;

export const metadata = pageMeta({
  title: "जन्म कुंडली व राशिफल — मुफ़्त कुंडली बनाएँ",
  description: "नाम, जन्म तिथि और स्थान से अपनी जन्म कुंडली बनाएँ और 12 राशियों का आज का राशिफल पढ़ें।",
  path: "/kundli",
  keywords: ["कुंडली", "जन्म कुंडली", "राशिफल", "ज्योतिष", "ग्रह"],
});
export default async function Page() { return (<><AppBar title="कुंडली व राशिफल" fallbackHref="/" /><KundliScreen rashis={await getTodayRashifal()} /></>); }
