# Daily Tier List + Peak Discovery: Implementation Plan

Status: approved by the owner on 4 Dec 2026, not started.
Audience: the implementing agent. Read this whole file before writing code.

## 0. Goal in one paragraph

Once a day, the existing Meta AI pipeline (`scripts/kaggle/train_meta_v2.py`, GitHub Actions) also builds a **daily tier list of at most 25 comps**: tiers **S**, **A**, and **Peak**. S and A are stable, sample-aware rankings of the AI comps, smoothed with the previous day's list. **Peak** is a discovery tier: strong but little-known lines that need real match data to confirm. The list is stored in Supabase (new table `meta_tier_list`, migration 008). The homepage on Vercel reads the newest list and shows it, falling back to today's behavior when no list exists. The AI Meta pipeline drops from twice a day to once a day.

### What "Peak" means (owner's definition)
A comp or build that performs well but few players run yet. Any of:
1. **Hidden gem**: a whole comp with a low play rate and a strong placement.
2. **Off-role build**: a unit normally built as a tank that wins when given damage items, often with a special augment or artifact.
3. **Hero augment line**: a hero augment that turns a cheap tank into the main carry, so the whole play pattern changes.
4. **Artifact / special item spike**: a unit + artifact (Ornn, radiant, or other special item) pair that overperforms.
5. **Emerging**: a comp whose play rate is rising fast while it stays strong.
6. **Admin hypothesis**: a comp the admin creates in `/admin` and marks "Peak watch", so the pipeline gathers real data on it.

Peak entries always show their sample size and a status (needs more data / confirmed). Never invent a number.

## 1. Hard rules (from `AGENTS.md`; do not break)

- Read `AGENTS.md`, `docs/PROGRESS.md`, `docs/TASKS.md` first. Follow `DESIGN.md` for all UI work.
- TypeScript strict, no `any`. Put every new shared type in `src/types/tft.ts`.
- Never expose `RIOT_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_KEY`, `ADMIN_SECRET_KEY` to the client.
- Set-agnostic: no hardcoded set numbers, champion names, item or augment IDs in logic. Read names, costs, and categories from `static_entities` via `StaticEntityCatalog` (Python) or the entity resolver (TS).
- **Admin data protection is mandatory**: never overwrite or delete admin-edited fields (`is_pinned`, `custom_name`, `tier_override`, `board_positioning`, admin-written `guide_notes`). The existing fingerprint logic (`merge_with_existing`, `owned_fingerprints`, `select_stale_comp_rows`) must keep passing its tests.
- New JSON fields are optional. Missing table or missing list = old behavior, no crash.
- The only migration allowed is `supabase/migrations/008_*.sql`, with full RLS.
- Do not break existing routes: `/`, `/ai-meta`, `/tier-list`, `/collab`, `/builder`, `/items`, `/database`, `/flex-toc-he`, `/admin`, `/player`, `/units/[slug]`.
- UI copy in Vietnamese (English variant through the existing `language` switch). Code, comments, and docs in English. No emoji in UI. Text ≥ 11 px. Numbers use `tabular-nums`. Show "—" when data is missing.
- Commit only when the owner asks.

### Prerequisite
The working tree has uncommitted work from 4 Dec 2026 (Meta AI single pipeline upgrade + reference guide attachment). Ask the owner to commit it first, or build on top of it as-is. Do not revert any of it.

## 2. Current system (what already exists; reuse it)

| Piece | Where | Notes |
|---|---|---|
| AI pipeline | `scripts/kaggle/train_meta_v2.py` (≈2470 lines, `# CELL n` sections) | Crawl → parse → LightGBM → clustering → publish. |
| Board-level data | `DF_PARTICIPANTS` (pandas, one row per board) + `PARSED_UNITS`, `PARSED_TRAITS`, `PARSED_AUGS` (lists aligned with the DataFrame rows) | Columns: `match_id, puuid, placement, is_top4, is_win, level, gold_left, last_round, damage, region, units_json, traits_json, augments_json`. Unit dict: `{cid, tier (stars), rarity, items[≤3]}`. |
| Augment availability | `SCHEMA_DISCOVERY["augments_available"]`, `["augments_coverage_pct"]` | Riot may return empty `augments`. Augment-based detectors must skip cleanly when unavailable. |
| Comp clustering | `cluster_meta_comps(...)` → `META_COMPS` | kNN cosine + Louvain. Drops clusters < `max(15, 0.4% of boards)`, keeps `TOP_COMPS_LIMIT=30` after sorting by Bayesian avg. Each comp dict has `comp_signature` (md5 of top-3 item-holder IDs), `games_count`, `play_rate`, `avg_placement`, `bayesian_avg_placement`, `top4_rate`, `win_rate`, `placement_dist`, `placement_std`, `core_units` (with `role`, `bis_items`, `avg_items`), `core_traits`, `best_augments`, `difficulty`, `playstyle`, `trend`, … |
| Tiering | `assign_comp_tiers()` | Quantile S/A/B/C/D + Spicy. Keep it; the daily list is a separate layer. |
| Previous snapshot | `fetch_previous_meta_payload()` → `PREVIOUS_META_PAYLOAD` | `tft_meta` holds only row `id = 1` (overwritten each run): **no history**. That is why the new table is needed. |
| Supabase sync | CELL 5: `build_meta_comp_row`, `merge_with_existing`, `sync_meta_comps`, `sync_entity_telemetry`, `supabase_request`, `report_sync_status`, `run_security_cleanup` | Publishing block near the end of CELL 5. |
| Notebook mirror | `scripts/kaggle/sync_notebook.py` | Rebuilds `scripts/kaggle/TFT-Meta-AI-v1.ipynb` from the script. CI fails if stale (`--check`). |
| Python tests | `scripts/kaggle/test_meta_pipeline.py` (14 tests), `test_crawl_rollover.py` (4) | Run in the workflow before the pipeline. |
| Workflow | `.github/workflows/update-tft-meta.yml` | Cron `0 20,8 * * *`. Checkpoint cache, artifact upload (7 days). |
| Homepage data | `src/app/page.tsx` → `getHomePageData()` | Chooses AI ranked comps, else reference ("Giáo án", patch contains `PBE`), else baseline. Calls `attachReferenceGuides` (`src/lib/meta/attach-reference-guides.ts`). ISR `revalidate = 300`. |
| Homepage list | `src/components/comps/CompListClient.tsx`, `MetaFilterToolbar.tsx`, `CompCard.tsx`, `CompExpandedPanel.tsx`, `CompLiveDetails.tsx` | `deriveCompTier()` in `CompCard.tsx` already maps `tier_override` `PEAK`/`SPICY`/`SPECIAL` to the derived tier `'SPECIAL'` (filter label "Bài Dị (Special)", color `var(--tier-special)`). Sort options: `avg_placement`, `pick_rate`, `win_rate`, `top4_rate`. |
| Live stats type | `CompLiveStats` in `src/types/tft.ts` (`guide_notes.live`) | AI-owned namespace. |
| Admin | `src/components/admin/CompEditor.tsx` → `saveComp()` in `src/app/admin/actions.ts` | `saveComp` merges into existing `guide_notes` and whitelists keys one by one. |
| Sync status | `src/lib/sync/sync-status.ts`, job `tft_meta_ai` | `published_*` keys survive failed runs. |
| Regression tests | `scripts/test-audit-regressions.ts` (15 blocks), `npm test` (33 assertions) | |
| Migration style | `supabase/migrations/007_tft_meta_and_constraints.sql` | Copy its RLS pattern exactly. |

## 3. Architecture decisions (already made, do not reopen)

1. **No new ML model.** The daily list is deterministic statistics on top of the data the AI pipeline already has in memory: Bayesian shrinkage, conservative confidence bounds, smoothing with yesterday, hysteresis. A second model trained on the same few thousand matches would not be more accurate.
2. **Same job, same run.** Add a new cell (`CELL 5B`) to `train_meta_v2.py` that runs right after a successful publish. A separate workflow would repeat checkout, pip install, and crawling, and the Peak detectors need board-level data that only exists inside this run.
3. **New table `meta_tier_list`** (one row per set per day) stores the list and the small history needed for smoothing and "emerging" detection. Keep 30 days.
4. **The tier list step is best-effort.** If it fails, the run still publishes `tft_meta`, `meta_comps`, and `entity_telemetry` and reports `ok`, with `summary.tier_list = {status: "error", reason}`. The homepage then keeps the previous day's list or falls back.
5. **S/A entries point at `meta_comps` rows** by `comp_signature`, so admin edits and attached guides still apply. **Peak entries carry a full comp snapshot**, because most Peak lines are not `meta_comps` rows. Never write Peak snapshots into `meta_comps`.
6. **Schedule: once a day**, `cron: '0 20 * * *'` (03:00 Vietnam time).

## 4. Phase A: database (migration 008)

File: `supabase/migrations/008_meta_tier_list.sql`

```sql
-- 008: daily tier list (S / A / Peak) written by the Meta AI pipeline once a day.
CREATE TABLE IF NOT EXISTS public.meta_tier_list (
    set_id       TEXT        NOT NULL,
    list_date    DATE        NOT NULL,          -- UTC date of the run
    patch        TEXT        NOT NULL,
    generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    entries      JSONB       NOT NULL DEFAULT '[]'::jsonb,
    context      JSONB       NOT NULL DEFAULT '{}'::jsonb,
    PRIMARY KEY (set_id, list_date),
    CONSTRAINT meta_tier_list_entries_is_array CHECK (jsonb_typeof(entries) = 'array'),
    CONSTRAINT meta_tier_list_context_is_object CHECK (jsonb_typeof(context) = 'object')
);
CREATE INDEX IF NOT EXISTS meta_tier_list_set_generated_idx
    ON public.meta_tier_list (set_id, generated_at DESC);
```

Then RLS exactly like `tft_meta` in 007: enable RLS, drop old policies in a `DO` loop, `REVOKE ALL … FROM PUBLIC, anon, authenticated`, `GRANT SELECT … TO anon, authenticated`, `GRANT ALL … TO service_role`, policy "Public Read meta_tier_list" (`FOR SELECT TO anon, authenticated USING (true)`), policy "Service Role All meta_tier_list" (`FOR ALL TO service_role USING (true) WITH CHECK (true)`).

The owner applies it by hand in the Supabase SQL Editor. Code must handle the table not existing (`42P01`, `PGRST205`, "schema cache" messages; reuse the detection style of `isMissingSyncTableError` in `sync-status.ts`).

Retention: the pipeline deletes rows with `list_date < today − 30 days` for the set after writing (best-effort).

## 5. Phase B: data contract (Python writes, TS reads)

Add to `src/types/tft.ts` (and mirror the shape in Python). All fields optional unless marked.

```ts
export type DailyTier = 'S' | 'A' | 'Peak';
export type PeakKind = 'hidden_gem' | 'off_role_build' | 'hero_augment' | 'artifact_spike' | 'emerging' | 'admin_watch';
export type PeakStatus = 'needs_data' | 'confirmed' | 'not_working';

export interface PeakEvidence {
  boards: number;              // required
  avg_placement: number;       // raw mean, required
  bayes_avg_placement: number; // shrunk toward the baseline, required
  baseline_avg_placement: number; // what it is compared with, required
  delta: number;               // bayes - baseline (negative = better), required
  top4_rate?: number;
  win_rate?: number;
  play_rate?: number;          // % of all boards in the window
  ci_upper?: number;           // avg + z * std / sqrt(n)
  baseline_label_vi?: string;  // e.g. "khi Garen cầm đồ thủ"
  baseline_label_en?: string;
}

export interface PeakInfo {
  kind: PeakKind;              // required
  status: PeakStatus;          // required
  headline_vi: string;         // required, one sentence, generated from a template
  headline_en: string;         // required
  evidence: PeakEvidence;      // required
  focus_champion_id?: string;  // the unit the discovery is about
  focus_item_ids?: string[];
  focus_augment_id?: string;
  days_seen?: number;          // consecutive days in Peak
}

export interface DailyTierEntry {
  rank: number;                // required, 1-based within its tier
  tier: DailyTier;             // required
  comp_signature: string;      // required
  score: number;               // required, today's conservative score (lower = better)
  smoothed_score: number;      // required
  prev_tier?: DailyTier | null;
  days_in_list?: number;
  peak?: PeakInfo;             // only when tier === 'Peak'
  comp?: MetaComp;             // full snapshot; required for Peak, optional for S/A
}

export interface DailyTierListContext {
  generated_at: string;
  sample_matches: number;
  window_days: number;
  sample_regions: string[];
  seed_rank_floor: string;
  augments_available: boolean;
  detectors_skipped?: string[];          // e.g. ['hero_augment'] when augments are missing
  cluster_stats?: Record<string, { play_rate: number; bayes: number; games: number }>; // all clusters, for "emerging" tomorrow
  watch_results?: { comp_signature: string; status: PeakStatus; boards: number; avg_placement: number | null }[];
  thresholds?: Record<string, number>;   // the values used, for debugging
}

export interface DailyTierList {
  set_id: string;
  list_date: string;
  patch: string;
  generated_at: string;
  entries: DailyTierEntry[];
  context: DailyTierListContext;
}
```

Also extend `CompLiveStats` with display-only fields the homepage sets in memory (never written by Python into `meta_comps`):
`daily_tier?: DailyTier; daily_rank?: number; peak?: PeakInfo;`

Extend `CompGuideNotes` with the admin flag `peak_watch?: boolean;`.

Invariants (enforce in Python, assert in tests):
- `len(entries) <= 25`; at most 5 Peak, at most 8 S.
- No two entries with the same `comp_signature`.
- `rank` restarts at 1 for each tier.
- Every Peak entry has `peak` and `comp`.

## 6. Phase C: Python pipeline (new `CELL 5B` in `train_meta_v2.py`)

Place it after the CELL 5 publishing block and before CELL 6. It runs only when `CONFIG["PUSH_TO_SUPABASE"]` is true **and** the main publish succeeded (no `sync_errors`, sample ≥ `MIN_MATCHES_TO_PUBLISH`). Wrap the whole cell in `try/except Exception` → record the error in the sync status summary, never `SystemExit`.

Then run `python scripts/kaggle/sync_notebook.py` to regenerate the notebook. Check that `--check` passes.

### C1. Config (add to `CONFIG`, with env overrides only where useful)

```python
"TIER_LIST_MAX": 25,
"TIER_S_MAX": 8,
"TIER_PEAK_MAX": 5,
"TIER_WATCH_MAX": 2,                 # Peak slots reserved for admin hypotheses
"TIER_MIN_GAMES": 30,                # S/A eligibility
"TIER_S_MAX_SCORE": 4.20,            # smoothed conservative score ceiling for S
"TIER_A_MAX_SCORE": 4.50,
"TIER_S_MIN_TOP4": 52.0,
"TIER_A_MIN_TOP4": 48.0,
"TIER_HYSTERESIS": 0.08,             # margin needed to change tier vs yesterday
"TIER_SMOOTH_TODAY": 0.6,            # smoothed = 0.6 * today + 0.4 * yesterday
"TIER_CI_Z": 1.0,                    # conservative score = bayes + z * std / sqrt(n)
"PEAK_MIN_BOARDS": 12,
"PEAK_CONFIRM_BOARDS": 25,
"PEAK_MAX_PLAY_RATE": 1.5,           # % of all boards; above this it is not "hidden"
"PEAK_MAX_BAYES": 4.30,              # must still be good in absolute terms
"PEAK_BAYES_M": 15,
"PEAK_EMERGING_GROWTH": 2.0,         # play rate at least x2 vs yesterday
"TIER_HISTORY_DAYS": 30,
```

The thresholds are starting points. Store them in `context.thresholds` so they can be tuned after a few days of real data.

### C2. Refactor: `summarize_board_group(indices, df, parsed_units, parsed_traits, parsed_augs, catalog, total_boards) -> Dict`

`cluster_meta_comps` builds each comp dict from a list of board indices (`idx_arr`). Extract that per-cluster body into this function and call it from `cluster_meta_comps` (behavior must stay identical; existing tests and the e2e test must pass unchanged). The Peak detectors reuse it to turn any board subset into a full comp dict (core units, roles, BiS, traits, augments, stats). Keep `comp_signature` logic in it.

Also make `cluster_meta_comps` keep **all** valid clusters available: return the top list as today, and expose the full pre-cut list (for example, module-level `ALL_CLUSTERS`) so hidden gems below the top 30 are not lost.

### C3. Item and augment classification helpers (pure functions, unit-tested)

- `classify_item(item_id, catalog) -> 'tank' | 'damage' | 'other'`.
  1. First inspect what `static_entities` item rows contain: run a one-off query (`select id, stats, mechanics from static_entities where entity_type = 'item' limit 20`) and look for armor, MR, health vs AD, AP, attack speed, crit fields. Use stats when present.
  2. Fallback: keyword lists. Move the tank keyword list already in `cluster_meta_comps` (`warmog, gargoyle, bramble, dragonclaw, sunfire, redemption, steadfast, evenshroud, crownguard, protectorsvow`) to a module constant `TANK_ITEM_KEYWORDS` and use it in both places. Add `DAMAGE_ITEM_KEYWORDS` (infinityedge, jeweledgauntlet, guinsoo, rabadon, bloodthirster, giantslayer, lastwhisper, archangel, shojin, nashor, hextechgunblade, deathblade, titansresolve, handofjustice, runaanshurricane, statikk, quicksilver is "other"). Keyword match on the lowercased ID.
- `is_artifact_item(item_id, catalog) -> bool`: use the catalog item category (the CDragon sync tags `artifact`, `radiant`, `support`); fallback: `"artifact" in id.lower()` or `"ornn" in id.lower()`.
- `is_hero_augment(aug_id, catalog) -> bool`: inspect `static_entities` augment rows for a hero flag (TS ground truth uses `isHeroAugment`; check whether `mechanics` carries `isHeroAugment` / `is_hero_augment`). Fallback: `"hero" in id.lower()`. If neither works for the active set, the hero detector reports itself in `detectors_skipped`.

### C4. S/A ranking

Input: `ALL_CLUSTERS` with `games_count >= TIER_MIN_GAMES`.

1. **Today's conservative score**: `score = bayesian_avg_placement + TIER_CI_Z * placement_std / sqrt(games_count)`. Lower is better.
2. **Yesterday**: load the newest `meta_tier_list` row for the set with `list_date < today` (one GET, `order=list_date.desc&limit=1`). Build `prev_by_sig = {entry.comp_signature: entry}`. If the signature is missing, also try matching by units: same carries and ≥ 6 shared core units (reuse the matching rule from C7).
3. **Smoothed**: `smoothed = 0.6 * score + 0.4 * prev.smoothed_score` when there is a previous entry; else `smoothed = score`.
4. **Dedupe**: if two candidates share all carries and ≥ 6 core units, keep the lower `smoothed`.
5. **Tier with hysteresis** (prev tier from yesterday):
   - S if `smoothed <= S_MAX_SCORE + (H if prev_tier == 'S' else -H if prev_tier is not None else 0)` and `top4_rate >= S_MIN_TOP4`.
   - else A if `smoothed <= A_MAX_SCORE + (H if prev_tier in ('S','A') else 0)` and `top4_rate >= A_MIN_TOP4`.
   - else excluded.
   - (Plain words: holding a tier is easier than entering it; a brand-new comp has no bonus or penalty.)
6. **Caps**: sort S by `smoothed`, keep the best `TIER_S_MAX`; overflow becomes A. A fills up to `TIER_LIST_MAX − len(S) − len(Peak)`. Peak is decided first (C5) so its count is known.
7. `days_in_list = prev.days_in_list + 1` if present, else 1. `prev_tier` from yesterday.

### C5. Peak detectors

Every detector returns candidates `{kind, indices (board indices), focus fields, baseline_avg, baseline_label_vi/en}`. Shared scoring:

- `n = len(indices)`; require `n >= PEAK_MIN_BOARDS` (except `admin_watch`).
- `avg = mean(placements[indices])`, `std`, `bayes = (n * avg + M * baseline) / (n + M)` with `M = PEAK_BAYES_M`.
- `delta = bayes − baseline`; `ci_upper = avg + z * std / sqrt(n)`.
- Pass if `ci_upper < baseline` **and** `bayes <= PEAK_MAX_BAYES` **and** `play_rate <= PEAK_MAX_PLAY_RATE` (play rate = n / total boards × 100).
- `peak_score = (baseline − bayes) * min(1, n / 40)` (higher = better).
- Status: `confirmed` if `n >= PEAK_CONFIRM_BOARDS` and it was also Peak yesterday (`days_seen >= 2`), else `needs_data`.
- Build the display comp with `summarize_board_group(indices, …)`, then `build_meta_comp_row(...)` (same shape as `meta_comps` rows) for `entry.comp`.

Detectors:

1. **hidden_gem**: every cluster in `ALL_CLUSTERS` not selected for S/A. Baseline = 4.5 (the mean placement by definition). Label "so với mức trung bình 4.5".
2. **off_role_build**:
   - For each champion, compute its tank-item share across all its item slots in the window. A champion with ≥ 60% tank items and ≥ 50 appearances is "usually a tank".
   - Candidate boards: that champion holds ≥ 2 damage items. Group by `(champion, sorted top-2 damage items)`.
   - Baseline = the champion's average placement when it holds ≥ 2 tank items.
   - Headline VI: "{Tên tướng} cầm đồ sát thương ({đồ 1}, {đồ 2}): hạng TB {x} so với {y} khi cầm đồ thủ ({n} bàn)."
3. **hero_augment** (skip if `augments_available` is false or no hero augment is recognized):
   - Group boards by hero augment ID.
   - Focus champion: catalog link from augment to champion if one exists; else the unit with the most items that is on ≥ 90% of those boards.
   - Baseline = the focus champion's average placement on boards without that augment.
   - Headline VI: "Lõi anh hùng {tên lõi}: {tướng} thành chủ lực, hạng TB {x} ({n} bàn)."
4. **artifact_spike**: group `(champion, artifact item)`; baseline = the champion's average without any artifact. Headline VI: "{Tướng} cầm tạo tác {tên}: hạng TB {x} so với {y} ({n} bàn)."
5. **emerging**: clusters whose `play_rate >= PEAK_EMERGING_GROWTH × yesterday's play_rate` (from yesterday's `context.cluster_stats`) and `bayes <= PEAK_MAX_BAYES`. The play-rate cap does not apply. Skip on the first day (no history).
6. **admin_watch**:
   - Fetch `meta_comps` rows for the set where `guide_notes->>peak_watch = 'true'` (PostgREST filter `guide_notes->>peak_watch=eq.true`, any patch).
   - Match boards: a board matches if it contains all the comp's `is_carry` units and ≥ max(4, 50% of its core units).
   - Baseline 4.5. Status: `needs_data` if n < `PEAK_CONFIRM_BOARDS`; `confirmed` if `ci_upper < 4.5`; `not_working` if `avg > 4.5` with n ≥ confirm boards.
   - Up to `TIER_WATCH_MAX` non-`not_working` hypotheses take Peak slots first (even with small n, so the admin sees progress). All results also go to `context.watch_results`.
   - For these entries, `comp_signature` is the admin row's signature and `comp` is the admin row with live evidence.

Selection:
- Reserve watch entries first.
- Then sort the remaining candidates by `peak_score`.
- Drop candidates that overlap an S/A entry (same carries and ≥ 6 shared units): they are not hidden.
- Drop near-duplicates between Peak candidates (same focus champion + same kind: keep the best).
- Take up to `TIER_PEAK_MAX` in total.
- `days_seen` from yesterday's Peak entry with the same signature, or the same `(kind, focus_champion_id, focus_item_ids/augment)`.

Headlines: build VI and EN from catalog display names (`catalog.get_display_name(id, type, lang)`). Round numbers to 2 decimals. No emoji.

### C6. Write to Supabase

- `entries` ordered S (rank 1..), then A, then Peak.
- Upsert one row: `POST meta_tier_list?on_conflict=set_id,list_date` with header `Prefer: resolution=merge-duplicates,return=minimal`. `list_date` = UTC date of `generated_at`.
- `context.cluster_stats` = `{signature: {play_rate, bayes, games}}` for every cluster in `ALL_CLUSTERS` (small; needed for tomorrow's emerging detector).
- Best-effort delete: `DELETE meta_tier_list?set_id=eq.{SET_ID}&list_date=lt.{today-30}`.
- Add `summary.tier_list = {"status": "ok" | "skipped" | "error", "entries": n, "s": a, "a": b, "peak": c, "reason": "..."}` to the final `report_sync_status` call. Restructure the end of CELL 5 so the status report happens once, after CELL 5B, or call `report_sync_status` again with the merged summary. The `published_*` keys must still be present.
- If the table is missing (HTTP 404 / PGRST205): status `skipped`, reason `table_missing`.

### C7. Shared matching helper

`comps_overlap(a_units, b_units, min_shared=6) -> bool`: true if every carry of `a` is in `b` and they share ≥ `min_shared` champion IDs (case-insensitive). Used by dedupe, overlap with S/A, and yesterday matching. The TS `attachReferenceGuides` uses a looser rule (≥ 4 and ≥ 50%) for guides; keep them separate on purpose.

### C8. Python tests (add a `DailyTierListTests` class to `test_meta_pipeline.py`)

Use small synthetic DataFrames and catalogs (follow the existing helpers `sample_comp`, `roundtrip`). Cover at least:
1. Caps: 40 eligible comps → ≤ 25 entries, ≤ 8 S, ≤ 5 Peak, unique signatures, ranks restart per tier.
2. Smoothing and hysteresis:
   - yesterday S with smoothed slightly above `S_MAX_SCORE` stays S;
   - a new comp at the same score is A;
   - yesterday A needs to beat the threshold by H to enter S.
3. No history (first day): works, emerging detector skipped, `prev_tier` null.
4. `off_role_build`: a synthetic tank champion with damage items and better placement is found; the same with worse placement is not.
5. `hero_augment` skipped when `augments_available` is false (appears in `detectors_skipped`).
6. `admin_watch` statuses: needs_data / confirmed / not_working at the boundaries.
7. Peak candidate overlapping an S entry is dropped.
8. `classify_item` keyword fallback; `summarize_board_group` gives the same result as before for a cluster (refactor safety; the existing e2e test covers part of this).
9. Admin protection is unchanged: the existing 5 `AdminProtectionTests` still pass, plus `peak_watch` is in `ADMIN_ONLY_NOTE_KEYS` and `has_admin_guide_fields` returns true for a row with `peak_watch` (so stale cleanup never deletes it).

## 7. Phase D: admin "Peak watch"

- `scripts/kaggle/train_meta_v2.py`: add `"peak_watch"` to `ADMIN_ONLY_NOTE_KEYS`. Check `has_admin_guide_fields` uses that tuple, or add it there.
- `src/types/tft.ts`: `CompGuideNotes.peak_watch?: boolean` (done in Phase B).
- `src/app/admin/actions.ts` `saveComp`: whitelist `peak_watch` (`if (gn.peak_watch !== undefined) existingNotes.peak_watch = Boolean(gn.peak_watch)`). Keep all existing validation.
- `src/components/admin/CompEditor.tsx`:
  - add a checkbox "Theo dõi Peak (cần dữ liệu thực chiến)", English label "Peak watch (needs live data)";
  - include it in `guideNotes` on save; initialize from `comp.guide_notes?.peak_watch`.
  - Follow the existing form styles.
- Optional, only if simple: in `CompEditor`, show the last watch result for this comp (status, boards, avg placement) by reading the newest `meta_tier_list.context.watch_results` in `fetchCompsForAdmin`. Skip if it adds more than about 40 lines.

## 8. Phase E: web (read and display)

### E1. Loader: `src/lib/meta/daily-tier-list.ts`
- `getDailyTierList(setId: string, patch: string): Promise<DailyTierList | null>`.
- Uses the same read client pattern as `getSystemSyncStatuses` (admin client if available, else public client).
- Query: `.from('meta_tier_list').select('*').eq('set_id', setId).order('list_date', { ascending: false }).limit(1)`.
- Return `null` when:
  - the table is missing, or there is any error (log once, like `sync-status.ts`);
  - `patch !== patchLabel`;
  - the list is older than 3 days.
- Parse with type guards: drop malformed entries, never trust shapes, no `any`, no casts on unvalidated JSON except after guards.
- Export a pure `composeDailyTierComps(list: DailyTierList, liveComps: MetaComp[], allComps: MetaComp[]): MetaComp[]`:
  - S/A: use the `meta_comps` row with the same signature on the live patch if it exists (keeps admin edits), else `entry.comp`; skip if neither.
  - Peak `admin_watch`: the admin row from `allComps` by signature (any patch), else `entry.comp`.
  - Other Peak: `entry.comp`.
  - Set in memory: `guide_notes.live = { ...existing live ?? {source:'ai_live'}, daily_tier, daily_rank, peak }`. For Peak snapshot comps also set `games_count = evidence.boards`, `avg_placement = evidence.avg_placement`, and `top4_rate`/`win_rate` from the evidence when present.
  - Keep list order.

### E2. `src/app/page.tsx` `getHomePageData`
- Fetch `getDailyTierList(activeSetId, patchLabel)` in parallel with the existing queries.
- If the list exists and `hasRankedComps` is true: `sourceComps = attachReferenceGuides(composeDailyTierComps(list, rankedComps, rawComps), referenceComps)`. Return an extra prop `tierListDate` (string) and `hasDailyTierList: true`.
- Else: the current logic, unchanged.

### E3. Tier and sort on the homepage
- `deriveCompTier` (`CompCard.tsx`): after the admin `tier_override` checks (admin always wins), map `guide_notes.live.daily_tier`: `'Peak' → 'SPECIAL'`, `'S' → 'S'`, `'A' → 'A'`. Keep the rest of the function as is.
- `SortOption` (`MetaFilterToolbar.tsx`): add `'tier_list'`, label "Xếp hạng ngày" / "Daily ranking".
  - It is the default sort when `hasDailyTierList` is true; otherwise the default stays `avg_placement`.
  - Add it to the URL param validation in `CompListClient.tsx`.
  - Order: S by `daily_rank`, then A by `daily_rank`, then Peak by `daily_rank`; comps without `daily_tier` go last.
- Rename the SPECIAL tier filter label to "Peak · Bài dị" / "Peak · Off-meta". Keep the value `'SPECIAL'` and the color `var(--tier-special)`, so old URLs keep working.

### E4. Peak details in rows and the expanded panel
- In `CompCard` (row): for Peak entries, show a small status chip in the existing badge slot: "Cần thêm dữ liệu" (`needs_data`) or "Đã kiểm chứng" (`confirmed`). Neutral chip style, like `DifficultyBadge`. The row must stay about 84 px tall at 1440 px wide: if the chip does not fit, drop the difficulty chip for Peak rows rather than wrapping.
- In `CompLiveDetails`, add a first section "Vì sao là Peak" / "Why Peak" when `live.peak` exists:
  - the headline (VI or EN);
  - one evidence line: "{boards} bàn · hạng TB {avg} · so với {baseline} {baseline_label} · chênh {delta}". Use `DeltaBadge` for delta, where negative = good, as elsewhere.
  - the status sentence:
    - `needs_data`: "Mẫu còn nhỏ, cần thêm trận để kết luận."
    - `confirmed`: "Đã giữ hiệu quả qua {days_seen} ngày."
- For S/A rows, optionally show "Mới vào danh sách" when `days_in_list === 1`. Skip if it crowds the row.
- Data line in the page header (where the "N trận" / updated time is shown): add "Bảng xếp hạng ngày {dd/mm}" when `hasDailyTierList`. Reuse the existing header text style.

### E5. Do not touch
`/ai-meta` (keeps its own S–D/Spicy tiers), `/tier-list` (unit/item/trait tiers), `/collab` logic.

### E6. TS tests (`scripts/test-audit-regressions.ts`, new numbered blocks, wrap each in `{ }` to avoid name clashes)
1. `composeDailyTierComps`:
   - an S entry uses the DB row and keeps an admin `custom_name`;
   - a Peak entry uses its snapshot and gets the evidence stats;
   - order is preserved;
   - an entry with neither DB row nor snapshot is skipped.
2. `deriveCompTier`: admin `tier_override` 'B' beats `daily_tier` 'S'; `daily_tier` 'Peak' → 'SPECIAL'.
3. Loader parser rejects malformed entries (missing `tier`, `rank` not a number, Peak without `peak`).
4. Workflow guard: `update-tft-meta.yml` cron is exactly `'0 20 * * *'` (update the existing assertion that expects `'0 20,8 * * *'`).

## 9. Phase F: workflow

`.github/workflows/update-tft-meta.yml`:
- `name: Update TFT Meta AI (Daily LightGBM + Tier List)`.
- `cron: '0 20 * * *'`, with the comment "03:00 giờ Việt Nam".
- Keep everything else: tests, cache, artifact. Optionally add `${{ steps.target.outputs.work_dir }}/daily_tier_list.json` to the artifact (write that file locally in CELL 5B too).
- Do not raise `TARGET_MATCHES`. Actions minutes on the private repo are limited (2000/month), and one run a day of about 10–25 minutes fits.

`src/components/admin/SystemHealthPanel.tsx`: change the label "Meta AI (03:00 · 15:00)" to "Meta AI (03:00)" and, if `summary.tier_list` exists, show "Bảng ngày: {entries} đội hình" or the error reason. Keep it to one line.

## 10. Phase G: verification (all must pass before reporting done)

1. `npm run lint`, `npm run typecheck`, `npm test` (33+), `npx tsx scripts/test-audit-regressions.ts`, `npm run build`.
2. `python scripts/kaggle/test_meta_pipeline.py`, `python scripts/kaggle/test_crawl_rollover.py`, `python scripts/kaggle/sync_notebook.py --check`.
3. Offline pipeline dry run if a checkpoint is available: `PUSH_TO_SUPABASE=false` with a local `tft_meta_v2/matches_raw.jsonl`, then inspect `daily_tier_list.json` (≤ 25 entries, sensible headlines). If no checkpoint exists locally, say so; do not fake it.
4. Browser check with a temporary fixture page (`src/app/zz-tier-preview/page.tsx` that renders `CompListClient` with composed fixture comps, including S, A, and every Peak kind/status) at 1440×800 and 390×844:
   - rows about 84 px, no wrapping, ≥ 5 comps above the fold at 1440×800;
   - no horizontal scroll, no text under 11 px, no console errors;
   - "Vì sao là Peak" renders;
   - default sort is "Xếp hạng ngày".
   - **Delete the fixture page afterwards.**
5. Production build route check: every route listed in section 1 returns 200.
6. After the owner applies migration 008 and has a valid Riot key: manually dispatch the workflow with push on, then confirm:
   - a `meta_tier_list` row exists for today;
   - `system_sync_status.tft_meta_ai.summary.tier_list.status = "ok"`;
   - the homepage shows S/A/Peak within 5 minutes (ISR).

## 11. Phase H: docs

- `docs/TASKS.md`: add a checked block "Daily tier list + Peak discovery" with sub-items per phase. Leave open:
  - "Apply migration 008 in Supabase";
  - "Tune tier thresholds after 3 days of real data";
  - "Personal Riot API key (pending; dev key must be refreshed daily)".
- `docs/PROGRESS.md`: new top section with what changed, verification results, risks, exact next step.
- `docs/ARCHITECTURE.md`: short subsection on `meta_tier_list` and the daily run.
- `DESIGN.md`: only if a new visual pattern was added (the Peak status chip); keep it short.

## 12. Order of work (one small verified step at a time)

1. Migration 008 file (+ types in `src/types/tft.ts`). Typecheck.
2. Python refactor `summarize_board_group` + `ALL_CLUSTERS`; existing tests pass unchanged.
3. Python helpers (classification, overlap, scoring) + their tests.
4. S/A ranking + tests.
5. Peak detectors one by one (hidden_gem → off_role_build → artifact_spike → hero_augment → emerging → admin_watch), each with a test.
6. CELL 5B write + sync status summary + notebook regen.
7. Admin `peak_watch` (Python key, server action, editor checkbox).
8. Web loader + compose + tests.
9. Homepage tier mapping, sort, labels, Peak chip and panel section.
10. Workflow + SystemHealthPanel.
11. Full verification (Phase G), docs (Phase H), report.

## 13. Risks the owner already knows

- **Riot dev key lasts 24 h.** Until the Personal API key is approved, the daily 03:00 run fails with 401 unless the key was refreshed within the previous 24 h. Do not try to work around this in code; the existing `key_expired_403` status reporting is enough.
- **Small samples.** VN-only emerald+ data is a few thousand boards a day. Peak is designed to say "needs data" honestly; thresholds will need tuning.
- **Signature drift.** `comp_signature` is md5 of the top 3 item holders, so a comp can change signature between days. Yesterday matching falls back to unit overlap for this reason.
- **Augments may be missing from Match-v1.** The hero-augment detector then skips itself and says so.
- **GitHub cron delay.** Scheduled runs can start 20 minutes to a few hours late.
- **Actions minutes** (private repo, 2000/month). Expected total with daily runs: about 350–1000.

## 14. Out of scope

- Scraping MetaTFT / TFT Academy.
- Changing `/ai-meta`, `/tier-list`, or `/collab`.
- A new ML model, or a separate workflow for the tier list.
- Writing Peak snapshots into `meta_comps`.
- Notifications (Discord, email).
