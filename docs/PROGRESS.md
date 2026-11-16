# Project Progress Log

## Current Status Overview
- **Repository State:** Production-ready skeleton on `main` branch.
- **Runtime Environment:** Next.js 15.5+ App Router, React 19, TypeScript 5.8+ Strict Mode, Tailwind CSS v3.
- **Database Schema:** `supabase/migrations/001_init_schema.sql` fully deployed to Supabase PostgreSQL (`public.static_entities`, `public.processed_matches`, `public.meta_comps` with RLS).
- **Static Assets Synced:** 4,330 entities (91 champions, 36 traits, 2,365 items, 1,838 augments) synced with 100% success rate into Supabase `public.static_entities`.

---

## Completed Milestones
1. **Repository & UI Skeleton:**
   - Dark mode design system configured (`#0B0F19` canvas, `#131B2E` cards, `#1E293B` borders).
   - Reusable `ChampionIcon` with mandatory cost borders (1g slate, 2g emerald, 3g blue, 4g purple, 5g gold).
   - 28-Hex board positioning component (`HexBoard`) with odd-row offsets.
   - Expandable `CompCard` component implementing the two-tier accordion pattern.
   - Responsive `Navbar` with Vietnamese navigation labels (*Đội Hình Meta*, *Xoay Bài Theo Đồ*, *Tra Cứu*, *Xếp Đội Hình*, *Admin*).
2. **Single Source of Truth & Governance:**
   - `src/types/tft.ts` established as the strict TypeScript contract for all entities, boards, and comp structures.
   - `src/lib/adapters/set-mechanic.ts` decoupling Set 18 charms/anomalies and Set 19 unlockables from component hierarchy.
   - 6 core governance files created under `docs/` (`PRD.md`, `ARCHITECTURE.md`, `DESIGN.md`, `RULES.md`, `TASKS.md`, `PROGRESS.md`).
   - `AGENTS.md` upgraded as Master Orchestrator (36 lines) enforcing the 3-phase execution loop.
3. **Static Data Ingestion & Blocker Resolution (Task 1 Complete):**
   - **Root Cause Diagnosed:** Supabase Envoy gateway returned HTTP `555 Internal server error` during transient cold-starts and connection pauses on free tier instances.
   - **Resolution Implemented:**
     - Sanitized `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `src/lib/supabase/admin.ts`.
     - Added pre-flight diagnostic probe (`runDiagnosticProbe`) with exponential backoff retries (up to 5 attempts) to allow cold databases to warm up gracefully.
     - Implemented `Map<string, StaticEntity>` deduplication by `id` preventing PostgreSQL batch conflict exceptions.
     - Split data into chunks of 250 items with automated retry logic (`MAX_RETRIES = 3`).
   - **Verification:** Ran `npx tsx --env-file=.env scripts/sync-cdragon.ts` with 18/18 batches succeeding (`4,330/4,330` rows verified via `select count(*)`).

---

## Next Immediate Action
- **Task 2:** Configure Riot API Key & verify `scripts/crawl-meta.ts` (Round-Robin crawling across `vn2`, `kr`, `na1`, and `euw1` + Jaccard similarity clustering + Spicy Off-Meta flag).
