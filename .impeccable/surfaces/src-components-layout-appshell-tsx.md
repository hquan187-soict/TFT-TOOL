---
version: 1
slug: "src-components-layout-appshell-tsx"
primary_target: "src/components/layout/AppShell.tsx"
related_targets: ["src/app/page.tsx","src/app/ai-meta/page.tsx","src/app/tier-list/page.tsx","src/app/builder/page.tsx","src/app/flex-toc-he/page.tsx","src/app/collab/page.tsx","src/app/items/page.tsx","src/app/database/page.tsx","src/app/units/[slug]/page.tsx","src/app/player/page.tsx"]
---

# Surface brief: TFT Tool app shell and all public routes

## Scope and mode

Applies to the whole public app: the app shell plus `/`, `/ai-meta`, `/tier-list`, `/builder`, `/flex-toc-he`, `/collab`, `/items`, `/database`, `/units/[slug]`, and `/player`. `/admin` takes the shared tokens and components only. Mode: **Operate**.

## Audience, job, constraints

Vietnamese ranked TFT players, mostly Emerald to Challenger on VN2. They Alt-Tab from the game on desktop in a dark room, or check a phone between games. The job: decide on a comp, its items, and the roll timing within about 10 seconds. Constraints:
- No feature, route, share URL, or Team Planner code changes.
- Every champion portrait keeps its cost border.
- Set-agnostic: no set-specific values in UI logic.
- No fabricated stats.
- The dark theme is the default; the light theme stays available.
- Full plan: `docs/UI-REDESIGN-PLAN.md`. Owner decisions are in §10 of that plan.

## Direction contract

THESIS: The surface is a match scoreboard. Numbers and champion portraits carry the page, and color appears only where it means cost, tier, or stat quality. It rejects the category's red-CTA-on-every-row, pill-chip, monospace-HUD arrangement.

OWN-WORLD:
- Grounds: cool near-black `#0E1015`, rows `#151821`.
- Shell header tinted with the active set's `--season-accent` (Set 19: deep magenta-indigo).
- Single typeface: Google Sans Flex with tabular figures, using a fixed role scale from 11 to 28 px.
- Data palette: cost 1–5 and 7 per AGENTS.md; tiers coral, orange, yellow, lime, grey, and cyan; traits bronze, silver, gold, and prism.
- Buttons: light neutral primary, ghost icon buttons.
- Radii: 4, 6, and 8 px. Hairlines, no glow, no gradients.

STORY: Within one glance the player sees which comps are strong right now. Each row shows the tier, traits, the full board, and four honest stats. Comps without rank data show "—" and a "Giáo án" label. The player expands a row for stage boards and roll timing, then copies the code or opens it in Team Builder.

FIRST VIEWPORT: home at 1440×800.
- Season-tinted 56 px top bar with 5 nav groups, ⌘K search, and the patch selector.
- 40 px sub-nav: Giáo án, AI Rank, and Đã ghim, with freshness at the right.
- One-line sticky filter bar.
- Then at least 5 comp rows of about 84 px. Each row has a tier rail; the name over faded carry splash art; trait icons over 8–10 portraits with stars and items; four stat columns; four ghost icon actions on the right.

FORM: category standard played straight (owner took the standing exit before any roll). The bar is MetaTFT, TFT Academy, and tactics.tools. Signature move: faded carry splash art behind each comp's name block. seed: none (unavailable)

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Memorable moment

Scrolling the meta list reads like a lineup of champions, because each row shows its carry's splash art instead of an identical grey card.

## Unresolved

- Exact `--season-accent` value for Set 19: verify against the set key art in Phase 1.
- Whether the data supports Core/Flex unit grouping (tactics.tools pattern): check `MetaComp` in Phase 4.
