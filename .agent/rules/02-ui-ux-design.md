# Rule 02: UI/UX Design System & Aesthetics (Phase 2 — Cream Stone & Smoked Basalt)

## 1. Visual Language & Semantic Color Palette
Designed for competitive TFT players prioritizing rapid glanceability, high contrast, and calm tactile surfaces — strictly adhering to the **Anti-AI-Slop Law**.

### Dark Mode — "Đá Bazan Khói" (Smoked Basalt) + Restrained Warm Gold
- **Page Background (`--bg-page`):** `#13161E`
- **Card / Surface (`--bg-surface`):** `#181C26` (matte `>= 0.92` opacity in glass clarity modes: `1.0` solid, `0.94` frosted, `0.92` translucent)
- **Header Surface (`--header-bg`):** `rgba(19, 22, 30, 0.92)` (allows ambient outer starfield to breathe cleanly)
- **Opaque Dropdown Surface (`--dropdown-bg`):** `#12151E` (ZERO bleed-through behind menus)
- **Elevated / Popover (`--bg-elevated`):** `#1F2430`
- **Recessed Slot (`--bg-slot`):** `#0F1219` (item benches, component cells, hex containers)
- **Borders & Hairlines:** `--border-subtle`: `rgba(255, 255, 255, 0.08)` | `--border-strong`: `rgba(255, 255, 255, 0.15)` | `--divider-hairline`: `rgba(255, 255, 255, 0.06)`
- **Text:** `--text-primary`: `#ECEEF2` | `--text-secondary`: `#A0A6B2` | `--text-muted`: `#6E7582`
- **Unified Brand & UI Accent (Warm Gold):** `--accent-primary`: `#F5C518` | `--accent-hover`: `#FDE047` | `--accent-subtle`: `rgba(245, 197, 24, 0.09)` | `--accent-border`: `rgba(245, 197, 24, 0.30)` | `--accent-glow`: `0 4px 14px -4px rgba(0, 0, 0, 0.45)` | `--accent-indicator-glow`: `0 1px 8px rgba(245, 197, 24, 0.32)`
- **Solid Gold Interactive Pills (CTAs / Active View Toggles Only):** `--accent-gold`: `#F5C518` | `--accent-gold-hover`: `#FDE047` | `--accent-gold-text`: `#111317` | `--accent-gold-glow`: `0 2px 10px -2px rgba(245, 197, 24, 0.28)`

### Light Mode — "Xám Đá Kem" (Cream Stone) + Readable Amber Gold
- **Page Background (`--bg-page`):** `#F0EEE9`
- **Card / Surface (`--bg-surface`):** `#FAF9F6` (matte `>= 0.92` opacity in glass clarity modes: `1.0` solid, `0.94` frosted, `0.92` translucent)
- **Header Surface (`--header-bg`):** `rgba(250, 249, 246, 0.92)`
- **Opaque Dropdown Surface (`--dropdown-bg`):** `#FAF9F6` (ZERO bleed-through behind menus)
- **Elevated / Popover (`--bg-elevated`):** `#F5F3EE`
- **Recessed Slot (`--bg-slot`):** `#E5E2DC` (strictly mandatory for item benches, component cells, and hex containers; NEVER leave hardcoded `#000`, `bg-black`, `bg-slate-900`, or `bg-zinc-900` boxes in Light Mode)
- **Borders & Hairlines:** `--border-subtle`: `rgba(24, 24, 27, 0.09)` | `--border-strong`: `rgba(24, 24, 27, 0.16)` | `--divider-hairline`: `rgba(24, 24, 27, 0.07)`
- **Text:** `--text-primary`: `#18181B` | `--text-secondary`: `#52525B` | `--text-muted`: `#71717A`
- **Unified Brand & UI Accent (Amber Gold):** `--accent-primary`: `#B45309` | `--accent-hover`: `#D97706` | `--accent-subtle`: `rgba(180, 83, 9, 0.09)` | `--accent-border`: `rgba(180, 83, 9, 0.28)` | `--accent-glow`: `0 4px 12px -4px rgba(24, 24, 27, 0.08)` | `--accent-indicator-glow`: `0 1px 6px rgba(180, 83, 9, 0.24)`
- **Solid Gold Interactive Pills (CTAs / Active View Toggles Only):** `--accent-gold`: `#F5C518` | `--accent-gold-hover`: `#FDE047` | `--accent-gold-text`: `#111317` | `--accent-gold-glow`: `0 2px 10px -2px rgba(180, 83, 9, 0.22)`

## 2. Anti-AI-Slop Law & Bilingual Layout-Shift Lock
- **NO** neon cyan/purple glows or radial colored halos.
- **NO** heavy gradients on cards, tier badges, or app icons.
- **NO** bloated hero banners or multi-line marketing headers; use clean single-row headers (`py-3`).
- **NO** decorative uppercase AI badges (`10 PIECES + EMBLEMS`, `DỮ LIỆU THÁCH ĐẤU TOÀN CẦU`, `MÙA 18 CODEX`, `TEAM BUILDER`, `RIOT API`).
- **NO** emoji clutter in titles, buttons, tags, or stats (`🔥`, `💡`, `🏆`, `📈`, `📌`, `🌶️`).
- **NO** hardcoded pitch-black containers inside Light Mode; use semantic `var(--bg-slot)` / `bg-slot`.
- **Bilingual Layout-Shift Lock:** Every numerical stat (`Avg Place`, `Top 4%`, `Win%`, `Pick Rate`, roll odds, pool sizes) MUST enforce `font-variant-numeric: tabular-nums`, and containers MUST lock widths (`min-w`, fixed grid tracks, `truncate`) so switching `VI <-> EN` or font scale causes zero horizontal jump or clipped text.

## 3. Champion Cost Border Colors (Strict Mandate)
Every champion avatar or icon across all UI components must feature an exact 2px colored border indicating its cost tier:
- **1-Cost:** `#64748b` (Slate / Xám Bạc)
- **2-Cost:** `#22c55e` (Emerald / Lục Bảo)
- **3-Cost:** `#3b82f6` (Blue / Lam Dương)
- **4-Cost:** `#a855f7` (Purple / Tím Huyền Ảo)
- **5-Cost:** `#eab308` (Gold / Hoàng Kim)
- **7-Cost (Prismatic):** `--cost-7` (`#2DD4BF` Dark / `#0F766E` Light, `--cost-7-bg`, `--cost-7-glow`) using `.cost-7-prismatic` (iridescent Muted Jade → Ice Cyan → Soft Lavender shimmer for `Baron Nashor`, `Rakan`, `Smeech`, `Sona`, `prefers-reduced-motion` safe, `pointer-events: none` on pseudo-elements, never clipping child badges).

## 3.5. Crisp Bordered Radius & Tactile Surface Craft
- **Crisp Bordered Radius System:**
  - **Outer Cards / Panels / Dropdowns / Tooltip Portals:** `10px–12px` (`rounded-[10px]` / `rounded-[12px]`, `.surface-card`, `.tooltip-portal-surface`) with crisp `1px` outer hairline borders (`--border-subtle` / `--border-strong`).
  - **Inner Badges / Inputs / Controls / Champion Frames / Item Slots:** `8px` (`rounded-[8px]`)
  - **Solid Gold Navigation & Primary CTAs:** `9999px` (`rounded-full`, `.btn-gold-solid`)
  - **Micro Tags / Cost Badges / Trait Chips:** `6px` (`rounded-[6px]` / `rounded-md`)
- **Warm Academy Gold Pill CTA (`.btn-gold-solid`):**
  - `border-radius: 9999px`, `background-color: var(--accent-gold)`, `color: var(--accent-gold-text)`, `font-weight: 700`, `180ms cubic-bezier(0.22, 1, 0.36, 1)` transform & `200ms` glow transition.
  - **Hover:** `background-color: var(--accent-gold-hover)` + `box-shadow: var(--accent-gold-glow)`.
  - **Active:** `transform: scale(0.97)` (`prefers-reduced-motion: reduce` disables transform & transition).
- **Keyboard-Only Focus Ring (`@layer base`):**
  - Suppresses raw browser mouse-click focus rectangles (`outline: none` on `:focus` for `a, button, input, select, textarea, [role="tab"], [role="menuitem"], [role="switch"]`) and renders a clean Warm Gold ring on keyboard navigation (`:focus-visible` → `box-shadow: 0 0 0 2px rgba(245, 197, 24, 0.6)`).
- **Top-Edge Specular Inner-Bevel & Elevation (`.surface-card` / `.surface-card-flat`):**
  - **Dark (Smoked Basalt):** `box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04)` with `1px solid var(--border-subtle)` and `transition: 180ms ease-out`.
  - **Light (Cream Stone):** `box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.72), 0 1px 3px rgba(24, 24, 27, 0.05), 0 1px 2px -1px rgba(24, 24, 27, 0.03)`.
- **Anti-Carditis Law (1-Layer Container Rule):**
  - Every section card MUST use **one** calm matte surface (`--bg-surface` via `.surface-card` or `.surface-card-flat`) with a single `1px` outer hairline border (`--border-subtle`).
  - **NEVER** nest bordered card-inside-card-inside-card wrappers around inner rows, radar axes, KPI chips, or roll-timing steps.
  - Separate inner rows, stat strips, and columns with generous whitespace and whisper-thin `1px` dividers (`--divider-hairline`: `rgba(255, 255, 255, 0.06)` dark / `rgba(24, 24, 27, 0.07)` light via `.hairline-divider`, `.hairline-divider-x`, `.hairline-divide-y`, `.hairline-divide-x`), applying `.surface-row-hover` for subtle row highlight.
- **Warm Gold Restraint Rules:**
  - Keep TFT.VN's Warm Gold accent (`#F5C518` dark / `#B45309` light) — never generic blue.
  - Reserve solid warm-gold fills (`.btn-gold-solid`) strictly for **primary CTAs** and **active view-mode toggles**.
  - **Navigation tabs** use crisp warm-gold text, a `2px` bottom indicator bar (`.nav-tab-indicator`) with subtle micro-glow, and a soft `8%–10%` warm-gold tint (`--accent-subtle`) on hover — NEVER a heavy solid bright-yellow rounded pill.
  - **Tactile Hover & Micro-Elevation (`.surface-interactive`):** Hover uses subtle surface lift (`transform: translateY(-1px)` + `--bg-elevated`), crisp `1px` warm-gold hairline border (`--accent-border`), and soft elevation shadow (`--accent-glow`) — **NEVER** glaring oversized neon yellow `box-shadow` halos.
  - **Active (Click):** `transform: translateY(0) scale(0.99)` (`prefers-reduced-motion: reduce` disables transform/animation motion).
- **Matte Surface & Starfield Hierarchy:**
  - Main content data containers MUST maintain matte surface opacity `>= 0.92` across all `[data-theme][data-surface-clarity]` modes (`solid`: `1.0`, `frosted`: `0.94`, `translucent`: `0.92`) so dense telemetry numbers (`tabular-nums`) remain crystal clear.
  - The constellation starfield (`StarfieldBackground`) concentrates delicate luminosity in the outer viewport perimeter and top atmospheric aura with subtle depth parallax while attenuating stars/lines behind the central data column, preserving user toggles (`starfieldEnabled`, `surfaceClarity`, `prefers-reduced-motion`).
- **Unified `<CustomSelect>` Mandate:**
  - Native OS `<select>` popups are prohibited. Use `src/components/ui/CustomSelect.tsx` with fixed width (`fixedWidthClass`) to lock `VI <-> EN` width, opaque `--dropdown-bg` popover, warm-gold active `Check` icon, `1px` hairline border, click-outside/`Escape` dismiss, and full keyboard (`ArrowUp`/`ArrowDown`/`Home`/`End`/`Enter`/`Space`/`Tab`) + ARIA `combobox`/`listbox` support.

## 4. Desaturated Pastel Tier Tokens (S–D)
Use 25% desaturated pastel tier badges with `14%` background tint and hairline border (never heavy neon gradients):
- **Tier S (`--tier-s`):** `#D95C5C` | tint `--tier-s-bg`: `rgba(217, 92, 92, 0.14)`
- **Tier A (`--tier-a`):** `#D98A46` | tint `--tier-a-bg`: `rgba(217, 138, 70, 0.14)`
- **Tier B (`--tier-b`):** `#C9AC47` | tint `--tier-b-bg`: `rgba(201, 172, 71, 0.14)`
- **Tier C (`--tier-c`):** `#4FA886` | tint `--tier-c-bg`: `rgba(79, 168, 134, 0.14)`
- **Tier D (`--tier-d`):** `#78808C` | tint `--tier-d-bg`: `rgba(120, 128, 140, 0.14)`
- **Spicy / Bài Dị:** Muted Jade / Teal micro-badge (`--accent-primary`, `--accent-subtle`), zero emoji.

## 5. Accordion Pattern for Meta Comps
Every composition card in the Meta Tier List implements the two-tier accordion pattern:
- **Collapsed View (Compact Glanceable Summary):**
  - Left: Tier Badge (`S`–`D` / `DỊ`), Comp Name (e.g., `"Tiên Linh Sivir"` or `"Quái Rừng Rồng Ngàn Tuổi"`), Playstyle Tag (`Fast 8`, `Slow Roll Lvl 6`, `Hyper Roll`, `Lên 9 Exodia`).
  - Center: Active trait pills above core champion lineup (up to 8 champions) with mandatory cost borders; carry & main tank display up to 3 BiS item icons beneath their avatar.
  - Right: Aligned `tabular-nums` columns (`Avg Place`, `Top 4%`, `Win%`, `Games`), Pin-to-Wing toggle, 1-click Copy Team Planner Code button, and Chevron toggle.
- **Expanded View (Deep Tactical Intel):**
  - **28-Hex Positioning Board:** 4 rows x 7 hexes representation of late-game unit placement using `var(--bg-slot)` for empty hex cells.
  - **Early Game Transition Board:** Recommended level 4–6 bridge units.
  - **Vietnamese Pro Tips / Lưu Ý & Mẹo:** Concise bulleted guide covering item slam priorities, leveling tempos, recommended augments, and situational matchups.

## 6. Mobile & Responsive Layout
- Adaptive 3-column desktop shell (`>= 1600px`: `LeftWing 248px` + `Main minmax(0, 1120px)` + `RightWing 268px`; `1280px–1599px`: `Main` + `RightWing 260px` + `LeftWing` drawer trigger; `< 1280px` or `/builder` & `/admin`: edge drawers).
- Collapse statistics into a compact grid on screens `< 640px`.
- Maintain horizontal scrolling with touch gestures for the 28-hex board on mobile without breaking viewport layout.
