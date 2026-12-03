> **ARCHIVED 3 Dec 2026. Do not use for new UI work.** This spec ("Cream Stone & Smoked Basalt") was never matched by the shipped code, which followed the Stitch "Sumi-Ink" tokens. The active direction is `docs/UI-REDESIGN-PLAN.md` §4 and §10, plus the direction contract in `.impeccable/surfaces/src-components-layout-appshell-tsx.md`. The root `DESIGN.md` is written in Phase 9 from the built system.

# Design System & UI/UX Specifications (Cream Stone & Smoked Basalt)

## 1. Aesthetic Foundations & Dual-Theme Palette
Designed for competitive TFT players prioritizing rapid glanceability, calm contrast, and dense information hierarchy — inspired by TFT Academy and Tactics.tools, adapted into our distinct **Cream Stone & Smoked Basalt** dual-theme system. Enforces `design-taste-frontend`, `impeccable`, and `frontend-design` craft standards.

### Anti-AI-Slop Law (Zero Tolerance)
- **NO neon cyan/purple glows, radial colored halos, or heavy gradients** behind cards, icons, or tier badges.
- **NO emoji clutter** in titles, buttons, tags, or stats (`🔥`, `💡`, `🏆`, `📈`, `📌`, `🌶️`). Use crisp SVG icons (stroke width `1.5px`–`1.75px`) or clean micro-text badges.
- **NO bloated `rounded-2xl` hero cards** or multi-line decorative banners; keep page headers single-row (`py-3`).
- **NO decorative uppercase AI badges** (`10 PIECES + EMBLEMS`, `DỮ LIỆU THÁCH ĐẤU TOÀN CẦU`, `MÙA 18 CODEX`, `TEAM BUILDER`, `RIOT API`).
- **NO pitch-black boxes (`#000`, `bg-black`, `bg-slate-900`, `bg-zinc-900`) in Light Mode.** Item benches, component cells, and empty hex containers MUST use recessed `var(--bg-slot)` (`bg-slot`).
- **NO clipped top titles or overflowing navbars.** Keep the sticky top header at `56px` with fixed-min-width navigation tabs.
- **NO fake placeholder item paths** (`assets/items/tft/` 404s). All CDragon assets must resolve cleanly.

### Semantic Surface & Token Architecture

#### Dark Mode — "Đá Bazan Khói" (Smoked Basalt) + Restrained Warm Gold
| Token | Value | Role |
|---|---|---|
| `--bg-page` | `#13161E` | Main page canvas |
| `--bg-surface` | `#181C26` | Primary cards, comp rows, side wings (matte `>= 0.92` in glass modes) |
| `--bg-elevated` | `#1F2430` | Hover surfaces, popovers, dropdowns, tooltip portals |
| `--bg-slot` | `#0F1219` | Recessed item benches, component cells, empty hexes |
| `--dropdown-bg` | `#12151E` | Strictly opaque popover menus (`<CustomSelect>`, Navbar menus) |
| `--border-subtle` | `rgba(255, 255, 255, 0.08)` | Default outer 1px hairline framing |
| `--border-strong` | `rgba(255, 255, 255, 0.15)` | Interactive / active / popover framing |
| `--divider-hairline` | `rgba(255, 255, 255, 0.06)` | Whisper-thin internal row/column dividers |
| `--text-primary` | `#ECEEF2` | Headings, comp titles, primary metrics |
| `--text-secondary` | `#A0A6B2` | Body copy, trait names, labels |
| `--text-muted` | `#6E7582` | Secondary hints, timestamps, inactive icons |
| `--accent-primary` | `#F5C518` | Warm Gold nav indicators, active checkmarks, subtle hover borders |
| `--accent-subtle` | `rgba(245, 197, 24, 0.09)` | Subtle hover/selection tint |
| `--accent-gold` | `#F5C518` | Primary CTA & active view-mode toggle fill (`.btn-gold-solid`) |

#### Light Mode — "Xám Đá Kem" (Cream Stone) + Readable Amber Gold
| Token | Value | Role |
|---|---|---|
| `--bg-page` | `#F0EEE9` | Warm stone main page canvas |
| `--bg-surface` | `#FAF9F6` | Soft cream primary cards, comp rows, side wings (`>= 0.92` opacity) |
| `--bg-elevated` | `#F5F3EE` | Elevated hover states, popovers, tooltip portals |
| `--bg-slot` | `#E5E2DC` | Warm recessed slot for item benches, cells, hexes |
| `--dropdown-bg` | `#FAF9F6` | Strictly opaque popover menus (`<CustomSelect>`, Navbar menus) |
| `--border-subtle` | `rgba(24, 24, 27, 0.09)` | Crisp outer 1px hairline framing |
| `--border-strong` | `rgba(24, 24, 27, 0.16)` | Interactive / hover / active borders |
| `--divider-hairline` | `rgba(24, 24, 27, 0.07)` | Whisper-thin internal row/column dividers |
| `--text-primary` | `#18181B` | High-contrast ink primary text |
| `--text-secondary` | `#52525B` | Secondary copy & labels |
| `--text-muted` | `#71717A` | Muted helper text & metadata |
| `--accent-primary` | `#B45309` | Readable Amber Gold nav indicators, active checkmarks |
| `--accent-subtle` | `rgba(180, 83, 9, 0.09)` | Subtle hover/selection tint |
| `--accent-gold` | `#F5C518` | Primary CTA & active view-mode toggle fill (`.btn-gold-solid`) |

> **Transition Aliases:** `--bg-canvas` aliases `var(--bg-page)`, `--bg-subtle` aliases `var(--bg-slot)`, `--bg-hover` aliases `var(--bg-elevated)`, and `--border-default` / `--border-interactive` alias `var(--border-strong)`.

### Anti-Carditis Law (1-Layer Container Rule)
- **Single-Layer Surfaces:** Every section card uses **one** calm matte surface (`--bg-surface` via `.surface-card` or `.surface-card-flat`) framed by a single `1px` outer hairline border (`--border-subtle`).
- **Zero Nested Box Clutter:** Never wrap inner list rows, stat cells, radar axes, or roll-timing steps in secondary bordered cards inside an already bordered section card.
- **Hairline Separation:** Inner items and columns are separated by whitespace and whisper-thin `1px` dividers (`--divider-hairline`: `rgba(255, 255, 255, 0.06)` dark / `rgba(24, 24, 27, 0.07)` light via `.hairline-divider`, `.hairline-divider-x`, `.hairline-divide-y`, `.hairline-divide-x`) with subtle `.surface-row-hover` feedback.

### Warm Gold Restraint, Matte Surfaces & Starfield Hierarchy
- **Warm Gold Restraint:** Keep TFT.VN's warm gold accent (never generic blue). Reserve solid warm-gold fills (`.btn-gold-solid`) strictly for primary CTAs and active view toggles.
- **Navigation & Hover Polish:** Active navigation tabs render warm-gold text with a `2px` glowing bottom indicator bar (`.nav-tab-indicator`) and subtle `8%–10%` warm-gold hover tint (`--accent-subtle`) instead of heavy solid yellow pills. Card hover (`.surface-interactive`) uses subtle surface lift (`--bg-elevated`) and a crisp `1px` warm-gold hairline border transition (`--accent-border`) — never glaring oversized neon yellow `box-shadow` halos.
- **Matte Surface & Starfield Hierarchy:** Data containers maintain `>= 0.92` matte opacity across all `[data-theme][data-surface-clarity]` settings (`solid`: `1.0`, `frosted`: `0.94`, `translucent`: `0.92`). The signature `StarfieldBackground` renders subtle depth parallax and concentrates constellation glow along the outer viewport edges and upper-sky aura while attenuating behind central data tables.
- **Unified `<CustomSelect>`:** All dropdown filters use `src/components/ui/CustomSelect.tsx` (zero native OS `<select>` popups) with locked `fixedWidthClass` to prevent `VI <-> EN` layout shift, opaque `--dropdown-bg`, warm-gold active checkmark, and full keyboard/ARIA support.

### Typography & Bilingual Layout-Shift Lock
- **Data & Stats:** Always render numerical metrics (`Avg Place`, `Top 4%`, `Win%`, `Games`, roll odds, pool counts) with `font-variant-numeric: tabular-nums` for columnar alignment.
- **Locked Bounds:** Use `min-w`, fixed grid tracks, and `truncate` on bilingual labels, nav tabs, and telemetry columns so switching `VI <-> EN` or changing Font Scale (`sm` / `md` / `lg`) causes zero horizontal jump or clipped text.
- **Headings & Hierarchy:** Tight letter-spacing (`tracking-tight` / `-0.02em`), high-contrast `--text-primary`, compact corners (`rounded-md` / `rounded-lg`).

---

## 2. Champion Cost Border Colors (Strict Mandate)
Every champion avatar across all UI components (icons, comp cards, hex boards, pinned wing) must feature an exact 2px colored border indicating unit cost:

| Cost Tier | Hex Code | Visual Tone | Vietnamese Term |
|---|---|---|---|
| **1-Cost** | `#64748b` | Slate Silver | 1 Vàng (Xám Bạc) |
| **2-Cost** | `#22c55e` | Emerald Green | 2 Vàng (Lục Bảo) |
| **3-Cost** | `#3b82f6` | Sapphire Blue | 3 Vàng (Lam Dương) |
| **4-Cost** | `#a855f7` | Amethyst Purple | 4 Vàng (Tím Huyền Ảo) |
| **5-Cost+** | `#eab308` | Mythic Gold | 5 Vàng+ (Hoàng Kim) |

---

## 3. Desaturated Pastel Tier & Status Tokens (S–D)
All tier squares and augment tier indicators use 25% desaturated pastel tokens (solid text color + `14%` background tint, zero gradients, zero emoji):

| Tier | Text / Border Token | Background Tint (14%) |
|---|---|---|
| **Tier S** | `--tier-s: #D95C5C` | `--tier-s-bg: rgba(217, 92, 92, 0.14)` |
| **Tier A** | `--tier-a: #D98A46` | `--tier-a-bg: rgba(217, 138, 70, 0.14)` |
| **Tier B** | `--tier-b: #C9AC47` | `--tier-b-bg: rgba(201, 172, 71, 0.14)` |
| **Tier C** | `--tier-c: #4FA886` | `--tier-c-bg: rgba(79, 168, 134, 0.14)` |
| **Tier D** | `--tier-d: #78808C` | `--tier-d-bg: rgba(120, 128, 140, 0.14)` |

- **Bài Dị (Spicy Off-Meta):** `--accent-primary` text with `--accent-subtle` background and subtle border.
- **HOT META / Pinned:** Compact text micro-badge using `--tier-a` / `--tier-a-bg`.
- **Carry / Tank Micro-Pills:** Placed cleanly outside `overflow-hidden` container boundaries:
  - `CARRY`: `text-[8px] font-black tracking-wider` with `--tier-a` / `--tier-a-bg`
  - `TANK`: `text-[8px] font-black tracking-wider` with `--accent-primary` / `--accent-subtle`

---

## 4. Global Chrome, Adaptive 3-Column Shell & Wings

### Sticky Global Header (`56px`) & Docked Utility Cluster
- **Top Bar (`56px`):** Pengu `<BrandLogo size="md" />` (`32×32px` `/brand/logo-mark.png` + `TFT.VN` warm-gold lockup) + `1px` vertical hairline divider + compact dynamic Set/Patch pill on the left; spacious fixed-min-width navigation tabs in the center with crisp warm-gold text, a `2px` glowing bottom indicator bar (`.nav-tab-indicator`), and subtle `8%–10%` warm-gold hover tint (`--accent-subtle`).
- **Footer Anchor (`Footer.tsx`):** Compact `<BrandLogo size="sm" />` (`22×22px` Pengu mark + `TFT.VN`) seated cleanly beside the Riot Games legal disclaimer.
- **Docked Right Utility Cluster:** Next to the `Ctrl+K` / `⌘K` Command Palette trigger: compact icon+label triggers for `Ghim (N)` (Left Wing drawer), `Đồ & Roll` (Right Wing drawer), and a compact Settings gear popover (`z-50`) — eliminating overlapping bottom-corner floating pills.
- **Ultra-Wide Adaptive 3-Column `AppShell`:** Inline 3-column wings auto-visible on ultra-wide viewports (`>= 1680px`), collapsing into clean header-docked drawers below `1680px` and on `/builder*` / `/admin*` routes.

---

## 5. Meta Comp Accordion Pattern (`CompCard`)

### A. High-Density Collapsed Row (`~72px–84px` Height)
1. **Left (Identification):** Bespoke image `<TierCrest size="md" />` (`40×40px` — `S`–`D` or `'SPECIAL'` for spicy/featured comps), Comp Name, Playstyle pill (`Fast 8`, `Slow Roll 7`), Region tags (`VN2`, `KR`, `NA1`, `EUW1`), and Match Sample Count (`lg:grid-cols-[228px_minmax(0,1fr)_296px]`).
2. **Center (Core Lineup):** Active trait pills above tightly grouped row of 7–8 champion avatars (`44px`–`48px`) with mandatory cost borders, star ratings, and up to 3 `16x16px`–`18x18px` BiS item icons underneath carries and tanks.
3. **Right (Telemetry & Actions):** Aligned `tabular-nums` stats (`Hạng TB`, `Top 4`, `Top 1`, `Số Trận`), Pin-to-Wing toggle, 1-click Team Planner Code copy button, and expand chevron.

### B. Deep Tactical Expanded Panel (1-Layer Rule)
1. **True CSS Hexagon 28-Hex Board (`HexBoard`):** 4 rows $\times$ 7 columns with authentic staggered offsets, `clip-path: polygon(...)`, and `var(--bg-slot)` empty cell fill.
2. **Tactical Notes & Priority Panel:** Clean column layout separated by `1px` hairline dividers (`--divider-hairline`) and `--bg-slot` shading (zero nested bordered boxes around roll-timing steps or sub-notes).

---

## 6. Brand Identity, Bespoke Tier Medallions & Celestial Filigree Tier Frames

### A. Pengu Brand Logo, Favicon & OpenGraph (`BrandLogo.tsx`, `src/app/layout.tsx`)
- **Component (`src/components/ui/BrandLogo.tsx`):** Renders `/brand/logo-mark.png` inside a square `px × px` container (`md: 32×32px` in `Navbar.tsx`, `sm: 22×22px` in `Footer.tsx`) with `object-contain select-none` and a subtle warm-gold hover glow, paired with the `TFT.VN` wordmark (`TFT` in `--text-primary` + `.VN` in `#B47D12` light / `#F5C451` dark). Wraps in a non-interactive `<span>` so parent `<Link>` elements avoid nested `<a>` tags, with an inline SVG Pengu + golden crown fallback strictly on `onError`.
- **Metadata & Icons (`src/app/layout.tsx`):** Configures `metadataBase`, `metadata.icons` (`icon`: `/brand/logo-mark.png` & `/icon.png`, `shortcut`: `/brand/logo-mark.png`, `apple`: `/apple-icon.png` backed by `src/app/icon.png` and `src/app/apple-icon.png`), and `openGraph` (`title`, `description`, `images: ['/brand/logo-mark.png']`) with zero `/favicon.ico` 404s.

### B. Bespoke Image Tier Medallions (`TierCrest.tsx`)
- **Raster Assets & Sizing (`src/components/ui/TierCrest.tsx`):** Supports `'S' | 'A' | 'B' | 'C' | 'D' | 'SPECIAL'` (normalizing legacy `'Spicy'`, `'PEAK'`, `'NEW'`, `'DI'`, and `'DỊ'` inputs to `'SPECIAL'`) backed by square transparent PNG medallions `/brand/tier-{s,a,b,c,d,special}.png` (`object-contain select-none`, zero aspect-ratio distortion) at preset sizes `xs: 22px`, `sm: 28px`, `md: 40px`, `lg: 54px`.
- **`'PEAK'` Fallback & `"DỊ"` Deprecation:** Inline metallic SVG crests render strictly on `onError` (`failedSrc === imgSrc`); the `'SPECIAL'` tier uses `'PEAK'` (`PEAK Crest`), permanently replacing legacy `"DỊ"` medallion graphics.
- **Dual-Theme Contrast Tuning:** Uses hydration-safe CSS/`dark:` classes (`drop-shadow-[0_1px_2px_rgba(24,24,27,0.28)] contrast-[1.04] saturate-[1.04]` in Cream Stone Light Mode `#FAF9F6`; `dark:drop-shadow-[0_2px_6px_rgba(0,0,0,0.55)]` in Smoked Basalt Dark Mode `#181C26`).

### C. Celestial Filigree Tier-Row Frames & Component Unification
- **Tier Swimlanes (`src/components/tier-list/TierRowBoard.tsx`):** Seats each `S / A / B / C / D` row inside a calm matte `bg-[var(--bg-surface)]` `rounded-xl` container framed by a `1px` tier-tinted metallic hairline border (never stretched raster borders), a subtle top specular bevel, a `74px`/`88px` left rail (`3px` tier accent bar + `<TierCrest size="lg" />`), a tapering metallic header strip (`<TIER> TIER · <count>` with `tabular-nums`), and an `18×18px` `CelestialCornerFiligree` SVG ornament tucked into the top-right corner.
  - **Border Tokens (Light / Dark):** `S` crimson-gold (`rgba(180,118,28,0.42)` / `rgba(229,169,76,0.38)`), `A` muted copper (`0.34` / `0.30`), `B` champagne gold (`0.30` / `0.26`), `C` muted jade (`0.28` / `0.24`), `D` smoked steel (`0.24` / `0.18`).
- **Consumer Unification:**
  - `src/components/comps/CompCard.tsx`: `<TierCrest tier={isSpecialCrest ? 'SPECIAL' : tier} size="md" />` (`40×40px`) aligned with the comp title.
  - `src/components/tier-list/TierTelemetryTable.tsx`: `<TierCrest size="sm" />` (`28×28px`) across all 5 tabs (`comps`, `units`, `items`, `traits`, `augments`), with `'Spicy'` / `'Bài Dị'` text badge replacing literal `'DỊ'`.
  - `src/components/comps/MetaChangelogStrip.tsx`: `<TierCrest size="xs" />` (`22×22px`) normalizing `'Spicy'` shifts to `'SPECIAL'` / `'PEAK'`.
- **Optional Asset Notes:** `public/brand/tier-peak.*`, `public/brand/tier-new.*`, and `src/app/favicon.*` are not present on disk; `'PEAK'`/`'NEW'` resolve cleanly to `/brand/tier-special.png` with the `'PEAK'` SVG fallback, and browser favicons resolve via `src/app/icon.png`, `src/app/apple-icon.png`, and `metadata.icons`.
