# दिव्य भाव (Divya Bhav) — Design System & Android Native Mobile Sense

> **Living Design Reference** extracted directly from the active codebase (`app/globals.css`, `lib/brand.ts`, `components/Home.tsx`, `components/Chrome.tsx`, `components/Icons.tsx`, `lib/use-sheet-drag.ts`, `lib/haptics.ts`).
>
> Future AI agents and engineers **must follow this document** for any UI/UX changes so the **Android native mobile feel**, **60fps.design tactile polish**, and **Bhagwa–Kumkum–Gold brand identity** stay consistent and regression-free.

---

## 1. Core Design Philosophy

1. **Bhagwa + Kumkum + Gold Spiritual Identity (Option A):** Warm, devotional, high-contrast Indian aesthetic rooted in Marigold-Bhagwa, Deep Kumkum, and Warm Sandstone surfaces (`#faf7f0`, `#f3efe6`).
2. **Android Native Mobile App Sense (Swiggy / Blinkit Density):** Compact vertical rhythm (`12px` screen gutters, tight section gaps, crisp `12px–16px` card padding, scannable status pills, horizontal snap rails) instead of airy desktop web spacing.
3. **60fps.design Tactile Polish:** GPU-only animations (`transform`, `opacity`), spring curves (`cubic-bezier(0.22, 1, 0.36, 1)`), pillowy top inner highlights (`inset 0 1px 0`), hairline borders (`1px solid rgba(28, 25, 23, 0.06–0.07)`), and concentric radii.
4. **Strict Additive & Non-Breaking Discipline:** Never alter existing DOM hierarchy, SEO routes, or test-enforced CSS/navigation invariants.

---

## 2. Color System & Design Tokens

Defined in `app/globals.css` (`:root` and `[data-theme="dark"]`). Always edit `--brand-*` tokens for global palette updates; backwards-compatible aliases (`--yellow`, `--purple`, etc.) map automatically.

### 2.1 Brand Tokens
| Token | Light Value | Dark Value | Usage |
| :--- | :--- | :--- | :--- |
| `--brand-primary` (`--yellow`) | `#f59e0b` | `#f59e0b` | Header default fill, celebration accents, PWA `theme-color` |
| `--brand-primary-deep` (`--yellow-deep`) | `#ea580c` | `#ea580c` | Gradient end, warm highlights |
| `--brand-accent` (`--purple`) | `#9a3412` | `#9a3412` | Primary CTAs, links, active tab label (WCAG AA 6.7:1 white text) |
| `--brand-accent-hover` | `#7c2d12` | `#7c2d12` | Pressed/hover Kumkum, avatar fill |
| `--brand-accent-bright` (`--purple-bright`) | `#c2410c` | `#c2410c` | Focus rings (`3px solid`), meters, borders |
| `--brand-accent-soft` (`--purple-soft`) | `#fff1e6` | `#331c10` | Active tab indicator pill, soft badges |
| `--brand-accent-ink` | `#9a3412` | `#fdba74` | Accent text on surface |

### 2.2 Surface, Ink & Semantic Tokens
| Token | Light Value | Dark Value | Usage |
| :--- | :--- | :--- | :--- |
| `body` background | `#f3efe6` | `#0b0908` | Outer desktop backdrop outside `.shell` |
| `--bg` | `#ffffff` | `#110f0e` | App shell page canvas |
| `--surface` | `#ffffff` | `#1b1815` | Cards, sheets, `.tabbar` solid background |
| `--surface-2` | `#faf7f0` | `#25211d` | Secondary tiles, icon wells, skeleton base |
| `--ink` | `#1c1917` | `#f5f0e8` | Primary text (never pure `#000` on light) |
| `--muted` | `#6b6560` | `#b3a99c` | Secondary captions, inactive tab labels |
| `--line` | `#ece7dd` | `#37302a` | Dividers and default card hairlines |
| `--green` / `--green-soft` | `#0a7d3c` / `#e7f6ec` | `#0a7d3c` / `#123524` | Good/auspicious status pills, discount tags |
| `--red` | `#c62828` | `#c62828` | Live dot, notification dot, danger states |
| `--sindoor` | `#e85d04` | `#e85d04` | Devotional highlight accent |

### 2.3 Runtime Browser Theme Sync (`lib/brand.ts`)
- Single source of truth: `BRAND_THEME_COLOR_LIGHT = "#f59e0b"` and `BRAND_THEME_COLOR_DARK = "#110f0e"`.
- Consumed by `app/layout.tsx` (`generateViewport`), `app/manifest.ts`, `components/Chrome.tsx` (`ThemeSync`), and `components/Home.tsx`.
- **Important React 19 Rule:** Never `.remove()` `<meta name="theme-color">` from `document.head` at runtime (breaks Next.js App Router head reconciliation with `removeChild` error). Always update via `.setAttribute("content", ...)`.

### 2.4 Festival Theme Block (`.home-themed-block[data-event-theme]`)
- Event/festival theming applies **only** to the top Home block (Header + Deity Hero + Category Tabs + Install Bar + Festival Section) with `border-radius: 0 0 28px 28px`.
- Content below the themed block always returns to clean `--bg` (`#ffffff` / `#110f0e`).
- `.header` inside `[data-event-theme]` stays `background: transparent` so there is no visible gradient seam.

---

## 3. Typography & App Shell

- **Font:** `Noto Sans Devanagari` (`subsets: ["devanagari", "latin"]`, weights `400, 500, 600, 700`) via `next/font/google` (`--font-noto-sans-devanagari`).
- **Base Scale:** `15px` body, `line-height: 1.45`.
- **Numeric Precision:** Use `font-variant-numeric: tabular-nums` on timers, counters, viewer counts (`.live-thumb-count`), and Jaap progress.
- **Heading Scale (Compact Mobile):**
  - Header Greeting `h1`: `20px`, `font-weight: 700`, `line-height: 1.25`
  - Page Head `h1`: `22px`, `font-weight: 700`
  - Section Head `h2`: `16px`, `font-weight: 700`, `letter-spacing: -0.01em`
  - Action Links (`.section-head a`, `.link-btn`): `13px`, `font-weight: 600`, `min-height: 44px` touch target
- **Phone-Width Shell (`.shell`):**
  - `max-width: 480px; margin: 0 auto; min-height: 100dvh;`
  - Bottom padding reserves space for floating tab bar + safe area: `padding-bottom: calc(var(--tabbar-h) + env(safe-area-inset-bottom) + 16px)` (`--tabbar-h: 68px`).

---

## 4. Android Native App Sense & Density Standards

### 4.1 Spacing & Grid Rhythm
- **Horizontal Gutter:** `12px` across all Home sections, cards, grids, and sub-pages (`padding: 12px 12px 2px` for `.section`, `margin: ... 12px` for standalone cards).
- **Card Gaps:** `8px`–`10px` between cards/chips/grid items (`.panchang-2x2 { gap: 8px }`, `.bhajan-cards { gap: 8px }`, `.puja-grid { gap: 10px }`).
- **Header Dead-Space Removal:** Compact top padding `calc(14px + env(safe-area-inset-top)) 12px 10px`, `40px × 40px` header icon buttons, tight greeting/location rhythm, and `44px × 44px` category tab icons.
- **Touch Targets:** Interactive rows, buttons, and tabs preserve `>= 44px` accessible height (`min-height: 44px`–`48px`).

### 4.2 Floating Pill Bottom Navigation (`components/Chrome.tsx` → `TabBar`)
- **Geometry:** Fixed floating capsule at `bottom: calc(12px + env(safe-area-inset-bottom))`, `width: min(440px, calc(100% - 28px))`, `border-radius: 999px`, `padding: 5px`.
- **Surface:** Solid `background: var(--surface)` (never translucent/backdrop-filter — enforced by tests), `1px solid rgba(28, 25, 23, 0.06)`, layered ambient shadow + top inner highlight.
- **Sliding Active Pill:** `.tabbar-indicator` inside `.tabbar-track` slides via GPU `translate3d(${activeIndex * 100}%, 0, 0)` with `0.38s cubic-bezier(0.22, 1, 0.36, 1)`.
- **Hide-on-Scroll:** Hides smoothly on downward scroll (`> 16px` accumulated), returns on upward scroll (`< -12px`), scroll idle (`200ms`), or near top/bottom; sets `inert` when hidden; syncs `document.documentElement.dataset.tabbar` for mini-player clearance.
- **Icons:** Vector SVG icons from `components/Icons.tsx` (`HomeTabIcon`, `PanchangTabIcon`, `PujaTabIcon`, `KundliTabIcon`, `ProfileTabIcon`), `size = 21`, with `tab-ico-pop` micro-bounce on active switch.

### 4.3 Native Gestures, Haptics & Skeletons
- **Bottom Sheets (`.sheet` + `.scrim`):** `border-radius: 26px 26px 0 0` with `useSheetDrag` (`lib/use-sheet-drag.ts`) supporting swipe-to-dismiss (`DISMISS_DISTANCE_PX = 96`, `DISMISS_VELOCITY = 0.45`) using GPU `translate3d` + `opacity` without hijacking inputs, sliders, or scrolled inner lists.
- **Haptic Feedback:** `hapticTap(ms = 8)` (`lib/haptics.ts`) — safe `navigator.vibrate` wrapper on key mobile taps (no-op on unsupported browsers/SSR).
- **Audio Player Scrubber:** Custom accessible range slider in `components/Player.tsx`.
- **Instant Route Feedback:** `app/loading.tsx` and route skeletons (`.skel`, `.skel-shimmer`) ensure immediate visual response on tab switches with `prefers-reduced-motion` support.

---

## 5. 60fps.design Tactile Craft & Motion Physics

- **GPU-Only Animations:** Animate strictly `transform` (`translate3d`, `scale`) and `opacity`. Never animate `width`, `height`, `top`, `left`, or `margin`.
- **Spring Curve:** `cubic-bezier(0.22, 1, 0.36, 1)` for indicator slides, tab bar show/hide, and icon pops.
- **Tactile Press Feedback:** `button:active, .pressable:active { transform: scale(0.97); }` with `transition: transform 0.12s ease`.
- **Pillowy Depth on Primary CTAs:**
  - `.btn-gold`: `linear-gradient(180deg, #fce296 0%, #f5b335 100%)` + `inset 0 1px 0 rgba(255, 255, 255, 0.7)`
  - `.btn-live-cta`: `linear-gradient(90deg, #b91c1c 0%, #ea580c 100%)` + `inset 0 1px 0 rgba(255, 255, 255, 0.25)`
  - `.jaap-btn`: `linear-gradient(180deg, #fce296 0%, #f59e0b 100%)` + `inset 0 1px 0 rgba(255, 255, 255, 0.7)`
  - `.add-btn` / `.play-btn-solid`: `linear-gradient(180deg, #ea580c 0%, #c2410c 100%)` + `inset 0 1px 0 rgba(255, 255, 255, 0.25)`
- **Hairline Borders & Concentric Radii:**
  - Outer cards/containers: `16px–20px` radius with `1px solid rgba(28, 25, 23, 0.06–0.07)` (dark: `rgba(255, 255, 255, 0.1)`).
  - Inner thumbs/icons/buttons: `11px–14px` or `999px` circular pills (`innerRadius = outerRadius - padding`).
- **Reduced Motion:** Respect `@media (prefers-reduced-motion: reduce)` on sheets, skeletons, scroll behavior, and hide-on-scroll nav.

---

## 6. Home Screen Section Blueprint (`components/Home.tsx`)

1. **Header & Category Strip:** Greeting + Panchang subline + City picker (`loc-chevron`) + Bell/Avatar buttons; optional Deity Hero; 6-item category tab row (`सभी`, `पूजा`, `कुंडली`, `पंचांग`, `जाप`, `आरती`).
2. **Live Darshan Banner (`.banner`):** Deep crimson-bhagwa gradient (`#691712` → `#8c2314` → `#b84212`), subtle decorative temple SVG (`.banner-art`), live + special badges, dual CTA row (`.btn-white` bell + `.btn-gold` booking).
3. **2×2 Panchang Grid (`.panchang-strip.panchang-2x2`):** 4 compact cells (`तिथि`, `नक्षत्र`, `सूर्योदय`, `राहु काल`), each with circular icon well (`.panchang-ico`) and status pill (`.panchang-pill.is-good | is-gold | is-warn`).
4. **Swipeable Vrat-Tyohar Rail (`.home-vrat-swipe`):** Horizontal snap-scroll (`scroll-snap-type: x mandatory`, card width `min(88%, 352px)`) of `.vrat-entry.home-vrat-card` warm peach-gold strips with title + countdown badge (`.home-vrat-badge`, `.is-soon` for `<= 1` day) and single-line clamped detail. **No trailing CTA button** on swipeable cards (clean tap-anywhere card; single-card fallback keeps `.vrat-entry-go`).
5. **Live Aarti & Bhajan Cards:**
   - `.live-card` with `62×62` `.live-thumb` (`.live-thumb-pill` `● LIVE`, `.live-thumb-count` tabular viewers), green live status, full-width `.btn-live-cta`, and next aarti line.
   - `.bhajan-cards` stacked individual `16px` rounded rows (`8px` gap) with `.bhajan-wave` equalizer bars and solid `.play-btn-solid`.
6. **Rashifal Strip (`.rashi-scroll`):** Horizontal rail of `66px` `.rashi-chip` cards with `34px` circular `.rashi-ico`.
7. **Jaap Counter (`.jaap-card`):** Warm cream-gold gradient card, `118px` progress ring (`.jaap-ring`), `30px` count, full-width gold `.jaap-btn`.
8. **Popular Pujas (`.puja-grid`):** 2-column grid of `.puja-card` (`16px` radius), single-line `.off-tag` pill (`top: 7px; left: 7px`), rating, price + solid Bhagwa `.add-btn` (`border-radius: 12px`).

---

## 7. Test-Enforced Guardrails (Do Not Break)

These rules are actively verified by `npm test` (`tests/speed.test.mjs`, `tests/theme-wallpaper.test.mjs`, `tests/daily-theme.test.mjs`, `tests/responsive.test.mjs`):
1. `TabBar` `<Link>` elements **must** keep `prefetch={false}`.
2. Never add `setPending` or `.tab:active { transform: scale(...) }` to `TabBar`.
3. `.tabbar` **must** use solid `background: var(--surface)` with **no** `backdrop-filter`.
4. Never use `.event-hero + .cat-row` selector in CSS.
5. Keep `.panchang-strip { grid-template-columns: repeat(4, minmax(0, 1fr)); }` intact for base layout (`.panchang-strip.panchang-2x2` overrides additively via higher specificity).
6. Before finishing any UI/code change, always verify with `npx tsc --noEmit && npm test`.
