# PlayVault (`بلاي فولت`) Brand Guide

PlayVault is an Arabic-first digital gaming storefront for instant game currency top-ups (Fortnite V-Bucks, PUBG Mobile UC, and Mobile Legends Diamonds), digital console game keys (PS5 and Xbox), timed account rentals, and console subscriptions.

## 1. Visual Direction: Gamer-Street

Instead of generic neon-cyberpunk gradients or sterile corporate SaaS cards, PlayVault uses a tactile **gamer-street** aesthetic:

- **Warm ink wall (`#0c0914`)** overlaid with subtle hand-made paper grain (`body::after`).
- **One signature color — Royal Purple (`#6d2fe0`)**, unless the admin picks another ready-made set (`src/features/appearance/palettes.ts`) — paired with warm bone poster paper (`#f4eee1`) and high-contrast yellow price stickers (`#ffd23f`).
- **Physical street-poster craft**: wheatpaste game posters (`.paper`) stuck at slight angles (`.poster-grid`) with torn masking tape (`.tape`, `.tape-lilac`), tilted hand-stamps (`.stamp`), pointed yellow price tags (`.price-tag`), purple marker highlights (`.marker`), halftone dot textures (`.halftone`), dashed receipt stitches (`.stitch-b`, `.stitch-t`), and torn paper edges (`.torn-top`, `.torn-bottom`).
- **Hard offset shadows** (`4px 4px 0 0` and `6px 6px 0 0`) that press flat on active click rather than soft diffused glows.

## 2. Color Tokens (`src/app/globals.css`)

| Token | Hex | Role |
| --- | --- | --- |
| `--ink` | `#0c0914` | Primary page wall background |
| `--ink-2` | `#150f24` | Cards, form fields, and raised panels (`.panel`) |
| `--ink-3` | `#201736` | Nested surfaces and poster placeholders |
| `--brand` | `#6d2fe0` | Signature Royal Purple (brand buttons, poster shadows, marker highlights) |
| `--brand-deep` | `#3d1b94` | Deep purple offset shadow on `.panel-raised` |
| `--lilac` | `#b69cff` | Secondary purple highlight for hover states, links, and Latin tags |
| `--bone` | `#f4eee1` | Primary foreground text, wheatpaste poster paper, and `.btn-primary` fill |
| `--tag` | `#ffd23f` | Pointed price stickers (`.price-tag`), masking tape, and rental stamps |
| `--ok` | `#6ee7a8` | In-stock indicators, confirmed payment stamps, and security checks |
| `--hot` | `#ff5a6e` | Low/out-of-stock alerts, validation errors, and cancelled order stamps |

## 3. Typography (`src/app/layout.tsx`)

| Variable / Utility | Font Family | Usage |
| --- | --- | --- |
| `--font-sans` (`font-sans`) | **Readex Pro** (`arabic`, `latin`) | Body copy, descriptions, form controls, prices, and tables |
| `--font-display` (`font-display`) | **Lalezar** (`arabic`, `latin`) | Headlines, sticker buttons, stamps, price tags, and poster callouts |
| `--font-spray` (`font-spray`) | **Rubik Spray Paint** (`latin`) | Short `dir="ltr"` Latin game titles, `PLAYVAULT` sub-label, and `404` stamp |

### RTL & Bidirectional Rules

- Every customer-facing screen is **Modern Standard Arabic (`lang="ar"`, `dir="rtl"`)**.
- Always format digits as `0-9` (`ar-u-nu-latn` in `Intl.NumberFormat` and `Intl.DateTimeFormat`).
- Wrap mixed Arabic/English titles in `BidiText` (`<bdi>`) and put explicit `dir="ltr"` on emails, phone numbers, order numbers (`PV-YYYYMMDD-XXXXXX`), and player IDs.
- Use logical Tailwind utilities (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`, `text-end`) exclusively.

## 4. Logo & Brand Assets

The PlayVault mark is a **chipped Royal Purple ticket** outlined in bone (`#f4eee1`) with a bold bone **`V`** (for Vault) and a hard-offset yellow (`#ffd23f`) shadow.

| Asset | Purpose |
| --- | --- |
| `src/features/brand/logo.tsx` | `BrandMark` (our mark), `StoreMark` (the uploaded logo, or our mark) and `BrandLogo` with the name |
| `src/app/store-icon/[file]` | Our mark in the colours of a set: `royal.svg` for browser tabs, `royal.png` (`180×180`) for phones |
| `public/brand/share.png` | `1200×630` picture for shared links, used only under the name written on it |
| `public/brand/logo-mark.svg` | Standalone vector ticket mark |
| `public/brand/wordmark.svg` | Full Arabic + Latin horizontal vector lockup |

## 5. UI Primitives & Mobile-First Ergonomics

- **Sticker Buttons**: `.btn-primary` (bone fill + purple offset shadow), `.btn-brand` (purple fill + bone offset shadow), and `.btn-ghost` (bone outline).
- **Wheatpaste Cards**: `.paper` + `.tape` / `.tape-lilac` inside `.poster-grid` (2 columns on mobile phones, 3 on tablet, 4 on desktop).
- **Touch Targets & Inputs**: Mobile interactive controls use at least `44px` height (`min-h-11` / `min-h-12`), text inputs use `text-base sm:text-sm` (`16px` on mobile to prevent iOS zoom), and `MobileBottomNav` is rendered outside `<header>` so `backdrop-filter` never traps `position: fixed`.
- **Dashboard:** `/admin` is a work tool, so it uses the same colours with flat, compact parts (`.adm-*` in `src/app/globals.css`): no tape, tilt, offset shadows or display font.
- **Loading Skeletons**: Palette-aware `.skeleton` shimmer blocks (`src/lib/skeleton.tsx`, `src/app/globals.css`) match each route's layout (`.panel` on the storefront, flat `.adm-card` in `/admin`) and respect `prefers-reduced-motion`.
- **Discover section** (`src/features/catalog/discover/`): the brick wall as a real place. On large screens a torch searches a dark wall of posters; on phones a holographic card spins in front of the same wall. Both take their colors from the tokens above, and light ends in halftone dots, never in a plain neon glow.

## 6. Catalog Scope

PlayVault focuses on **console and mobile digital gaming**. The admin manages the categories; these are the first four:
- **Currency Top-Ups (`topup`)**: Fortnite V-Bucks, PUBG Mobile UC, and Mobile Legends: Bang Bang Diamonds.
- **Digital Console Games (`game`)**: PS5 and Xbox full digital titles.
- **Timed Account Rentals (`rental`)**: Curated console and cross-platform accounts with fixed rental durations.
- **Subscriptions (`subscription`)**: Xbox Game Pass Ultimate and PlayStation Plus Extra.
- **Exclusions**: Do not add Steam, PC-platform products/labels, or Call of Duty titles.
