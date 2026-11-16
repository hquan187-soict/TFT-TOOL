# Rule 02: UI/UX Design System & Aesthetics

## 1. Visual Language & Color Palette
Designed for competitive TFT players prioritizing high information density and quick glanceability.
- **Backgrounds:**
  - Main App Background: `#0B0F19` (Deep Void Blue)
  - Card / Surface Background: `#131B2E` (Navy Slate)
  - Elevated / Popover / Tooltip Surface: `#1B253D`
- **Borders & Dividers:**
  - Default Border: `#1E293B` (Slate 800)
  - Interactive / Hover Border: `#334155` (Slate 700)
  - Accent / Focus: `#38BDF8` (Sky Blue) or `#F59E0B` (Amber)
- **Text:**
  - Heading / Primary: `#F8FAFC` (Slate 50)
  - Secondary / Body: `#94A3B8` (Slate 400)
  - Muted / Notes: `#64748B` (Slate 500)

## 2. Champion Cost Border Colors (Strict Mandate)
Every champion avatar or icon must feature a colored border indicating its cost tier:
- **1-Cost:** `#64748b` (Slate / Xám Bạc)
- **2-Cost:** `#22c55e` (Emerald / Lục Bảo)
- **3-Cost:** `#3b82f6` (Blue / Lam Dương)
- **4-Cost:** `#a855f7` (Purple / Tím Huyền Ảo)
- **5-Cost+:** `#eab308` (Gold / Hoàng Kim)

## 3. Tier Badges
- **Tier S:** Crimson Red to Magenta Gradient (`from-rose-600 to-pink-600`, text-white, bold)
- **Tier A:** Amber Orange Gradient (`from-amber-500 to-orange-500`, text-white)
- **Tier B:** Blue Cyan Gradient (`from-blue-500 to-cyan-500`, text-white)
- **Spicy / Bài Dị:** Emerald Purple Glow (`from-emerald-500 to-teal-500` with spicy chili indicator 🌶️)

## 4. Accordion Pattern for Meta Comps
Every composition card in the Meta Tier List must implement the two-tier accordion pattern:
- **Collapsed View (Compact Glancable Summary):**
  - Left: Tier Badge (S / A / B), Comp Custom Name (Vietnamese, e.g. "Tái Chế Corki Carry"), Playstyle Tag (Fast 8, Slow Roll Lvl 6, Hyper Roll, Lên 9 Exodia).
  - Center: Core champion lineup (8-9 champions) with cost borders; carry & main tank display 3 BiS (Best-in-Slot) item icons beneath their avatar.
  - Right: Statistical pill containing Average Placement (Thứ Hạng TB: e.g., 4.12), Top 4 Rate (Tỉ Lệ Top 4: e.g., 54.2%), Pick Rate (Tỉ Lệ Chơi), and Chevron toggle button.
- **Expanded View (Deep Tactical Intel):**
  - **28-Hex Positioning Board:** 4 rows x 7 hexes representation of late-game unit placement.
  - **Early Game Transition Board:** Recommended level 4-6 bridge units.
  - **Vietnamese Pro Tips / Lưu Ý & Mẹo:** Bulleted guide covering item slam priorities, leveling tempos, augments recommendation, and situational counter-matchups.

## 5. Mobile & Responsive Layout
- Collapse statistics into a compact grid on screens `< 640px`.
- Maintain horizontal scrolling with touch gestures for the hex board on mobile without breaking viewport layout.
