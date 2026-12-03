# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Broad public community of competitive Vietnamese Teamfight Tactics (TFT) players looking for fast, real-time meta analytics and in-match tactical guidance (a Vietnamese-first Tactics.tools / MetaTFT equivalent, evolved from an initial ~20-player Vietnamese group).

## Product Purpose

Provide a zero-cost ($0/month), cloud-native, Vietnamese-first TFT meta analytics and situational utility web application that pairs high-ELO (Challenger/Grandmaster) match telemetry across 4 regions (`vn2`, `kr`, `na1`, `euw1`) with natural Vietnamese strategic advice for fast Alt-Tab decisions during live matches.

## Positioning

- **Zero Riot Vanguard anti-cheat risk:** Strictly browser-based, with zero desktop `.exe`, memory reading, injection, or in-game overlay.
- **Vietnamese-first pro-esports intelligence:** Natural Vietnamese TFT terminology and editorial curation paired with automated Bayesian meta clustering and **"Bài Dị Leo Rank" (Spicy Off-Meta)** detection.
- **$0/month cloud-native architecture:** Built to run within Vercel Hobby, Supabase Free, and GitHub Actions Free limits.
- **Set-agnostic data engine:** Driven by `NEXT_PUBLIC_ACTIVE_SET_ID` rather than hardcoded set logic, keeping stats, mechanics, and entity lookups adaptable across TFT sets.

## Operating Context

- **Primary usage:** Desktop Alt-Tab companion during live TFT matches and mobile browser lookup between games.
- **Data cadence & caching:** 5-minute Next.js ISR (`revalidate = 300`), 30-minute GitHub Actions round-robin match crawler, CommunityDragon static entity sync, and 5m/30m Riot API serverless caching.
- **Editorial workflow:** Public read-only access for players, with a secret-key-protected `/admin` portal for curating Vietnamese comp names, tier overrides, pinned comps, board positioning, and tactical tips.

## Capabilities and Constraints

- **Implemented capabilities:**
  - Meta Comps Hub (`/`) with Bayesian tier scoring, Spicy Off-Meta flags, playstyle/region/tier filters, and collapsible 28-hex board & guide views.
  - 5-tab S–D Tier List Hub (`/tier-list`) covering comps, units, items, traits, and augments.
  - Smart Item Flex (`/items`) for real-time bench component crafting, comp matching, and carousel priority.
  - Interactive 28-Hex Team Planner (`/builder`) with Riot in-game Team Planner code import/export and URL-encoded Base64 sharing.
  - Set-Agnostic Encyclopedia (`/database`) with rolling odds, champion inspector, traits codex, and item codex.
  - Collab Flex Solver (`/collab`) and Unit Deep-Dive (`/units/[slug]`).
  - Multi-region Player Lookup & 5-axis playstyle radar (`/player`) with Challenger leaderboard.
  - Secret-key Vietnamese curation portal (`/admin`).
- **Technical & operational constraints:**
  - Strictly `$0/month` infrastructure budget (Vercel Hobby, Supabase Free 500MB, GitHub Actions Free).
  - Secrets (`RIOT_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_SECRET_KEY`) remain strictly server/script-side.
  - Primary UI in Vietnamese with an English (`EN`) language toggle; codebase and engineering docs in English.
  - No hardcoded set numbers or champion names in UI logic; dynamic mechanics are routed through `NEXT_PUBLIC_ACTIVE_SET_ID` (currently `TFT19` PBE).
- **Open / pending operational rollout:**
  - Live Vercel production deployment, manual Supabase SQL migrations (`002`–`006`), and GitHub Actions secret activation are pending manual execution.

## Brand Commitments

- **Product name:** **TFT Tool** (confirmed over `TFT.VN` for future product and brand work; note that the existing navbar currently displays `TFT.VN` and can be aligned in subsequent UI work).
- **Voice:** Concise, pro-esports Vietnamese telemetry tone using authentic Vietnamese TFT terminology, with an English language toggle.
- **Visual direction (owner, 3 Dec 2026):** Use an industry-standard look at MetaTFT, TFT Academy, and tactics.tools quality. Add three signature elements: faded carry splash art on comp rows, a per-set `--season-accent`, and community Vietnamese voice. Use Google Sans Flex as the only UI typeface. Use color only for cost, tier, and stat quality; red is not a brand accent.
- **Brand assets:** Pengu brand mark (`public/brand/logo-mark.png`) and custom Tier Crests (`public/brand/tier-s.png`, `tier-a.png`, `tier-b.png`, `tier-c.png`, `tier-d.png`, `tier-special.png`).

## Evidence on Hand

- **CommunityDragon static entities (`TFT19`):** 683 verified bilingual (VI/EN) rows covering 94 playable champions (`1g–7g`, including 36 unlockables), 47 traits, categorized items (including 16 Set 19 craftable emblems), and Set 19 augments.
- **Riot API Challenger/GM telemetry (`TFT18` baseline retained):** 46 ranked matches, 31 Bayesian-scored `meta_comps`, and 216 `entity_telemetry` rows (`TFT19` live crawl pending set launch/seeding).
- **Brand imagery:** `public/brand/logo-mark.png` and `public/brand/tier-*.png`.
- **Absences that must never be fabricated:** Do not invent winrates, placements, or deltas where telemetry does not exist (e.g., curated-only augments), do not fabricate set loot/RNG tables, and do not invent testimonials, customer quotes, or user counts beyond confirmed facts.

## Product Principles

1. **Zero Vanguard Risk First:** Every workflow stays 100% browser-based—never introduce native binaries, overlays, or client-side game memory hooks.
2. **Telemetry Honesty Over Filler:** Surface real Challenger/GM data with Bayesian smoothing and omit missing stats rather than fabricating winrates, deltas, or mechanic tables.
3. **Speed Under Alt-Tab Pressure:** Optimize for glanceable scanability, 5-minute ISR speed, and fast Vietnamese tactical decision-making mid-game.
4. **Set-Agnostic Longevity:** Keep schemas, resolvers, and UI driven by `NEXT_PUBLIC_ACTIVE_SET_ID` so new TFT sets deploy cleanly without rewrites.
5. **$0/Month Discipline:** Design caching, cron schedules, and data footprints to fit comfortably within free-tier quotas.
