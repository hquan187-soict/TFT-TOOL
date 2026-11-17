# Design System & UI/UX Specifications (Pro Esports Telemetry)

## 1. Aesthetic Foundations & Professional Palette
Designed for competitive TFT players prioritizing rapid glanceability, high contrast, and dense information hierarchy — inspired by TFT Academy and Tactics.tools. Enforces `design-taste-frontend`, `impeccable`, and `frontend-design` craft standards.

### Ban on "AI Slop" & Generic Visual Habits
- **NO generic glowing gradient app icons or radial colored halos** behind cards.
- **NO emoji clutter** in titles, buttons, tags, or stats (`🔥`, `💡`, `🏆`, `📈`, `📌`, `🌶️`). Use crisp SVG icons (stroke width 1.5–1.75px) or clean micro-text badges.
- **NO bloated `rounded-2xl` cards** with wasted empty padding.
- **NO clipped top titles or headers.** Ensure clear viewport clearance and disciplined visual breathing room.
- **NO fake placeholder item paths** (`assets/items/tft/` 404s). All CDragon assets must resolve cleanly.

### Core Surface Hierarchy
- **Main App Canvas:** Deep Obsidian `#090B10`
- **Elevated Comp Row Surface:** Dark Slate Obsidian `#11141D`
- **Hover Surface:** `#161B26`
- **Expanded Panel Surface:** `#0D1017`
- **Default Borders:** Razor-thin `1px` border `border-white/[0.08]` (or `#1E2536`)
- **Interactive Border / Hover:** `border-white/[0.18]` (or `#2D3748`)
- **Corners:** Sharp, compact geometry (`rounded-md` / `rounded-lg`).

### Typography & Telemetry Precision
- **Data & Stats:** Always render numerical metrics (`Avg Placement`, `Top 4%`, `Win%`, `Games`) with `tabular-nums` for precise columnar scanning.
- **Headings & Hierarchy:** High-contrast off-white (`#F1F5F9`), tight letter-spacing (`tracking-tight` / `-0.02em`), bold to heavy font weight without arbitrary gradient text.
- **Labels & Micro-Tags:** Subtle muted slate (`#94A3B8` / `#64748B`), uppercase tracking (`tracking-wider`), crisp micro-font sizes (`9px`–`11px`).

---

## 2. Champion Cost Border Colors (Strict Mandate)
Every champion avatar across all UI components (icons, comp cards, hex boards) must feature an exact 2px colored border indicating unit cost:

| Cost Tier | Hex Code | Visual Tone | Vietnamese Term |
|---|---|---|---|
| **1-Cost** | `#64748b` | Slate Silver | 1 Vàng (Xám Bạc) |
| **2-Cost** | `#22c55e` | Emerald Green | 2 Vàng (Lục Bảo) |
| **3-Cost** | `#3b82f6` | Sapphire Blue | 3 Vàng (Lam Dương) |
| **4-Cost** | `#a855f7` | Amethyst Purple | 4 Vàng (Tím Huyền Ảo) |
| **5-Cost+** | `#eab308` | Mythic Gold | 5 Vàng+ (Hoàng Kim) |

---

## 3. Tier & Status Badges
- **Tier S:** Clean solid or subtle badge in rose/crimson (`bg-rose-500/15 text-rose-300 border-rose-500/30`), bold square or pill, zero emoji.
- **Tier A:** Amber gold (`bg-amber-500/15 text-amber-300 border-amber-500/30`).
- **Tier B:** Sky blue (`bg-sky-500/15 text-sky-300 border-sky-500/30`).
- **Bài Dị (Spicy Off-Meta):** Teal emerald micro-badge (`bg-emerald-500/15 text-emerald-300 border-emerald-500/30 font-semibold`).
- **HOT META / Pinned:** Slate gold micro-badge (`bg-amber-500/20 text-amber-200 border-amber-500/40`).
- **Carry / Tank Micro-Pills:** Placed cleanly outside `overflow-hidden` container boundaries (centered above or below avatar) to prevent text clipping:
  - `CARRY`: `bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[8px] font-black tracking-wider`
  - `TANK`: `bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-[8px] font-black tracking-wider`

---

## 4. Meta Comp Accordion Pattern (`CompCard`)

### A. High-Density Collapsed Row (`~72px–84px` Height)
Engineered for rapid competitive scanning so 5–6 meta comps are scannable above the fold without scrolling:
1. **Left (Identification):** Crisp Tier square (`S`, `A`, `B`, `DỊ`), Curated Vietnamese Comp Name, Playstyle pill (`Fast 8`, `Slow Roll 7`), Region tags (`VN2`, `KR`, `NA1`, `EUW1`), and Match Sample Count.
2. **Center (Core Lineup):** Tightly grouped row of 7–8 champion avatars (44px–48px) with mandatory cost borders, star ratings, and 3 sharp `16x16px`–`18x18px` BiS item icons nested underneath carries and tanks.
3. **Right (Telemetry Columns):** Aligned `tabular-nums` stats:
   - `Hạng TB` (`#3.82`)
   - `Top 4` (`61.4%`)
   - `Top 1` (`18.2%`)
   - `Số Trận` (`1,420`)
   - Chevron toggle with smooth micro-interaction.

### B. Deep Tactical Expanded Panel
1. **True CSS Hexagon 28-Hex Board (`HexBoard`):** 4 rows $\times$ 7 columns with authentic TFT staggered offsets and `clip-path: polygon(...)` hexagonal cells. Includes clear tactical labels (`Tiền Tuyến / Hàng Đầu` and `Hậu Phương / Hàng Sau`).
2. **Tactical Notes & Priority Panel:**
   - Active Traits with clean style indicator dots (`bronze`, `silver`, `gold`, `prismatic`).
   - Carousel Item Priority featuring real `ItemIcon` graphics (not just text pills).
   - Recommended Augments with subtle tier borders.
   - Vietnamese Pro Tips (`Lưu Ý & Mẹo Leo Rank`) structured cleanly without emoji clutter.

---

## 5. Responsive Behavior
- **Desktop (>= 1024px):** Single horizontal row layout for maximum scannability.
- **Tablet / Mobile (< 1024px):** Fluid wrapping where lineup scrolls horizontally or wraps compactly, stats remain aligned in clean 2-column or 4-column telemetry blocks, and 28-hex board maintains authentic aspect ratio with horizontal scrolling.
