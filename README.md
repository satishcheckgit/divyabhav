# 🪔 दिव्य भक्ति — Next.js PWA (SEO ke saath)

Satya bhai, ye tumhare approved prototype ka asli web app version hai — **Next.js + TypeScript**,
installable **PWA**, aur Google SEO ke liye server-rendered pages. Design wahi hai jo tumne
final kiya tha: white background, peela header (`#F8CB46`), pill tabs, Poppins Hindi, snappy motion.

## Local mein chalao

```bash
npm install
npm run dev        # http://localhost:3000
```

Production check ke liye:

```bash
npm run build
npm run start
```

> PWA (install + offline) sirf production build aur HTTPS par kaam karega — `npm run dev` mein
> service worker band rehta hai, ye jaan-boojh kar hai.

## Vercel par deploy (step-by-step)

1. [vercel.com](https://vercel.com) par account banao (GitHub se login sabse aasan).
2. Is project ko GitHub par push karo, phir Vercel mein **Add New → Project** karke repo import karo.
   - Ya bina GitHub ke: computer par `npm i -g vercel` phir is folder mein `vercel` chalao.
3. Framework preset **Next.js** apne aap aa jayega. Build command / output kuch badalna nahi hai.
4. **Environment Variable** add karo:
   - `NEXT_PUBLIC_SITE_URL` = tumhara asli URL, jaise `https://divya-bhakti.vercel.app`
     (ye SEO canonical, sitemap aur share preview ke liye zaroori hai — `.env.example` dekho)
5. **Deploy** dabao. 1–2 minute mein site live hogi.
6. Phone par site kholo → Android par "ऐप इंस्टॉल करें" banner aayega; iPhone par
   Safari → Share → **Add to Home Screen**.
7. Google Search Console mein site add karke `sitemap.xml` submit kar do — SEO yahin se shuru hoga.

Apna domain (jaise `divyabhakti.in`) baad mein Vercel → Settings → Domains se jud jayega;
phir `NEXT_PUBLIC_SITE_URL` bhi naye domain se badal dena.

## Kya-kya bana hai

**App (5 tab):** होम · पंचांग · पूजा · कुंडली · प्रोफ़ाइल
- Live aarti card + 4 bhajan, bottom-sheet player (bol highlight ke saath), mini-player
- Puja booking sheet → confirmation → Profile mein booking (phone mein save, localStorage)
- 108 mantra jaap counter, search (पूजा/आरती/भजन), dark mode, install prompt (Android + iOS guide)
- Offline: ek baar khulne ke baad screens, icons aur bhajan audio cache se chalte hain

**SEO pages (server-rendered, Hindi metadata + JSON-LD):**
- `/` — landing + app home
- `/panchang/aaj` — आज का पंचांग
- `/rashifal` + `/rashifal/[rashi]` — 12 राशियाँ (mesh, vrishabh, … meena)
- `/aarti/[slug]` (2) + `/bhajan/[slug]` (3) — बोल व अर्थ सहित
- `/puja/[slug]` — 8 पूजा pages, price/rating structured data ke saath
- `/sitemap.xml`, `/robots.txt`, Open Graph / Twitter cards, canonical URLs

**PWA:** manifest (दिव्य भक्ति, theme `#F8CB46`, standalone, maskable icons 192/512 +
apple-touch-icon), hand-written service worker (`public/sw.js`) — app shell precache,
navigation network-first + offline fallback (`/offline`), audio/icons cache-first, update toast.

## Tech stack aur faisle

- **Next.js 16 (App Router) + React 19 + TypeScript** — SEO ke liye SSG pages, app ke liye client components.
- **CSS variables (design tokens), Tailwind nahi** — approved design pixel-perfect utaarna tha.
- **Poppins** `next/font/google` se, Devanagari + Latin subset, self-hosted build mein.
- **Zustand** state ke liye (player, booking, jaap, dark mode) + persist middleware —
  React Native/Expo mein bhi yahi store chalega.
- **Service worker haath se likha hai** (Serwist ki jagah) — Next 16 ke Turbopack build ke saath
  Serwist ka webpack plugin friction deta hai; hand-written SW wahi kaam bina build-risk ke karta hai.

## Project structure

```
app/            routes — tabs, SEO pages, manifest.ts, sitemap.ts, robots.ts, layout, globals.css
components/     Home, Screens (Panchang/Kundli/Puja/Profile), Player, Booking, Install, Chrome
lib/data.ts     saara content (tracks, pujas, rashis, panchang) — asli data yahin se badlega
lib/store.ts    Zustand store (persisted: bookings, jaap, dark, reminder)
lib/seo.ts      metadata + JSON-LD helpers
public/audio/   5 generated Hindi vocal samples (19–25s, halka tanpura mixed)
public/icons/   PWA icons (diya motif, peele par)
public/sw.js    service worker
```

## Sample hai vs asli hai — imaandari se

- **Sample:** panchang aur rashifal ka data (`lib/data.ts` mein fixed), kundli chart (seed-based demo),
  puja booking (koi payment nahi, booking sirf phone mein save hoti hai), live viewer count.
- **Audio:** 5 tracks generated Hindi awaaz mein gaye gaye sample hain (19–25 second), asli gaayak
  ki recording nahi. Asli bhajan ke liye licensed recording lagegi — file badal kar `lib/data.ts`
  mein duration/lyrics timing update karna hoga.
- **Asli hai:** poora app flow, player + bol sync, booking flow, offline/PWA, SEO pages, design.

## Aage ke kadam

1. **Asli panchang/rashifal data** — kisi panchang API se roz ka data laakar `lib/data.ts` ki jagah
   server par fetch karo; pages pehle se SEO-ready hain, bas data badlega.
2. **Licensed audio** — asli aarti/bhajan recordings (poori lambai) + sahi lyric timings.
3. **Backend + payment** — login, asli pandit booking, Razorpay payment (Supabase + Razorpay sujhaya tha).
4. **React Native (Expo)** — design tokens, `lib/data.ts`, Zustand store aur component structure
   waisa ka waisa reuse hoga; sirf UI layer native mein likhni hai.
