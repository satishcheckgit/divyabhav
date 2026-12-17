import AppBar from "@/components/AppBar";
import { ProfileScreen } from "@/components/Screens";
import { pageMeta } from "@/lib/seo";

export const metadata = { ...pageMeta({ title: "प्रोफ़ाइल — मेरी बुकिंग व सेटिंग्स", description: "आपकी पूजा बुकिंग, जाप और ऐप सेटिंग्स।", path: "/profile" }), robots: { index: false, follow: false } };
export default function Page() { return (<><AppBar title="प्रोफ़ाइल" fallbackHref="/" /><ProfileScreen /></>); }
