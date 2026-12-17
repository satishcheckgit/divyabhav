import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "दिव्य भक्ति — पूजा, पंचांग व लाइव आरती",
    short_name: "दिव्य भक्ति",
    description: "10 मिनट में पंडित जी — पूजा बुकिंग, आज का पंचांग, राशिफल, कुंडली और लाइव आरती-भजन।",
    lang: "hi",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#f8cb46",
    categories: ["lifestyle", "entertainment"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "आज का पंचांग", url: "/panchang/aaj", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "पूजा बुक करें", url: "/puja", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "राशिफल", url: "/rashifal", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
