import Link from "next/link";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "ऑफ़लाइन — दिव्य भक्ति",
  description: "इंटरनेट नहीं है, पर आपकी भक्ति जारी है। सहेजे गए पृष्ठ ऑफ़लाइन खुलेंगे।",
  path: "/offline",
});

export default function Offline() {
  return (
    <div style={{ textAlign: "center", padding: "70px 24px" }}>
      <div style={{ fontSize: 64 }}>🪔</div>
      <h1 style={{ fontSize: 24, marginTop: 14 }}>आप ऑफ़लाइन हैं</h1>
      <p className="muted" style={{ marginTop: 8 }}>
        इंटरनेट नहीं मिल रहा, पर चिंता न करें — एक बार खुले पृष्ठ, पंचांग और भजन ऑफ़लाइन भी चलेंगे।
      </p>
      <Link href="/" className="btn btn-purple" style={{ marginTop: 22, maxWidth: 280, marginInline: "auto" }}>होम पर जाएँ</Link>
    </div>
  );
}
