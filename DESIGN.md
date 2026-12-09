---
name: TFT Tool
description: Teamfight Tactics meta scoreboard for Vietnamese ranked players. Dark by default, data first.
colors:
  bg-page: "#0E1015"
  bg-surface: "#151821"
  bg-container: "#1C202B"
  bg-elevated: "#232836"
  bg-slot: "#0A0C10"
  text-primary: "#E8EAF0"
  text-secondary: "#A3A9B8"
  text-muted: "#8A91A2"
  accent-solid: "#E8EAF0"
  on-accent: "#0E1015"
  season-accent-set19: "#EC6AAE"
  season-shell-set19: "#17142A"
  delta-good: "#3FC98A"
  delta-bad: "#F0616B"
  cost-1: "#64748b"
  cost-2: "#22c55e"
  cost-3: "#3b82f6"
  cost-4: "#a855f7"
  cost-5: "#eab308"
  cost-7: "#2dd4bf"
  tier-s: "#F2695C"
  tier-a: "#F59A4A"
  tier-b: "#F2C94C"
  tier-c: "#A3D65C"
  tier-d: "#7D8495"
  tier-special: "#4CC9E0"
  trait-bronze: "#A0714F"
  trait-silver: "#A7B1BC"
  trait-gold: "#E2B23C"
  trait-prism: "#6FE3D6"
  trait-inactive: "#3A3F4C"
  light-bg-page: "#F4F5F8"
  light-bg-surface: "#FFFFFF"
  light-text-primary: "#12141B"
  light-text-secondary: "#4A5060"
  light-text-muted: "#5E6576"
  light-accent-solid: "#12141B"
typography:
  h1:
    fontFamily: "Google Sans Flex, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: "2.125rem"
    letterSpacing: "-0.01em"
  h2:
    fontFamily: "Google Sans Flex, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: "1.625rem"
  title:
    fontFamily: "Google Sans Flex, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: "1.375rem"
  stat:
    fontFamily: "Google Sans Flex, sans-serif"
    fontSize: "1rem"
    fontWeight: 650
    lineHeight: "1.25rem"
    fontFeature: "tnum"
  body:
    fontFamily: "Google Sans Flex, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: "1.25rem"
  body-sm:
    fontFamily: "Google Sans Flex, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: "1.125rem"
  label:
    fontFamily: "Google Sans Flex, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: "1rem"
  caption:
    fontFamily: "Google Sans Flex, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 500
    lineHeight: "1rem"
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
spacing:
  gutter-xs: "4px"
  gutter-sm: "8px"
  gutter-md: "12px"
  gutter-lg: "16px"
  gutter-xl: "24px"
  section: "32px"
components:
  button-primary:
    backgroundColor: "{colors.accent-solid}"
    textColor: "{colors.on-accent}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "32px"
  button-secondary:
    backgroundColor: "{colors.bg-container}"
    textColor: "{colors.text-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "32px"
  button-ghost:
    textColor: "{colors.text-secondary}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "32px"
  icon-button:
    textColor: "{colors.text-secondary}"
    rounded: "{rounded.md}"
    size: "32px"
  filter-chip:
    backgroundColor: "{colors.bg-slot}"
    textColor: "{colors.text-secondary}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 10px"
    height: "32px"
  filter-chip-active:
    backgroundColor: "{colors.bg-elevated}"
    textColor: "{colors.text-primary}"
  tier-cell:
    backgroundColor: "{colors.tier-s}"
    textColor: "{colors.bg-page}"
    rounded: "{rounded.md}"
    size: "28px"
  comp-row:
    backgroundColor: "{colors.bg-surface}"
    height: "84px"
  stat-cell:
    textColor: "{colors.text-primary}"
    typography: "{typography.stat}"
---

# Design System: TFT Tool

## Overview

**Creative North Star: "The Match Scoreboard"**

The app reads like a scoreboard taped next to the game client. Numbers and champion portraits carry every page; the interface itself recedes into cool near-black surfaces and hairlines. Color is never decoration: it appears only where it encodes cost, tier, trait level, or stat quality, so a player who Alt-Tabs out of a match can read which comps are strong in about three seconds.

Density is high on purpose. A comp row is about 84 px tall and still shows the tier, trait icons, the full 8–10 unit board with stars and items, four honest stats, and the row actions; at 1440×800 the homepage shows at least five comps above the fold. The only expressive gestures are the carry's faded splash art behind each comp name and a header band tinted with the active set's `--season-accent`. The voice is the Vietnamese TFT community's ("Giáo án", "Bài dị", "Lên 8 nhanh"), in sentence case.

The system rejects the category's red call-to-action on every row, pill chips, glowing gradients, and monospace "HUD" styling. It never shows a number it does not have: curated guides without ranked games render "—" with a "Giáo án" label.

**Key Characteristics:**
- Dark by default (`#0E1015`), light theme kept as an equal alternative.
- One typeface, Google Sans Flex, with tabular figures and a fixed 11–28 px role scale.
- Data palette only: cost borders, tier cells, trait hexes, good/bad deltas.
- Light neutral primary buttons; the season accent never fills a button.
- Flat surfaces separated by hairlines; the popover is the only thing with a shadow.

## Colors

A restrained neutral ground with a strict data palette layered on top.

### Primary
- **Bone Primary** (#E8EAF0 dark / #12141B light): the solid primary button and primary text. It is deliberately hueless so the data colors stay the only color on screen.

### Secondary
- **Season Accent** (Set 19: Stage Magenta #EC6AAE, shell #17142A): set per season in `html[data-set]`. Used only for the active nav underline, tab underlines, the header band, and focus rings.

### Tertiary
- **Stat Quality** (Good Jade #3FC98A, Bad Coral #F0616B): average placement ≤ 4.10 is good, ≥ 4.50 is poor, anything between stays plain text. Also used for top-4 badges and destructive hovers.
- **Cost Ladder** (1g Slate #64748b, 2g Green #22c55e, 3g Blue #3b82f6, 4g Violet #a855f7, 5g Gold #eab308, 7g Teal #2dd4bf; light 7g #0D6B64): the border of every champion portrait and the dot in cost filters. Fixed by AGENTS.md.
- **Tier Scale** (S Coral #F2695C, A Orange #F59A4A, B Yellow #F2C94C, C Lime #A3D65C, D Grey #7D8495, Special Cyan #4CC9E0): the 28 px tier cell, the 3 px row rail, and tier-list lanes, with dark text on top.
- **Trait Metals** (Bronze #A0714F, Silver #A7B1BC, Gold #E2B23C, Prism #6FE3D6, Inactive #3A3F4C): trait hex fills by reached breakpoint.

### Neutral
- **Page Night** (#0E1015): page background.
- **Row Slate** (#151821): rows, cards, panels.
- **Container** (#1C202B) and **Raised** (#232836): hover, active chips, popovers.
- **Slot Black** (#0A0C10): wells behind portraits, inputs, empty board hexes.
- **Text tiers** (#E8EAF0 / #A3A9B8 / #8A91A2): primary, secondary, muted. Muted reaches 4.5:1 on the container surface in both themes.
- **Hairlines** (white at 7% and 12% alpha): every border and divider.

### Named Rules
**The Meaning-Only Rule.** A color that does not encode cost, tier, trait level, or stat quality does not appear. Active states are neutral (raised surface plus a muted border), not tinted.

**The Season Thread Rule.** The season accent touches only navigation underlines, the header band, and focus rings. It is never a button fill, chip fill, or text color.

**The Honest Number Rule.** A stat renders only when ranked games exist (`games_count > 0`); otherwise it renders "—". Never color a placeholder.

## Typography

**Display Font:** Google Sans Flex (self-hosted, Vietnamese subset)
**Body Font:** Google Sans Flex
**Label/Mono Font:** none in the UI; Team Planner codes use the system `ui-monospace`.

**Character:** One friendly geometric sans at fixed roles, so hierarchy comes from size and weight, never from a second family. Figures are always tabular so columns of placements line up.

### Hierarchy
- **H1** (700, 28/34 px, -0.01em): page titles, identical on every route.
- **H2** (600, 20/26 px): block titles.
- **Title** (600, 16/22 px): comp names and section titles.
- **Stat** (650, 16/20 px, tabular): figures in rows and headers.
- **Body** (400, 14/20 px) and **Body-sm** (400, 13/18 px): descriptions and guides; long text capped near 60–70ch.
- **Label** (500, 12/16 px): chips, filters, buttons, meta lines.
- **Caption** (500, 11/16 px): names under portraits and labels under stats. This is the floor.

### Named Rules
**The 11 px Floor Rule.** No text is smaller than 11 px. The 10 px `micro` size exists only for badges sitting on icons.

**The No-Tracking Rule.** Vietnamese text is never letter-spaced or uppercased; diacritics collide. Uppercase is allowed only for tier letters and codes of three characters or fewer.

## Layout

A 4 px grid with an 8 / 12 / 16 / 24 px rhythm. Content is centered at a 1440 px shell with 24 px side margins on desktop and 12–16 px on phones. A 56 px season-tinted header (48 px on phones) carries five nav groups; groups with several pages add a 40 px section bar in page flow. Phones get a bottom tab bar instead.

Comp lists use container queries, not viewport breakpoints: one line from 1200 px, two tiers from 560 px, and a phone layout with 32 px portraits. Filter bars stay on one sticky line. Page headers put the H1, a single muted meta line (set · patch · updated · source), and the actions on one row.

Touch targets are 40 px below the `md` breakpoint and shrink to 32 px on desktop through the shared components (buttons, segmented tabs, filter chips, selects, header buttons). No route scrolls horizontally at 390 px.

## Elevation & Depth

Flat. Depth comes from tonal steps (page, row, container, raised) and hairline borders, not shadows. The only shadow is the popover's (`0 8px 24px rgb(0 0 0 / 0.4)` dark, `0 8px 24px rgb(14 16 21 / 0.12)` light), used for menus, tooltips, and the toast. There are no glows and no gradients.

### Named Rules
**The One Shadow Rule.** If it does not float above the page (popover, menu, tooltip, toast), it has no shadow.

## Shapes

Three radii: 4 px for chips and badges, 6 px for controls and portraits, and 8 px for cards and panels. Avatars are full circles. Trait icons are hexagons, and the board is a hex grid. Borders are 1 px hairlines; the only thick strokes are cost borders on portraits and the 3 px tier rail on rows and lanes. An accent border never sits on a rounded card.

## Components

### Buttons
- **Shape:** gently rounded (6 px), 32 px tall on desktop and 40 px on phones; 40 px for the large size.
- **Primary:** bone fill with page-night text; one per area (export, search, primary action).
- **Secondary:** container fill with a strong hairline; **Ghost:** text only, container fill on hover.
- **Hover / Focus:** 120 ms color transitions; focus rings use the season accent.
- **Icon buttons:** 32 px square (40 px on phones), always with an `aria-label` and `title`.

### Chips
- **Filter chips:** slot fill, subtle hairline, label text. Active state is the raised fill with a muted border plus `aria-pressed`, never a hue.
- **Cost filter:** "Tất cả" plus a cost-colored dot and number per cost, titled "N vàng".

### Tabs
- **Underline:** 40 px tabs with a 2 px season-accent underline for page sections.
- **Segmented:** a slot-filled track with a raised active segment for view switches and server pickers.

### Cards / Containers
- **Corner Style:** 8 px.
- **Background:** row slate on page night.
- **Shadow Strategy:** none (see Elevation).
- **Border:** 1 px hairline.
- **Internal Padding:** 12–16 px.

### Inputs / Fields
- **Style:** slot fill, subtle hairline, 6 px radius, leading search icon.
- **Focus:** border shifts to the muted text color.

### Navigation
- Five groups (Đội hình, Tier list, Công cụ, Dữ liệu, Người chơi) in a season-tinted header with the active group underlined in the season accent. ⌘K opens the command palette. On phones the same groups move to a bottom tab bar. Rewards, Collab, and Champion Builds are direct links on desktop and appear in the mobile Tools menu.

### Comp Row (signature)
The one row for the homepage and AI Meta: a 3 px tier rail, a 28 px tier cell, the comp name over the carry's faded splash art, one clipped line of trait hexes, the full board of cost-bordered portraits with stars and items, four `StatCell`s, and ghost icon actions. About 84 px tall at 1440. On Peak rows, a neutral Peak status chip ("Chờ dữ liệu" / "Đã kiểm chứng", styled like the difficulty chip) replaces `DifficultyBadge` to keep the row on one line without wrapping.

### Stat Cell
A figure in the stat role over a caption label, toned good/bad by threshold, and "—" in muted text when there is no ranked data.

## Do's and Don'ts

### Do:
- **Do** render every champion portrait with its cost border (1g #64748b, 2g #22c55e, 3g #3b82f6, 4g #a855f7, 5g #eab308, 7g `--cost-7`).
- **Do** use `buttonClass`, `Tabs`, `CostFilter`/`filterChipClass`, `PageHeader`, and `StatCell` instead of local button, tab, or stat styles.
- **Do** show "—" plus "Giáo án" when a comp or unit has no ranked games.
- **Do** write Vietnamese UI copy in sentence case, keeping proper names (Mùa, trait, item, and champion names) capitalized.
- **Do** define every new token for both themes and check it at 4.5:1 against the surface it sits on.

### Don't:
- **Don't** fill buttons, chips, or active states with the season accent or any hue.
- **Don't** use text below 11 px outside icon badges, or uppercase/letter-spaced Vietnamese.
- **Don't** add gradients, glows, emoji in headers or stats, or `rounded-2xl` cards.
- **Don't** add a second typeface or monospace in the UI.
- **Don't** hardcode set numbers or champion names in UI logic; read the active set from config.
