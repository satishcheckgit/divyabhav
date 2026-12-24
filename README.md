# 🪔 दिव्य भक्ति — Next.js PWA (SEO ke saath)

Satya bhai, ye tumhare approved prototype ka asli web app version hai — **Next.js + TypeScript**,
installable **PWA**, aur Google SEO ke liye server-rendered pages. Design wahi hai jo tumne
final kiya tha: white background, peela header (`#F8CB46`), pill tabs, Noto Sans Devanagari Hindi, snappy motion.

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

## AstroServ se asli panchang/rashifal jodo

PWA ab tumhare **AstroServ** backend se asli daily panchang aur rashifal laata hai
(Home strip, Panchang tab, `/panchang/aaj`, `/rashifal`, `/rashifal/[rashi]`, Kundli tab).
API key sirf Next.js server par rehti hai, browser mein kabhi nahi jaati.
Backend band ho ya key na ho toh app sample data par chalti rehti hai — tootta kuch nahi.

**Step 1 — AstroServ mein internal API key banao** (astroserv folder mein):

```bash
npm run cli:seed -- "Divya Bhakti Internal" tumhara@email.com 100000
```

Ye ek account (enterprise plan, 1,00,000 credits) bana kar API key **ek baar** print karega —
use copy kar lo, dobara nahi dikhegi (hashed store hoti hai). Dhyaan do: har panchang/rashifal
call par 1 credit kat-ta hai, lekin PWA 30 minute cache karta hai, isliye credits bahut
dheere khatm honge. Phir bhi internal account mein credits bharpoor rakho.

**Step 2 — Backend live hai:** AstroServ ab `https://api.divyabhav.tech` par hosted hai,
alag se chalane ki zaroorat nahi. (Local astroserv par kaam karna ho toh astroserv folder
mein `npm run dev` chalao, port 4010, aur neeche URL ki jagah `http://127.0.0.1:4010` daalo.)

**Step 3 — PWA mein key daalo:** is project ke root mein `.env.local` file banao
(`.env.example` dekho):

```bash
ASTROSERV_API_URL=https://api.divyabhav.tech
ASTROSERV_API_KEY=<seed se mili key yahan>
```

**Step 4 — PWA chalao aur verify karo:**

```bash
npm run dev        # http://localhost:3000
```

Home par panchang strip aur `/panchang/aaj` par aaj ki asli tithi/nakshatra dikhna chahiye
(neeche "AstroServ jyotish गणना से अद्यतन" likha aayega). Agar sample data dikhe toh
terminal mein `[astroserv]` wali warning dekho — key galat, credits khatm, ya backend band
hone par wahi wajah likhi aati hai.

**City search mein sirf bade sheher aayein toh (geo scope ilaaj):**
Seed key ko saare scopes milte hain (`panchang, vrat, kundali, numerology, geo`) —
phir bhi city search fallback list par chale toh pehle seedha backend parakh lo:

```bash
curl -H "x-api-key: <tumhari-key>" "https://api.divyabhav.tech/v1/geo/cities?q=hisar&country=IN&limit=5"
```

- Sheher aa gaye → key theek hai; PWA ka `npm run dev` band karke dobara chalao
  (`.env.local` badalne ke baad restart zaroori hai, Next env sirf shuru mein padhta hai).
- `scope_forbidden` aaya → purani key kisi aur tareeke se bani thi. AstroServ
  folder mein nayi seed key banao (`npm run cli:seed -- "Divya Bhakti Internal"
  tumhara@email.com 100000`), nayi key `.env.local` mein daalo, PWA restart karo.
- `invalid_api_key` / connection fail → key galat copy hui hai ya backend band hai.

> Vercel deploy par `ASTROSERV_API_URL=https://api.divyabhav.tech` aur
> `ASTROSERV_API_KEY` Vercel ke Environment Variables mein daalna hoga
> (`NEXT_PUBLIC_` bilkul mat lagana, warna key browser mein chali jayegi).

## Vercel par deploy (step-by-step)

1. [vercel.com](https://vercel.com) par account banao (GitHub se login sabse aasan).
2. Is project ko GitHub par push karo, phir Vercel mein **Add New → Project** karke repo import karo.
   - Ya bina GitHub ke: computer par `npm i -g vercel` phir is folder mein `vercel` chalao.
3. Framework preset **Next.js** apne aap aa jayega. Build command / output kuch badalna nahi hai.
4. **Environment Variable** add karo:
   - `NEXT_PUBLIC_SITE_URL` = tumhara asli URL, jaise `https://divya-bhakti.vercel.app`
     (ye SEO canonical, sitemap aur share preview ke liye zaroori hai — `.env.example` dekho)
   - `NEXT_PUBLIC_GOOGLE_CLIENT_ID` = Google login ke liye (neeche "Google login + sync" dekho)
   - `NEXT_PUBLIC_PRIVACY_CONTACT_EMAIL` = `/privacy` page ka sampark email
5. **Deploy** dabao. 1–2 minute mein site live hogi.
6. Phone par site kholo → Android par "ऐप इंस्टॉल करें" banner aayega; iPhone par
   Safari → Share → **Add to Home Screen**.
7. Google Search Console mein site add karke `sitemap.xml` submit kar do — SEO yahin se shuru hoga.

Apna domain (jaise `divyabhakti.in`) baad mein Vercel → Settings → Domains se jud jayega;
phir `NEXT_PUBLIC_SITE_URL` bhi naye domain se badal dena.

## Google login + sync (Phase 2)

Profile mein Google login jud gaya hai. Guest (bina login) app pehle jaisa
local chalta hai; login karte hi naam/city/rashi/kundli/ghanti-jaap ginati
AstroServ ke app-user API (`/v1/app/*`, Phase 1) se sync hoti hai — pehle
login par phone ka purana data import ho jata hai, offline badlav kataar
(queue) mein rehkar net aate hi chadh jate hain. AstroServ token browser
JavaScript ko kabhi nahi milta: woh PWA server ki HttpOnly cookie
(`db_session`, 30 din) mein rehta hai, saari call BFF `/api/app-auth/*` se
jaati hain. Gopniyata policy `/privacy` par hai.

**Chalu karne ke liye env (`.env.example` dekho):**

```bash
NEXT_PUBLIC_GOOGLE_CLIENT_ID=<Google Cloud "Web" OAuth client ki ID>
NEXT_PUBLIC_PRIVACY_CONTACT_EMAIL=<privacy page par dikhne wala email>
```

Google Cloud Console mein OAuth client banate samay Authorized JavaScript
origins mein `https://divyabhav.tech` aur local test ke liye
`http://localhost:3000` daalna hai. Yahi Client ID AstroServ mein bhi
audience ke roop mein set hona chahiye. Client ID `NEXT_PUBLIC_` hai — build/deploy ke samay set hona chahiye, badalne par redeploy zaroori hai.
Client ID khaali rakho (ya hata do)
toh login button band ho jayega aur guest app chalta rahega — yahi rollback hai.
Backend par `/v1/app/*` abhi na ho toh bhi app tootta nahi, login par saaf
Hindi sandesh aata hai.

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
- **Noto Sans Devanagari** `next/font/google` se, Devanagari + Latin subset, self-hosted build mein.
- **Zustand** state ke liye (player, booking, jaap, dark mode) + persist middleware —
  React Native/Expo mein bhi yahi store chalega.
- **Service worker haath se likha hai** (Serwist ki jagah) — Next 16 ke Turbopack build ke saath
  Serwist ka webpack plugin friction deta hai; hand-written SW wahi kaam bina build-risk ke karta hai.

## Project structure

```
app/            routes — tabs, SEO pages, manifest.ts, sitemap.ts, robots.ts, layout, globals.css
components/     Home, Screens (Panchang/Kundli/Puja/Profile), Player, Booking, Install, Chrome
lib/data.ts     saara content + sample fallback (tracks, pujas, rashis, panchang)
lib/astroserv.ts AstroServ client (server-only, BFF) — asli panchang/rashifal
lib/astro-map.ts AstroServ response → UI shape mapping (tests/ mein test hai)
lib/store.ts    Zustand store (persisted: bookings, jaap, dark, reminder, city)
lib/city.ts     default city + cookie + fallback city list (picker ke liye)
components/CityPicker.tsx  city chunne wali bottom sheet (header/Profile se khulti hai)
app/api/cities/ city search proxy — AstroServ geo, key server par hi rehti hai
lib/seo.ts      metadata + JSON-LD helpers
public/audio/   5 generated Hindi vocal samples (19–25s, halka tanpura mixed)
public/icons/   PWA icons (diya motif, peele par)
public/sw.js    service worker
```

## Apna sheher (default city) set karo

Header mein sheher ke naam par tap karo (ya Profile → **मेरा शहर**) — bottom sheet
khulegi, wahan Hindi ya English mein sheher khojo (jaise `लखनऊ` ya `luck`) aur
chun lo. Wo tumhara **default city** ban jayega: phone mein save rahega, aur
panchang/suryoday/muhurat usi sheher ke hisaab se aayenge. Pehli baar Delhi
default hai. Sheher khoj AstroServ ke `/v1/geo/cities` se aati hai (key server
par hi rehti hai); backend band ho toh built-in bade shehron ki list se picker
chal jata hai.

## Dynamic tyohar theme (Blinkit-style, upar wala block)

Blinkit ki tarah tyohar par Home ka upar wala block badal jata hai, teen paraton mein —
Navratri par gehra laal-sunehra, Diwali par gehri neeli raat aur diye ki
chamak, Shivratri par neela-bhasm, Janmashtami par morpankh teal, Holi par
pastel rang. Aam din header peela aur page safed, bilkul jaisa tha waisa.
Greeting, city, category tabs apni jagah rehte hain.

1. **Themed block:** header ka rang sirf upar wale block tak rehta hai —
   header, category tabs, animation patti, install bar aur tyohar
   section. Block gol kinare par khatm hota hai, uske neeche ka page
   aam safed rehta hai.
2. **Animation patti:** category tabs ke neeche halki SVG patti —
   Diwali par diye ki ladi, Navratri par genda mala, Christmas par ped-taara.
3. **Tyohar section:** har tyohar ke 4 reusable cards (puja, aarti,
   panchang, rashifal ke maujooda route par), config se chalte hain.

- **Config:** `lib/home-events.ts` — 16 tyohar (Makar Sankranti se Naya
  Saal tak), 2026–2027 ki tareekh windows (Delhi panchang; sthan se ek din
  idhar-udhar ho sakta hai). Naya tyohar = ek entry (id, Hindi title,
  greeting line, tareekh ranges, theme rang, motif, section cards).
  Tasveer chaaho toh `public/events/` mein rakh ke entry mein `image`
  path de do.
- **Preview:** bina tareekh ka intezaar kiye har theme dekho —
  `http://localhost:3000/?theme=navratri`, `/?theme=diwali`,
  `/?theme=mahashivratri`, `/?theme=holi` aadi (id config mein hai).
  Galat id par aam peela header hi aayega.
- **Daily vrat theme (backend API se):** har din AstroServ ke
  `/v1/vrat-calendar` + `/v1/festivals` (scope `vrat`, 6 ghante cache)
  se aaj ka vrat/tyohar aata hai — Ekadashi par Vishnu, Pradosh par
  Shiv, Chaturthi par Ganesh, Purnima par Chandra theme apne aap
  lagta hai (`lib/daily-theme.ts` mapping). Kram: preview > API >
  static 16 tyohar > aam peela header. Backend band/key na ho toh
  static theme, woh bhi na ho toh aam din — Home kabhi tootta nahi.
- **Deity hero:** theme par baayein bada title + tareekh + greeting
  line, dahine bhagwan ji ki tasveer (`public/events/<deity>.webp`).
  Tasveer file na ho toh motif sajawat dikhti hai, tooti image nahi.
  Kaun si files chahiye aur spec: `public/events/README.md`.

## Sample hai vs asli hai — imaandari se

- **Sample (sirf fallback):** panchang/rashifal ka data (`lib/data.ts` mein fixed) tabhi dikhta hai jab AstroServ band ho ya key na ho; kundli chart (seed-based demo),
  puja booking (koi payment nahi, booking sirf phone mein save hoti hai), live viewer count.
- **Audio:** 5 tracks generated Hindi awaaz mein gaye gaye sample hain (19–25 second), asli gaayak
  ki recording nahi. Asli bhajan ke liye licensed recording lagegi — file badal kar `lib/data.ts`
  mein duration/lyrics timing update karna hoga.
- **Asli hai:** poora app flow, player + bol sync, booking flow, offline/PWA, SEO pages, design.

## Aage ke kadam

1. **AstroServ ko host karo** — panchang/rashifal jud gaya hai; ab backend ko kahin live (VPS/Railway/Render) karke Vercel par env set karo, phir vrat-calendar, kundli aur muhurat bhi jodo.
2. **Licensed audio** — asli aarti/bhajan recordings (poori lambai) + sahi lyric timings.
3. **Backend + payment** — login, asli pandit booking, Razorpay payment (Supabase + Razorpay sujhaya tha).
4. **React Native (Expo)** — design tokens, `lib/data.ts`, Zustand store aur component structure
   waisa ka waisa reuse hoga; sirf UI layer native mein likhni hai.
