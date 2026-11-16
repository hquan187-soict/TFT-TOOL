# Design System & UI/UX Specifications

## 1. Aesthetic Foundations & Color Palette
Designed for competitive TFT players prioritizing rapid glanceability, high contrast, and dense information hierarchy.

### Core Surface Colors
- **Main App Canvas:** `#0B0F19` (Deep Void Blue)
- **Card / Table Surface:** `#131B2E` (Navy Slate)
- **Elevated / Popover / Tooltip Surface:** `#1B253D`
- **Default Border:** `#1E293B` (Slate 800)
- **Interactive Border / Hover:** `#334155` (Slate 700)
- **Accent Glow:** `#38BDF8` (Sky Blue) & `#F59E0B` (Amber)

### Typography & Contrast
- **Headings & Metric Numbers:** Slate 50 (`#F8FAFC`), bold to black font weight.
- **Body & Trait Labels:** Slate 400 (`#94A3B8`).
- **Muted Notes & Dates:** Slate 500 (`#64748B`).

---

## 2. Champion Cost Border Colors (Strict Mandate)
Every champion avatar across all UI components (icons, comp cards, hex boards) must feature a 2px colored border indicating unit cost:

| Cost Tier | Hex Code | Visual Tone | Vietnamese Term |
|---|---|---|---|
| **1-Cost** | `#64748b` | Slate Silver | 1 Vàng (Xám Bạc) |
| **2-Cost** | `#22c55e` | Emerald Green | 2 Vàng (Lục Bảo) |
| **3-Cost** | `#3b82f6` | Sapphire Blue | 3 Vàng (Lam Dương) |
| **4-Cost** | `#a855f7` | Amethyst Purple | 4 Vàng (Tím Huyền Ảo) |
| **5-Cost+** | `#eab308` | Mythic Gold | 5 Vàng+ (Hoàng Kim) |

---

## 3. Tier & Status Badges
- **Tier S:** Crimson to Magenta Gradient (`from-rose-600 to-pink-600`, bold, drop shadow).
- **Tier A:** Amber Orange Gradient (`from-amber-500 to-orange-500`).
- **Tier B:** Blue Cyan Gradient (`from-blue-600 to-cyan-600`).
- **Bài Dị (Spicy Off-Meta):** Glowing Emerald Teal (`from-emerald-600 to-teal-500` with 🌶️ icon).
- **Mở Khóa (Set 19 Unlockable):** Amber tag (`bg-amber-500/90 text-slate-950 font-bold`).

---

## 4. Meta Comp Accordion Pattern (`CompCard`)

### A. Collapsed View (Glanceable Summary)
1. **Left:** Tier Badge (S/A/B/Spicy), Curated Comp Name (Vietnamese, e.g. "Tái Chế Corki Carry Siêu Cấp"), Playstyle tag ("Fast 8", "Slow Roll Lvl 7"), Patch & Game sample count.
2. **Center:** Core champion lineup (8 champions) rendered with dynamic cost borders; carries and main tanks display up to 3 Best-in-Slot (BiS) item icons underneath.
3. **Right:** Statistical metrics (Average Placement `#X.XX`, Top 4 Rate `XX.X%`, Win Rate `XX.X%`) with toggle chevron.

### B. Expanded View (Deep Tactical Intel)
1. **28-Hex Positioning Board (`HexBoard`):** Authentic TFT 4-row $\times$ 7-column hex representation with odd-row offsets.
2. **Vietnamese Pro Tips ("Lưu Ý & Mẹo Leo Rank"):** Strategic bullet points detailing early game openers, leveling cadence, item slam priorities, and augment selections.
3. **Item Priorities:** Recommended items from carousel and shopping stages.

---

## 5. Mobile & Responsive Guidelines
- Ensure full touch responsiveness; on screens `< 640px`, stat numbers wrap into a neat 2-column grid.
- Keep the 28-hex board scrollable horizontally on mobile viewports without causing layout overflow.
