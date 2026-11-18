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

#### Dark Mode — "Đá Bazan Khói" (Smoked Basalt)
| Token | Value | Role |
|---|---|---|
| `--bg-page` | `#131519` | Main page canvas |
| `--bg-surface` | `#1B1E24` | Primary cards, comp rows, side wings |
| `--bg-elevated` | `#23272F` | Hover surfaces, popovers, dropdowns, floating orb |
| `--bg-slot` | `#101216` | Recessed item benches, component cells, empty hexes |
| `--border-subtle` | `rgba(255, 255, 255, 0.07)` | Default hairline 1px dividers |
| `--border-strong` | `rgba(255, 255, 255, 0.13)` | Interactive / hover / card framing |
| `--text-primary` | `#ECEEF2` | Headings, comp titles, primary metrics |
| `--text-secondary` | `#A0A6B2` | Body copy, trait names, labels |
| `--text-muted` | `#6E7582` | Secondary hints, timestamps, inactive icons |
| `--accent-primary` | `#2DD4BF` | Active tabs, primary interactive accents |
| `--accent-subtle` | `rgba(45, 212, 191, 0.10)` | Accent pill/hover tint |

#### Light Mode — "Xám Đá Kem" (Cream Stone)
| Token | Value | Role |
|---|---|---|
| `--bg-page` | `#F0EEE9` | Warm stone main page canvas |
| `--bg-surface` | `#FAF9F6` | Soft cream primary cards, comp rows, side wings |
| `--bg-elevated` | `#F5F3EE` | Elevated hover states, popovers, floating orb |
| `--bg-slot` | `#E5E2DC` | Warm recessed slot for item benches, cells, hexes |
| `--border-subtle` | `rgba(24, 24, 27, 0.08)` | Crisp hairline dividers |
| `--border-strong` | `rgba(24, 24, 27, 0.15)` | Interactive / hover / active borders |
| `--text-primary` | `#18181B` | High-contrast ink primary text |
| `--text-secondary` | `#52525B` | Secondary copy & labels |
| `--text-muted` | `#71717A` | Muted helper text & metadata |
| `--accent-primary` | `#0F766E` | Muted Jade (Ngọc Bích Trầm) active accent |
| `--accent-subtle` | `rgba(15, 118, 110, 0.10)` | Muted Jade subtle tint |

> **Transition Aliases:** `--bg-canvas` aliases `var(--bg-page)`, `--bg-subtle` aliases `var(--bg-slot)`, `--bg-hover` aliases `var(--bg-elevated)`, and `--border-default` / `--border-interactive` alias `var(--border-strong)`.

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

### Sticky Global Header (`56px`) & Floating Settings Orb
- **Top Bar (`56px`):** Crisp `TFT.VN` wordmark + compact dynamic Set/Patch pill on the left; 6 spacious fixed-min-width tabs in the center (`/`, `/tier-list`, `/items`, `/database`, `/builder`, `/player`) with bottom active indicator bar; `Ctrl+K` / `⌘K` Command Palette trigger on the right. Theme, `VI/EN`, Settings, `TRỰC TIẾP`, and public `/admin` links are excluded from the top bar.
- **Floating Settings Orb (`fixed bottom-5 right-5 z-50`):** `42px` circular button (`--bg-elevated`, `--border-strong`), 150ms hover-intent or click opens an `origin-bottom-right` popover containing Dark/Light theme toggle, `VI`/`EN` switch, Font Family & capped Font Scale selector, Left/Right Wing visibility toggles, and a discreet `/admin` lock icon footer.

### Adaptive 3-Column `AppShell` Breakpoints
- **`>= 1600px`:** 3-column sticky layout (`LeftWing 248px` + `Main minmax(0, 1120px)` + `RightWing 268px`), each collapsible in 1 click.
- **`1280px – 1599px` (MacBook Air M3):** `Main` + `RightWing 260px` open by default; `LeftWing` collapses into a left-edge drawer trigger so center cards retain full legibility.
- **`< 1280px` OR `/builder*` & `/admin*`:** Both wings auto-collapse into edge drawer triggers so the 28-hex board and admin editor receive full viewport width.

---

## 5. Meta Comp Accordion Pattern (`CompCard`)

### A. High-Density Collapsed Row (`~72px–84px` Height)
1. **Left (Identification):** Pastel Tier square (`S`–`D`, `DỊ`), Comp Name, Playstyle pill (`Fast 8`, `Slow Roll 7`), Region tags (`VN2`, `KR`, `NA1`, `EUW1`), and Match Sample Count.
2. **Center (Core Lineup):** Active trait pills above tightly grouped row of 7–8 champion avatars (`44px`–`48px`) with mandatory cost borders, star ratings, and up to 3 `16x16px`–`18x18px` BiS item icons underneath carries and tanks.
3. **Right (Telemetry & Actions):** Aligned `tabular-nums` stats (`Hạng TB`, `Top 4`, `Top 1`, `Số Trận`), Pin-to-Wing toggle, 1-click Team Planner Code copy button, and expand chevron.

### B. Deep Tactical Expanded Panel
1. **True CSS Hexagon 28-Hex Board (`HexBoard`):** 4 rows $\times$ 7 columns with authentic staggered offsets, `clip-path: polygon(...)`, and `var(--bg-slot)` empty cell fill.
2. **Tactical Notes & Priority Panel:** Active Traits, Carousel Item Priority (`ItemIcon`), Recommended Augments, and concise Vietnamese Pro Tips without emoji clutter.
