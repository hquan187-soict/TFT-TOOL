# TFT Tool — Audit Fixes Report (Round 1)

Branch: `fix/audit-round-1` (branched from `main`, 6 implementation commits + 1 docs commit, unpushed)
Date: 2026-12-04

---

## 1. Per-Task Status, Files Changed & Verification Evidence

### Phase 1 — One comp title for every page (P0) — **Done** (`b620158`)
- **Files changed:**
  - `src/lib/comps/comp-display.ts` (new): moved `resolveCompDisplayTitle`, `sanitizeCompDisplayTitle`, `localizePlaystyle`, and added `resolveAiMetaCompTitles` using `generateBilingualCompTitle` while filtering unique traits (`isUnique`, `Unique Trait`, `/uniquegen|uniquetrait/`).
  - `src/components/comps/CompCard.tsx`: re-exports `resolveCompDisplayTitle` and `localizePlaystyle` from `@/lib/comps/comp-display` so existing imports (`scripts/test-audit-regressions.ts`) stay intact.
  - `src/lib/adapters/entity-resolver.ts`: tightened `isGarbageCompTitle` to reject `/unique\s*trait/i` and `/[A-Za-z]19\b/`.
  - `src/lib/data/compact-entities.ts`: preserved `guide_notes.live.owned`, `source`, and `daily_tier` inside `compactMetaCompForShell`.
  - `src/lib/tier-list/tier-data.ts`, `src/components/tier-list/TierCompTile.tsx`, `src/components/tier-list/TierTelemetryTable.tsx`, `src/components/items/CompMatcher.tsx`, `src/components/layout/CommandPalette.tsx`, `src/components/comps/CompListClient.tsx`, `src/lib/meta/ai-meta-insights.ts`, `src/app/units/[slug]/UnitDetailClient.tsx`: switched comp titles and playstyle chips to `resolveCompDisplayTitle`, `resolveAiMetaCompTitles`, and `localizePlaystyle`; updated search haystack in `CompListClient.tsx` to index both resolved titles and raw `custom_name`/`comp_signature`.
  - `scripts/test-comp-display.ts` & `package.json`: pure unit tests added to `npm test`.
- **Verification:**
  - `npm run typecheck && npm test`: passed (`test-comp-display.ts` + 10 existing suites).
  - Playwright check on dev server (`http://localhost:3099`): `0` matches of `/[A-Za-z]19\b/` or `Unique Trait` across `/`, `/tier-list` (grid & table), `/ai-meta`, `/items`, and `⌘K`.

### Phase 2 — One comp list for every page (P0) — **Done** (`9b29615`)
- **Files changed:**
  - `src/lib/comps/select-comps.ts` (new): extracted `OUTDATED_MOCK_SIGNATURES`, `composeDailyTierComps`, and pure `selectDisplayComps(rawComps, { patchLabel, matchCount, dailyTierList, activeSetId })` deduplicated by `comp_signature`.
  - `src/lib/meta/daily-tier-list.ts`: re-exports `composeDailyTierComps`.
  - `src/app/page.tsx`, `src/lib/tier-list/tier-data.ts`, `src/app/items/page.tsx`, `src/app/layout.tsx`, `src/components/layout/CommandPalette.tsx`: wired `selectDisplayComps` using `resolveLiveRankedSource` + `getDailyTierList` (dropped arbitrary `.limit(80)`/`.limit(50)`/`.limit(40)` truncation before filtering).
  - `src/components/comps/CompListClient.tsx` & `src/components/comps/CompCard.tsx`: added `?comp=<comp_signature>` query filtering + `CompQuerySync` inside `<Suspense fallback={null}>` + `forceExpanded?: boolean` on `CompCard` (keeping `defaultExpanded={false}` unchanged).
  - `src/components/tier-list/TierCompTile.tsx`, `src/components/tier-list/TierTelemetryTable.tsx`, `src/components/layout/CommandPalette.tsx`, `src/app/units/[slug]/UnitDetailClient.tsx`: switched comp links to `/?comp=<comp_signature>`.
  - `scripts/test-select-comps.ts` & `package.json`: pure unit tests added to `npm test`.
- **Verification:**
  - `npm run typecheck && npm test`: passed (`test-select-comps.ts` + 11 existing suites).
  - Playwright verification: `/tier-list` count reduced from `68` to `28` (`uniqueSigs: 28`, matching `/` count `28`); `28/28` comp links opened `/` expanding the matching comp; `/?search=Virtuosos19` still matched `Cổ Điển Vladimir & Jhin`; `⌘K` navigation while already on `/` updated `/?comp=...`.

### Phase 3 — Honest data and contradictions (P1) — **Done** (`8a4ad03`)
- **3.1 Live regions & rank floor:** Parsed `sample_regions` & `seed_rank_floor` in `src/lib/sync/sync-status.ts`, surfaced via `src/types/tft.ts`, `src/app/page.tsx`, and rendered dynamically in `src/components/comps/CompListClient.tsx` (`VN2` instead of hardcoded `VN2 · KR · NA1 · EUW1`).
- **3.2 Collab rules copy:** Templated `collab_rule_3`, `collab_rule_5`, `collab_rule_copy`, `collab_rule_sona`, and `collab_sona_tax_desc` in `src/lib/i18n.ts` and interpolated live `COLLAB_RULES` constants (`+12%`, `+22%`, `20`) across `CollabFlexClient.tsx`, `CollabVerdictPanel.tsx`, and `collab-solver.ts`.
- **3.3 Changelog strip:** Deleted static `src/data/meta-changelog.ts`; added `deriveDailyTierShifts` in `src/lib/meta/daily-tier-list.ts` + `CompListClient.tsx` and updated `MetaChangelogStrip.tsx` to return `null` when no shifts exist. Added unit tests in `scripts/test-select-comps.ts`.
- **3.4 Remove fabricated fallback stats:** Removed `?? 4.5` / `?? 50` / `?? 12.5` fallbacks in `src/lib/meta/ai-meta-insights.ts` (`AiMetaCompRow.tsx` / `AiMetaInsightsPanel.tsx` render `"—"`). Deleted `derivePbeUnitBaseline` and `stableHash` stat fabrication in `src/lib/tier-list/tier-data.ts`; converted unbacked stats and tiers to nullable (`TierRank | null`), placed unranked items in a bottom `"Chưa có dữ liệu"` / `"No data"` lane in `TierRowBoard.tsx` + `TierListClientHub.tsx`, rendered `"—"` in `TierTelemetryTable.tsx` / `TierEntityTile.tsx` / `UnitDetailClient.tsx`, and added null-last asc & desc comparators (`compareNullableMetric`, `compareNullableTier`).
- **3.5 Consistent locale formatting:** Added `formatCount` and `formatPercent` in `src/lib/utils.ts`; replaced raw `.toLocaleString` calls in `CompListClient.tsx`, `AiMetaCompRow.tsx`, `AiMetaInsightsPanel.tsx`, `TierListClientHub.tsx`, `TierCompTile.tsx`, `CompLiveDetails.tsx`, `ChampionDetailDrawer.tsx`, `CompEditor.tsx`, `ChampionEncyclopedia.tsx`, `PlayerHeaderCard.tsx`, `ChallengerLeaderboard.tsx`, `RankCutoffsCard.tsx`, `UnitDetailClient.tsx`.
- **3.6 Leaderboard & cutoffs honesty:** Added Grandmaster top-25 fallback (`displayTier: 'GRANDMASTER'`) in `src/lib/riot/leaderboard.ts`, `src/lib/riot/types.ts`, `player-i18n.ts`, `ChallengerLeaderboard.tsx`; added `ước tính` / `estimated` label in `RankCutoffsCard.tsx` when `isEstimated` is true.
- **3.7 Flex unit click:** Updated `src/components/flex/FlexClient.tsx` so clicking a champion defaults to `"Phải có"` (`include`) before cycling/removing.
- **Verification:**
  - `npm run typecheck && npm run lint && npm test` passed cleanly (including updated `resolveLiveRankedSource` test in `scripts/test-audit-regressions.ts` and `deriveDailyTierShifts` tests in `scripts/test-select-comps.ts`).
  - Playwright verification: `/` showed `VN2` (`regionHasMulti: false`), no changelog strip (`changelogPresent: false`); `/collab` showed `12%`, `22%`, `20` (no `+10%`, no `15 inspirations`); `/tier-list?tab=traits` showed `"Chưa có dữ liệu (19)"` in Grid and `19` `"—"` rows pinned at indices `30..48` for both `asc` and `desc` sorts (`nonDashAfterDash: false`); `/flex-toc-he` click on `Ahri` produced `"Phải có Ahri"`.

### Phase 4 — Dead code & lint warnings — **Done** (`a29f6cf`)
- **Deleted:** `src/components/comps/trait-utils.ts`, `src/components/wings/LeftWing.tsx`, `src/components/wings/RightWing.tsx`, `src/context/PinnedCompsContext.tsx`, `src/contexts/PreferencesContext.tsx`, `scratch/` (21 files), and 14 one-off scripts in `scripts/`.
- **Kept intentionally:** `scripts/verify-task10.ts` (part of `npm test`) and `scripts/recompute-telemetry.ts` (referenced in `scripts/crawl-meta.ts:1269,1900` and `docs/PROGRESS.md:651,718` as a migration 002 runbook step).
- **Cleaned preferences & lint:** Removed `starfieldEnabled`, `leftWingOpen`, `rightWingOpen`, `surfaceClarity`, `SurfaceClarity`, reduced-motion starfield logic, `data-starfield`, and `data-surface-clarity` from `src/context/PreferencesContext.tsx` and `orb_starfield` / `orb_starfield_alt` from `src/lib/i18n.ts`, while safely ignoring extra keys on legacy `tft_user_preferences` payloads. Silenced `_activeSetId` in `src/lib/data/set-tables.ts:473` and removed 4 unused vars/imports introduced in Phases 1–2 (`src/app/page.tsx`, `src/app/items/page.tsx`, `src/components/comps/CompCard.tsx`). Note: pre-existing hook/unused-var warnings from `main` in unrelated files were left untouched (see Section 4).
- **Verification:**
  - `npx knip`: none of the deleted files appeared (`Unused files (1): scripts/recompute-telemetry.ts`).
  - Playwright: seeded legacy `localStorage` with `starfieldEnabled`, `leftWingOpen`, `rightWingOpen`, `surfaceClarity` — reload preserved `theme=light`, `lang=en`, `fontScale=lg`, `fontFamily=be-vietnam-pro`, 0 console errors, no `data-starfield`/`data-surface-clarity` DOM attributes; Reset & Light/EN/Jakarta/SM persistence across reload passed.

### Phase 5 — Performance & small UX fixes — **Done** (`1a3ba80`)
- **5.1 `/database` cache < 2 MB:** In `src/lib/data/catalog/database-payload.ts` & `src/app/database/page.tsx`, omitted redundant `augments` copy (using `catalogAugments`), added `slimMetaCompForDatabase`, exported `buildDatabaseReferencePayload`, bumped cache key to `database-reference-payload-v2`, raised `revalidate: 3600`. Measured payload size dropped from `2,107,120` bytes to `1,229,770` bytes (`~1.23 MB`), eliminating the `items over 2MB can not be cached` warning completely.
- **5.2 `revalidate = 3600`:** Raised `revalidate` from `300` to `3600` on `/`, `/tier-list`, `/ai-meta`, `/database`, `/items`, `/builder`, `/collab`, `/units/[slug]`, `src/app/layout.tsx`, and `src/lib/data/collab-payload.ts`. API routes untouched.
- **5.3 Images & LCP `priority`:** Added `qualities: [60, 75]` in `next.config.ts`; added `priority?: boolean` to `CompRow.tsx` / `CompCard.tsx` and passed `priority={idx === 0}` in `CompListClient.tsx`. Verified `imgs[0]` omits `loading="lazy"` while `imgs[1]` keeps `loading="lazy"`.
- **5.4 True HTTP 404 on `/units/xyz`:** Deleted `src/app/units/[slug]/loading.tsx` and moved `src/app/loading.tsx` -> `src/components/comps/HomeLoading.tsx` wrapped in `<Suspense>` inside `src/app/page.tsx` (because ancestor `src/app/loading.tsx` streamed HTTP 200 before `UnitDetailPage`'s `notFound()` ran). Verified `curl` `/units/xyz` -> HTTP `404`, `/units/ahri` -> HTTP `200`.
- **5.5 `/items` metadata:** Exported `metadata.title = 'Xoay theo mảnh đồ | TFT Tool'` in `src/app/items/page.tsx`; verified in DOM (`document.title` and SSR `<title>`).
- **5.6 Builder counter:** Updated `src/components/builder/TraitSidebar.tsx` to render `0 / 10` (dropped `.padStart(2, '0')`); verified empty builder shows `0 / 10`.
- **5.7 Builder role-based auto-placement:** Updated `isFrontlineChampion` + exported `findRoleBasedBoardHex` in `src/components/builder/builder-utils.ts` and wired it into `handleSelectChampion` in `BuilderClient.tsx`. Added unit tests in `scripts/test-builder-board-objects.ts`. Verified in Playwright: clicking `Ahri` then `Kennen` placed `Ahri` at `(row: 3, col: 6)` and `Kennen` at `(row: 0, col: 3)`.
- **5.8 Tier list admin button gate:** Added `checkAdminSession()` mount check in `src/components/tier-list/TierListClientHub.tsx`; verified `"Sửa tier nhanh"` button count is `0` when unauthenticated.
- **5.9 Flex emblem tooltips:** Added `title={emblem.name}` and `title={'Bỏ ' + emblem.name}` in `src/components/flex/FlexClient.tsx`; verified all `16` emblem buttons render `title` attributes (`"Ấn Pentakill"`, etc.).
- **5.10 Cached dynamic Data Dragon version:** Added `getLatestDdragonVersion()` in `src/lib/riot/client.ts` backed by `getRiotCache`/`setRiotCache` (`ddragon:versions:latest`, 86,400s TTL, 4s timeout, `'15.1.1'` fallback). Verified via code/typecheck/build (`RIOT_API_KEY` profile fetch not triggered live without an active Riot key run).

### Phase 6 (Optional) — Lazy-load `AppShell` catalog — **Done** (`0df7165`)
- **Files changed:** Extracted `src/lib/data/shell-payload.ts`, added `source=shell` to `src/app/api/floating-tools/route.ts` (`Cache-Control: public, max-age=300, stale-while-revalidate=3600`), removed SSR `getCachedShellData` blocking from `src/app/layout.tsx`, added guarded singleton fetch in `src/components/layout/AppShell.tsx`, and protected page-synced state in `src/contexts/EntityTooltipContext.tsx` (`hasPageSynced*Ref`).
- **Verification:**
  - HTML byte reduction measured via `curl` on dev server:
    - `/`: `1,825,708` B -> `866,331` B (-52.5%)
    - `/player`: `1,081,336` B -> `131,668` B (-87.8%)
    - `/admin`: `1,000,440` B -> `50,729` B (-94.9%)
  - `GET /api/floating-tools?source=shell`: HTTP `200`.
  - Playwright verification: pinned comp on `/` appeared in `Tiện ích nhanh` (`drawerPinnedHasItem: true`), `Đồ · Lõi · Roll` loaded (`drawerToolsLoaded: true`), all 4 left floating tools (`Xoay bài Collab`, `Thưởng tộc/hệ`, `Lõi nâng cấp`, `Đồ theo tướng`) opened cleanly, `⌘K` from `/player` resolved `Ahri`, `K/DA`, and `Shojin`, hover tooltips worked on `/tier-list?tab=units` and `/flex-toc-he`, 0 console errors.

---

## 2. Before / After Comparison

### Page Counts & Titles (Playwright on `http://localhost:3099`)

| Metric | Baseline (`main`) | After (`fix/audit-round-1`) |
|---|---|---|
| `/` comp count | `28 đội hình` | `28 đội hình` (6 cards above fold at `1440×800`) |
| `/` first 5 titles | `Cổ Điển Vladimir & Jhin`, `K/DA Sona & Zeri`, `Jazz Smeech & Jinx`, `Biên Đạo Nidalee & Ahri`, `K/DA Seraphine & Neeko` | Identical (`Cổ Điển Vladimir & Jhin`, `K/DA Sona & Zeri`, `Jazz Smeech & Jinx`, `Biên Đạo Nidalee & Ahri`, `K/DA Seraphine & Neeko`) |
| `/tier-list` "Đội hình" count | `68` (with duplicates) | `28` (`uniqueSigs: 28`, 0 duplicates, `28/28` links open matching comp on `/`) |
| `/tier-list` Tier S titles | Included `Virtuosos19 Vladimir19`, `Sona19 Unique Trait Sona19`, `Jazz19 Jinx19`, `Nidalee19 Unique Trait Nidalee19`, `KDA19 Neeko19`, etc. | `Cổ Điển Vladimir & Jhin`, `K/DA Sona & Zeri`, `Jazz Smeech & Jinx`, `Biên Đạo Nidalee & Ahri`, `K/DA Seraphine & Neeko` (`0` `/[A-Za-z]19\b/` or `Unique Trait`) |
| `/ai-meta` count & first 5 titles | `28` (`Cổ Điển Vladimir`, `Sona Unique Trait Sona`, `Jazz Jinx`, `Nidalee Unique Trait Nidalee`, `K/DA Neeko`) | `28` (`Cổ Điển Vladimir & Jhin`, `K/DA Sona & Zeri`, `Jazz Smeech & Jinx`, `Biên Đạo Nidalee & Ahri`, `K/DA Seraphine & Neeko`) |
| `/items` (2x Kiếm B.F + Găng Đấu Tập + Nước Mắt Nữ Thần) first 5 comps | `Samira Qiyana`, `Punch Line Sett`, `KDA19 Neeko19`, `Bite Marks Elise`, `Rock Idol` (with `"Slow Roll LvL 6"` / `"Slow Roll Lvl 5"`) | `Rock Aurora & Locke` (`Fast 8`), `K/DA Evelynn & Qiyana` (`Reroll 2V`), `Beach Pop Taliyah & Graves` (`Fast 9`), `Dũng Sĩ Graves & Kayle` (`Fast 8`), `K/DA Seraphine & Neeko` (`Reroll 1V`) (`0` garbage strings) |

### Cross-Page Title Parity (Verified across `/`, `/tier-list`, and `/ai-meta`)
All `28` comps match across `/`, `/tier-list`, and `/ai-meta`, including:
1. `Cổ Điển Vladimir & Jhin`
2. `K/DA Sona & Zeri`
3. `Jazz Smeech & Jinx`
4. `Biên Đạo Nidalee & Ahri`
5. `K/DA Seraphine & Neeko` (`/` = `/tier-list` = `/ai-meta` = `/items` #5)
6. `Hyperpop Seraphine & Ziggs`
7. `Xạ Thuật Sư Vayne & Yorick`
8. `Dũng Sĩ Graves & Vayne`
9. `EDM Zeri & Vi`
10. `EDM Smeech & Zeri`

### Production Build & Route Sizes (`npm run build`)

| Metric / Route | Baseline (`main`) | After (`fix/audit-round-1`) |
|---|---|---|
| Typecheck (`tsc --noEmit`) | Pass (0 errors) | Pass (0 errors) |
| Unit tests (`npm test`) | 10/10 suites pass | 12/12 suites pass (includes new `test-comp-display.ts` & `test-select-comps.ts`, plus `verify-task10.ts` 33/33 & `test-audit-regressions.ts` 22/22) |
| `/database` `unstable_cache` warning | `2,107,120` bytes (> 2 MB failure warning) | **Gone** (`1,229,770` bytes measured payload) |
| Shared First Load JS | `103 kB` | `103 kB` |
| `/` | `34.4 kB / 323 kB (5m)` | `33.9 kB / 391 kB (1h)` |
| `/ai-meta` | `13.7 kB / 357 kB (5m)` | `14.4 kB / 357 kB (1h)` |
| `/builder` | `28.6 kB / 305 kB (5m)` | `32 kB / 304 kB (1h)` |
| `/collab` | `31.3 kB / 309 kB` | `31.5 kB / 309 kB` |
| `/database` | `75.6 kB / 374 kB (5m)` | `75.6 kB / 374 kB (1h)` |
| `/flex-toc-he` | `12.3 kB / 281 kB (5m)` | `12.3 kB / 281 kB (1h)` |
| `/items` | `21.5 kB / 299 kB (5m)` | `22.2 kB / 300 kB (1h)` |
| `/player` | `30.7 kB / 305 kB` | `30.8 kB / 306 kB` |
| `/tier-list` | `20.9 kB / 361 kB (5m)` | `21.4 kB / 364 kB (1h)` |
| `/units/[slug]` | `14.6 kB / 381 kB` | `14.5 kB / 383 kB` |
| `/admin` | `18.4 kB / 276 kB` | `18.5 kB / 276 kB` |

---

## 3. Section 8 Regression Checklist (Playwright, `1440×800` & `390×844`, Dark/Light, VI/EN)

| Area | Status | Notes / Observed Evidence |
|---|---|---|
| `/` Homepage | **PASS** | `28 đội hình`, 6 cards above fold (`1440×800`), expand shows stage boards/items/augments, copy code button, pin/unpin, `"Xem thêm đội hình"` (`10` -> `20`), AI Meta link, search (`Vladimir` -> `3`), `VN2` region label, `0` console errors |
| `/tier-list` | **PASS** | `28` comps (grid + table), `94` units, `36` items, `49` traits (grid + table, `19` unranked traits in `"Chưa có dữ liệu"` / `"—"` sorted last on asc & desc), `390` augments, `"Sửa tier nhanh"` hidden when logged out, `0` console errors |
| `/units/ahri` & `/units/xyz` | **PASS** | `/units/ahri` returns HTTP `200`, renders stats/skill/4 tabs (`Bộ đồ`, `Trang bị`, `Vị trí`, `Đội hình`); `/units/xyz` returns real HTTP `404` |
| `/builder` | **PASS** | Counter renders `0 / 10`, adding `Ahri` -> back row (`r=3, k=6`), `Kennen` -> front row (`r=0, k=3`), `?board=` reload restores board (`1 / 10`), `"Xóa bàn cờ"` clears (`0 / 10`) |
| `/flex-toc-he` | **PASS** | Level `9` toggle, `"Đánh Jazz"` & `"Mở Smeech"`, 16 emblem `title` tooltips, click `Ahri` sets `"Phải có Ahri"` |
| `/collab` | **PASS** | Random pool, rules show `+12%` / `+22%` / `20`, copy link & suggestions render cleanly |
| `/items` | **PASS** | Page title `"Xoay theo mảnh đồ | TFT Tool"`, 8-slot bench (`Kiếm B.F` ×2 + `Găng Đấu Tập` + `Nước Mắt`), craftables, unified matched comps with `"Mở Builder"` / `"Chép mã"` / `"Ghim"`, `"Tra cứu tướng & đồ"` tab |
| `/database` | **PASS** | All 8 tabs (`champions`, `items`, `traits`, `augments`, `matrix`, `odds`, `rewards`, `specials`) render cleanly, unlock guide present, Ahri champion drawer opens, 0 cache warnings |
| `/ai-meta` | **PASS** | `28` AI comps with unified titles, `"Top tướng"` & `"Về mô hình"` tabs functional |
| `/player` | **PASS** | Riot ID search input, region buttons (`VN2`, `KR`, `NA1`, `EUW1`), friends tray & leaderboard card render with `0` console errors (live Riot API lookup depends on active Riot API key) |
| `/admin` | **PASS** | Login password screen renders cleanly (`statusOk: true`; authenticated `CompEditor` / `SystemHealthPanel` save untested without admin key in headless session) |
| `Shell` (Desktop + Mobile + Theme + Lang) | **PASS** | Desktop `1440×800` & mobile `390×844` (`hasOverflowX: false`, 3 nav regions, footer visible), Light/Dark & EN/VI switching + legacy `localStorage` migration + reset/reload persistence, `⌘K` search (`Ahri`, `K/DA`, `Shojin`), all 4 left floating tools + `Tiện ích nhanh` drawer + pinned comps, `0` console errors |

---

## 4. Open Questions for the Owner

1. **Sona Collab unlock threshold (`15` vs `20` inspirations):** Currently kept `COLLAB_RULES.SONA_UNLOCK.inspirations = 20` (12%/22% match `tft19-pbe-11-18-traits.json`, and all UI strings now read `COLLAB_RULES` dynamically). Confirm live Riot patch notes if Riot hotfixed Sona to `15` inspirations.
2. **Legacy Set 18 assets & crawler retirement:** Kept untouched per instructions for owner sign-off:
   - `src/lib/data/tft18-codex.ts`, `src/lib/data/baseline-telemetry.ts`, `scripts/seed-tft18-comps.ts`
   - Legacy crawler `.github/workflows/crawler.yml` and `scripts/crawl-meta.ts`
   - Optional Google font selector entries in Settings popover (`tactical-hud`, `be-vietnam-pro`, `plus-jakarta-sans`, `jetbrains-mono`)
   - Superseded Supabase `meta_comps` rows now hidden by `selectDisplayComps`
   - Merging `src/context/` and `src/contexts/`
3. **Pre-existing lint warnings on `main`:** Removing `_activeSetId` in `src/lib/data/set-tables.ts` and cleaning 4 unused vars from Phases 1–2 eliminated all warnings introduced or targeted by this round. Pre-existing `react-hooks/exhaustive-deps` and unused-var warnings remain in `UnitDetailClient.tsx`, `BuilderClient.tsx`, `InteractiveHexBoard.tsx`, `ChallengerLeaderboard.tsx`, `PlayerClient.tsx`, `QuickRollOddsWidget.tsx`, `set-mechanic.ts`, and `set19-ground-truth.ts`. Confirm whether to clean those in a separate PR.
4. **`AppShell` SSR HTML size vs page payloads:** Phase 6 cut `/player` by 87.8% and `/admin` by 94.9%, while `/` still includes `866 KB` largely due to `CompListClient` props (`staticEntities`, `metaComps`) needed for initial SSR render of the homepage list.

---

## 5. Extra Changes Not Explicitly in the Prompt (and Why)

1. **Moved `src/app/loading.tsx` -> `src/components/comps/HomeLoading.tsx` (wrapped in `<Suspense>` inside `src/app/page.tsx`):** Deleting only `src/app/units/[slug]/loading.tsx` still caused `/units/xyz` to stream HTTP `200` because Next.js App Router wraps child routes in the ancestor `src/app/loading.tsx` Suspense boundary. Moving the homepage skeleton into `page.tsx`'s own `<Suspense>` boundary preserves `/` loading UX while giving `/units/xyz` a true HTTP `404`.
2. **Raised `unstable_cache` TTL in `src/app/ai-meta/page.tsx`, `src/app/builder/page.tsx`, and `src/lib/data/collab-payload.ts` to `3600`:** Updating only `export const revalidate = 3600` left `/ai-meta` and `/builder` at `5m` in `next build` because Next.js clamps route `Revalidate` to the shortest nested `unstable_cache` TTL (`300`).
3. **Kept `scripts/recompute-telemetry.ts`:** Flagged by `knip`, but explicitly referenced by `scripts/crawl-meta.ts` (`1269, 1900`) and `docs/PROGRESS.md` (`651, 718`) as a migration 002 runbook step.
4. **Added `forceExpanded?: boolean` prop on `CompCard`:** Preserved `defaultExpanded={false}` in `CompListClient.tsx` while supporting `?comp=<signature>` expansion, keeping `scripts/verify-task10.ts` Assertion 29 passing cleanly.
5. **Protected page-level `syncStaticData` in `EntityTooltipContext.tsx`:** Added `hasPageSynced*Ref` guards so Phase 6's asynchronous `/api/floating-tools?source=shell` hydration never overwrites richer page-specific entity datasets when a page mounts faster than the fetch.
