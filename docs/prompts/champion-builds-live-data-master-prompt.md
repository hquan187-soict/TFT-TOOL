# Codex Master Prompt: Champion Builds (live Riot data, MetaTFT-depth stats)

> Owner: hquan187 · Written 9 Dec 2026 · Reviewer: Claude (acceptance review before any commit)
> Branch: `feat/champion-builds-live` (create from `main`). **Do not commit, push, or open a PR.** Stop after Phase 8 and hand off.

---

## 0. Read first (mandatory)

1. `AGENTS.md`, `docs/PROGRESS.md`, `docs/TASKS.md` (session protocol).
2. `DESIGN.md` + `.impeccable/design.json` (tokens, tier colors, stat-quality rule, no text < 11 px, Google Sans Flex, `tabular-nums`).
3. `src/types/tft.ts` (single source of truth for types).
4. `scripts/kaggle/train_meta_v2.py` CELL 1–5B (crawler, parser, `StaticEntityCatalog`, `build_entity_telemetry`, `report_sync_status`, `supabase_request`).
5. `.github/workflows/update-tft-meta.yml`.
6. `src/components/layout/Navbar.tsx`, `FloatingTools.tsx`, `FloatingToolLauncher.tsx`, `src/components/items/ChampionBuildLookup.tsx`, `src/app/units/[slug]/*`, `src/lib/i18n.ts`.
7. `src/lib/data/patches/tft19-releases.json` (micro-patch labels and publish dates).
8. Before touching `@supabase/supabase-js` or Next.js caching APIs, query `context7` (`resolve-library-id` → `query-docs`).

## 1. Goal

1. **Navbar:** add a top-level desktop group **"Đồ theo tướng" / "Champion Builds"** placed **between "Dữ liệu" (Database) and "Người chơi" (Player)**.
2. **Data:** the existing daily GitHub Action (`update-tft-meta.yml`, one run at 03:00 VN) also produces per-champion item/build statistics from the same crawled ranked matches, now using the owner's **Riot Personal API Key** (does not expire).
3. **UI:** a champion list page, a champion detail page, and an item detail page with the same information depth as the reference screenshots (MetaTFT). Rebuild the layout and stats in this app's own design system. Do not copy MetaTFT branding, art, or CSS.

## 2. Hard constraints

- $0 budget: Vercel Hobby, Supabase Free (500 MB DB), GitHub Free **private repo = 2,000 Actions minutes/month**. Every design choice below exists to stay inside these limits.
- No placeholder numbers. If a stat is not available from Riot data, show "—" or omit the section. **Never invent positions, stage win rates, or fake trends.**
- Set-agnostic: no hardcoded set numbers or champion names. Use `NEXT_PUBLIC_ACTIVE_SET_ID`, `static_entities`, and `tft{N}-releases.json` resolved from the active set.
- Every champion icon renders its cost border (use `ChampionIcon`).
- Secrets (`RIOT_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) stay in Actions/server only. The web app reads public tables via the anon key under RLS.
- TypeScript strict, no `any`. UI copy in Vietnamese plus English (both via `i18n.ts` / `isEn`), code and docs in English.
- After editing `train_meta_v2.py`, run `python scripts/kaggle/sync_notebook.py` so `TFT-Meta-AI-v1.ipynb` stays in sync (CI checks `--check`).

## 3. What Riot data can and cannot provide (read carefully)

| Reference screenshot feature | Source | Decision |
|---|---|---|
| Avg placement, win rate (top-1), top-4, frequency, pick rate | match-v1 `participants[].units[]` | **Build it** |
| Builds (1/2/3-item combos), item copies ("2nd X", "3rd X") | `units[].itemNames` | **Build it** (completed items only) |
| Star filter (1★/2★/3★), star distribution ("Phân bổ cấp độ") | `units[].tier` | **Build it** |
| Patch filter + "vs 19.1b" delta | `game_datetime` + `tft19-releases.json` | **Build it** (see §5.3) |
| Rank filter ("Bạch Kim+", "Lục Bảo+") | Not in match-v1 | **Approximate** from league ladders, see §5.4. Label it as an estimate in the info tooltip |
| Days filter (1/3/7 days) | `game_datetime` | **Build it** from daily rows |
| Comps containing champion ("Đội hình" tab) | existing `meta_comps` | **Build it** (reuse) |
| Trends ("Xu hướng") | daily rows history | **Build it** (only days that exist) |
| **Board position ("Vị trí")** | **Not in Riot API** (MetaTFT gets it from its desktop app) | **No stats.** Reuse `UnitPositioningMap` as a range-based suggestion, captioned "Gợi ý theo tầm đánh, không phải số liệu trận" / "Suggested from attack range, not match data" |
| **Stage performance ("Hiệu suất theo giai đoạn")** on item page | **Not in Riot API** | **Omit the section entirely** |

## 4. Metric definitions (implement exactly, unit-test each)

Let a **unit instance** = one champion on one participant's final board (a board with two copies counts two instances). Only units passing `is_playable_unit` with canonical IDs (`catalog.canonical_id`) count. Only ranked queue 1100, ≥ 900 s, 8 participants (existing filters).

- `boards_total` = number of participant boards in scope (= matches × 8). Header "Số đội hình đã phân tích".
- **Tần suất (count)** = unit instances of the champion in scope.
- **Tần suất (%) on list page** = instances / `boards_total` × 100.
- **Tần suất (%) on build/item rows** = rows' instances / champion's instances (same filters) × 100.
- **Tỷ lệ chọn (pick rate)** = instances / matches (average copies per lobby, e.g. 0.96). Delta vs previous micro-patch.
- **Hạng TB** = mean placement. **Tỷ lệ thắng** = share with placement = 1. Keep top-4 for tooltips.
- **Biến động thứ hạng (delta)** = avg placement of the row − avg placement of the champion **under the same filters**. Negative = better (Good Jade), positive = worse (Bad Coral). Show 2 decimals with explicit sign.
- **Items:** count **completed items only**. Components never form a build. Radiant, artifacts, emblems, trait items, and support items are completed items with a category from `classify_item`. A build key = sorted completed item IDs joined by `|` (`""` = no completed items).
- **Item copies:** on the Items tab, a unit holding 2 copies of X counts once for "X" and once for "2nd X" (MetaTFT semantics). The `x2` / `x3` badge sits on the icon.
- **Build sizes ("?", "??", "???")**: size k shows every k-item subset of each instance's completed items (a 3-item unit contributes 3 singles, 3 pairs, 1 triple). Chips are multi-select. Default = "???" only.
- **Tier (S/A/B/C/D)**: pure function `computeRowTier(rows)` in `src/lib/champion-builds/tier.ts`:
  - conservative score `c = delta + 2.25 / sqrt(n)` (2.25 ≈ placement standard deviation, z = 1);
  - rows with `n < minSample` get no tier (show "—");
  - rank the remaining rows by `c` and assign percentiles: S ≤ 12 %, A ≤ 30 %, B ≤ 60 %, C ≤ 85 %, D rest;
  - the **champion list** tier instead uses the same thresholds as Python `entity_telemetry_tier(avg_placement, games)`, ported to TS with a shared fixture test so both agree.
- **Hạng TB color** follows DESIGN.md stat quality: ≤ 4.10 good, ≥ 4.50 poor, otherwise plain.
- **minSample** default: builds/items `n ≥ 3`; a toggle "Hiện mẫu nhỏ" shows all. Rows with `n < 10` render in muted text.
- **Low-sample warning:** if champion instances in scope < 200, show a `TriangleAlert` icon after the filter row with tooltip "Mẫu nhỏ — số liệu dao động mạnh".

## 5. Data pipeline (Python, inside the existing daily workflow)

### 5.1 Personal key + faster, cheaper crawl

1. Error text in `RiotKeyExpiredError` / `report_sync_status` must stop saying "Kaggle" and must say: "RIOT_API_KEY không hợp lệ hoặc đã bị thu hồi. Cập nhật secret RIOT_API_KEY trong GitHub → Settings → Secrets and variables → Actions."
2. Riot app rate limits apply **per routing host** (`vn2`, `kr`, `na1`, `euw1`, `sea`, `asia`, `americas`, `europe` are each separate). Replace the single shared `DualWindowRateLimiter` with a `HostRateLimiter` registry: one `DualWindowRateLimiter(19, 98)` per host. Keep the 429 handling and read `Retry-After` and `X-Rate-Limit-Type`. Use the Riot headers `X-App-Rate-Limit` / `X-App-Rate-Limit-Count` when present to tighten (never loosen) the local limits.
3. Crawl regions **in parallel**: one worker thread per region (`ThreadPoolExecutor(max_workers=len(regions))`), each with its own `requests.Session`. Only the main thread writes `matches_raw.jsonl` / `skipped_match_ids.txt` (workers push to a `queue.Queue`). Keep the region interleaving guarantee so a mid-run stop still leaves a multi-region sample.
4. Add a **crawl time budget**: env `CRAWL_TIME_BUDGET_MIN` (default `25`). When elapsed time reaches the budget, stop fetching, flush, and continue to training with what is saved (same path as the current safe stop). This replaces "job killed by timeout = lose everything".
5. ~~Preflight key check~~ **Already done by Claude** in the workflow (step "Preflight Riot API key", before Python setup). Do not duplicate it in Python.
6. Keep match dedup by `match_id` across regions (already true).

### 5.2 Persist crawl metadata per match

When writing a match line to `matches_raw.jsonl`, add a top-level key `"_tool": {"seed_tier": "MASTER", "seed_region": "kr", "crawled_at": <ms>}`. Old lines without `_tool` stay valid (see §5.4 fallback). `prune_checkpoint` and `load_existing_checkpoint` must ignore `_tool`.

### 5.3 Micro-patch label per match

- New helper `load_release_labels(set_number) -> List[(label, base_patch, published_date)]` reading `src/lib/data/patches/tft{set}-releases.json` (path resolved from repo root; if missing → every match gets `label = base patch`).
- `micro_patch_label(game_datetime_ms, base_patch)`: the latest release whose `basePatch == base_patch` and whose publish date is **strictly before** the match's UTC date. Matches played **on** a publish date (UTC) get label `"transition"`. Riot rolls mid-patches out region by region, so transition matches count only in the base-patch scope (e.g. "19.1 (toàn bộ)") and are excluded from both micro-patch scopes. This keeps the "vs 19.1B" comparison clean.
- Unit tests: before first B date → `19.1`; on B date → `transition`; after → `19.1B`; after C → `19.1C`.
- Note for the owner: labels update only after the Live Static Sync PR updating `tft19-releases.json` is merged into `main`.

### 5.4 Rank band per match (estimate, zero extra Riot calls)

1. While seeding, build `tier_by_puuid` from **every league entry already fetched** (challenger/GM/master full lists + division pages). Always fetch all three apex lists plus Diamond I–IV page 1 per region **before** the early-return in `build_ranked_match_queue` (≈ 7 platform calls per region; platform hosts are separate from match hosts, so match fetching is unaffected).
2. Persist it to `WORK_DIR/player_tiers.json` (`{puuid: [tier, updated_ms]}`, entries older than 14 days dropped) and add it to the Actions cache paths so it grows across runs.
3. `lobby_band(match)`: map known participants' tiers to ordinals; if ≥ 3 participants are known, use the **median**; otherwise use `_tool.seed_tier`; otherwise `"unknown"`.
4. Store **disjoint** bands: `master_plus` (Master/GM/Challenger), `diamond`, `emerald`, `platinum`, `gold`, `unknown`. Cumulative UI filters are sums: "Cao Thủ+" = master_plus; "Kim Cương+" = master_plus + diamond; "Lục Bảo+" = everything down to emerald **plus unknown** (unknown boards come only from the seeded ladder, which already starts at the floor). The options shown are derived from `SEED_RANK_FLOOR`, never hardcoded.
5. The info tooltip next to the rank filter explains: "Bậc ước tính theo trung vị rank người chơi đã biết trong trận" / "Estimated from the median known rank in the lobby".

### 5.5 New CELL 4C: daily champion build aggregates

Add `build_champion_build_daily(df, parsed_units, catalog, set_id, base_patch) -> List[Row]` grouping by `(stat_date UTC, micro_patch_label, rank_band, champion_id)`:

```
row = {
  set_id, stat_date, base_patch, patch_label, rank_band, champion_id,
  matches,           # distinct match_ids containing the champion (for pick rate use day totals)
  instances, sum_place, top4, top1,
  stars:  {"1": [n,sum,top4,top1], "2": [...], "3": [...]},
  items:  [[item_id, copy_index(1|2|3), star, n, sum, top4, top1], ...],   # single items incl. "2nd/3rd" copies, split by star
  builds: [[star, "itemA|itemB|itemC", n, sum, top4, top1], ...],          # FULL completed-item sets only (subsets are expanded on read)
}
```

Plus one totals row per `(stat_date, patch_label, rank_band)` with `champion_id = "__totals__"`, `matches`, and `instances = boards` (participant boards).

Rules:
- `stat_date` = UTC date of `game_datetime`.
- Store builds **without pruning** (additivity matters when the web merges 7 days). Round nothing; `sum` is an integer sum of placements.
- Log unresolved item/champion IDs into the sync summary (`summary.champion_builds.unresolved`).
- Cross-check: per champion over the whole window, `instances` and avg placement must equal what `build_entity_telemetry` computes for the same unit within 0.01 (adjusted for per-instance vs per-board counting). Assert in tests and print a warning in the run.

### 5.6 Upload rules (CELL 5)

- Upsert into `champion_build_daily` with `Prefer: resolution=merge-duplicates`, in batches of ≤ 200 rows.
- **Monotonic rule:** for an existing `(set_id, stat_date, patch_label, rank_band, champion_id)` key, only overwrite if the new `instances` ≥ stored `instances`. The checkpoint prunes old matches, so a recomputed older day can shrink; never let it. Implement by fetching stored `(key, instances)` for the affected dates first, then filtering.
- Retention: delete rows with `stat_date < today − 21 days` **unless** `base_patch` is the current base patch or the immediately previous one (needed for "vs previous patch").
- Only write when `PUSH_TO_SUPABASE` and the existing `MIN_MATCHES_TO_PUBLISH` gate pass. A failure here must **not** fail the comps publish. Log it and set `summary.champion_builds.error`.
- `report_sync_status(...)` summary gains `champion_builds: {rows, days, bands, boards, unresolved, error}`.
- Write `WORK_DIR/champion_build_daily.json` (gzip OK) for the workflow artifact.

### 5.7 Python tests (`scripts/kaggle/test_meta_pipeline.py`)

Add a `ChampionBuildDailyTests` class using a 3-match in-memory fixture:
components excluded; item key sorted; copies → "2nd"; 3★ split; band assignment (≥ 3 known → median, else seed, else unknown); micro-patch labels incl. `transition`; totals row boards = participants; monotonic upsert filter; retention date math; parallel limiter keyed by host (two hosts do not block each other); `_tool` ignored by prune/load.

## 6. Database: `supabase/migrations/010_champion_build_daily.sql`

```sql
CREATE TABLE IF NOT EXISTS public.champion_build_daily (
  set_id       TEXT    NOT NULL,
  stat_date    DATE    NOT NULL,
  base_patch   TEXT    NOT NULL,
  patch_label  TEXT    NOT NULL,          -- '19.1', '19.1B', '19.1C', 'transition'
  rank_band    TEXT    NOT NULL CHECK (rank_band IN ('master_plus','diamond','emerald','platinum','gold','unknown')),
  champion_id  TEXT    NOT NULL,          -- canonical id or '__totals__'
  matches      INT     NOT NULL DEFAULT 0,
  instances    INT     NOT NULL DEFAULT 0,
  sum_place    INT     NOT NULL DEFAULT 0,
  top4         INT     NOT NULL DEFAULT 0,
  top1         INT     NOT NULL DEFAULT 0,
  stars        JSONB   NOT NULL DEFAULT '{}'::jsonb,
  items        JSONB   NOT NULL DEFAULT '[]'::jsonb,
  builds       JSONB   NOT NULL DEFAULT '[]'::jsonb,
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (set_id, stat_date, patch_label, rank_band, champion_id),
  CONSTRAINT cbd_items_array  CHECK (jsonb_typeof(items)  = 'array'),
  CONSTRAINT cbd_builds_array CHECK (jsonb_typeof(builds) = 'array'),
  CONSTRAINT cbd_stars_object CHECK (jsonb_typeof(stars)  = 'object')
);
CREATE INDEX IF NOT EXISTS cbd_champion_idx ON public.champion_build_daily (set_id, champion_id, stat_date DESC);
CREATE INDEX IF NOT EXISTS cbd_patch_idx    ON public.champion_build_daily (set_id, base_patch, patch_label, stat_date DESC);
```

RLS and grants must copy `008_meta_tier_list.sql` exactly: drop old policies, revoke from PUBLIC/anon/authenticated, grant SELECT to anon/authenticated, grant ALL to service_role, and add the two policies. Add a commented size-check query at the bottom:
`SELECT pg_size_pretty(pg_total_relation_size('public.champion_build_daily'));`
Target: < 120 MB at steady state. If the run log shows more, lower retention before anything else.

## 7. Web data layer (`src/lib/champion-builds/`)

Types go in `src/types/tft.ts`: `ChampionBuildDailyRow`, `BuildAgg`, `BuildRow`, `ItemUsageRow`, `ChampionSummaryRow`, `ChampionBuildFilters`, `RankBandFilter`, `ChampionBuildScope`.

Modules (pure functions separated from I/O):

- `queries.ts` (server-only, `import 'server-only'`): Supabase reads wrapped in `unstable_cache` with tag `champion-builds` and `revalidate: 3600`.
  - `getBuildScopes(setId)` → available base patches, micro labels, latest `stat_date`, `updated_at`.
  - `getChampionSummaries(setId, filters)` → selects **only** `champion_id, instances, sum_place, top4, top1, matches, items` (never `builds`), merged across dates/bands.
  - `getChampionDetailRows(setId, championId, filters)` → full rows for one champion + matching `__totals__` rows.
  - `getItemUsage(setId, itemId, filters)` → `champion_id, items` for all champions; filters by item in TS.
  - Page through PostgREST with `.range()` so there is never a silent 1,000-row cap.
- `merge.ts`: `mergeDailyRows`, `expandBuildSubsets(builds, sizes)`, `applyStarFilter`, `applyArtifactToggle`, `applyItemFilter(category | itemIds)`, `computeDeltas`, `toItemUsageRows` (incl. copy index → "2nd"/"3rd").
- `tier.ts`: `computeRowTier`, `championListTier` (see §4).
- `labels.ts`: VI/EN labels for bands, scopes, ordinals ("2nd"→"Thứ 2"? **No.** Keep the "x2"/"x3" icon badge and write "2 × {item}" in VI and "2nd {item}" in EN).

Filter model (URL search params, shareable): `?patch=19.1C&days=3&rank=diamond_plus&stars=2,3&sizes=3&artifacts=1&items=<id,...>&sort=avg&dir=asc`.
- `patch`: current micro label (default), previous labels, base patch "19.1 (toàn bộ)".
- `days`: `1 | 3 | 7 | all`, counted back from the latest `stat_date` inside the chosen patch scope.
- Detail pages filter stars/sizes/artifacts/items **client-side** on the merged payload (no refetch). Patch/days/rank changes go through the URL (server refetch, cached).

Tests: `scripts/test-champion-builds.ts` (add to `npm test`). Cover merge additivity (merging day A + day B equals aggregating both raw), subset expansion counts, delta sign, tier percentiles + "—" under minSample, artifact toggle, item category filter, copy rows, band cumulative sums, days window math, and Python/TS `championListTier` parity using a shared JSON fixture in `scripts/fixtures/champion-builds/`.

Data invariants script: `scripts/verify-champion-builds.ts` (manual, reads Supabase with anon key). For one scope it checks: Σ star n = instances; Σ full-build n = instances; Σ champions instances / boards ∈ [6, 10]; every `champion_id` resolves in `static_entities`; no negative counts. It prints a pass/fail table. The owner runs it after the first real workflow run.

## 8. Routes & UI

Routes (all `export const revalidate = 3600`, metadata in VI with EN alternates like `/units/[slug]`):

| Route | Purpose | Reference screenshot |
|---|---|---|
| `/builds` | Champion tier list | 1 |
| `/builds/[slug]` | Champion detail with tabs | 2–7 |
| `/builds/items/[slug]` | Item detail | 8 |

Slugs reuse `normalizeEntitySlug` / `resolveUnit` / the item resolver. An unknown slug → `notFound()` (HTTP 404). A set without data → page renders with an empty state "Chưa có dữ liệu cho phiên bản này" and the last update time; never fake rows.

### 8.1 Navbar & entry points

- `Navbar.tsx` `NAV_GROUPS`: insert `{ labelKey: 'nav_champion_builds', icon: Swords, desktopOnly: true, links: [{ href: '/builds', labelKey: 'nav_champion_builds' }] }` **between the `nav_database` and `nav_player` entries**. The mobile bottom bar keeps its five tabs; add `{ href: '/builds', labelKey: 'nav_champion_builds', mobileOnly: true }` to the Tools menu, like Rewards/Collab.
- `i18n.ts`: `nav_champion_builds: 'Đồ theo tướng'` / `'Champion Builds'`.
- Check the header at 1024 px and 1280 px: no wrap, no overflow (Rewards needed a compact label at 1024 px; apply the same if needed).
- `CommandPalette`: add "Đồ theo tướng" and one entry per champion → `/builds/[slug]`.
- Floating tool "Đồ theo tướng" (`ChampionBuildLookup`): when live data exists, show the champion's top 3 builds (3-item, current patch, 3 days, default rank) with avg placement and n, plus a "Xem chi tiết →" link to `/builds/[slug]`. Fall back to the current reference builds **only** when the champion has no live rows, labelled "Tham khảo (chưa có số liệu trận)". Load data via the existing `/api/floating-tools` route (add `source=builds&champion=<id>`), not by shipping all builds to the shell.
- `/units/[slug]`: add a link "Số liệu trang bị →" to `/builds/[slug]`.
- `DESIGN.md` nav section says "Five groups"; update the sentence to mention the desktop-only direct links (Rewards, Collab, Champion Builds).

### 8.2 Shared pieces

- `PageHeader` row: H1, one muted meta line, and a right-aligned box "Cập nhật: {relative time} · Đội hình đã phân tích: {boards_total}". Use the locale number format (`56.440` in VI, `56,440` in EN).
- `BuildFilterBar` (sticky, one line on desktop, horizontal scroll on phones): rank select (with info tooltip), patch select, days select, and on detail tabs the star chips (★ / ★★ / ★★★, multi), size chips (? / ?? / ???, multi), the artifact `Switch` "Trang bị tạo tác", and the "Bộ lọc" combobox (categories: Ấn tộc/hệ, Trang bị ánh sáng, Tạo tác, Trang bị thường, Trang bị hỗ trợ, then each item with icon and search). Reuse `CustomSelect`, `CostFilter`, `Tabs`, `ItemIcon`, `ChampionIcon`, `TierCrest`/tier cell, `DeltaBadge`, `StatCell`.
- `StatsTable`: sortable headers (`aria-sort`), sticky header, tabular numbers, 40 px rows, 50 rows then "Xem thêm", and keyboard-focusable rows that link to detail. Tier cell = DESIGN.md 28 px tier cell with dark text.
- Delta formatting: `-0.98` good (Jade) and `+0.21` bad (Coral). Pick-rate deltas use ▲/▼ with "vs {prev label}".

### 8.3 `/builds` (screenshot 1)

Title "Phân hạng tướng ĐTCL" / "TFT Champion Tier List"; subtitle uses the set number from config. Filters: rank, patch, days, cost chips 1–5, search (diacritic-folded via `foldDiacritics`). Columns: Tướng (icon + name), Bậc, Hạng TB, Tỷ lệ thắng, Tần suất (count + % muted), Trang bị phổ biến (top 5 single items by usage, 24 px icons with tooltips). Default sort: Hạng TB ascending. Row click → `/builds/[slug]`.

### 8.4 `/builds/[slug]` (screenshots 2–7)

Layout: left column 280 px (sticky on desktop), main column fluid. Stack on < 1024 px.

Left column:
1. Champion card: splash/icon, name, cost, traits (TraitIcon), role label from static data, Kỹ năng / Số liệu tabs reusing the ability renderer from `UnitDetailClient` (do not duplicate it; extract a shared component if needed).
2. "Số liệu {Tên}": Hạng TB and Tỷ lệ chọn with delta vs the previous micro-patch (hidden when there are no previous-label rows).
3. "Vị trí": `UnitPositioningMap` with the caption from §3.
4. "Phân bổ cấp sao" / "Star distribution": three horizontal bars (1★/2★/3★), each with avg placement (stat-quality color) and share %.

Main column:
1. Two cards side by side: **"Lối chơi đề xuất"** (top 5 three-item builds by conservative score `c` with n ≥ max(10, 0.5 % of instances); columns: icons, Hạng TB, Biến động, Tỷ lệ sử dụng) and **"Trang bị hàng đầu"** (top 5 single items by usage share; same columns). Each card has one generated sentence (template, VI/EN) naming the items, e.g. "Lối chơi tốt nhất cho {Tên} là {A}, {B}, {C}. Phổ biến nhất là {X}, {Y}, {Z}." Names come from static data.
2. Tabs: **Lối chơi** · **Trang bị** · **Vị trí** · **Đội hình** · **Xu hướng** (`?tab=` in URL).
   - Lối chơi: filter bar + builds table (Build icons, Bậc, Hạng TB, Biến động thứ hạng, Tỷ lệ thắng, Tần suất). Defaults: stars = all, sizes = ???, artifacts on.
   - Trang bị: same filter bar; rows per single item incl. copy rows with the x2/x3 badge; item name links to `/builds/items/[slug]`.
   - Vị trí: the map from §3 at larger size plus the caption. No numbers.
   - Đội hình: comps from `meta_comps` (current set) whose board contains the champion, sorted by tier then avg placement. Reuse the existing comp row component in its compact variant with tier rail, units, Hạng TB, Tỷ lệ chọn, Tỷ lệ thắng, and the copy-code action. Links: "Xem thêm đội hình có {Tên}" → `/?q={name}` (or the existing comp filter param), "Xem tất cả đội hình" → `/`.
   - Xu hướng: per-day line chart of Hạng TB and Tỷ lệ chọn for the chosen patch scope. Use inline SVG (no new chart dependency). Follow the `dataviz` skill rules: one axis per metric, tabular tick labels, hover tooltip, and a table fallback for screen readers. Show only days with data; with < 2 days show "Cần ít nhất 2 ngày dữ liệu".

### 8.5 `/builds/items/[slug]` (screenshot 8)

Title "Số liệu trang bị {Tên}". Item card: icon, recipe (components with icons) or "Không thể ghép", stats, description (from `static_entities`/Data Dragon resolver), Hạng TB and Tỷ lệ chọn with delta vs the previous micro-patch. "Tướng dùng trang bị tốt nhất": top 5 by conservative score. Then the filter bar (rank/patch/days) and a table: Tướng, Bậc, Hạng TB, Biến động thứ hạng (vs that champion's own average), Tỷ lệ thắng, Tần suất. **No stage-performance section.**

### 8.6 Responsive & a11y

- 1440×800: list shows ≥ 15 rows above the fold. Detail: top cards + filter bar + ≥ 6 build rows visible.
- 390×844: tables drop Tỷ lệ thắng first, then Biến động moves under Hạng TB; no horizontal page scroll; tap targets ≥ 40 px.
- Every icon-only control has `aria-label`; item icons have tooltips (`ItemIcon showTooltip`); tables use `<th scope>`; focus rings visible; no text < 11 px; Vietnamese is never uppercased or letter-spaced.

## 9. GitHub Actions (private repo budget)

**The owner approved every budget measure in this section (9 Dec 2026). Apply them without asking again.**

Already applied by Claude (keep them, do not revert):
- `update-tft-meta.yml`: "Preflight Riot API key" step before Python setup; artifact `retention-days: 3`.
- `sync-live-static.yml`: once a day only (`0 2 * * *`, 09:00 VN); it was 3 runs/day × 2 jobs.
- `ci.yml`: `paths-ignore` for `docs/**`, `**/*.md`, `.impeccable/**` (docs-only pushes skip CI).

Still to do in `.github/workflows/update-tft-meta.yml`:

**Owner budget (updated 9 Dec 2026):** the whole GitHub account should stay near **1,500 minutes/month** so other repos keep headroom. Measured 1–9 Dec: 273 minutes total (update-tft-meta 178 min / 23 runs, mostly manual during development; ci 68 min / 28 runs; sync-cdragon 16 min / 13 runs, workflow since deleted; crawler 6; sync-live-static 5).

1. Keep **one** scheduled run per day (`0 20 * * *` = 03:00 VN). Do not add a second workflow; build stats reuse the same crawl. Each scheduled run must stay **≤ 33 runner minutes**.
2. `timeout-minutes: 40` (was 150). `CRAWL_TIME_BUDGET_MIN: ${{ vars.CRAWL_TIME_BUDGET_MIN || '25' }}`; the Python default is also `25`.
3. Defaults move to repo variables: `CRAWL_REGIONS` default `vn2,kr,na1,euw1`, `TARGET_MATCHES` var default `3000` (was 4000), `WINDOW_DAYS` `4`, and `SEED_RANK_FLOOR` `emerald`. Inputs still override them on manual dispatch.
4. ~~Preflight step~~ (done).
5. Cache paths add `player_tiers.json`. Keep the restore/save pattern. The cache key already includes patch and rank floor.
6. Artifact: add `champion_build_daily.json*` (retention is already 3 days; private Free repos get only 500 MB of artifact storage).
7. Write a job summary (`$GITHUB_STEP_SUMMARY`): minutes per stage (crawl, train, cluster, builds, upload), matches per region, boards, champion_build rows written, unresolved IDs, and estimated monthly minutes (= this run × 30). Emit `::warning::` if the estimate is > 1,000 minutes.
8. `permissions: contents: read` stays. No PAT, no new secrets besides the existing ones.

Budget table to put in `docs/PROGRESS.md` after the first run (fill with real numbers from the summary):

| Workflow | Runs/month | Minutes/run | Minutes/month |
|---|---|---|---|
| Workflow | Runs/month | Target minutes/run | Target minutes/month |
|---|---|---|---|
| update-tft-meta (scheduled) | 30 | ≤ 33 | ≤ 1,000 |
| sync-live-static | 30 (1/day, 2 jobs) | ~4 | ~120 |
| ci | per push | ~2.4 measured | ≤ 200 |
| Dự phòng chạy tay (manual runs) | — | ~30 per update-tft-meta run | ~180 |
| **Total (account target 1,500; plan limit 2,000)** | | | **≤ 1,500** |

Live Static Sync is already once a day. If scheduled update-tft-meta runs still exceed 33 minutes after the first 3–5 days, the levers in order are: lower `CRAWL_TIME_BUDGET_MIN` (repo variable, no code change), then `TARGET_MATCHES`, then move the schedule to every 2 days (owner decision, it halves the per-day sample behind the 1/3/7-day filters). Record the numbers and tell the owner which lever you recommend.

## 10. Phases (build and verify one at a time)

1. **Phase 1 — DB + types:** migration 010, types in `tft.ts`. Verify: `npm run typecheck`.
2. **Phase 2 — Python aggregates:** §5.3–5.6 + tests. Verify: `python scripts/kaggle/test_meta_pipeline.py`, `python scripts/kaggle/test_crawl_rollover.py`, `python scripts/kaggle/sync_notebook.py` then `--check`.
3. **Phase 3 — Crawl upgrade:** §5.1–5.2, §5.4 + tests (limiter per host, threads, budget, preflight). Verify the same Python commands. Then run a local dry run against a **fixture** `matches_raw.jsonl` with `PUSH_TO_SUPABASE=false` and inspect `champion_build_daily.json`.
4. **Phase 4 — Workflow:** §9. Verify with `actionlint` if available, otherwise a YAML parse. Explain each change in the handoff.
5. **Phase 5 — Web data layer:** §7 + `scripts/test-champion-builds.ts` in `npm test`. Verify: `npm run typecheck && npm test`.
6. **Phase 6 — Pages:** §8.3–8.5 against a local fixture. Add a dev-only fixture loader `CHAMPION_BUILDS_FIXTURE=1` that reads `scripts/fixtures/champion-builds/*.json`; it must be impossible in production (`process.env.NODE_ENV !== 'production'`).
7. **Phase 7 — Navbar & entry points:** §8.1.
8. **Phase 8 — QA & docs:** `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, and all Python tests. Browser QA (Playwright) at 1440×800, 1024×768, and 390×844, in both themes and VI/EN, for `/builds`, `/builds/<a 4-cost champion>` (all five tabs), `/builds/items/<a radiant item>`, and the header. Check console errors, broken images, overflow, and text < 11 px. Then update `docs/TASKS.md` and `docs/PROGRESS.md` (accomplishments, owner steps, blockers, next step).

Follow the stuck-task rule in AGENTS.md: if a step makes no progress for about 2–3 minutes, log the blocker under `## Blockers` and move on.

## 11. Owner steps (list these verbatim in the handoff; Codex must not do them)

1. ~~Replace `RIOT_API_KEY` with the Personal API Key~~ **Done by the owner (9 Dec 2026).**
2. Add repo variables: `CRAWL_REGIONS=vn2,kr,na1,euw1`, `TARGET_MATCHES=3000`, and `CRAWL_TIME_BUDGET_MIN=25`.
   - Mỗi lần chạy tay update-tft-meta tốn ~30 phút, hạn chế chạy tay sau khi dự án ổn định.
3. Supabase SQL editor: run `supabase/migrations/010_champion_build_daily.sql`.
4. Actions → "Update TFT Meta AI" → Run workflow (manual) once, read the job summary minutes, then run `npx tsx scripts/verify-champion-builds.ts`.
5. Check Settings → Billing → Actions usage after 3 days and fill in the budget table.

## 12. Handoff report (what Codex returns)

- Files changed/added, grouped by phase.
- Exact command outputs (pass/fail counts) for every verification command.
- Screenshots or Playwright notes for each QA viewport.
- Every deviation from this plan, with the reason.
- Known gaps (expected: no position stats, no stage stats, rank band is an estimate).
- Confirmation that nothing was committed.

## 13. Acceptance checklist (Claude will verify)

- [ ] "Đồ theo tướng" sits between "Dữ liệu" and "Người chơi" on desktop, is in the Tools menu on mobile, and the header does not wrap at 1024/1280 px.
- [ ] Migration 010 RLS matches 008; anon can SELECT only; no service key in `src/`.
- [ ] Python: components excluded; copies counted; transition matches excluded from micro-patch scopes; monotonic upsert; retention; per-host limiter; parallel regions; time budget; preflight; notebook in sync.
- [ ] A champion-builds failure cannot block the comps/tier-list publish.
- [ ] Merge is additive (test proves day-merge = raw aggregate); list query never selects `builds`; pagination has no 1,000-row cap.
- [ ] Every number on screen is derived from stored counts; no invented positions or stage stats; "—" where data is missing.
- [ ] Deltas, tiers, percentages, and pick rate match §4 definitions (spot-check 3 rows by hand from the fixture).
- [ ] Cost borders on every champion icon; tier/stat colors only per DESIGN.md; no text < 11 px; VI/EN complete.
- [ ] `typecheck`, `lint`, `npm test`, `build`, and Python tests all pass; workflow YAML valid; job summary present.
- [ ] `docs/TASKS.md` and `docs/PROGRESS.md` updated; nothing committed.
