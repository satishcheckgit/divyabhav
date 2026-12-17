import AppBar from "@/components/AppBar";
import { PujaScreen } from "@/components/Screens";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "ऑनलाइन पूजा बुक करें — सत्यनारायण कथा, रुद्राभिषेक व अन्य पूजा",
  description: "आपके नाम और गोत्र से लाइव वीडियो पर पूजा कराएँ। सत्यनारायण कथा, रुद्राभिषेक, महामृत्युंजय जाप, लक्ष्मी पूजा — पहली पूजा पर 50% छूट।",
  path: "/puja",
  keywords: ["ऑनलाइन पूजा", "पूजा बुकिंग", "सत्यनारायण कथा", "रुद्राभिषेक", "पंडित जी"],
});
export default function Page() { return (<><AppBar title="पूजा बुक करें" fallbackHref="/" /><PujaScreen /></>); }
