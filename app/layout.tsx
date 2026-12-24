import type { Metadata, Viewport } from "next";
import { Noto_Sans_Devanagari } from "next/font/google";
import Link from "next/link";
import { NavTracker } from "@/components/AppBar";
import Booking from "@/components/Booking";
import CityPicker from "@/components/CityPicker";
import { AuthSync, ServiceWorkerRegister, TabBar, ThemeSync, Toast } from "@/components/Chrome";
import Player from "@/components/Player";
import LoginPrompt from "@/components/LoginPrompt";
import PushPrompt from "@/components/PushPrompt";
import { SITE } from "@/lib/data";
import "./globals.css";

const notoSansDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-sans-devanagari",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} — पूजा, पंचांग, कुंडली व लाइव आरती`, template: `%s | ${SITE.name}` },
  description: SITE.tagline + "। घर बैठे पूजा बुक करें, आज का पंचांग व राशिफल देखें, लाइव आरती और भजन सुनें।",
  keywords: ["भक्ति ऐप", "ऑनलाइन पूजा", "आज का पंचांग", "राशिफल", "हनुमान चालीसा", "लाइव आरती", "कुंडली", "पंडित जी"],
  authors: [{ name: SITE.nameEn }],
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default", title: SITE.name },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192" }, { url: "/icons/icon-512.png", sizes: "512x512" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  openGraph: {
    title: `${SITE.name} — पूजा, पंचांग, कुंडली व लाइव आरती`,
    description: SITE.tagline,
    url: SITE.url, siteName: SITE.name, locale: "hi_IN", type: "website",
    images: [{ url: "/icons/icon-512.png", width: 512, height: 512 }],
  },
  twitter: { card: "summary_large_image", title: SITE.name, description: SITE.tagline, images: ["/icons/icon-512.png"] },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f8cb46",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi" className={notoSansDevanagari.variable} suppressHydrationWarning>
      <body>
        <div className="shell">
          <main>{children}</main>
          <footer className="footer">
            <nav aria-label="फ़ुटर">
              <Link href="/panchang/aaj">आज का पंचांग</Link>
              <Link href="/rashifal">राशिफल</Link>
              <Link href="/aarti/om-jai-jagdish-hare">ॐ जय जगदीश हरे</Link>
              <Link href="/bhajan/hanuman-chalisa">हनुमान चालीसा</Link>
              <Link href="/puja">पूजा बुक करें</Link>
              <Link href="/kundli">कुंडली</Link>
              <Link href="/privacy">गोपनीयता नीति</Link>
            </nav>
            <p>🪔 {SITE.name} — {SITE.tagline}। पंचांग व राशिफल रोज़ आपके शहर के अनुसार अपडेट होता है।</p>
          </footer>
        </div>
        <NavTracker />
        <TabBar />
        <Player />
        <Booking />
        <CityPicker />
        <Toast />
        <ThemeSync />
        <AuthSync />
        <LoginPrompt />
        <PushPrompt />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
