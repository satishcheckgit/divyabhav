import { KundliScreen } from "@/components/Screens";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "जन्म कुंडली व राशिफल — मुफ़्त कुंडली बनाएँ",
  description: "नाम, जन्म तिथि और स्थान से अपनी जन्म कुंडली बनाएँ और 12 राशियों का आज का राशिफल पढ़ें।",
  path: "/kundli",
  keywords: ["कुंडली", "जन्म कुंडली", "राशिफल", "ज्योतिष", "ग्रह"],
});
export default function Page() { return <KundliScreen />; }
