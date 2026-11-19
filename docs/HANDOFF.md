# Session Handoff — TFT Tool (Set 19 / `TFT19`)

**Generated:** `2026-11-19 13:04 (+07)`
**Branch:** `main` (`HEAD`: `9b18e24` — `update set19`)
**Deployment Status:** Local-only (not pushed or deployed to Vercel/GitHub Actions yet)

---

## 1. Snapshot & Working Tree State

- **Active Set:** `TFT19` (*"Nhạc Hội Muôn Màu / Prismatic Tour"*, patch `19.1 PBE`)
- **Supabase Static Entities (`TFT19`):** **688** clean bilingual rows synced via `scripts/sync-cdragon.ts`:
  - `94` Champions (`58` standard, `36` unlockable, `1g–7g` including `4` 7-cost units)
  - `47` Traits (`14` Bands, `19` Solo Unique, `14` Support Classes)
  - `152` Items (`10` components, `39` craftable/Tactician, `16` Set 19 emblems, `30` Ornn artifacts, `42` radiant, `15` support)
  - `395` Augments (incl. `5` Prismatic Quests & exact `6` Hero Augments; `0` `_Item$` dummy leaks, `0` Set 18 leftovers)
- **Uncommitted Local Files (Task 5 + Docs Handoff):**
  - `supabase/migrations/003_curated_tiers.sql` (new)
  - `src/lib/tier-list/tier-data.ts` (new)
  - `src/app/api/admin/tiers/route.ts` (new)
  - `src/components/tier-list/TierRowBoard.tsx` (new)
  - `src/components/tier-list/TierEntityTile.tsx` (new)
  - `src/components/tier-list/TierCompTile.tsx` (new)
  - `src/components/tier-list/DeltaBadge.tsx` (new)
  - `src/components/tier-list/TierTelemetryTable.tsx` (new)
  - `src/components/tier-list/TierListClientHub.tsx` (new)
  - `src/components/tier-list/AdminQuickTierBar.tsx` (new)
  - `src/app/tier-list/page.tsx` (modified — replaces legacy 3-tab shell)
  - `docs/PROGRESS.md` (updated — Milestone 25)
  - `docs/TASKS.md` (updated — Task 20)
  - `docs/HANDOFF.md` (this file)
  - *(Note: Legacy `src/components/meta/TierListClient.tsx` is unreferenced and left untouched for safe cleanup after QA.)*

---

## 2. Just Completed — Task 5 (Set 19 Tier List Hub `/tier-list`)

Executed via 4 disjoint specialist agents + read-only verifier (`verifier`):

1. **Data Layer, `Delta` Engine & Curated API:**
   - `supabase/migrations/003_curated_tiers.sql`: Idempotent `public.curated_tiers` table (`PK (entity_id, set_id)`, `tier CHECK ('S'..'D')`, `stage_tags`, bilingual `notes_vi`/`notes_en`, RLS `Public Read` + `Service Role All`, `updated_at` trigger).
   - `src/lib/tier-list/tier-data.ts`: Strict no-`any`, client-safe `loadTierListHubData('TFT19')` paginating `static_entities` (safely omitting `name_en` from `.select()` to prevent Postgres `42703` until `002` runs), joining `meta_comps`, `entity_telemetry`, and `curated_tiers`, computing `placement_delta` against weighted global mean (`4.50` PBE baseline fallback), categorizing Set 19 Augments (`silver`, `gold`, `prismatic`, `prismatic_quest`, `hero_augment`), and enforcing **zero fake Challenger winrates/deltas on Augments**.
   - `src/app/api/admin/tiers/route.ts`: `GET` + protected `POST` verified via `crypto.timingSafeEqual` against `x-admin-key` (`ADMIN_SECRET_KEY`), upserting `curated_tiers` (degrading gracefully with `migrationPending: true` if `003` is not yet applied), syncing to `meta_comps.tier_override` or `static_entities.mechanics` (so Right Wing `W3` stays aligned), and invalidating `/tier-list`, `/`, and layout ISR caches.
2. **S–D Swimlanes & Dense Telemetry Table:**
   - `TierRowBoard.tsx`: 5 horizontal `S / A / B / C / D` pastel swimlanes with fixed left tier rail and dense flex-wrap track.
   - `TierEntityTile.tsx`: `64px` laser-aligned tile wrapped in `<EntityTrigger>`, `48x48` icon on `--bg-slot`, `1g–7g` cost borders (`--cost-7` Prismatic Diamond frame for 7-cost units), corner `🔒` unlock badge, `#1 BiS` mini-icon or delta dot (omitted on Augments).
   - `TierCompTile.tsx`: `260px` Alt-Tab card with `Ghim` to Left Wing `W1` (`usePinnedComps`) and 1-click `Copy Mã` (Team Planner Code).
   - `DeltaBadge.tsx` + `TierTelemetryTable.tsx`: Sticky `--bg-elevated` header, instant client-side sort on every column across all 5 tabs, and honest 5-column curated Augment view.
3. **5-Tab Unified Hub & Admin QuickRank:**
   - `src/app/tier-list/page.tsx` + `TierListClientHub.tsx` + `AdminQuickTierBar.tsx`: `?tab=comps|units|items|traits|augments` URL sync wrapped cleanly in `<Suspense>`, `Lưới S-D` | `Bảng Số Liệu` switcher, instant accent-folded search, contextual sub-filters (`7g`, `🔒 Chỉ Tướng Mở Khóa`, Trait select, Set 19 Emblems, `14 Bands` / `Solo` / `14 Classes`, Augment stages + `Nhiệm Vụ Kim Cương` & `Lõi Anh Hùng`), and discreet 1-click Admin S–D reassignment.
4. **Verification Results (Observed via `verifier` on the 11 Task 5 code files):**
   - `npx tsc --noEmit` → exit `0` (0 errors, 0 `any`).
   - `npm run build` → exit `0` (`✓ 11/11` pages compiled cleanly, `/tier-list` 17.5 kB ISR 5m, `/api/admin/tiers` Dynamic, 0 `useSearchParams()` Suspense errors).
   - Runtime checks → `comps: 8`, `units: 94` (`36` unlockables, `4` 7g), `items: 150` (`36` craftables, `16` Set 19 emblems), `traits: 47` (`14` band / `19` solo / `14` class), `augments: 388` (`5` `prismatic_quest`, `6` `hero_augment`, `0` fake stat fields), `0` Set 18 leaks, `0` `@...@`/`{hash}` leaks, `/api/admin/tiers` `401`/`200`/`400` verified.

---

## 3. Required Manual User Actions (Before Next Session QA / Deploy)

1. **Apply SQL Migrations in Supabase SQL Editor (1-time manual step):**
   - Run `supabase/migrations/002_telemetry_and_bilingual.sql` (if not yet applied on remote Supabase) — adds `static_entities.name_en`, `processed_matches.(game_version, raw_participants)`, `meta_comps` `'D'` override, and `public.entity_telemetry`.
   - Run `supabase/migrations/003_curated_tiers.sql` — creates `public.curated_tiers` + RLS policies so `/tier-list` Admin QuickRank S–D overrides persist permanently.
2. **Refresh Riot Dev API Key (when crawling live matches or testing `/player`):**
   - Regenerate `RIOT_API_KEY` at `developer.riotgames.com` and update `.env` (current 24h dev key expired previously with HTTP 401).

---

## 4. Exact Next Steps Backlog (Priority Order)

1. **Local Interactive & Visual QA (`npm run dev`):**
   - Inspect `/tier-list` across Dark (*Smoked Basalt*) & Light (*Cream Stone*) themes and `VI <-> EN` toggle (verify **zero layout shift**, no clipped headers, `7g` diamond frames, `🔒` unlock badges, `<EntityTrigger>` tooltips, W1 Pin, Copy Code, and AdminQuickTierBar S–D sync with Right Wing `W3`).
   - Also spot-check `/`, `/items`, `/database`, `/builder`, and `/player` after Set 19 sync.
2. **Seed / Crawl Set 19 Meta Data:**
   - Once `002` + `003` SQL migrations are applied in Supabase, run `npm run seed:tft19` (and `npx tsx --env-file=.env scripts/crawl-meta.ts` when live Set 19 ladder matches + fresh `RIOT_API_KEY` are available).
3. **Final Set 19 Cleanup & Polish:**
   - Check `src/lib/adapters/team-planner-code.ts` against Set 19 champion hex planner IDs once CDragon publishes official `sets["19"]` planner codes.
   - Remove unreferenced legacy `src/components/meta/TierListClient.tsx` if confirmed obsolete after QA.
4. **Commit & Task 7 (Deployment & Automation):**
   - Review `git status` / `git diff`, commit verified local Set 19 + Task 5 changes on `main`.
   - Configure GitHub Actions repository secrets (`RIOT_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`), verify 30-minute crawler workflow, and deploy frontend to Vercel.

---

## 5. Non-Negotiable Architectural Guardrails

- **Design Tokens:** Strictly Cream Stone (`#F0EEE9` / `#FAF9F6` / `#E5E2DC`) & Smoked Basalt (`#131519` / `#1B1E24` / `#101216`) + Muted Jade (`#0F766E` / `#2DD4BF`) + pastel `--tier-s`..`--tier-d` + `--cost-7`. Zero neon halos, zero emoji clutter in stats/headers, zero hardcoded dark slots.
- **Data Honesty:** NEVER fabricate Challenger winrates/avg placement/delta for Augments; keep `top4_rate` / `win_rate` on `0..100` scale (never `* 100`).
- **Query Safety:** Never select `name_en` directly from `static_entities` unless `002` migration is verified live; read `entity.name_en ?? entity.mechanics?.name_en ?? entity.name`.
- **Verification Gate:** Always run `npx tsc --noEmit` and `npm run build` cleanly before closing a session, and synchronize `docs/TASKS.md` + `docs/PROGRESS.md`.

---

## 6. Ready-to-Paste Resume Prompt (Use When Weekly Quota Resets)

```text
Đọc `AGENTS.md`, `docs/HANDOFF.md`, `docs/PROGRESS.md`, và `docs/TASKS.md` để nắm toàn bộ trạng thái hiện tại của TFT Tool (Set 19 / `TFT19`).

Mục tiêu phiên làm việc này (chỉ chạy local trước khi deploy Task 7):
1. Kiểm tra lại `git status`, xác nhận đã apply `supabase/migrations/002_telemetry_and_bilingual.sql` và `supabase/migrations/003_curated_tiers.sql` chưa (hỏi/nhắc tôi nếu còn thiếu).
2. Chạy `npm run dev` và QA trực tiếp bằng trình duyệt (hoặc script + browser subagent) toàn bộ trang `/tier-list` (5 tab: Đội Hình, Tướng 1g–7g + 🔒 Mở Khóa, Trang Bị & Ấn, Tộc Hệ, Lõi Nâng Cấp curated S–D; chuyển Lưới S–D <-> Bảng Số Liệu; Light Cream Stone <-> Dark Smoked Basalt; VI <-> EN zero layout shift; tooltip hover; Ghim W1; Copy Mã; AdminQuickTierBar đồng bộ với Right Wing W3) và fix nếu có bug UI/data.
3. Chạy `npm run seed:tft19` (hoặc `crawl:meta` nếu tôi đã cập nhật `RIOT_API_KEY` mới), dọn file legacy `src/components/meta/TierListClient.tsx` nếu không còn dùng, chạy `npx tsc --noEmit` + `npm run build` (0 lỗi), rồi cập nhật `docs/PROGRESS.md` & `docs/TASKS.md` trước khi chuẩn bị commit và Task 7 (Deploy Vercel + GitHub Actions).
```
