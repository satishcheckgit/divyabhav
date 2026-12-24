/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Tasveer optimizer: phone ki chaudi ke hisaab se size, halka
  // format pehle (avif/webp), bani hui copy 1 din cache. Hero
  // 800px ki jagah ~360-720px copy mein aati hai, dikhne mein waisi hi.
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 86400,
    deviceSizes: [360, 480, 640, 750, 828, 1080],
    imageSizes: [80, 160, 256, 384],
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
      {
        source: "/audio/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/icons/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        // Deity tasveerein wahi naam se badli ja sakti hain, isliye
        // immutable nahi — 1 din cache, phir peeche se taaza.
        source: "/events/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
    ];
  },
};
export default nextConfig;
