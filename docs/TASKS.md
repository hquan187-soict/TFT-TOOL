# Project Tasks & Verification Checklist

- [ ] **Patch 19.2 auto-sync, patch source of truth, VI consistency, dock tooltip (16 Dec 2026).** Plan: `docs/prompts/patch-19-2-auto-sync-master-prompt.md`.
  - [x] Claude: audit (parser misses new Riot layout → 19.2 has 0 changes; `main` tests red; `CURRENT_PATCH` pins web + crawler to 19.1; no auto-merge; 54/94 VI abilities are English; dock tooltip under sticky toolbar) and write the Codex plan. Fixture `scripts/fixtures/tft-patch-19-2.html` saved.
  - [x] Codex: Phases 0–6 implemented and verified locally. See PROGRESS for manual rows, the dock hit-test caveat and owner steps.
  - [x] Claude acceptance review: passed. Fixed in review: bot merges whenever gates pass (manual/unmapped rows reported, not blocking); branch fetched before `--force-with-lease`.
  - [ ] Owner: delete `CURRENT_PATCH` in Vercel and repo variables; optional `VERCEL_DEPLOY_HOOK_URL`; commit; run Live Static Sync + update-tft-meta once.

- [ ] **Champion Builds from live Riot data + navbar entry (9 Dec 2026).** Plan: `docs/prompts/champion-builds-live-data-master-prompt.md`.
  - [x] Claude: audit current lookup, crawler, workflow, and write the Codex plan.
  - [x] Codex: Phases 1–8 (migration 010, daily build aggregates in the Meta AI run, per-host limiter + parallel regions, `/builds` pages, navbar between Dữ liệu and Người chơi).
  - [x] Claude acceptance review: passed. Fixed one item (Supabase page size 100 → 1,000).
  - [x] Owner budget (account ~1,500 min/month): `update-tft-meta` timeout 40, crawl budget 25, 3,000 matches, warning at 1,000 projected minutes; prompt §9/§11 updated.
  - [x] Owner approved; Claude deleted legacy `crawler.yml` (audit test now requires it to stay deleted) and made CI build only on pull requests with a cached `.next/cache`.
  - [x] Owner ran migration 010 in Supabase.
  - [x] First manual run published; `verify-champion-builds.ts` 7/7 PASS.
  - [x] Claude: Riot ID aliases from Data Dragon (Nunu, True Damage Akali, Seraphine, renamed traits) in the pipeline.
  - [ ] Owner: commit the alias fix; confirm `TARGET_MATCHES=3000` (run used 800).
  - [x] Owner: Personal API Key in `RIOT_API_KEY`; approved the Actions budget measures.
  - [x] Claude: Riot key preflight + 3-day artifacts (`update-tft-meta.yml`), Live Static Sync once a day, CI skips docs-only changes.
  - [ ] Owner: commit and merge to `main`; repo variables `CRAWL_REGIONS=vn2,kr,na1,euw1`, `TARGET_MATCHES=3000`, `CRAWL_TIME_BUDGET_MIN=25`; one manual workflow run (~30 min) + `npx tsx scripts/verify-champion-builds.ts`; check run minutes for 3–5 days (target ≤ 33 per run).

- [ ] **Official reward data, Rewards/Collab in navbar, official rank emblems (9 Dec 2026).** Plan: `docs/prompts/rewards-nav-rank-official-data.md`.
  - [x] Audit Data Dragon vs local reward data, reward art, and rank art.
  - [x] Codex: Phases 1–5 (Data Dragon reward/emblem art, augment text from Data Dragon, patch guard for drop tables, `/rewards` route + navbar, `tft-regalia` rank emblems).
  - [x] Claude acceptance review (one icon alias fixed).
  - [ ] Owner commit.

- [x] **Set 19 Team Planner codes (9 Dec 2026)** on `fix/team-planner-set19`.
  - [x] Record six tactics.tools comp codes and their ordered champion IDs as calibration fixtures.
  - [x] Use the supplied tactics.tools ID table covering all 94 Set 19 units.
  - [x] Update the encoder, decoder, copy controls, and regression checks for the supplied slot format.
  - [x] Owner acceptance: the 10-slot Sona & Rakan and Jax codes paste correctly in game.

- [ ] **Live patch sync (9 Dec 2026):** branch `feat/live-patch-sync`, uncommitted. Spec: `docs/prompts/live-patch-sync-master-prompt.md`.
  - [x] Rename the PBE sync to Live Static Sync. Static data from Data Dragon + official patch notes.
  - [x] Display patch 19.1C (data patch stays 19.1). Apply the 19.1B/19.1C balance changes to every numeric source (0 manual).
  - [x] Header strip lists balance changes per release. Official Riot art with local fallbacks only where Data Dragon has none.
  - [x] `scripts/test-live-patch-sync.ts` in `npm test`; typecheck + 14 suites pass; UI checked at 1440px and 390px.
  - [ ] Owner: review and commit, enable "Allow GitHub Actions to create and approve pull requests", run `supabase/migrations/009_live_static_sync.sql`, then dispatch Live Static Sync once.

- [x] **Full-site audit (4 Dec 2026):** report in `docs/AUDIT-2026-12-04.md` (no code changed).
  - [x] P0: one shared comp selector (`src/lib/comps/select-comps.ts`) + title resolver (`src/lib/comps/comp-display.ts`) for home, tier list, items, AI Meta, and `⌘K` (`?comp=<signature>` deep links, `0` `"19"` / `"Unique Trait"` leaks, `28` unified comps).
  - [x] P1: region label from sync status; Collab chips from `COLLAB_RULES`; changelog strip from `meta_tier_list`; `/database` cache slimmed `< 2 MB` (`1.23 MB`); leaderboard GM fallback + cutoff estimated label; Flex pick = `"Phải có"`.
  - [x] Cleanup (Round 1): starfield/wing/surfaceClarity prefs, `trait-utils.ts`, `LeftWing`/`RightWing`, context shims, `scratch/`, 14 one-off scripts (kept `verify-task10.ts` & `recompute-telemetry.ts`), `_activeSetId` lint fix; **owner sign-off needed:** legacy TFT18 data (`tft18-codex.ts`, `baseline-telemetry.ts`, `seed-tft18-comps.ts`), `crawler.yml`/`crawl-meta.ts`, optional fonts.
  - [x] Perf & UX: lazy-load `AppShell` catalog via `/api/floating-tools?source=shell`; `revalidate = 3600` across static routes; removed `derivePbeUnitBaseline` hash stats (`"—"` + bottom `"Chưa có dữ liệu"` lane); moved root `loading.tsx` into `HomePage` `<Suspense>` so `/units/xyz` returns HTTP `404`; `/items` metadata; Builder `0 / 10` & role auto-placement; Tier list admin button gate; Flex emblem `title`; dynamic cached DDragon version. See `docs/audit-fix/REPORT.md`.

- [x] **Comp title fix (4 Dec 2026):** homepage names like "Virtuosos19 Vladimir19" now come from the resolver ("Cổ Điển Vladimir & Jhin" / "Classical Vladimir & Jhin").
  - [x] `resolveCompDisplayTitle` skips AI-owned `custom_name` / `custom_name_en` (still in `guide_notes.live.owned`).
  - [x] `saveComp` drops `live.owned` keys of fields the admin changed (`src/lib/meta/owned-fields.ts`), so admin names show at once.
  - [x] Python `StaticEntityCatalog` resolves `DA_<Name>19` champion/trait IDs and strips the set number in its name fallback; notebook rebuilt.
  - [ ] Re-upload `TFT-Meta-AI-v1.ipynb` to Kaggle if the Kaggle copy is used

- [x] **Daily tier list + Peak discovery (4 Dec 2026):** once-daily S / A / Peak tier list (`meta_tier_list`) built by the Meta AI pipeline and rendered on the homepage.
  - [x] Phase A–B: `supabase/migrations/008_meta_tier_list.sql` (RLS matching 007) and TypeScript contract (`DailyTierList`, `DailyTierEntry`, `PeakInfo`, `PeakEvidence`, `CompLiveStats`, `CompGuideNotes.peak_watch`) in `src/types/tft.ts`.
  - [x] Phase C: extracted `summarize_board_group`, exposed `ALL_CLUSTERS` / `ALL_CLUSTER_INDICES`, added `classify_item`, `is_artifact_item`, `is_hero_augment`, `comps_overlap` (canonicalized via catalog), S/A smoothing + hysteresis ranking with full `comp` snapshots on S/A/Peak entries, all 6 Peak detectors (`hidden_gem`, `off_role_build`, `hero_augment`, `artifact_spike`, `emerging`, `admin_watch`), CELL 5B Supabase upsert + 30-day retention + sync status summary, `DailyTierListTests` in `test_meta_pipeline.py` (23/23 pass), and regenerated `TFT-Meta-AI-v1.ipynb`.
  - [x] Phase D: protected `peak_watch` in `ADMIN_ONLY_NOTE_KEYS` / `has_admin_guide_fields`, whitelisted `peak_watch` in `saveComp`, and added the Peak watch checkbox + summary badge in `CompEditor`.
  - [x] Phase E: built `src/lib/meta/daily-tier-list.ts` (`getDailyTierList`, `parseDailyTierListRow`, `composeDailyTierComps`), wired `src/app/page.tsx` (`generated_at` formatted in `Asia/Ho_Chi_Minh`), updated `deriveCompTier` / `computeIsSpicy` (AI-owned `'Spicy'` yields to daily S/A) and Peak status chip (`"Chờ dữ liệu"` / `"Needs data"`) in `CompCard`, added `"Vì sao là Peak"` / `"Why Peak"` in `CompLiveDetails`, added `'tier_list'` sort and `"Peak · Bài dị"` label in `MetaFilterToolbar` / `CompListClient`, and added TS regression coverage (20/20 audit regressions).
  - [x] Phase F: switched `.github/workflows/update-tft-meta.yml` to once-daily `0 20 * * *` (03:00 VN), uploaded `daily_tier_list.json` artifact, and updated `SystemHealthPanel` to show `"Meta AI (03:00)"` and `summary.tier_list`.
  - [ ] Apply migration 008 in Supabase
  - [ ] Tune tier thresholds after 3 days of real data
  - [ ] Personal Riot API key (pending; dev key must be refreshed daily)

- [x] Audit the UI/UX on production and against MetaTFT, tactics.tools, and TFT Academy. Write the redesign plan in `docs/UI-REDESIGN-PLAN.md`.
- [x] Owner decisions for the UI redesign (plan §10): an industry-standard look with three signature elements, Google Sans Flex only, real AI stats preferred on the homepage, and full scope through Phase 9.
- [x] UI redesign Phase 0: lock the direction, take baseline screenshots, and archive the conflicting specs.
  - [x] Write the direction contract (six blocks, 10 routes) in `.impeccable/surfaces/src-components-layout-appshell-tsx.md`.
  - [x] Archive `docs/DESIGN.md` to `docs/archive/`, mark the local `_stitch_templates/` obsolete, and repoint `AGENTS.md` and `PROJECT_HANDOFF.md`.
  - [x] Capture 22 baseline screenshots (11 routes at 1440 px and 390 px) in `artifacts/ui-baseline/` (gitignored). Validate home, unit detail, admin, and mobile captures.
  - [x] Move the root `DESIGN.md` to Phase 9, per impeccable (document the built system, not the intent).
- [x] UI redesign Phase 1: introduce tokens with legacy aliases, apply the type scale, remove `font-mono`, Google Fonts links, and HUD utilities, and correct cost colors.
  - [x] New dark and light token sets in `globals.css`, with the legacy variable names kept as aliases, plus `--season-accent` and `--season-shell` per set through `html[data-set]`.
  - [x] Add type-role sizes (`micro` through `h1`) to `tailwind.config.ts` and register them with `tailwind-merge` in `cn()`.
  - [x] Run the codemod over 100 files: pixel sizes to roles, `font-mono` to `tabular-nums` (except the Team Planner code and admin), heavy weights to bold, no positive tracking, one `text-h1` size, HUD utilities removed.
  - [x] Align cost colors with the AGENTS.md mandate in `utils.ts`, `CompHexBoard.tsx`, and Tailwind.
  - [x] Remove the Google Fonts link; load the optional fonts only when the user selects one (`src/lib/fonts.ts`).
  - [x] Verify with typecheck, `npm test`, 22 screenshots (all 200, no broken images), the light theme, mobile, and the lazy font switch.
- [x] UI redesign Phase 2: build shared UI primitives, merge trait badges, and migrate Phosphor icons to Lucide.
  - [x] Migrate the three Phosphor files to Lucide and uninstall `@phosphor-icons/react`.
  - [x] Merge `TraitBadgeHex` into `TraitBadge` (neutral chip; only the tier hexagon carries color; `showName` for dense rows) and move `TraitIcon` to the trait tokens. Update `scripts/verify-trait-icons-r5.ts`.
  - [x] Add `UnitStars` (SVG stars, silver/gold/prismatic) and use it in `ChampionIcon` and `CompUnitPortrait`; retoken their lock, 2-slot, role, and mechanic badges.
  - [x] Add `Tabs` (season-accent underline or segmented, arrow-key navigation) and replace all 7 hand-built tab bars.
  - [x] Add `buttonClass` (primary / secondary / ghost; 28 / 32 / 40 px) and use it on the error, 404, and Collab builder buttons; remove `.btn-gold-solid`.
  - [x] Add the `--shadow-popover` token (select menus, tooltips); promote 91 non-overlay 10 px labels to 11 px; delete the unused `ui/HexBoard.tsx`.
  - [ ] Deferred to the first phase that uses them: `StatCell`, `IconButton`, `Toast` (Phase 4); `PageHeader`, `EmptyState`, `Skeleton` (Phases 3-7); `CostFilter` (Phase 5).
- [x] UI redesign Phase 3: build a two-tier navbar, a tools dock, a mobile bottom bar, and use the TFT Tool name.
  - [x] Group navigation into 5 groups (Đội hình, Tier list, Công cụ ▾, Dữ liệu, Người chơi) with no route changes; add `SectionNav`, the 40 px section bar for groups with 2+ pages.
  - [x] Replace the 184 px "Tra cứu nhanh" rail with a 44 px icon dock that has hover/focus labels and absorbs the header "Tiện ích" button. The docked reference panel `calc()` is unchanged because the desktop header stays 57 px.
  - [x] Mobile: 48 px top bar (logo, search, utilities, settings) and a fixed 56 px bottom tab bar with safe-area padding; the section bar scrolls the current link into view.
  - [x] Rename TFT.VN to TFT Tool (logo, footer, settings, page titles); compact footer; sentence-case nav, settings, and palette copy; theme names "Tối" / "Sáng".
  - [x] Restyle the command palette, settings popover, and utilities drawer onto neutral tokens and the popover shadow; remove the "HUD //" and "CFG //" prefixes, the hardcoded "Mùa 19", and dead code (legacy Navbar props, the duplicate palette, `getTierStyles`, `.nav-tab-indicator`, `.safe-area-footer`).
  - [ ] Not done: freshness text in the section bar (the shell has no snapshot data), "Đã ghim" as a section link, and dock keyboard shortcuts.
- [x] UI redesign Phase 4: share `CompRow` between the homepage and AI Meta, apply the honest-stats rule, and restyle the one-line filters and expanded panel.
  - [x] `CompRow` (tier rail and cell, title + playstyle + source, one line of trait chips, full board without names, faded carry splash, stats, icon actions) used by `CompCard` and `AiMetaCompRow`; container queries on `.comp-list` (one line from 1200 px, two tiers from 560 px) so docked mode works.
  - [x] Honest stats: curated guides show "—" and "Giáo án" in rows and in the ⌘K palette; `StatCell`, `iconButtonClass`, portalled `Toast`, `PageHeader` added.
  - [x] AI Meta header via `PageHeader` with a "Về mô hình" popover; sticky one-line filter toolbar; expanded panel and board labels on neutral tokens; changelog strip without pink.
  - [x] Raw `DA_*` augment IDs: the shell now appends catalog augments that comps recommend but the DB lacks.
  - [ ] Not done: tier group headers (conflict with sort modes); 142 catalog augment names are all-caps Vietnamese (Phase 7, Database).
- [x] UI redesign Phase 5: add the compact Tier List grid and table views, and fix the Lee Sin portrait.
  - [x] Compact comp grid (carry portrait, main trait, name; hover card with the board and real figures or "Giáo án"); 48 px entity tiles without card frames; figures only when ranked games exist.
  - [x] Table: "—" instead of the tier-derived fallback figures, no "#", icon pin/copy actions, sentence-case headers.
  - [x] `TierCrest` renders tier tokens (6 PNG badges removed) for all 16 users; new `CostFilter`; `PageHeader` + segmented view switch; pink removed from chips, admin bar, and the info tooltip card.
  - [x] Lee Sin portrait verified loading in grid and table.
  - [ ] Not done: pin and copy on compact grid tiles (still in the table view and on the homepage).
- [x] UI redesign Phase 6: update Builder, Flex, Collab, and Items.
- [x] UI redesign Phase 7: update Database, Unit detail, Player, and Admin.
- [x] UI redesign Phase 8: complete the mobile, light theme, accessibility, and performance passes.
- [x] UI redesign Phase 9: run the detector and final review, then document `DESIGN.md`.
- [x] **Meta AI single pipeline upgrade (4 Dec 2026):** one scheduled pipeline (`train_meta_v2.py`) feeding `tft_meta`, `meta_comps`, and `entity_telemetry`, with admin edits protected.
  - [x] Phase 1: 1–14 day sliding window by `game_datetime` (default 4) with checkpoint rotation and ≥ 20% fresh matches; optional multi-region crawl (`CRAWL_REGIONS`) on one shared rate limiter; boards under 6 valid units dropped, trait counts clamped to breakpoints, unresolved IDs reported against `static_entities`.
  - [x] Phase 1: per comp difficulty (score + reasons), playstyle, placement 1–8, level, board value, last round, damage, 3★/emblem/contested rates, play rate + trend, 6 tiers S/A/B/C/D/Spicy; `entity_telemetry` rows with Top 3 Bayesian-delta relations.
  - [x] Phase 1: `sync_notebook.py` rebuilds the Kaggle notebook from the script (CI fails when stale); `test_meta_pipeline.py` covers the helpers.
  - [x] Phase 2: `meta_comps` upsert with `guide_notes.live` fingerprints (admin-edited name, tier, board, playstyle, tips, English name are never overwritten; pins and admin-only notes untouched); stale AI and legacy crawler rows removed only when untouched, unpinned, and not PBE; `entity_telemetry` upsert + stale purge; `cleanup_expired_security_records()` RPC.
  - [x] Phase 2: `system_sync_status` keeps `published_*` on failed runs; web reads `tft_meta_ai` first via `resolveLiveRankedSource` (home, tier list, Collab, admin health).
  - [x] Phase 2: AI workflow at 03:00 and 15:00 VN with `crawl_regions` / `window_days` inputs (repo vars `CRAWL_REGIONS`, `WINDOW_DAYS`, `SEED_RANK_FLOOR` default emerald); legacy `crawler.yml` manual only and no longer purges AI or PBE rows.
  - [x] Phase 3: `CompLiveDetails` (placement bars, live stats, difficulty reasons, trend, BiS and augment deltas, sample line) on homepage rows and AI Meta; difficulty chip and AI/Admin source label in rows; AI Meta 6-tier filter and sample window / regions / rank floor in the header.
  - [x] Homepage keeps the hand-curated guide when AI data is live: each ranked AI comp borrows the matching reference guide (same carries, ≥ 4 and ≥ 50% shared units) for roll timing, early board, augments, items, and tips, with a source link. Admin-written notes on the AI row win.
  - [ ] Refresh the Riot API key in `/admin` and confirm the first scheduled run publishes `meta_comps` and `entity_telemetry` (last scheduled run, 3 Dec 20:22 UTC, stopped on HTTP 401).
  - [ ] Watch GitHub Actions minutes on the private repo (two runs a day, usually 10–25 minutes each).

- [x] Remove the star overlay from champion portraits in the Champion Builds popup and verify portrait borders and build lookup.

- [x] Count equipped Set 19 emblems in Team Builder and verify that emblem-derived Beach Pop and Heartsteel breakpoints enable instruments and Bias.

- [x] **Fast 8–10 Flex:** Require a real 4–5 gold damage carry at 2★ or higher on the final board. Show tempo, Smeech unlock, item transfers, and the final board. Evaluate legal Sona Producer bands at level 10.
- [x] Let Flex search with or without its selected emblems and Collab pool. Add icon-based emblems, champion filters, compact Collab portraits, and primary AI Meta and Flex navigation.
- [x] Cover Flex scenarios in the npm regression suite. Verify desktop and mobile interaction and Team Builder imports, including Sona's band.

- [x] Capture the public TFT Academy Set 19 compositions and their linked variants, and map the detail data to the project catalog.
- [x] Deliver and validate the scoped Supabase SQL replacement with tier and variant filters.
- [x] Verify production contains all 40 TFT Academy reference rows after the user's import.
- [x] Remove the import's dependency on temporary tables and verify isolated statement execution and rollback.
- [x] Verify the public Vercel home page displays the new 40-composition reference list after its cache refresh.
- [x] Resolve live AI snapshot champion and trait IDs, use localized composition titles, and verify every portrait in the published snapshot.
- [x] Add compact AI Meta rows, labeled statistics, stars above portraits, and tooltips with composition-specific item recommendations.
- [x] Verify direct Team Builder navigation and clipboard import with the composition title, champions, stars, and items.
- [x] Verify composition rows and Team Builder actions on the production deployment.
- [x] Add manual first-day VN2 ranked seed floors for Emerald+ and Gold+ in GitHub Actions and Kaggle.
- [x] Verify rank selection and checkpoint isolation locally and include the sampling floor in published metadata.
- [x] Dispatch the Set 19 Gold+ run with a 250-match target and a 200-match publication threshold.
- [x] Verify Supabase received the first-day Set 19 snapshot with 250 Gold+ matches.
- [x] Confirm why Set 19 Meta AI run #15 succeeded without publishing, and identify which run wrote the Set 18 row.
- [x] Keep mismatched AI Meta snapshots out of the active-season panel and verify the pending and current-data states.
- [x] Deploy the AI Meta active-season check and verify the production pending state or a published Set 19 result.
- [x] Diagnose the Set 19 Meta AI Actions failure using the failed job and original checkpoint logs.
- [x] Isolate Meta AI crawl checkpoints by target set and patch and refresh the match queue on rollover.
- [x] Verify a Set 19 Meta AI Actions run selects patch 19.1, ignores Set 18 caches, and handles an empty ranked ladder without failing.
- [x] Verify Set 19 model training and publishing using the day-one Gold+ sample.

- [x] **Set 19 release labels (2 Dec 2026):** Display the configured live patch and label pre-release estimates as reference data.
  - [x] Use the crawler's published set and patch summary to enable ranked data. Preserve reference guides while current-patch ranks are unavailable.
  - [x] Set Vercel's `CURRENT_PATCH` to `19.1` and verify TypeScript and the regression suites.
  - [x] Verify the production deployment on the public domain.
  - [ ] Confirm the first successful ranked crawl for the current patch.

- [x] **Set 19 champion equipment recommendations (2 Dec 2026):** Reconcile all 94 portraits in the supplied reference with the active champion catalog, then curate three core items and two alternatives for each.
  - [x] Use the shared build engine for quick reference, the Database, champion details, and tooltips.
  - [x] Verify canonical equipment IDs, bilingual names, local icons, alternate builds, and Radiant upgrades across the roster. Check both Akali forms and Sona in the browser.

- [x] **Split-screen match reference (2 Dec 2026):** Dock the reference to either screen edge, reflow the page into the opposite half, and restore the full page on close.
  - [x] Keep the active reference during navigation and undocking. Disable the floating window below 768 px and allow docking from 1024 px.
  - [x] Verify edge detection, equal panes, responsive compositions and Team Builder, and mobile lockout.

- [x] **Floating match reference (2 Dec 2026):** Add left-side launchers for Collab Flex, trait and augment reward odds, augment search, and per-champion builds.
  - [x] Keep the non-modal window open across app navigation and preserve the current tool's selections. Support pointer and keyboard movement and resizing within the viewport.
  - [x] Reuse the active-set Collab payload, Database catalog, reward tables, equipment icons, and champion build engine. Verify that a newer augment record supersedes the reference, while older rows retain the reference.
  - [x] Verify resize boundaries and switching tools with automated checks, exercise desktop and mobile browser flows, and generate the Graphify report for `src/components`.

- [x] **Set 19 PDF reference audit (1 Dec 2026):** Reconcile the MetaTFT printout with the current set catalog. Correct 32 unlocks, update champion abilities and trait effects, and fill empty augment artwork and Vietnamese descriptions.
  - [x] Extract and cross-check all 52 pages, verify 94 champion cards, and generate the PDF-only Graphify reports.
  - [x] Add transparent cropped icon PNGs and prepare the repeatable Supabase SQL correction.
  - [ ] Deploy the app, then apply the SQL in Supabase and review the affected and unmatched row counts.
  - [ ] Verify the official TFT Unreal champion portrait export or supply matching files in `public/unit`. Reconcile unmatched augment cards and the documented source conflicts when verified game data is available.

- [x] **Database reference catalog (1 Dec 2026):** Make champions, items, traits, and augments directly browsable on `/database`. Keep recipe, roll odds, rewards, and special mechanics available.
  - [x] Cross-check the four PDFs and the Set 19 PBE 11-18 source. Include 94 champions, 49 traits, 357 augments, and 152 items.
  - [x] Verify the local Riot key against TFT League VN2 and wire available Data Dragon item images.
  - [x] Connect the five supplied PNGs in `public/item` by catalog ID.

- [x] **Equipment synchronization and Team Builder (1 Dec 2026):**
  - [x] Share one active-set equipment catalog across Database, Builder, Item Flex, Quick Search, tier lists, item tooltips, and meta comps. Resolve old identifiers to canonical IDs for display and scheduled sync.
  - [x] Place champion and equipment tabs to the left of the 28-hex board, with position and team information below. Validate Heartsteel Bias badges and Gu Feng scrolls on equip and on board changes.
  - [x] Publish and read back all 152 active equipment rows in Supabase. Verify equipment references across all 48 stored meta comps and exercise Builder on desktop and mobile.
  - [ ] Verify the next Set 19 upstream equipment manifest when available and update the reference list for any new or retired items.

- [x] **Builder and Set 19 localization follow-up (1 Dec 2026):**
  - [x] Suppress champion portrait hover on placed Builder units and reject emblems for traits the holder already has, including on saved boards.
  - [x] Match Set 19 special item cards to catalog artwork and reuse available reward assets. Record the remaining dedicated image filenames in PROGRESS.md.
  - [x] Reconcile supplied item and trait translations and fix mixed-language UI found in the route audit.
  - [ ] Add dedicated special-mechanic images and complete Vietnamese source translations for remaining augments.

- [x] **Task 1: Fix Supabase upsert error in `scripts/sync-cdragon.ts` and sync all 4,330 TFT18 entities.**
  - [x] Deduplicate by entity `id` via `Map` to prevent PostgreSQL batch collision.
  - [x] Implement chunked upserts of 250 items with real-time progress logging.
  - [x] Sanitize Supabase admin client URL/Key (clean trailing slashes and quotes).
  - [x] Diagnose and resolve transient HTTP 555 gateway response when connecting with `sb_secret_` service role key, verifying all 18 batches complete cleanly.
  - [x] Verified exact row count: all 4,330 entities (91 champions, 36 traits, 2,365 items, 1,838 augments) synced in Supabase `public.static_entities`.

- [x] **Task 2: Configure Riot API Key & verify `scripts/crawl-meta.ts` (Round-Robin + Jaccard clustering + Spicy Off-Meta flag).**
  - [x] Build token-bucket rate limiter with exponential backoff on HTTP 429.
  - [x] Implement Jaccard similarity ($\ge 70\%$) clustering and 3-BiS item calculation.
  - [x] Implement admin column preservation logic on upsert.
  - [x] Implement `public.processed_matches` deduplication and PUUID resolution fallback.
  - [x] Resolve PostgreSQL batch collision error (`ON CONFLICT DO UPDATE cannot affect row a second time`) via signature merging and chunking.
  - [x] Test live crawler crawl with active Riot API key on `vn2`: successfully crawled 50 matches (46 unique recorded) and upserted 90 live meta comps into Supabase.

- [x] **Task 3: Wire Home Page (`src/app/page.tsx`) to live Supabase `meta_comps` & `static_entities` with Tier/Region/Spicy filters.**
  - [x] Create starter mock and live database fallback query.
  - [x] Fetch `meta_comps` + `static_entities` in parallel with ISR `revalidate = 300`.
  - [x] Enrich `core_units` and `board_positioning` with Vietnamese names/icons from `static_entities`.
  - [x] Sort comps: `is_pinned` → `tier_override` (S>A>B>C) → `avg_placement` ascending.
  - [x] Implement `MetaFilterBar` client component: Hạng (Tier), Khu vực (Region), Chế độ xem, Tìm theo Tướng.
  - [x] Implement `CompListClient` client component with `useMemo` filter + zero-reload filtering.
  - [x] Add region badges (VN2/KR/NA1/EUW1), spicy off-meta badge 🌶️, and HOT META pin to `CompCard`.
  - [x] Enhanced `CompCard` expanded view: trait style dots, augment section, early-game units row.
  - [x] Verified with `npm run typecheck` (0 errors) and `npm run build` (✓ 4/4 pages, ISR 5min).

- [x] **Task 3.5: Critical Data Pipeline Fix, Set 13 Deletion & Pro Esports UI/UX Overhaul.**
  - [x] Completely removed all hardcoded Set 13 mock data (`Corki`, `Rumble`, `Tái Chế`, `Silco`) from `src/app/page.tsx`, `scripts/crawl-meta.ts`, `scripts/sync-cdragon.ts`, and `CompEditor.tsx`.
  - [x] Created `src/lib/data/baseline-comps.ts` with 6 authentic `TFT18` meta comps (*Thần Rừng Ezreal*, *Hoa Linh Sett*, *Tiên Hắc Ám Morgana*, *Gai Đen Malphite*, *Tiên Linh Rakan*, *Lên 9 Exodia Lux*) strictly verified against CDragon HTTP 200 URLs.
  - [x] Created `scripts/seed-tft18-comps.ts` (`npm run seed:comps`) to seed baseline comps directly into Supabase.
  - [x] Created `src/lib/items.ts` and `src/components/ui/ItemIcon.tsx` with recipe tooltips and automatic URL normalization fixing 404s.
  - [x] Fixed `ChampionIcon.tsx` carry/tank clipped badges with dedicated non-clipped micro-pills above avatars.
  - [x] Updated `AGENTS.md` and `docs/DESIGN.md` with `design-taste-frontend`, `impeccable`, and `frontend-design` standards (banning AI slop, emojis in stats/buttons, glowing app halos).
  - [x] Streamlined top navbar (`52px` height) with geometric `TFT.VN` wordmark, `MÙA 18` badge, and live telemetry dot.
  - [x] Fixed clipped title header on Home Page (`src/app/page.tsx`).
  - [x] Built compact single-row `MetaFilterBar` and high-density collapsed `CompCard` (`~76px` height) with `tabular-nums` columns.
  - [x] Built True CSS Hexagonal 28-Hex Board (`HexBoard.tsx`) with `clip-path: polygon(...)`, authentic odd-row offsets, cost borders, and tactical labels.
  - [x] Fixed Node v24 Windows `readlink` EISDIR webpack compilation issue via `scripts/patch-node24.js` in `package.json`.
  - [x] Verified with `npm run typecheck` (0 errors) and `npm run build` (✓ 4/4 pages).

- [x] **Task 4: Build Smart Item Flex & Encyclopedia Page (`src/app/items/page.tsx`).**
  - [x] Build interactive 9-component bench selector (Hàng Chờ Mảnh Đồ) with click-to-add/remove, duplicate support, and clear-all.
  - [x] Compute craftable completed items in real-time from bench using multiset matching against TFT_STANDARD_ITEMS recipe map.
  - [x] Smart Comp Matcher: score all active meta_comps by BiS item overlap, display Top 3 with "% Khớp Đồ" badge and "Slam ngay" highlight.
  - [x] Champion Encyclopedia: filterable grid by Cost (1–5g), Trait, Unlockable status, and free-text search with per-champion BiS items from meta_comps.
  - [x] Champion detail panel: stats grid (Máu/SMCK/Tốc Đánh/Giáp/Kháng Phép/Tầm Đánh/Năng Lượng), traits, BiS items, unlock condition (Set 19).
  - [x] Navbar updated: merged "Xoay Bài Theo Đồ" + "Tra Cứu" into single "Xoay Bài & Tra Cứu" link pointing to `/items`.
  - [x] Verified with `npm run typecheck` (0 errors) and `npm run build`.

- [x] **Task 5: Build lightweight Secret-Key Admin Editor (`/admin`) for custom Vietnamese comp names, tier overrides, and tips.**
  - [x] Implement secret key gate (`ADMIN_SECRET_KEY`) with server actions (`verifyAdminKey`, `checkAdminSession`, `logoutAdmin`) and HTTP-only cookie + localStorage rehydration.
  - [x] Build comp list for active set (`TFT18`) with real-time search, tier pills (S/A/B/C/Pinned), and refresh/logout controls.
  - [x] Create comprehensive comp editor (`CompEditor`): rename comps (`custom_name`), toggle `is_pinned` (HOT META), override tier (`Auto`, `S`, `A`, `B`, `C`), playstyle, item priority, recommended augments, `early_game`, `roll_timing`, and multiline Vietnamese tips.
  - [x] Build interactive 28-hex (4x7) mini board editor (`BoardEditor`): click empty hex to place champions, click placed champion to assign up to 3 items with item picker, remove individual items, remove champion, or clear board, saving to `board_positioning` JSONB.
  - [x] Invalidate public home page ISR cache immediately via `revalidatePath('/')` on save.
  - [x] Verified with `npm run typecheck` (0 errors) and `npm run build` (✓ 4/4 pages, /admin dynamic server route).

- [x] **Task 6: Build VN2 Player Lookup (`/player`) with 5-min Supabase/ISR caching & URL-encoded Team Builder (`/builder`).**
  - [x] Implemented multi-region player lookup (`VN2`, `KR`, `NA1`, `EUW1`) via Riot Account-v1 (`by-riot-id`) -> TFT-Summoner-v1 -> TFT-Match-v1 (last 10 matches).
  - [x] Added 5-minute Rate-Limit Shield using Next.js `unstable_cache` keyed by `region:gameName:tagLine` and manual "Làm mới" action respecting 5-minute cooldown.
  - [x] Enriched player match history with Vietnamese localized champion names, cost borders, star ratings, and CommunityDragon item icons.
  - [x] Built interactive 28-hex (4x7) Team Builder (`/builder`) with click-to-place and drag-and-drop units, 3-item equipping, and 1★/2★/3★ star toggling.
  - [x] Implemented dynamic trait synergy calculator respecting the TFT duplicate champion rule (duplicates do not double-count traits) with bronze/silver/gold/prismatic style badges.
  - [x] Implemented Zero-DB compressed Base64 URL parameter serialization (`?code=...`) with one-click "Sao chép Link Chia Sẻ" button.
  - [x] Verified with 24/24 automated test assertions in `scripts/verify-task6.ts`, `npm run typecheck` (0 errors), and `npm run build` (✓ 7/7 pages compiled).

- [x] **Task 22.1: Meta Filter Toolbar & Comp Classification Overhaul (Granular Playstyle, Hero Augment Tag, Dropdown Tier & Region).**
  - [x] Transformed flat Tier strip `[Tất Cả] [S] [A] [B] [C] [D]` into a compact popover dropdown (Tất Cả, Bài Dị / Special, S, A, B, C, D) with color tokens.
  - [x] Transformed flat Region strip `[All] [VN2] [KR] [NA1] [EUW1]` into a compact popover dropdown `Khu Vực` / `Region` (All, VN2, KR, NA1, EUW1).
  - [x] Granular Playstyle & Mode filter: separated into `Tất Cả`, `✨ Lõi Anh Hùng` (Hero Augment), `🔁 Reroll 1 Vàng`, `🔁 Reroll 2 Vàng`, `🔁 Reroll 3 Vàng`, `📈 Fast 8`, `👑 Fast 9 / Exodia`, `⭐ 7 Vàng`, `🔒 Mở Khóa`, `⚡ Bài Dị`, and `📌 Đã Ghim`.
  - [x] Fixed `deriveCompTier` & `TierCrest`: enabled canonical `'SPECIAL'` tier mapping to render `/brand/tier-special.png` (PEAK / Special crest).
  - [x] Cleanly separated Hero Augments (`hero_augment`) from Spicy off-meta comps in both database SQL scripts and frontend classification.
  - [x] Added prominent `✨ Lõi Anh Hùng` badge on `CompCard` and normalized playstyle labels.
  - [x] Expanded `TierRating` to include `'SPECIAL'`, updated `CompGuideNotes.category` in `src/types/tft.ts` and symmetrical VI/EN i18n keys.
  - [x] Verified with `npx tsc --noEmit` (0 errors), `npm run build` (13/13 static routes), and Playwright browser QA.

- [ ] **Task 7: Riot API Player Pipeline, 5-Axis Radar, Leaderboard, `/admin` Polish, Crawler Audit & Deployment (Local Complete; Live Deploy/Secrets Manual).**
  - [x] **Riot API Player Pipeline & Serverless Cache (`004_riot_serverless_cache.sql`):** Fixed `RIOT_API_KEY` quote/whitespace sanitization, regional routing split (`account-v1` on `asia`/`americas`/`europe`; `tft-match-v1` on `sea`/`asia`/`americas`/`europe`; `tft-summoner-v1` & `tft-league-v1/by-puuid` on `{region}`), Unicode `encodeURIComponent`, honest `400/401/403/404/429` error classification, exact `tft-match-v1` fields (`gold_left`, `last_round`, `level`, `placement`, `players_eliminated`, `total_damage_to_players`), and `riot_api_cache` (5m/30m TTL + in-memory fallback).
  - [x] **5-Axis Tactics.tools Playstyle Radar & Challenger Leaderboard:** Implemented `src/lib/player/playstyle-analyzer.ts` (deterministic `0–100` scores + `S–D` grades across `flexibility`, `econTempo`, `clutchCap`, `consistency`, `aggression`, histogram, favorites) and `GET /api/leaderboard` (`src/app/api/leaderboard/route.ts`, Top 25 per region, 30m cache).
  - [x] **`/player` UI Overhaul & `Mở Bàn Cờ Trong Builder`:** Implemented `PlayerHeaderCard` (synced with Left Wing `W5`), zero-dependency SVG `PlaystyleRadarCard`, `PlacementHistogramCard`, `PlayerFavoritesCard`, clickable `ChallengerLeaderboard`, `MatchHistoryList`, and `MatchDetailCard` (`/builder?board=...` export) under `<Suspense>`.
  - [x] **`/admin` Polish & `.github/workflows/crawler.yml` Audit:** Restyled `/admin` strictly to Cream Stone / Smoked Basalt + Muted Jade tokens with Set 19 `7g` (`--cost-7`) & Unlockable (`🔒`/`unlock_chains`) support + `<EntityTrigger>`; updated `.github/workflows/crawler.yml` to Node 20, `timeout-minutes: 5`, 4-region Round-Robin (`vn2`, `kr`, `na1`, `euw1`), keeping live `TFT18` active with `NEXT_PUBLIC_ACTIVE_SET_ID=TFT19` ready to enable.
  - [x] **Suspense Hygiene & Local Pre-Gate Verification:** Verified 5/5 `useSearchParams()` routes wrapped in `<Suspense>`, `npx tsc --noEmit` (0 errors), `npx tsx scripts/verify-task7-r1.ts` (11/11 passed), and `npm run build` (exit 0, 11 routes, `Generating static pages (10/10)`).
  - [ ] **Pending Manual Supabase SQL Migrations (1-time run in Supabase SQL Editor):**
    - `supabase/migrations/002_telemetry_and_bilingual.sql`
    - `supabase/migrations/003_curated_tiers.sql`
    - `supabase/migrations/004_riot_serverless_cache.sql`
    - `supabase/migrations/005_sync_status_and_admin_secrets.sql`
    - `supabase/migrations/006_security_hardening_rls.sql`
    - `supabase/migrations/007_tft_meta_and_constraints.sql`
  - [ ] Configure repository secrets on GitHub (`RIOT_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`).
  - [ ] Trigger manual workflow test on GitHub Actions and verify execution.
  - [ ] Deploy frontend to Vercel with environment variable configuration (manual — not auto-deployed).

- [x] **Task 8: Fix Item ID Resolution, Match History Items, UI Bugs & Navigation Speed.**
  - [x] Built unified, resilient item resolver `src/lib/adapters/item-resolver.ts` (`resolveItemEntity`, `buildItemEntityMap`, `normalizeItemKey`) normalizing case, stripping set prefixes (`DA_`, `TFT18_`, `TFT_Item_`), matching aliases, and guaranteeing valid CommunityDragon `.png` URLs.
  - [x] Repaired all 92 meta comps in Supabase `public.meta_comps` (1,296 item URLs repaired, eliminating legacy `assets/items/tft/` 404 paths).
  - [x] Updated `src/lib/items.ts`: fixed `steadfast_heart` icon URL to `tft_item_nightharvester.png`, added missing standard items (`hextech_gunblade`, `power_gauntlet`, `sunfire_cape`, `adaptive_helm`, `spectral_gauntlet`, `thiefs_gloves`, `runaans_hurricane`, `statikk_shiv`, `tacticians_crown`), and routed `resolveItem` through `resolveItemEntity`.
  - [x] Applied `resolveItemEntity` across Home Page (`CompCard` BiS items), Team Builder (`/builder` item grid fixing `[T]` box), and Player Match History (`/player` fixing wrong/duplicate Infinity Edge icons).
  - [x] Fixed raw LaTeX bug in Player Lookup (`PlayerSummary.tsx`): replaced `Mới nhất $\rightarrow$ Cũ hơn` with clean Unicode `Mới nhất → Cũ hơn`.
  - [x] Made top navigation instant & lag-free: added explicit Next.js `<Link prefetch={true}>` and immediate active-state highlight in `Navbar.tsx`.
  - [x] Created instant skeleton loading screens: `src/app/loading.tsx`, `src/app/items/loading.tsx`, `src/app/player/loading.tsx`, and `src/app/builder/loading.tsx` for `< 50ms` perceived route transitions.
  - [x] Verified with 43/43 automated test assertions in `scripts/verify-task8.ts`, `npm run typecheck` (0 errors), and `npm run build` (✓ 7/7 pages compiled).

- [x] **Task 9: Global Preferences Provider (Dark/Light Mode, Font Family, Font Scale, VI/EN Language) & Navbar Polish.**
  - [x] Created Global Preferences Context (`src/context/PreferencesContext.tsx`) with localStorage persistence and automatic `data-theme`, `data-font-scale`, `data-font-family`, and `lang` synchronization on `<html>`.
  - [x] Configured Google Fonts via `next/font/google`: `Be Vietnam Pro` (default crisp Vietnamese diacritics), `Plus Jakarta Sans`, and `JetBrains Mono` with variable classes and zero-FOUC anti-flash script.
  - [x] Implemented 3-level Font Size Scaling (`sm` 14px Compact, `md` 16px Default 100%, `lg` 18px Readable 112%) using clean root `rem` scaling.
  - [x] Configured semantic CSS variable palette (`--bg-canvas`, `--bg-surface`, `--bg-elevated`, `--text-primary`, `--text-secondary`, `--border-subtle`) in `globals.css` with high-contrast light mode styling and `champion-cost-border` drop-shadow clarity.
  - [x] Created clean typed UI translation dictionary `src/lib/i18n.ts` covering 78 keys across navigation, settings, telemetry labels (`Hạng TB` / `Avg Place`, `Tỉ Lệ Top 4` / `Top 4%`, `Tỉ Lệ Thắng` / `Win%`, `Tỉ Lệ Chọn` / `Pick Rate`), and controls with parameter interpolation.
  - [x] Built MetaTFT-inspired top-right utility cluster in `Navbar.tsx`: quick VI/EN badge switcher, quick Moon/Sun theme toggle, and sleek Settings button (`Settings2` icon).
  - [x] Built interactive Settings Modal (`SettingsModal.tsx`) supporting live switching of Theme, Language, Font Family, Font Scale with live telemetry preview card and reset defaults.
  - [x] Verified with 48/48 automated assertions in `scripts/verify-task9.ts` (100% pass), `npm run typecheck` (0 errors), and `npm run build` (✓ 7/7 pages compiled).

- [x] **Task 10: MetaTFT-Inspired Home Page (Collapsed by Default, Pagination, Trait Header & In-Game Team Planner Code).**
  - [x] Enforced strict collapsed accordion state (`defaultExpanded = false`) for all `CompCard` instances on initial load, eliminating DOM bloat and visual clutter.
  - [x] Implemented blazing-fast 10-item pagination in `CompListClient.tsx` with `"Xem thêm đội hình (Hiển thị 10 / 94)"` button, `"Thu gọn"` button, and `"Hiển thị tất cả"` option with automatic reset on filter/search changes.
  - [x] Redesigned `CompCard.tsx` following MetaTFT visual hierarchy: Left Zone (Tier badge, name, playstyle, region tags, Spicy badge), Center Zone (active Trait pills with counts directly above 48px core champion avatars with cost borders, star ratings, and 18px BiS items), Right Zone (tabular telemetry numbers, quick Team Planner copy button, and expand chevron).
  - [x] Created `src/lib/adapters/team-planner-code.ts` mapping 65 official Set 18 CommunityDragon champion codes to Riot's 12-bit hex Team Planner format (`02` + 10x3-hex slots + `TFTSet18`).
  - [x] Added 1-click **"Sao chép mã đội"** button on collapsed card action bar and inside expanded panel with clipboard copy, toast feedback (`"Đã chép mã đội! Dán trực tiếp vào Team Planner trong game"`), and set ID badge.
  - [x] Verified with 33/33 automated assertions in `scripts/verify-task10.ts` (100% pass), `npm run typecheck` (0 errors), and `npm run build` (✓ 7/7 pages compiled).

- [x] **Task 11: Upgrade Smart Item Flex (10 Components: Spatula + Frying Pan + Emblem Recipes) & Team Builder (Artifacts, Emblems, Special Items).**
  - [x] Upgraded Smart Item Flex to 10 distinct base components in `BenchSelector.tsx` (`Kiếm B.F`, `Cung Gỗ`, `Gậy Quá Khổ`, `Nước Mắt Nữ Thần`, `Giáp Lưới`, `Áo Choàng Bạc`, `Đai Khổng Lồ`, `Găng Đấu Tập`, `Xẻng Vàng`, `Chảo Vàng`) with responsive `grid-cols-5 sm:grid-cols-10` layout and up to 10-piece bench capacity.
  - [x] Created full Standard + Emblem Crafting Matrix: dynamically generates all completed items and 16 craftable emblems (`Xẻng Vàng + Mảnh cơ bản` and `Chảo Vàng + Mảnh cơ bản`), plus 3 Tactician combinations (`Vương Miện Chiến Thuật`, `Áo Choàng Chiến Thuật`, `Lá Chắn Chiến Thuật`).
  - [x] Enhanced `CraftableItems.tsx` with category filter tabs (`Tất cả`, `Trang bị`, `Ấn Tộc/Hệ`), high-contrast emblem indicators, and exact two-component recipe equations.
  - [x] Upgraded Smart Comp Matcher (`CompMatcher.tsx` & `ItemFlexClient.tsx`) with `resolveItem` integration: ranks Top 5 comps by `% Khớp Đồ`, highlights `Slam ngay` items, and computes `Ưu tiên Đi Chợ` (Carousel Priority) identifying the exact missing component needed to finish carry/tank BiS items.
  - [x] Upgraded Team Builder (`ItemPicker.tsx`) with 4 clean armory category tabs (`Trang Bị Ghép`, `Ấn Tộc/Hệ`, `Tạo Tác (Ornn)`, `Trang Bị Đặc Biệt`) supporting drag-and-drop and 1-click equipping for all 60+ items.
  - [x] Added In-Game Team Planner Code export to Team Builder (`BuilderClient.tsx`): 1-click **"Mã Đội (In-Game)"** button generating Riot's 12-bit hex code with instant clipboard copy and clear guidance toast.
  - [x] Verified with 47/47 automated assertions in `scripts/verify-task11.ts` (100% pass), `npm run typecheck` (0 errors), and `npm run build` (✓ 7/7 pages compiled).

- [x] **Task 12: Build "Thông Số & Bách Khoa" Hub (`src/app/database/page.tsx`).**
  - [x] Added `"Thông Số & Bách Khoa"` (`nav_database`) to the top navigation bar (`src/components/layout/Navbar.tsx`) with desktop + mobile horizontal navigation strip and `VI / EN` translations in `src/lib/i18n.ts`.
  - [x] **Tab 1 — Tỉ Lệ & Cơ Chế Mùa (`OddsAndMechanicsTab.tsx` & `src/lib/data/set-tables.ts`):**
    - [x] Built Shop Rolling Odds Table (Cấp 1–10) with `tabular-nums` drop rates for 1g–5g, cost-tier focus highlights, XP-to-level telemetry, and Champion Pool Sizes (`30 / 25 / 18 / 10 / 9`).
    - [x] Authored Set-Agnostic Loot & Mechanic Tables (`src/lib/data/set-tables.ts`) covering Set 18 *Tiên Hắc Ám* fruit tiers & odds, *Bùa Chú & Dị Thường Vòng 4-6*, *Hộp Báu Vật Hoàng Kim & Kim Cương*, and Augment tables (*Kì Vọng Bất Ngờ* & *Gọi Gì Có Nấy*), plus a ready-to-extend `TFT19` Unlockable Quest schema.
  - [x] **Tab 2 — Bách Khoa Tướng (`ChampionInspectorTab.tsx` & `ChampionDetailDrawer.tsx`):**
    - [x] Built filterable champion grid by Cost (1–5g), Trait, Set Unlockable / Anomaly status, and free-text ability search with mandatory 2px cost borders.
    - [x] Built slide-over Deep Champion Inspector Drawer with keyboard navigation (`Esc`, `←`, `→`) displaying Base Stats (`HP 1★/2★/3★`, `AD 1★/2★/3★`, `Mana start/max`, Armor, MR, AS, Range) and Full Vietnamese Ability (name, icon, description, and `1★/2★/3★` scaling values parsed from `static_entities.stats` via `src/lib/adapters/champion-ability.ts`).
    - [x] Implemented Conditional Recommended Builds (`src/lib/adapters/champion-builds.ts`) computed from `meta_comps` + `static_entities` across 4 toggleable sections: **Đồ Chuẩn (1 / 2 / 3 đồ)**, **Có Đồ Tạo Tác**, **Có Ấn Tộc/Hệ**, and **Trang Bị Đặc Biệt**.
  - [x] **Tab 3 — Tộc & Hệ (`TraitsCodexTab.tsx`):**
    - [x] Complete active Set traits codex with category filters (`Tộc`, `Hệ`, `Độc Nhất`, `Có Ấn Ghép Được`), Vietnamese descriptions, activation thresholds (`2 / 4 / 6 / 8` in bronze/silver/gold/prismatic), associated champions with 2px cost borders, and exact Spatula/Frying Pan Emblem recipes.
  - [x] **Tab 4 — Kho Trang Bị & Ấn (`ItemCodexTab.tsx`):**
    - [x] Filterable codex of 10 Base Components, all 36 Combined Standard Items, 26 Emblems & Tactician items (showing exact Spatula/Pan recipes & component stat bonuses), 10 Ornn Artifacts, and 16 Special Set Items with interactive 10-piece component recipe filter and top Meta holders.
  - [x] Added instant skeleton loader `src/app/database/loading.tsx` and enhanced `scripts/sync-cdragon.ts` to sync `ability` + trait `breakpoints` directly into `static_entities.stats`.
  - [x] Verified with 42/42 automated assertions in `scripts/verify-task12.ts` (100% pass), `npm run typecheck` (0 errors), and `npm run build` (✓ 8/8 pages compiled, ISR 5m on `/database`).

- [x] **Task 12.1: Fix Home Page `CompCard` `core_traits` Vietnamese Localization, Trait Icons & Dummy Trait Filter.**
  - [x] Created `src/lib/adapters/trait-resolver.ts` (`buildTraitEntityMap`, `resolveTraitEntity`, `enrichCoreTraits`, `isHiddenOrDummyTrait`) mapping raw API IDs (`Greenfather` → `Thụ Thần`, `Inferno` → `Hỏa Ngục`, `DA_Riftbeast18` → `Quái Rừng`, `DA_Juggernaut18` → `Dũng Sĩ`) against `static_entities` (`entity_type = 'trait'`).
  - [x] Filtered out hidden/internal dummy traits (raw `UniqueTrait` hooks and unmapped `DA_*` / internal tokens) and sorted active traits by tier style and count descending.
  - [x] Updated `src/types/tft.ts` (`CompTraitInfo.icon_url`), `src/app/page.tsx`, `src/components/meta/CompCard.tsx` (`TraitPillIcon`), `scripts/crawl-meta.ts`, and `src/lib/riot/client.ts`.
  - [x] Verified with 16/16 assertions in `scripts/verify-trait-fix.ts`, `npm run typecheck` (0 errors), and `npm run build` (✓ 8/8 pages).

- [x] **Task 13 (Phase 1): CDragon Ground-Truth Bilingual Sync, Bayesian Telemetry Engine, Zero-Hallucination `/database` Purge & Riot `/player` Audit.**
  - [x] **Idempotent Schema Migration (`supabase/migrations/002_telemetry_and_bilingual.sql` & `src/types/tft.ts`):**
    - [x] Authored `ALTER TABLE public.static_entities ADD COLUMN IF NOT EXISTS name_en TEXT`, `ALTER TABLE public.processed_matches ADD COLUMN IF NOT EXISTS game_version TEXT, ADD COLUMN IF NOT EXISTS raw_participants JSONB`, expanded `meta_comps_tier_override_check` (`'S','A','B','C','D','Spicy'`), and created `public.entity_telemetry` (PK `(id, set_id)`, indexes, RLS `Public Read` + `Service Role All`, `updated_at` trigger).
    - [x] Added backward-compatible `EntityTelemetry`, `EntityTelemetryRelation`, `ItemCategory`, `SupportedLanguage`, and `BilingualEntityMetadata` types to `src/types/tft.ts` (`0` `any`).
  - [x] **Ground-Truth Bilingual `scripts/sync-cdragon.ts` & `src/lib/adapters/entity-resolver.ts`:**
    - [x] Synced **659** clean `TFT18` rows into Supabase `public.static_entities` (purging **3,671** stale/non-playable/Arena/Swarm/obsolete rows): **65** unique playable Champions (including all 10 `Quái Rừng` / `Riftbeast` recruitable jungle units with bilingual VI+EN names and deduplicated Lux elemental shop variants; `0` PvE dummies), **36** Traits, **151** Items (`component: 10`, `craftable: 39`, `emblem: 20`, `artifact: 30`, `radiant: 36`, `support: 16`), and **407** Augments.
    - [x] Implemented FNV-1a (`0x811c9dc5`, prime `0x01000193`) `{hash}` + `@Variable@` math expression resolver and lowercase `.png` sanitization (**0** leaked `@...@`/`{hash}`/`{{...}}` tokens, **0** `.tex`/`.dds` URLs, **758/758** unique CDragon `.png` URLs HTTP 200).
    - [x] Built O(1) WeakMap-memoized `entity-resolver.ts` (`resolveUnit`, `resolveTrait`, `resolveItem`, `resolveAugment`, `generateBilingualCompTitle`, `isGarbageCompTitle`).
  - [x] **Bayesian Meta Clustering & Challenger Entity Telemetry (`scripts/crawl-meta.ts` & `scripts/recompute-telemetry.ts`):**
    - [x] Replaced hardcoded LoL `14.23` patch with dynamic Set-based TFT patch detection (`18.1` across all **46** `processed_matches` and **31** `meta_comps`) and zero-quota match cache re-aggregation (`/tmp/telemetry-audit/match-cache.json`).
    - [x] Eliminated `< 6`-unit sold/troll boards (`3` dropped out of `368` participant boards) and `< 3`-game noise clusters (`53` dropped); purged **94** legacy `14.23`/mock rows while preserving genuine Admin curation (`hasManualAdminGuideFields` + `is_pinned` protection verified across repeat runs).
    - [x] Implemented Bayesian prior-smoothed tier scoring (`K = 8`, prior `4.50`, `games_count >= 5` strictly required for `S`/`A`, low-sample `3..4` outliers capped at `Spicy`/`B`): **31** valid comps (`S: 2, A: 5, B: 6, C: 5, D: 9, Spicy: 4`, gracefully mapped as `{ S: 2, A: 5, B: 6, C: 14, Spicy: 4 }` until `002` DDL runs) with **0** raw API slugs in VI/EN comp titles.
    - [x] Aggregated **216** real Challenger `entity_telemetry` rows (`unit: 65, item: 116, trait: 35`; tiers `S: 56, A: 41, B: 65, C: 25, D: 29`) with Top 3 Challenger `top_relations`, wired to `public.entity_telemetry` with snapshot persistence at `/tmp/telemetry-audit/entity_telemetry_snapshot.json`.
  - [x] **100% Purge of Fabricated `/database` Tables & Riot `/api/player` Audit:**
    - [x] Purged 100% of fabricated Set 18 lore/loot/augment RNG tables (`Trái Cây Hắc Ám`, `Bùa Chú Cửa Hàng & Dị Thường Vòng 4-6`, `Hộp Báu Vật Hoàng Kim & Kim Cương`, `Kì Vọng Bất Ngờ`, `Gọi Gì Có Nấy`, `DarkFairyFruit`) across `src/lib/data/set-tables.ts`, `src/lib/data/tft18-codex.ts`, and `src/components/database/**`; replaced strictly with verified Lvl 1–10 Shop Odds, 1g–5g Pool Sizes (`30/25/18/10/9`), Passive/Interest/Streak Gold, Stage 1–7 structure, **65** CDragon Champions, **35** playable Traits, and **67** verified Set 18 Wisps (`Tinh Linh`).
    - [x] Diagnosed & fixed the `198 vàng` / missing `Stage X-Y` Player Lookup issue in `src/lib/riot/client.ts`, `PlayerSummary.tsx`, and `MatchHistoryCard.tsx` (`formatLastRoundToStage` verified across Stages 1–7 + Hyper Roll `1130` & Tocker's Trials `1220`, `time_eliminated`, `total_damage_to_players`, `players_eliminated`, `AFK / TÍCH VÀNG` badge), integrated live `tft-league-v1` Ranked Tier/LP/W-L telemetry, upgraded match history from 10 to **20** matches, and created `GET /api/player` (`src/app/api/player/route.ts`).
  - [x] **End-to-End Integration Audit:** Verified with `/tmp/verifier-audit/audit.ts` (`0` failures), `npx tsc --noEmit` (`0` errors), and `npm run build` (`✓ 9/9` routes compiled cleanly).

- [x] **Task 14 (Phase 2): Anti-AI-Slop Design System ("Cream Stone & Smoked Basalt"), Unclipped Global Header + `Ctrl+K` Search, Floating Settings Orb & Adaptive Alt-Tab Wings.**
  - [x] **Design Governance & Token Architecture (`.agent/rules/02-ui-ux-design.md`, `docs/DESIGN.md`, `src/app/globals.css`, `tailwind.config.ts`):**
    - [x] Defined Cream Stone Light Mode (`#F0EEE9` page, `#FAF9F6` surface, `#F5F3EE` elevated, `#E5E2DC` `--bg-slot`, `#0F766E` accent) and Smoked Basalt Dark Mode (`#131519`, `#1B1E24`, `#23272F`, `#101216`, `#2DD4BF` accent) plus desaturated pastel `--tier-s`..`--tier-d` tokens.
    - [x] Extended `PreferencesContext.tsx` with `leftWingOpen`/`rightWingOpen` toggles, created `PinnedCompsContext.tsx` (`tft_pinned_comps_v1` max 3, `tft_vn2_friends_v1` max 20, `tft_player_summary_cache_v1`), and expanded `src/lib/i18n.ts` to 157/157 VI/EN keys.
  - [x] **Unclipped `56px` Header, `CommandPalette`, `FloatingSettingsOrb` & `/tier-list` Shell:**
    - [x] Refactored `Navbar.tsx` (`56px`, `TFT.VN` wordmark + dynamic Set/Patch pill, 6 fixed-min-width tabs including `/tier-list`, `Ctrl+K`/`⌘K` trigger; removed Theme, `VI/EN`, Settings, `TRỰC TIẾP`, and public `/admin` from top bar).
    - [x] Created `CommandPalette.tsx` (Champions, Items, Traits, Meta Comps + `Name#Tag` `/player` jump), `FloatingSettingsOrb.tsx` (`fixed bottom-5 right-5 z-50`, 150ms hover-intent + click, Theme/Lang/Font/Wings + `/admin` lock icon), and `src/app/tier-list/page.tsx` + `TierListClient.tsx`.
  - [x] **Adaptive Alt-Tab Wings (`W1`–`W5`) & `AppShell` Integration:**
    - [x] Created `LeftWing.tsx` (`W1` `PinnedCompsWidget` + `W5` `FriendsWatchlistWidget` with zero Riot API calls on mount) and `RightWing.tsx` (`W2` `HoverItemMatrixWidget` `5×2` + `W3` `QuickAugmentTierWidget` + `W4` `QuickRollOddsWidget`).
    - [x] Created `AppShell.tsx` (`>=1600px` 3-column, `1280px–1599px` MacBook Air M3 `Main` + `260px` RightWing + LeftWing drawer, `<1280px` / `/builder` / `/admin` edge drawers) and wired `unstable_cache` shell data in `src/app/layout.tsx`.
    - [x] Wired Pin/Unpin + pastel `S`–`D`/`Spicy` tiers into `CompCard.tsx` and summary cache persistence into `PlayerClient.tsx`.
  - [x] **Hero Slimdown & Light-Mode Slot Sweep:**
    - [x] Slimmed bloated hero headers across `/`, `/items`, `/database`, `/builder`, `/player`, `/admin` to single-row `py-3` headers, removed decorative uppercase AI badges, `animate-ping` dots, heavy gradients, and `14.23` patches, and swept hardcoded dark slots (including inline styles in `HexBoard.tsx`, `InteractiveHexBoard.tsx`, `BoardEditor.tsx`) to semantic CSS variables.
  - [x] **Build & Audit Verification:** `npx tsc --noEmit` (`0` errors) and `npm run build` (`✓ 10/10` routes compiled cleanly).

- [x] **Task 15 (Phase 3): Singleton 60fps Global Rich Tooltip Engine & MetaTFT-Grade Homepage Redesign.**
  - [x] **Singleton Tooltip State, Collision Engine & Trigger (`src/contexts/EntityTooltipContext.tsx`, `src/components/ui/EntityTrigger.tsx`):**
    - [x] Built `EntityTooltipProvider` managing a single active payload (`unit | item | trait | augment`) with `70ms` open intent delay, `100ms` close grace period, `0ms` instant swap, and immediate `scroll`/`Escape` dismissal.
    - [x] Built pure `computeTooltipPosition` with `top`/`bottom` flip and `>= 12px` viewport edge clamping, plus O(1) `telemetryMap`, `getUnitsByTrait`, and `resolveItemByIconUrl` helpers.
    - [x] Built lightweight `inline-flex` `<EntityTrigger>` (`onMouseEnter`, `onMouseLeave`, `onFocus`, `onBlur`, `focusable` guard for `<button>` nesting).
  - [x] **Singleton Portal & 4 Rich Bilingual Tooltip Cards (`src/components/tooltips/`):**
    - [x] Built `EntityTooltipPortal` (`createPortal(..., document.body)`, `z-[100]`, `pointer-events-none`, `120ms` fade+scale transition, `sanitizeTooltipText` token stripper).
    - [x] Built `UnitTooltipCard` (`310px`), `ItemTooltipCard` (`290px`), `TraitTooltipCard` (`300px`), and `AugmentTooltipCard` (`280px`) with Cream Stone / Smoked Basalt tokens, Muted Jade active trait highlights, and clean omission of unavailable `entity_telemetry`.
  - [x] **Homepage Data Wiring, `MetaFilterToolbar` & MetaTFT-Grade `CompCard` (`src/app/page.tsx`, `src/components/comps/`):**
    - [x] Preserved canonical item IDs/slugs in `src/app/page.tsx` and passed resolved `staticEntities` + `entityTelemetry` into `CompListClient` for `0ms` client tooltip access with zero hover network requests.
    - [x] Replaced bloated hero with single-line telemetry bar and built single-bar `MetaFilterToolbar` (Tier `All/S–D`, Region, Mode `All/Spicy/Pinned`, Sort selector, VI/EN instant search).
    - [x] Built `CompCard` (`lg:grid-cols-[228px_minmax(0,1fr)_288px]` with earned status pill, `TraitBadgeHex`, 8–9 cost-bordered portraits + docked `15px` BiS items, Pin / Copy Team Planner Code / Open in `/builder` / Expand, `tabular-nums` stats) and `CompExpandedPanel` (28-hex CSS board, Carousel Priority, Leveling & Roll Timing, Flex Unit Options).
  - [x] **Global `AppShell` Portal & Alt-Tab Wing Integration (`src/components/layout/AppShell.tsx`, `src/components/wings/`):**
    - [x] Mounted `<EntityTooltipProvider>` + `<EntityTooltipPortal />` once inside `AppShell.tsx` covering every route and both Alt-Tab Wings.
    - [x] Wired `<EntityTrigger>` into `PinnedCompsWidget.tsx` (`showTooltip={false}` on `ItemIcon`), `HoverItemMatrixWidget.tsx` (10 base components + click-to-inspect recipe items, disabling competing hover popover), and `QuickAugmentTierWidget.tsx` (augment/wisp buttons with `focusable={false}`, removing competing widget-local `role="tooltip"` popover).
  - [x] **Verification:** `npm run typecheck` (`npx tsc --noEmit` → `0` errors, `0` `any`) and `npm run build` (clean Next.js production build across all routes).

- [x] **Task 16 (Phase 4): Full `/tier-list` 3-Tab MetaTFT-Grade Implementation (Comps, Champions & Augments).**
  - [x] **Data Architecture & Resilient Fallbacks (`src/app/tier-list/page.tsx`, `src/lib/data/baseline-telemetry.ts`):**
    - [x] Extended `fetchTierListData` to fetch `entity_telemetry` for units and augments in parallel alongside comps and static entities with 5-minute ISR caching (`revalidate = 300`).
    - [x] Authored `src/lib/data/baseline-telemetry.ts` with 65 Set 18 units from Challenger match telemetry, guaranteeing graceful offline/cold-start operation when remote Supabase table is pending migration 002.
    - [x] Expanded `TelemetryEntityType` in `src/types/tft.ts` and `supabase/migrations/002_telemetry_and_bilingual.sql` to include `'augment'`.
  - [x] **3-Tab Pill Switcher & Zero-Layout-Shift UI (`src/components/meta/TierListClient.tsx`):**
    - [x] Built 3-tab pill switcher (Đội Hình / Comps, Tướng / Champions, Tăng Cường / Augments) with real-time entity counts, Muted Jade active indicator, and full bilingual VI/EN support.
    - [x] Standardized single-row telemetry header and removed temporary "coming soon" banner.
  - [x] **Tab 1 — Đội Hình (Comps):**
    - [x] Integrated real-time client search filtering by Vietnamese or English comp name.
    - [x] Converted comp cards to prefetching `<Link href="/?search=...">`, jumping directly to filtered homepage comps.
    - [x] Wired `<EntityTrigger type="unit">` onto all core lineup champion portraits with cost borders.
  - [x] **Tab 2 — Tướng (Champions):**
    - [x] Categorized all 65 TFT18 champions into Bayesian S/A/B/C/D tier buckets based on `avg_placement`.
    - [x] Built compact `h-14` rows with 40px cost-bordered portraits, cost pills (1g–5g), trait pills, and `tabular-nums` columns (`Avg Place`, `Top 4%`, `Win%`, `Pick Rate`).
    - [x] Integrated `<EntityTrigger type="unit">` for rich Singleton hover tooltips on all champion portraits.
  - [x] **Tab 3 — Tăng Cường (Augments):**
    - [x] Built dynamic augment catalog with client search and Silver/Gold/Prismatic border tint detection.
    - [x] Implemented resilient fallback deriving all 407 Set 18 augments from `static_entities` when live match telemetry is unpopulated.
    - [x] Integrated `<EntityTrigger type="augment">` for rich Singleton tooltips showing effect descriptions.
  - [x] **Verification:** `npx tsc --noEmit` (`0` errors, `0` `any`) and `npm run build` (`✓ 10/10` routes compiled cleanly).

- [x] **Task 17 (Phase 3 Hardening Pass):**
  - [x] Unicode emojis `⚡ Bài Dị` / `📌 Đã Ghim` in `MetaFilterToolbar`; `📌` `📋` `🛠️` quick actions in `CompCard` (replaced Lucide icons per product decision).
  - [x] `src/app/page.tsx`: paginated `static_entities` fetch (1000/page via `.range`) so entities are never truncated; `entity_telemetry` limit raised to 1000.
  - [x] `CompListClient`: client-side `?search=` hydration (keeps ISR cacheable) for `/tier-list` deep links.
  - [x] Adapter hardening in working tree (`entity-resolver`, `item-resolver`, `champion-ability`, `EntityTooltipContext`, `types/tft.ts`) — typecheck/build clean.
  - [x] `PinnedCompsContext`: added `comp_name_en` snapshot field (resolved EN trait + carry names), used by `PinnedCompsWidget` when language is `en`.
  - [x] Live-browser QA deferred to user (will review via screenshots).

- [x] **Task 18: Visual & Data Defect Remediation (Post-Task 1-3 Screenshot Audit):**
  - [x] **Bug #1 (`Lillia` Avatar):** Verified `tft18_lillia_splash_tile_28.png` is canonical HTTP 200 in `baseline-comps.ts`, `entity-resolver.ts`, and Supabase `static_entities`; `resolveUnit` in `CompMatcher` guarantees 0 text `Li` fallbacks.
  - [x] **Bug #2 (Emblem & Tactician Icons):** Verified all 16 Emblems (`/spatula/set18/tft18_emblem_*.png`) and Tactician items (`tft_item_forceofnature.png`, `tft_item_tacticiansring.png`, `tft_item_tacticiansscepter.png`) return HTTP 200; `CraftableItems.tsx` and `HoverItemMatrixWidget.tsx` wired with `EntityTrigger type="item"`.
  - [x] **Bug #3 (Activated Trait Badges on `CompCard`):** Implemented fallback in `CompCard.tsx` computing active traits from `core_units` via `resolveUnit` when `comp.core_traits` is empty.
  - [x] **Bug #4 (`Mùa 19 · 18.1` Mismatched Badge):** Synchronized `Navbar.tsx`, `AppShell.tsx`, and `CompListClient.tsx` so Set number and Patch version strictly mirror `NEXT_PUBLIC_ACTIVE_SET_ID` (`TFT18` -> `Mùa 18 · 18.1`).
  - [x] **Bug #5 (Home Page Filters & Count):** Restored Tier S/A/B/C/D pills, Region pills, and added Mode/Playstyle pills (`Tất Cả`, `Bài Dị`, `Đã Ghim`, `Fast 8 / Lên 9`, `Slow Roll`) in `MetaFilterToolbar.tsx` and `CompListClient.tsx`.
  - [x] **Bug #6 (Clipped `im & Hội VN2` Button):** Left-edge floating drawer button positioned with `left-4 bottom-5 z-40`, `px-3.5 py-2`, `whitespace-nowrap`, completely eliminating clipping.
  - [x] **Bug #7 (`Spicy` Localization & BiS in `/items`):** Localized `Spicy` to `Bài Dị` when language is VI, wired `resolveUnit` for avatars, and passed `bisItems` into `ChampionIcon` inside `CompMatcher.tsx`.
  - [x] **Riot API HTTP 401 Handler:** Diagnosed expired 24h Riot Dev Key in `.env`; updated `src/lib/riot/client.ts` to surface clear Vietnamese guidance to regenerate key at `developer.riotgames.com`.

- [x] **Task 19 (Set 19 PBE Sync, Set 18 Purge, Resolver Alignment & Right-Wing UI — Local Only):**
  - [x] Repaired `src/lib/adapters/set19-ground-truth.ts`: fixed `Swiftstriker` typo, replaced 404 `trait_icon_18_slayer.png` with `trait_icon_18_ravager.png`, verified all 18 `SET19_AUGMENTS` HTTP-200 icons including all 6 Hero Augments & 5 Prismatic Quests, added `SET19_EMBLEMS` (16 Spatula/Pan recipes) and `SET19_REWORKED_ITEMS` (`Crownguard`, `RabadonsDeathcap`, `BlueBuff`).
  - [x] Hardened `scripts/sync-cdragon.ts` and executed locally: auto-loaded `.env`, added `1g–7g` cost range (`4` 7-cost units), preserved `isLocked` (`36` unlockable / `58` standard), purged all Set 18 leftovers & `_Item$` dummy (`0` leaks), synced `688` clean `TFT19` entities (`94` champions, `47` traits, `152` items, `395` augments with exact `6` Hero Augments & `5` Prismatic Quests) with verified HTTP-200 icons.
  - [x] Updated resolvers & mechanics (`src/types/tft.ts`, `entity-resolver.ts`, `trait-resolver.ts`, `item-resolver.ts`, `src/lib/items.ts`, `set-mechanic.ts`, `champion-builds.ts`, `src/lib/traits.ts`): unblocked `'8-Bit'`, added dynamic 2-piece recipe engine `buildDynamicItemRecipes` (`55` recipes), reconciled reworked `TFT_STANDARD_ITEMS` + 2-pass `buildItemEntityMap`, purged Set 18 emblems/proxies, added typed Set 19 helpers for 36 unlock conditions, 5 Prismatic Quests, and 9 Special Band Mechanics.
  - [x] Aligned shell, `/database`, `/tier-list`, `/builder`, `/items` & Right-Wing UI (`layout.tsx`, `EntityTooltipContext.tsx`, `i18n.ts`, `HoverItemMatrixWidget.tsx`, `QuickAugmentTierWidget.tsx`, `AugmentTooltipCard.tsx`, `ItemFlexClient.tsx`, `CraftableItems.tsx`, `ItemCodexTab.tsx`, `TraitsCodexTab.tsx`, `OddsAndMechanicsTab.tsx`, `ChampionInspectorTab.tsx`, `DatabaseHubClient.tsx`, `tier-list/page.tsx`, `TierListClient.tsx`, `trait-utils.ts`): paginated shell fetch, fixed `42703` `name_en` query, lifted `cost <= 7` across all 6 UI/adapter gates, switched W2/W3 & Database Codex tabs to Set 19 (`0` Set 18 Wisps/Traits).
  - [x] **Verification:** `npx tsc --noEmit` (0 errors), `npm run build` (exit 0, 10/10 routes), `verify-trait-fix.ts` (16/16), `verify-task8.ts` (43/43), `verify-task11.ts` (51/51), `verify-task12.ts` (44/44), Supabase `TFT19` audit (`688` rows, `6` Hero Augments, `0` Set 18 leaks) passed (`Task 7` remains unchecked — local only).

- [x] **Task 20: Full Set 19 Tier List Hub (`/tier-list`) with S–D Swimlanes, Delta Table & Admin Curation (Local Only).**
  - [x] Authored idempotent `supabase/migrations/003_curated_tiers.sql` (`curated_tiers` table, `tier CHECK ('S'..'D')`, `PK (entity_id, set_id)`, indexes, RLS, `updated_at` trigger) — pending manual 1-time apply in Supabase SQL Editor.
  - [x] Built client-safe `src/lib/tier-list/tier-data.ts` (`loadTierListHubData`) joining `static_entities`, `entity_telemetry`, `meta_comps`, and `curated_tiers` for `TFT19` (`8` comps, `94` units incl. `36` unlockables & `4` 7g, `150` items incl. `16` Set 19 emblems, `47` traits split `14` band / `19` solo / `14` class, `388` augments incl. `5` Prismatic Quests & `6` Hero Augments with ZERO fake winrates/deltas) and computing `placement_delta`.
  - [x] Built `GET`/`POST /api/admin/tiers` (`src/app/api/admin/tiers/route.ts`) protected by `timingSafeEqual` `x-admin-key`, syncing overrides to `curated_tiers` + `meta_comps.tier_override` / `static_entities.mechanics` (`W3` sync) and revalidating ISR paths.
  - [x] Built S–D swimlane components (`TierRowBoard.tsx`, `TierEntityTile.tsx` with `7g` diamond border & `🔒` badge, `TierCompTile.tsx` with `W1` Pin & Team Planner copy) and sortable telemetry table (`DeltaBadge.tsx`, `TierTelemetryTable.tsx` across all 5 tabs with honest curated Augment columns).
  - [x] Built 5-tab `/tier-list` Hub (`src/app/tier-list/page.tsx` wrapped in `<Suspense>`, `TierListClientHub.tsx` with `?tab=` URL sync, `Lưới S-D` | `Bảng Số Liệu`, instant search & contextual sub-filters, and `AdminQuickTierBar.tsx` 1-click curation).
  - [x] **Verification:** `npx tsc --noEmit` (0 errors) and `npm run build` (`✓ 11/11` routes compiled cleanly).

- [x] **Task 21: Set 19 Item Pivot (`/items`), Bidirectional 94-Unit Team Planner (`/builder`) & Complete Set 19 Encyclopedia (`/database`) (Local Only).**
  - [x] **Set 19 Item Pivot (`/items`):** Upgraded `BenchSelector.tsx` (10 components + 8-slot bench), `ItemFlexClient.tsx` / `CraftableItems.tsx` (dynamic Set 19 recipes & emblems, telemetry Tier/`delta` ranking, `Làm lại Mùa 19` tags on Crownguard/Rabadon/Blue Buff, `?tab=` sync), `CompMatcher.tsx` (`Slam Ngay`, `Ưu Tiên Đi Chợ`, 3-BiS + `🔒`/`2Ô` + `Ghim` + `Copy Mã` + `/builder?comp=`), and `ChampionEncyclopedia.tsx` (`94` Set 19 units `1g–7g`, `🔒 Mở Khóa (36)`, BiS for all units), wrapped in `<Suspense>` + `<EntityTrigger>`.
  - [x] **Bidirectional 94-Unit Team Planner (`/builder`):** Fixed `Danh Sách Tướng (0)` by loading all `94` Set 19 champions (`1g–7g`, Baron Nashor 2-slot rule `2/10` + `2 Ô` pill), updated `team-planner-code.ts` (`SET19_TEAM_PLANNER_CHAMPIONS` `94` units while keeping `SET18_TEAM_PLANNER_CHAMPIONS` `65`), rebuilt `ItemPicker.tsx` (36 Set 19 craftables, 16 Set 19 Emblems + 3 Tactician items, synced PBE Artifacts & Radiant/Support items), added Emblem `+1` & `K/DA` star-level (`3★..21★`) calculations, right-click removal, `1★→4★` cycling, `?comp=`/`?board=`/`?code=` deep-linking, and `Nhập Mã In-Game` / `Xuất Mã In-Game` / `Sao Chép Link Base64`, wrapped in `<Suspense>` + `<EntityTrigger>`.
  - [x] **Complete Set 19 Encyclopedia (`/database`):** Purged 100% of Set 18 Wisps (`Tinh Linh (67)`) & `TFT18_*` codex leftovers; rebuilt into 4 Set 19 tabs wrapped in `<Suspense>`: Tab 1 (`Lv1–Lv11` Shop Odds w/ Gu Feng Lv11 highlight, `4g 22×10` pool warning, Economy, Stage `2-1`/`3-2`/`4-2` Augment Odds); Tab 2 (symmetrical `10×10` Set 19 Recipe & Emblem Matrix w/ row/col hover highlight + `<EntityTrigger>`); Tab 3 (3-tier 36-Unlockables Guide w/ `Akali K/DA` vs `Akali True Damage` mutual-exclusion warning + 94-unit inspector); Tab 4 (5 Prismatic Quests table, 10 Special Band Mechanics incl. `Rock` Infernal Idol, and 47-Trait Directory).
  - [x] **Verification:** `npx tsc --noEmit` (0 errors), `npm run build` (`✓ 11/11` routes cleanly compiled), `verify-task10.ts` (33/33), `verify-task11.ts` (51/51), `verify-task12.ts` (44/44), `0` `: any`, `0` Set 18 leaks, `0` hardcoded dark slots.

- [x] **Task 22 (TASK 9): Tactile Anti-AI-Slop Visual Polish, Layout Architecture Fixes & Rich BiS Tooltip Upgrade (Local Only).**
  - [x] **R1 — Tactile Surface Tokens & `7g` Prismatic Parity (`src/app/globals.css`, `.agent/rules/02-ui-ux-design.md`):** Codified Harmonious Nested Radius System (`14px`/`8px`/`6px`), Light Mode `--cost-7` (`#0F766E`) tokens, `.surface-card`, `.surface-interactive`, `.tooltip-portal-surface`, and reduced-motion-safe `.cost-7-prismatic` border + sheen.
  - [x] **R2 — Untruncated Unit Tooltips, Shared Set 19 BiS Pipeline & `InfoTooltipCard`:** Forwarded `metaComps` into `EntityTooltipProvider` in `AppShell.tsx`, preserved `stats.range` on Set 19 fallback champions, widened `UnitTooltipCard` (`w-[324px]`) with untruncated `HP`/`AD` + 3 localized Set 19 BiS items, upgraded `EntityTooltipPortal` (`120ms` `opacity + translateY(4px)`), and added `InfoTooltipCard.tsx` (`type="info"`).
  - [x] **R3 — Home Filter Toolbar & `CompCard` Craft:** Relocated the 7 mode/playstyle filters into a right-side `Tất Cả ▾` popover (`MetaFilterToolbar.tsx`), unified `deriveCompTier` (`CompCard.tsx` + `CompListClient.tsx`), and applied `.surface-card`/`.surface-interactive`/`.cost-7-prismatic` + `<Lock>` SVGs across `CompCard` and `CompExpandedPanel`.
  - [x] **R4 — `/tier-list` 2-Row Control Bar & Tile Polish:** Separated Row 1 (5 unclipped `md+` category tabs with Muted Jade active pill + bottom glow) from Row 2 (sub-filters, `Lưới S-D | Bảng Số Liệu` switcher, search) in `TierListClientHub.tsx`, and applied `.surface-card`/`.surface-interactive`/`.cost-7-prismatic` + `<Lock>` SVGs across `TierRowBoard`, `TierCompTile`, `TierEntityTile`, `AdminQuickTierBar`, and `TierTelemetryTable`.
  - [x] **R5 — `/database` Tab & Table Fit, `<EntityTrigger>` Coverage, `AppShell` Spacing & Zero-Emoji Sweep:** Shortened `/database` tab labels for single-row `768px+` fit, compacted Shop Odds (`NHỊP ĐỘ ROLL` `overflowPx=0`), wired Economy `<EntityTrigger type="info">` + full catalog/matrix/unlock `<EntityTrigger>` coverage without `title=` collisions, offset bottom-left `AppShell` floating pill (`!activeDrawer` guard on both sides), and replaced all `18` `🔒` and `1` `📜` emojis with SVG `<Lock>`/`<ScrollText>`.
  - [x] **R6 — Verification & Documentation Sync:** Verified `0` forbidden emojis/`0` `: any` across 32 TS/TSX files, `npx tsc --noEmit` (`0` errors), `npm run build` (`Generating static pages (10/10)`), headless Chrome DOM checks (`375×812`–`1600×900`), updated `docs/PROGRESS.md` & `docs/TASKS.md`, and removed stale `docs/HANDOFF.md`.

- [x] **Task 23 (TASK 11): TFTAcademy-Style Gliding Gold Navbar + Dropdowns, Tighter Rounded Craft & Toggleable Ambient Starfield Background (Local Only).**
  - [x] **Step 1 — Warm Academy Gold Tokens, Focus Polish, Tighter Radii & Starfield State (`src/app/globals.css`, `.agent/rules/02-ui-ux-design.md`, `src/context/PreferencesContext.tsx`, `src/lib/i18n.ts`, `DatabaseHubClient.tsx`, `OddsAndMechanicsTab.tsx`):** Added `--accent-gold` / `--accent-gold-hover` / `--accent-gold-text` / `--accent-gold-glow`, `.btn-gold-solid`, `@layer base` `:focus-visible` ring (suppressing raw click outlines), `16px` `.surface-card`/`.tooltip-portal-surface`, `starfieldEnabled` + `toggleStarfield` respecting `prefers-reduced-motion`, 16 VI/EN keys, and `/database?tab=unlocks` + `/database#roll-calculator` hooks.
  - [x] **Step 2A — Gliding Gold Navbar & Smart Dropdowns (`src/components/layout/Navbar.tsx`):** Rebuilt desktop center nav into a `rounded-full` pill rail with a `useRef` + `ResizeObserver` measured gliding solid gold highlight (`320ms cubic-bezier(0.22, 1, 0.36, 1)`) and 120ms hover-intent frosted dropdowns for `Xếp Hạng`, `Công Cụ`, and `Mùa 19`, plus `rounded-full` mobile pills.
  - [x] **Step 2B — 60fps Starfield Canvas, Settings Orb Toggle & Translucent Shell (`StarfieldBackground.tsx`, `FloatingSettingsOrb.tsx`, `AppShell.tsx`):** Built `<StarfieldBackground />` (`z-0` `<canvas>`, 72 cluster/field stars, Dark/Light palettes, auto-pause on `document.hidden` or reduced-motion), added `Nền động (Chùm sao)` switch in `FloatingSettingsOrb.tsx`, and mounted the canvas + `backdrop-blur-md` surfaces in `AppShell.tsx`.
  - [x] **Step 3 — Verification & Documentation Sync:** Verified `0` `: any`, `npx tsc --noEmit` (`0` errors), `npm run build` (`Generating static pages (10/10)`, 11 routes), and synced `docs/PROGRESS.md` & `docs/TASKS.md`.
  - [x] **Follow-Up Visual Polish Pass (Opaque TFTAcademy Dropdowns, 100% Warm Gold Palette & Crisp Bordered Radius):** Rebuilt `Navbar` dropdowns (`#0E1014`/`#FAF9F6` opaque surface, `border-white/[0.15]`, `rounded-[10px]`, edge-to-edge `px-5 py-3` items, fixed right-edge clipping); unified `--accent-primary` (`#F5C518` Dark / `#B45309` Light), `--accent-border`, `--accent-glow`, `StarfieldBackground` palette, `FloatingSettingsOrb` switches, and UI hover shadows to Warm Gold (preserving semantic `--cost-7` & telemetry colors); tightened outer radii (`10px–12px`) with `0.11`/`0.18` hairline borders and verified `npx tsc --noEmit` (0 errors) + `npm run build` (11 routes).

- [x] **Task 24 (TASK 12): Vibrant TFTAcademy-Style Colorful Tier List Frames, Rich Hover Popover Cards & `/units/[slug]` Route (Local Only).**
  - [x] **R1 — Vibrant Custom Tier Frame Tokens (`src/app/globals.css`, `src/lib/tier-list/tier-data.ts`):** Added Dark & Light `--tier-frame-{s,a,b,c,d}-*` CSS variables, `.tier-frame-*`, `.tier-banner-*`, `.tier-badge-*`, `getTierFrameClasses(tier)`, and `rounded-2xl` `.tooltip-portal-surface`.
  - [x] **R2 — Rich Hover Popover Cards (`ItemTooltipCard.tsx`, `UnitTooltipCard.tsx`, `TraitTooltipCard.tsx`, `EntityTooltipPortal.tsx`, `item-resolver.ts`, `entity-resolver.ts`, `src/lib/items.ts`):** Upgraded `ItemTooltipCard` (`w-[315px] rounded-2xl`, mini colored stat icons, `border-sky-400/20` hairline, `%` highlights, Set 19 rework note, `28px + 28px` craft recipe strip, and warm amber `Tướng Phù Hợp` box with 4–5 `40x40px` cost-bordered portraits) and `UnitTooltipCard` (`w-[325px] rounded-2xl`, full stat strip, ability, `🔒 Điều Kiện Mở Khóa`, and 3-item `Trang Bị Khuyên Dùng` box); harmonized `TraitTooltipCard`.
  - [x] **R3 — Colorful Tier Framing, Entity Tiles & `/units/[slug]` (`TierRowBoard.tsx`, `TierEntityTile.tsx`, `TierCompTile.tsx`, `src/app/units/[slug]/*`):** Added overlapping circular `S`–`D` badges, `S TIER`–`D TIER` gradient banners, `1.5px` glowing `rounded-2xl` containers, `52x52px`/`sm:w-14 sm:h-14` `rounded-xl` tiles with `hover:scale-[1.07]` luminous ring, and `/units/[slug]` Champion Detail route (`UnitDetailPage`, `UnitDetailClient`, `loading.tsx`).
  - [x] **R4 — Tier List Gold Controls & Telemetry Table (`TierListClientHub.tsx`, `TierTelemetryTable.tsx`):** Added 2D-measured gliding golden active underline on the 5 tabs, `.btn-gold-solid` (`rounded-full`) on active sub-filters and view switcher, and polished `TierTelemetryTable` row elevation & colorful Tier badges.
  - [x] **Verification & State Sync:** Verified `npx next typegen && npx tsc --noEmit` (`0` errors), `npm run build` (`Generating static pages (10/10)`, 12 routes), automated local browser inspection across Dark & Light modes (`375×812` & `1440×900`, all 5 tabs, `0` overflow, `0` broken images, `ItemTooltipCard` & `UnitTooltipCard` hover popovers, `/units/akalitd` navigation), updated `docs/PROGRESS.md` & `docs/TASKS.md`, and removed `docs/HANDOFF.md`.

- [x] **Task 25 (TASK 12): Luminous Constellation Starfield (Star-to-Star Light Pulses), Adjustable Glass Clarity Mode & MetaTFT-Style `/units/[slug]` Deep-Dive (Local Only).**
  - [x] **Step 1 (Lead) — Glass Clarity tokens, constellation pulses & analytics engine:**
    - [x] Added `surfaceClarity: 'solid' | 'frosted' | 'translucent'` (default `'frosted'`) to `src/context/PreferencesContext.tsx` (localStorage-persisted, `data-surface-clarity` on `<html>`) with anti-FOUC in `src/app/layout.tsx`; the `src/contexts/` file remains a 1-line re-export stub.
    - [x] Defined `--surface-blur` + 6 `[data-theme][data-surface-clarity]` override blocks in `src/app/globals.css` (Dark `solid` opaque / `frosted` `0.72` + `10px` / `translucent` `0.48` + `6px` + crisper `0.14` border; Light Cream Stone equivalents), scoped `backdrop-filter: blur(var(--surface-blur))` onto `.surface-card` & `.bg-[var(--bg-surface)]` (glass modes only), and an **opaque guard** forcing `.tooltip-portal-surface` solid so the hover tooltip portal is never see-through (Navbar dropdowns already hardcoded opaque).
    - [x] Added `orb_clarity` + `orb_clarity_solid/frosted/translucent` VI/EN keys (`src/lib/i18n.ts`) and a 3-option segmented selector (`Đặc / Kính Mờ / Trong Suốt`, warm-gold active) below the Starfield toggle in `src/components/layout/FloatingSettingsOrb.tsx`.
    - [x] Upgraded `src/components/layout/StarfieldBackground.tsx` with a star-to-star **LightPulse** engine: edge adjacency map, 7–12 pulses gliding `easeInOutSine` (1.4–2.6s/hop) with tapered fading tails + glowing heads, **arrival bloom + relay** onto a neighbouring edge, and brighter multi-stop anchor-star halos — honoring the existing `document.hidden` / `prefers-reduced-motion` pause (pulses render only when animating).
    - [x] Created pure, client-safe `src/lib/units/unit-analytics.ts` (`selectCompsFeaturingUnit`, `deriveUnitHexHeatmap`, `deriveUnitTopItems`) consuming the `MetaComp[]` already passed to the page — no new loader/fetch; verified by `scripts/verify-unit-analytics.ts` (10/10 assertions).
  - [x] **Step 2 (2 parallel disjoint subagents):**
    - [x] **Subagent A — `/units/[slug]` UI** (`UnitDetailClient.tsx` enhanced in place + new `UnitPositioningMap.tsx`): twin summary cards (`Bộ Trang Bị Chuẩn` + `Trang Bị Hàng Đầu`) and a solid-gold-tabbed deep explorer (`Bộ Đồ` sortable builds w/ 1/2/3-item + Artifact filters, `Trang Bị` sortable top items, `Vị Trí` 28-hex warm-gold heatmap w/ per-hex pick %, `Đội Hình` featured comps) — CSS-variable-only, bilingual, graceful empty states.
    - [x] **Subagent B — tooltip polish + click-through** (`ItemTooltipCard.tsx`, `UnitTooltipCard.tsx`, `CommandPalette.tsx`, `ChampionDetailDrawer.tsx`): gold-bordered Recommended Holders / BiS boxes (live `metaComps` prioritized), `🔒 Điều Kiện Mở Khóa` + `Nhấp để xem chi tiết →` footer, and `/units/[slug]` navigation from `Ctrl+K` champion results + a non-destructive `Xem chi tiết →` link in the database drawer.
  - [x] **Step 3 (Lead) — Build + live browser audit:** `npx tsc --noEmit` (`0` errors), `npm run build` (`Generating static pages (10/10)`, 12 routes); chrome-devtools-mcp audit confirmed all 3 clarity modes × Dark/Light (translucent card `rgba(18,21,27,0.48)` + `blur(6px)` with stars/pulses visible behind; tooltip portal computed `rgb(35,39,47)` fully opaque), star-to-star pulses visible in both themes, and `/units/jinx|baron-nashor|kobuko|gnar` with `0` console errors & `0` broken images (95–98 imgs each). Removed `docs/HANDOFF.md`.
  - [ ] **Known gap (data-limited, not a defect):** the `1★/2★/3★` build filter is omitted because build/comp rows carry no per-star data; build Win %/Play %/Delta are derived estimates (unit win-rate shifted by build place-delta). Revisit if per-star telemetry is added.

- [x] **Task 26 (Overhaul Task 1): Set 19 Data Truth & Honest Provenance, Player Telemetry & Set 18/19 Parity, Set 19 Emblem Crests, `Slam Ngay` Engine & 28-Hex SVG Board (Local Only).**
  - [x] **Gate 1 — Set 19 Real Unit Telemetry & Honest Provenance (`set19-ground-truth.ts`, `champion-ability.ts`, `entity-resolver.ts`, `scripts/sync-cdragon.ts`, `src/app/page.tsx`, `CompListClient.tsx`, `CompCard.tsx`, `tier-data.ts`, `TierListClientHub.tsx`):**
    - [x] Populated verified Set 19 PBE stats and unique bilingual abilities for all `94/94` playable units (`HP:19, AD:18, Mana:42, AS:10, Armor:12, Range:6` distinct values; spot-checked Yasuo 4g, Evelynn 3g, Sona 7g `AD=0/Range=10/Mana=0-220`, Baron Nashor 7g `2500 HP/80-120 Mana`), `0` `@...@`/`{hash}`/`<tag>` leaks, and synced `683` clean `TFT19` entities to Supabase.
    - [x] Deleted fabricated AI-template synthesizer (`Hộ Thể Tiên Phong` / `Tuyệt Kỹ Xạ Kích` / `Bùng Nổ Bí Thuật`), keeping rejection/pre-flight leak guards and honest `Kỹ Năng Đang Cập Nhật (PBE)` / `PBE Ability Pending` fallback for unknown units.
    - [x] Wired `processed_matches`-backed `dataSource: 'live_crawler' | 'pbe_curated'` provenance on Home and `/tier-list`, eliminating misleading sample counts and setting `gamesCount: 0` on curated PBE comps.
  - [x] **Gate 2 — Player Telemetry Calibration & Set 18/19 Match Parity (`src/lib/riot/*`, `src/app/api/player/route.ts`, `playstyle-analyzer.ts`, `src/components/player/*`):**
    - [x] Added lobby-level `hasCombatTelemetry` detection, `player:v2:` cache key versioning (`schemaVersion: 2` + staleness invalidation), calibrated real Match-v1 damage/KO aggression scoring, and honest tempo-pressure fallback for Set 18 Unreal `0/0` matches so Challenger `Đè Máu` reflects real performance instead of `D (27/100)` and `PlacementHistogramCard` renders `Vòng TB` / `Avg Stage` instead of `0.0 · 0.0 KO`.
    - [x] Implemented `parseTftMatchSetAndPatch` & `formatMatchSetBadge` (cleanly distinguishing Set 18 vs Set 19 and rejecting `?.?.?.?` and mismatched LoL build numbers), per-match set badges, contextual Set 18 vs active-set notice bar, and partitioned Set 18/19 unit/trait/emblem/artifact/radiant resolution.
  - [x] **Gate 3 — Set 19 Metallic Emblem Crests, `Slam Ngay` Engine & Double-Recipe Carousel (`EmblemCompositeIcon.tsx`, `ItemIcon.tsx`, `CraftableItems.tsx`, `item-flex-utils.ts`, `ItemFlexClient.tsx`, `CompMatcher.tsx`, `BenchSelector.tsx`):**
    - [x] Implemented `resolveEmblemCrestVisual` for all `16/16` craftable Set 19 emblems (8 Gold Spatula Band shields + 8 Bronze-Copper Frying Pan Class octagons, 16 unique jewel palettes, embossed CDragon trait icons, unclipped corner pips) plus uncraftable Set 19 trait emblems.
    - [x] Upgraded `scoreCompMatch` with `canonicalItemKey`, `inferCompUnitRole`, and role-flex/emblem/BiS matching (`<EntityTrigger type="item">` slam chips) eliminating 4-component `Slam ngay` contradictions, and fixed single-component `Ưu tiên Đi Chợ` for double-component recipes (`Blue Buff`, `Warmog's`, `Rabadon's`).
  - [x] **Gate 4 — Vertical-Zone 28-Hex SVG Board (`CompHexBoard.tsx` [new], `CompExpandedPanel.tsx`):**
    - [x] Built `CompHexBoard.tsx` with left-margin vertical `Tiền Tuyến` (`H1–2`) / `Hậu Phương` (`H3–4`) zone brackets (`0` `"TIẾN TUYẾN"` typos), SVG cost-colored hex frames (`1g–5g` + `7g` prismatic gradient) with honeycomb offsets and shaded empty hexes, unclipped top-edge `★★★★`/`★★★`/`★★` badges, and bottom-edge 1–3 BiS `<EntityTrigger type="item"><ItemIcon>` mini-icons.
  - [x] **Verification Gate:** Verified `StarfieldBackground.tsx`, `globals.css`, and `AppShell.tsx` untouched, `0` `: any`, `0` `"TIẾN TUYẾN"`, `docs/HANDOFF.md` absent, `npx tsc --noEmit` (`0` errors), `npm run build` (exit `0`, 12 routes, `Generating static pages (10/10)`), Gate 1–3 runtime assertions (`/tmp/verify-overhaul-task1.ts` `9/9` PASS), and regression suites (`verify-task7-r1.ts` `11/11`, `verify-trait-fix.ts` `16/16`, `verify-task11.ts` `51/51`, `verify-task12.ts` `44/44` PASS).

- [x] **Task 27 (Overhaul Task 2): Anti-Vibe-Code Visual Polish, Signature Starfield Refinement, Bespoke SVG Crests, Unobtrusive Tool Triggers & Automated Browser Visual QA (Local Only).**
  - [x] **Step 1A — Design System, Starfield Refinement & Unified `<CustomSelect>` (`src/app/globals.css`, `StarfieldBackground.tsx`, `CustomSelect.tsx`, `.agent/rules/02-ui-ux-design.md`, `docs/DESIGN.md`):** Enforced `>= 0.92` matte surface opacity (`solid: 1.0`, `frosted: 0.94`, `translucent: 0.92`) on `#13161E`/`#181C26` (Dark) & `#F0EEE9`/`#FAF9F6` (Light), added `--divider-hairline` + Anti-Carditis 1-layer classes, removed neon yellow hover halos, refined `StarfieldBackground` to frame outer margins + top aura with depth parallax, built keyboard-accessible fixed-width `<CustomSelect>`, and updated design rules/docs.
  - [x] **Step 1B — Bespoke SVG `<TierCrest>` & `<RankCrest>` (`src/components/ui/TierCrest.tsx`, `src/components/ui/RankCrest.tsx`):** Hand-crafted zero-PNG inline SVG emblems (`S`–`D` + `Spicy`/`DỊ`; `CHALLENGER`–`UNRANKED`) across `xs`/`sm`/`md`/`lg` sizes using unique sanitized `React.useId()` gradient IDs.
  - [x] **Step 2A — Navbar Refinement & Docked Tool Triggers (`Navbar.tsx`, `AppShell.tsx`, `FloatingSettingsOrb.tsx`):** Replaced solid bright-yellow nav pills with warm-gold text + gliding `2px` `.nav-tab-indicator` hairline, eliminated all bottom-corner floating pills by docking `Ghim (N)`, `Đồ & Roll`, and `NavbarSettingsPopover` inside the `56px` sticky Navbar, and gated inline 3-column wings to `>= 1680px` (`z-50` `0.96` matte drawers `< 1680px`).
  - [x] **Step 2B — Home & Tier List De-Clutter (`MetaFilterToolbar.tsx`, `CompCard.tsx`, `CompExpandedPanel.tsx`, `TierRowBoard.tsx`, `TierTelemetryTable.tsx`, `TierListClientHub.tsx`):** Replaced native `<select>` elements with `<CustomSelect>`, integrated `<TierCrest size="md" />` & `<TierCrest size="lg" />`, removed `CompCard` yellow hover halos, flattened `CompExpandedPanel` with `--divider-hairline`, redesigned `TierRowBoard` into neutral matte 1-layer swimlanes with `3px` left accent bars (zero rainbow washes), and restricted `.btn-gold-solid` to the View Switcher.
  - [x] **Step 2C — `/player` & `/items` Anti-Carditis Cleanup (`src/components/player/**`, `src/components/items/**`):** Flattened `/player` (12 files) and `/items` (5 files) to 1-layer `.surface-card-flat` containers with `--divider-hairline` dividers, integrated `<RankCrest>` & `<TierCrest>`, replaced all 4 native `<select>` elements with `<CustomSelect>`, and eliminated Light Mode `bg-amber-950/90` dark-box artifacts.
  - [x] **Step 3 — Automated Browser Visual QA & Build Verification (`APPROVE` Cycle 1):** Verified `npx tsc --noEmit` (`0` errors), `npm run build` (exit `0`, `Generating static pages (10/10)`, 12 routes), `0` native `<select>` in Task 2 directories, `docs/HANDOFF.md` & repo `.agents/teamwork/` absent, and Playwright MCP `1440×900` visual QA `APPROVE` across `/`, `/tier-list`, `/player`, `/items`, and Light Mode (`Xám Đá Kem`) with `0` hydration warnings, `0` JS errors on hydrated navigation, `0` horizontal overflows, and spawned dev server/browser cleaned up.

- [x] **Task 28 (Overhaul Task 3): Vietnamese Scannability Overhaul, `CompCard` Face De-Cluttering, Smart Tier-List Defaults & TFT-Flex-Grade Champion Codex (Local Only).**
  - [x] **Agent 1 — `CompCard` Portrait Scannability (`src/components/comps/CompUnitPortrait.tsx` [new], `src/components/comps/CompCard.tsx`):** Extracted `CompUnitPortrait`, removed bulky `CARRY`/`TANK` text pills (primary carry uses subtle `1.5px` warm-gold outer ring), dedicated `12px` star header above portrait rendering `★★★`/`★★★★` only when 3★/4★ without covering champion foreheads, replaced square yellow lock box with sleek `14×14px` gold SVG lock crest at `-top-1 -right-1` outside `overflow-hidden` (with `2Ô` at `-top-1 -left-1`), anchored 16×16px BiS item icons on bottom `4px` rim with dark halo borders, and widened unit columns (`w-[54px] xl:w-[58px]`) with `formatCompactUnitName`.
  - [x] **Agent 2 — Tier-List Vietnamese Tiles & Smart Defaults (`TierEntityTile.tsx`, `TierListClientHub.tsx`, `TierTelemetryTable.tsx`):** Upgraded tiles to `w-[80px] sm:w-[86px]` with 2-line clamped names (`line-clamp-2 min-h-[28px]`), sleek `14×14px` gold lock crest, and `showItemCategoryPip` micro-badges when `Tất Cả` is active; defaulted Items tab to `Trang Bị Ghép` (`craftable`); upgraded Table Mode `Top 3 BiS` (`24×24px`) and Items `Tướng Phù Hợp` / `Popular Holders` (`24×24px` mini-avatars).
  - [x] **Agent 3 — Bespoke Stat Icons & TFT-Flex-Grade `/database` Codex (`src/components/ui/StatIcons.tsx` [new], `ChampionInspectorTab.tsx`, `ChampionDetailDrawer.tsx`, `OddsAndMechanicsTab.tsx`, `TraitsCodexTab.tsx`):** Hand-crafted 10 inline SVG `<StatIcons />` + `renderRichAbilityText`; redesigned Champion Codex cards into 2–3 col `.surface-card` grid with `h-[116px]` splash-art banner + dark vignette, `<EntityTrigger>` trait chips, `Tầm đánh` + Role, and in-card `Kỹ năng | Chỉ số` segmented toggle; tightened Tab 1 callouts and flattened nested boxes; grouped Tab 4 cleanly into `Tộc` / `Hệ` / `Độc Nhất` with effect search and `1g -> 7g` sorted champion avatars.
  - [x] **Build & Playwright Visual QA Gate (`1440×900`):** Verified `npx tsc --noEmit` (`0` errors), `npm run build` (exit `0`, 12 routes, `Generating static pages (10/10)`), and Playwright MCP inspection on `http://localhost:3001` across `/`, `/tier-list` (Items default `Trang Bị Ghép`, Table `Tướng Phù Hợp`, Augments 2-line grid, `VI <-> EN` zero-shift toggle), and `/database` (Tab 1 Odds, Tab 3 Champions `Kỹ năng | Chỉ số` + `<StatIcons />`, Tab 4 Traits, and Cream Stone Light Mode) with `0` React hydration/runtime console errors, `0` broken images, `0` horizontal overflows (`1435/1440`), and `docs/HANDOFF.md` absent.

- [x] **Task 29 (Overhaul Task 4 — Final Polish): Multi-Stage Comp Boards, Editorial Meta Changelog, Live Rank Promotion Cutoffs, Role-Grouped Builder Arsenal & Full-App Visual QA Gate (Local Only).**
  - [x] **Step 1 — Contracts, Cutoffs API & Role Maps (`src/lib/comps/stage-boards.ts`, `src/data/meta-changelog.ts`, `src/lib/items/item-roles.ts`, `src/lib/riot/*`, `src/app/api/leaderboard/route.ts`):** Built 3-stage `resolveCompStageBoards` (curated Set 19 `early`/`mid`/`late` + deterministic fallback + stage traits), bilingual `SET19_META_CHANGELOG` (`19.1 PBE`, `PBE Curated` provenance), parallel `/challenger` + `/grandmaster` LP cutoffs (never `/master`), and `classifyItemRole` (`ad`/`ap`/`tank`/`mana`/`fighter`/`utility`).
  - [x] **Step 2A — Multi-Stage Board Switcher & Editorial Meta Changelog (`StageBoardSwitcher.tsx`, `MetaChangelogStrip.tsx`, `CompHexBoard.tsx`, `CompExpandedPanel.tsx`, `CompListClient.tsx`):** Mounted `StageBoardSwitcher` (`Đầu trận` | `Giữa trận` | `Cuối trận` + prev/next chevrons + 1-line stage tip) above `CompHexBoard` and `44px` collapsible `MetaChangelogStrip` above `MetaFilterToolbar` with `<TierCrest>` shifts & `<EntityTrigger>` balance chips.
  - [x] **Step 2B — Live Rank Promotion Cutoffs & Leaderboard Polish (`RankCutoffsCard.tsx`, `ChallengerLeaderboard.tsx`):** Added 1-layer `RankCutoffsCard` above Top 25 Leaderboard syncing `VN2`/`KR`/`NA1`/`EUW1` Challenger & Grandmaster cutoffs via `<RankCrest>` (strictly no Friends Racing tab).
  - [x] **Step 2C — Role-Grouped Builder Arsenal & Visual Cohesion (`ItemPicker.tsx`, `RosterPicker.tsx`, `InteractiveHexBoard.tsx`):** Added 5th `Mảnh Đồ` tab, Role Filter Pill Strip (`Tất Cả`, `AD`, `AP`, `Tank`, `Mana`, `Đấu Sĩ`, `Đa Dụng`) with `<StatIcons />` + hairline role-grouped view, replaced native `<select>` with `<CustomSelect>`, replaced emoji locks with SVG icons, and upgraded `InteractiveHexBoard` to SVG hex geometry + vertical zone rail + Cream Stone `--bg-slot`.
  - [x] **Step 3 — Build & Playwright Visual QA Gate (`1440×900`):** Verified 5/5 `useSearchParams()` `<Suspense>` boundaries, `npx tsc --noEmit` (`0` errors), `npm run build` (`0` lint blockers, 12 routes, `10/10` static pages), and Playwright MCP inspection across `/`, `/builder`, `/player` (`VN2` + `KR` `200 OK`), Light Mode (`Xám Đá Kem`), and `VI <-> EN` with `0` console errors, `0` 500 API responses, `0` horizontal overflows (`1435/1440`), and `docs/HANDOFF.md` absent.

- [x] **Task 30 (Operations Task 5): 12h Zero-Key PBE Sync, Unified Riot Key Hot-Swap Console, Honest Live Freshness Timestamp, `/riot.txt` & Riot Legal Footer (Local Only).**
  - [x] **R1 — Schema, Unified Key Resolver, Sync Status & `/riot.txt`:** Created `supabase/migrations/005_sync_status_and_admin_secrets.sql` (`system_sync_status` public-read + `admin_secrets` RLS enabled with zero `anon`/`authenticated`/`public` policies — **pending manual 1-time run in Supabase SQL Editor**), `src/lib/riot/riot-key-resolver.ts` (60s cache + in-flight dedupe + `admin_secrets` -> `RIOT_API_KEY` fallback + `maskApiKey` + `recordRiotKeyStatus`), `src/lib/sync/sync-status.ts` (graceful unapplied-migration fallback), and `src/app/riot.txt/route.ts` (`text/plain; charset=utf-8`).
  - [x] **R2 — Automated 12h Zero-Key CDragon Sync & Unified Key Wiring:** Created `.github/workflows/sync-cdragon.yml` (`0 */12 * * *`, `node-version: '22'`, `cache: 'npm'`, `timeout-minutes: 5`, zero `RIOT_API_KEY`), verified `.github/workflows/crawler.yml` (`node-version: '22'`, `cache: 'npm'`, `timeout-minutes: 5`, `TFT18` fallback), updated `scripts/sync-cdragon.ts` & `scripts/crawl-meta.ts` (`system_sync_status` telemetry), and wired `getActiveRiotApiKey()` + `allowExpired` `401`/`403` stale cache fallback across `cache.ts`, `client.ts`, `leaderboard.ts`, `/api/player`, and `/api/leaderboard`.
  - [x] **R3 — Protected Admin APIs & `/admin` System Health + 3-Second Hot-Swap Console:** Built `timingSafeEqual` `x-admin-key`-protected `GET /api/admin/sync-status` and `POST /api/admin/riot-key` (non-destructive Riot `vn2` ping verification before DB write), mounted `<SystemHealthPanel />` at the top of `/admin` (3-column status strip + solid warm-gold `Kiểm Tra & Lưu Ngay` form), and isolated login vs hot-swap `<input type="password">` elements against browser autofill/DOM reuse.
  - [x] **R4 — Honest Live Freshness Timestamp & Official Riot Legal Footer:** Updated `src/app/page.tsx` (`revalidate = 300`) + `CompListClient.tsx` header (`PBE Curated · 8 giáo án tuyển chọn · Đồng bộ PBE: <live timestamp>` with non-clipping hover/focus tooltip) and created minimal `11px` `--text-muted` `src/components/layout/Footer.tsx` inside `AppShell.tsx` with verbatim Riot Games disclaimer.
  - [x] **Step 3 — Build, API & Playwright QA Gate (`1440×900`):** Replaced raw `RIOT_API_KEY` strings in `src/components/player/player-i18n.ts` UI text; verified `npx tsc --noEmit` (`0` errors), `npm run build` (exit `0`, `10/10` static pages, 15 routes), `.next/static/` secret scan (`0` hits across `56` files), `npx tsx scripts/verify-task7-r1.ts` (`11/11` PASS), live `localhost:3000` API checks (`/riot.txt` `200`, `/api/admin/sync-status` `401`/`200`, `/api/admin/riot-key` `401`/`400`), and Playwright MCP `1440×900` QA across `/` (Dark + Cream Stone Light, tooltip, footer), `/riot.txt`, and `/admin` (`0` leaked keys, `0` hydration warnings, `0` JS errors).

- [x] **Task 31 (Security Task 6): Full-Stack Security Hardening (OWASP Top 10, Strict Supabase RLS Audit, Serverless Rate Limiting, Anti-Brute-Force Admin Auth, Input Sanitization & Security Headers — Local Only).**
  - [x] **Step 1 — Security Primitives & RLS Migration:** Created `supabase/migrations/006_security_hardening_rls.sql` (`api_rate_limits` + atomic `check_and_increment_rate_limit` RPC + least-privilege RLS audit across all 9 tables — **pending manual 1-time run in Supabase SQL Editor**), `src/lib/security/rate-limit.ts` (SHA-256 hashed client IPs, 2-tier memory + Supabase RPC limiter), `src/lib/security/admin-auth.ts` (SHA-256 + `timingSafeEqual`, Same-Origin CSRF, 5-strike brute-force lockout, 32KB bounded JSON parser), and `src/lib/security/validators.ts` (strict `region`/`Riot ID`/`set_id` validators, `sanitizePostgrestSearch`, byte limits, URL safety).
  - [x] **Step 2A — Security Headers, CSP & XSS Hardening:** Configured `poweredByHeader: false` + global security headers & balanced `Content-Security-Policy` in `next.config.ts`, added `src/middleware.ts` (`no-store` on `/api/admin/*` + defense-in-depth headers), hardened `/builder` Base64URL decoders (`16KB` cap + schema checks), and allowlisted anti-FOUC preference attributes in `src/app/layout.tsx`.
  - [x] **Step 2B — API Routes Hardening:** Hardened `/api/player`, `/api/leaderboard`, `/api/admin/tiers`, `/api/admin/riot-key`, and `/api/admin/sync-status` with rate limits, pre-fetch SSRF/input validation, unified `verifyAdminRequest`, strict payload whitelisting, and sanitized 500 error responses.
  - [x] **Step 3 — Build & Automated Security Verification Gate:** Verified `npx tsc --noEmit` (`0` errors), `npm run build` (exit `0`, 15 routes + Middleware), curl header/SSRF (`400`)/brute-force (`5x 401` -> `429` + `Retry-After`) probes on `http://localhost:3000`, and Playwright MCP `1440×900` across `/`, `/tier-list`, `/database`, `/builder`, `/player` (`0` CSP violations, `0` hydration errors, `0` broken images/fonts).
  - [x] **Admin Session Cookie Hardening (`src/app/admin/actions.ts`):** Replaced static `'authenticated'` `tft_admin_session` cookie with 24h HMAC-SHA256 signed `<expiresAtUnix>.<hmacHex>` token verified via `crypto.timingSafeEqual` + expiration check + placeholder rejection, and enforced `adminAuthFail` 5-strike rate limiting on `verifyAdminKey()`.

- [x] **Task 32 (Brand Identity Task 7): Pengu Brand Logo & Favicon, Bespoke Tier Medallions & Celestial Filigree Tier-Row Frames (Local Only).**
  - [x] **R1 — Pengu Metadata, Brand Lockup & Image-Backed Tier Medallions (`src/app/layout.tsx`, `src/components/ui/BrandLogo.tsx` [new], `src/components/ui/TierCrest.tsx`, `public/brand/*.png`, `src/app/{icon,apple-icon}.png`):** Wired `metadataBase`, `metadata.icons`, and `openGraph` (`images: ['/brand/logo-mark.png']`) with zero `/favicon.ico` 404s; created `BrandLogo.tsx` (`md:32px`, `sm:22px`, `TFT.VN` warm-gold lockup `#F5C451`/`#B47D12`, non-interactive `<span>`, SVG Pengu `onError` fallback); refactored `TierCrest.tsx` (`xs:22 / sm:28 / md:40 / lg:54`, `/brand/tier-{s,a,b,c,d,special}.png`, `object-contain`, Dark/Cream Stone Light contrast tuning, `'SPECIAL'` w/ `'PEAK'` SVG `onError` fallback replacing legacy `"DỊ"` medallion graphics).
  - [x] **R2 — Navbar & Footer Brand Lockups (`src/components/layout/Navbar.tsx`, `src/components/layout/Footer.tsx`):** Replaced plain text `TFT.VN` in `Navbar.tsx` with `<BrandLogo size="md" />` + `1px` vertical hairline divider before Set/Patch badge (`0` overflow at `1440px`), and added `<BrandLogo size="sm" />` beside the Riot Games legal disclaimer in `Footer.tsx`.
  - [x] **R3 — Celestial Filigree Tier-Row Frames & Component Unification (`TierRowBoard.tsx`, `TierTelemetryTable.tsx`, `CompCard.tsx`, `MetaChangelogStrip.tsx`):** Framed `S`–`D` swimlanes in calm `--bg-surface` `rounded-xl` containers with `1px` tier-tinted metallic hairline borders (Light & Dark), widened left rail for `<TierCrest size="lg" />`, tapering `<TIER> TIER · <count>` header, and `18×18px` `CelestialCornerFiligree` SVG ornament; unified `CompCard` (`size="md"`, `'SPECIAL'` on spicy-only), `TierTelemetryTable` (`size="sm"` across 5 tabs, `'Spicy'`/`'Bài Dị'`), and `MetaChangelogStrip` (`size="xs"`, `'PEAK'`).
  - [x] **Step 3 QA & R4 Docs Sync (`docs/DESIGN.md`, `docs/PROGRESS.md`, `docs/TASKS.md`):** Verified `npx tsc --noEmit` (`0` errors), `npm run build` (`12/12` static pages, 15 routes), Playwright MCP `1440×900` Dark & Light QA across `/`, `/tier-list`, and `/player` (`0` `404`s, `0` CSP/hydration errors, `0` horizontal overflow), documented missing optional assets (`tier-peak.*`, `tier-new.*`, `src/app/favicon.*`) + out-of-scope `"DỊ"` chips (`TierCompTile.tsx:200`, `PinnedCompsWidget.tsx:65`), synced docs, and verified `docs/HANDOFF.md` absent.

- [x] **Task 33 (Feature Task 8): Set 19 "Collab Flex Solver" (`Xoay Bài Theo Collab` — `/collab`) (Local Only).**
  - [x] **Step 1 — Collab Domain Model, 4-Pillar Evaluator & Hybrid Comp Solver (`src/lib/collab/{types,collab-evaluator,collab-solver}.ts`):**
    - [x] Encoded official Set 19 Collab rules (8-damage Inspiration trigger, copy every 7 Inspirations, `(3)` `+8%` / `(5)` `+20%` AD/AP, locked 7-cost `Sona` at Lv 10 + 15 Inspirations, 3–6 random slots).
    - [x] Implemented pure deterministic `evaluateCollabPool()` (`0–100` score, `S`–`D` tier, `auto_play`/`flex_play`/`situational`/`skip` verdict, 4 weighted sub-scores `earlyTempo` 30% / `traitOverlap` 30% / `inspirationPace` 20% / `metaSynergy` 20%, breakpoint guidance, VI/EN strengths & weaknesses naming real units/traits with `'Wukong'` EN parity).
    - [x] Implemented pure deterministic `suggestCollabComps()` producing up to 4 ranked comps (`matched_meta` + `auto_built` Tempo 3 Collab Lv 8 / Cap Sona 5 Collab Lv 9–10 with Baron 2-slot capacity), active traits, carry units, tips, and `builder-codec.ts` `/builder?board=` URLs with `resolveItem` canonical IDs (`<= 64` chars).
  - [x] **Step 2A — `/collab` Server Page & Interactive UI (`src/app/collab/{page,loading}.tsx`, `src/components/collab/*`):**
    - [x] Built Server Component `src/app/collab/page.tsx` (`revalidate = 300`, `key={initialUnitIds.join(',')}`) loading live Set 19 `static_entities`, `meta_comps`, and `entity_telemetry`, auto-detecting Sona with fallback metadata, and sanitizing `?units=` via `src/lib/security/validators.ts`.
    - [x] Built 2-column `1440px` workspace (`CollabFlexClient.tsx`, `CollabPoolPicker.tsx`, `CollabVerdictPanel.tsx`, `CollabCompSuggestions.tsx`) with Cream Stone Light & Smoked Basalt Dark parity, `1px` `--divider-hairline` dividers, locked Sona `7g` anchor + 6 interactive slots, search & `1g–5g` filters, `Thử ngẫu nhiên` / `Sao chép link` / `Đặt lại`, `<TierCrest size="lg" />` verdict + 4 metric bars, and `Mở trong Xếp Cờ` -> `/builder?board=`.
  - [x] **Step 2B — Navigation, Command Palette & Bilingual i18n (`Navbar.tsx`, `CommandPalette.tsx`, `src/lib/i18n.ts`):**
    - [x] Added `/collab` (`Xoay Bài Collab` / `Collab Flex Solver` with subtle `Mùa 19` / `Set 19` pill) under the `"Công Cụ"` (`"Tools"`) dropdown in `Navbar.tsx` (single-row `0` overflow at `1440px`, proper active-tab highlight) and under `'tools'` in `CommandPalette.tsx` (`Ctrl+K`), with `397/397` matching VI/EN keys in `src/lib/i18n.ts`.
  - [x] **Step 3 — Build, Review, Forensic Audit, Playwright QA & Docs Sync:**
    - [x] Verified `npx tsc --noEmit` (`0` errors, `0` `any`), `npm run build` (exit `0`, `Generating static pages (13/13)`, `/collab` dynamic route), Reviewer `APPROVE`, Auditor `CLEAN`, and Playwright MCP `1440×900` QA across Dark (`VI`) & Cream Stone Light (`EN`) covering Navbar dropdown, `Ctrl+K`, empty/`< 3`/randomize, expensive `4–5g` edge case, `?units=` sanitization, `Mở trong Xếp Cờ` -> `/builder?board=` (`10/10` BiS icons rendered), and soft-nav reset with `0` console/hydration/CSP errors on `/collab` & `/builder`.
    - [x] Synced `docs/PROGRESS.md` & `docs/TASKS.md` and verified `docs/HANDOFF.md` absent.

- [x] **Task 34 (Feature Task 9): Upgrade Set 19 "Collab Flex Solver" (`/collab`) to Exact PBE 19.1 Datamined Rules (Local Only).**
  - [x] **Step 1 — Eligibility Filter, 40-Preset-Group Matcher, 5-Pillar Evaluator & Solver (`src/lib/collab/{types,preset-groups,collab-evaluator,collab-solver}.ts`):**
    - [x] Refined `isEligibleCollabCandidate` (`57/94` valid Set 19 units: excludes `Sona`, all `7g`, `>= 3`-trait units, all `5` Hyperpop units, and forbidden Capstone/Verticals & non-flexible unlockables), exported `FLEXIBLE_COLLAB_UNLOCKABLES` (`9` units) + `isCollabUnlockable`, `PRODUCER_BANDS`, `COLLAB_CASHOUT_TABLE`, and `SONA_GUIDE` (5 BiS + Anti-Shojin warning).
    - [x] Built `src/lib/collab/preset-groups.ts` (`COLLAB_PRESET_GROUPS` seeded with verified PBE 19.1 Groups 1, 3, 12, 13, 14, 22, 24, 31, 37) and `matchPresetGroups()` (`>= 2` selected units).
    - [x] Upgraded `evaluateCollabPool()` to exact 5-pillar 100-pt rubric (`25/25/20/20/10`), `S (85–100) / A (70–84) / B (55–69) / C (40–54) / D (<40)`, `sonaTaxRecommended`, and `jazzSmeechCombo`.
    - [x] Upgraded `suggestCollabComps()` with `recommendProducerBand()`, Jazz/Smeech glue priority on 0-overlap pools, Sona Tax → Fast 10 tactical notes, and Anti-Shojin filtering on Sona's BiS.
  - [x] **Step 2 — UI Enhancements & Bilingual i18n (`src/components/collab/*`, `src/app/collab/page.tsx`, `src/lib/i18n.ts`):**
    - [x] Added subtle `Mở Khóa` badge on the 9 flexible unlockables & 1-click `Khớp Nhóm PBE #X` autofill bar (`Điền trọn bộ`) in `CollabPoolPicker.tsx`.
    - [x] Rendered 5 hairline metric bars (`score/maxScore`) + Sona Tax & Jazz-Smeech tactical banners in `CollabVerdictPanel.tsx`, `Producer → <Band>` pills in `CollabCompSuggestions.tsx`, and collapsible `CollabCheatSheet.tsx` (Cashout Stage 2–5+ table, Sona BiS, Anti-Shojin warning).
    - [x] Synced all new symmetrical VI/EN keys in `src/lib/i18n.ts` and updated `/collab` metadata.
  - [x] **Step 3 — Build, Playwright QA (`1440×900`) & Docs Sync:**
    - [x] Verified `npx tsc --noEmit` (`0` errors), `npm run build` (exit `0`, `13/13` static pages), and Playwright MCP `1440×900` across Dark (`VI`) & Cream Stone Light (`EN`) covering `57` eligible units (`0` banned), Group #3 1-click autofill (`100/100` Tier S, 5 pillars, `Producer → Heartsteel`), Group #31 `Sona Tax` + `Jazz + Smeech` callouts, and `CollabCheatSheet` (`181/181` images loaded, `0` `4xx/5xx`, `0` console/hydration errors, `0` horizontal overflow), with `docs/HANDOFF.md` absent.

- [x] **Task 35 (Feature Task 9 requested): Set 19 Special Items, Entities & Mechanics Codex (`/database`) and CDragon data hygiene (local only).**
  - [x] STEP 1: Added typed 50-entry, seven-group VI/EN `SET19_SPECIALS` catalog; marked five Malzahar instruments `bench_only`, classified eight scroll/horn/contract/charm items as `special`, and excluded them from playable rosters and craftable recipes, including stale DB rows.
  - [x] STEP 2: Added `/database?tab=specials` with compact search, eight filter pills, two-column matte list, owner/activation/PBE metadata, exact CDragon icon lookup with SVG fallback, and 12 VI/EN translation keys; kept four existing tabs intact.
  - [x] STEP 3: `npx tsc --noEmit` and `npm run build` passed (exit 0, 13/13 static pages). Playwright MCP 1440×900 verified Dark/VI and Cream Stone Light/EN, 50 entries, all pills, bilingual search, 1 CDragon icon + 49 SVG, 0/94 bench units in Champions, 0 in `/collab`, eight special items absent from craft matrix, 0 console/hydration errors, 0 broken images and 0 HTTP 4xx/5xx. Screenshots and full checkpoint: `docs/HANDOFF.md`.
  - [x] Ignored generated Playwright MCP screenshots and snapshots via `/.playwright-mcp/` in `.gitignore`; local QA images remain on disk.
  - [ ] Follow-up when PBE is reachable: reconcile instrument prices (task specification 1–5g versus older strategy note 1g each), actual special IDs/icons and spec-only numeric effects against CDragon; verify Heartsteel emblem artwork.

- [x] **Task 36 (Feature Task 10): Set 19 Team Builder and CompHexBoard specials (local only).**
  - [x] STEP 1: Extended the optional 16 KB board URL codec with objects, Spotlight, Here I Am, and trait config; rejected invalid coordinates, types, limits, and Producer bands; preserved old CompCard and `/collab` URLs; added staggered-hex adjacency and Baron two-slot checks.
  - [x] STEP 2: Added compact board tools, Beach Pop aura, board objects, the Here I Am highlight on regular hex (4,7), read-only CompHexBoard support, five catalog Special items, contextual True Damage/Illbeats/Heartsteel/Sona controls, Sona +1 trait count, and VI/EN Builder labels.
  - [x] STEP 3: `npm run typecheck`, final `npm run build` (exit 0, 13/13 static pages), `git diff --check`, and Impeccable detector passed. Playwright MCP at 1440×900 verified Dark/VI and Light/EN interactions, new URL round-trip, old CompCard (`?code=`) and `/collab` (`?board=`) links, and read-only board fixture; final isolated tab: 0 console/CSP/hydration warnings, 399 requests 2xx/3xx, 119 images loaded, 0 horizontal overflow. Screenshots and Supabase DNS fallback note are in `docs/HANDOFF.md`.

- [x] **Task 37 (Feature Task 10 correction): physical board objects and automatic summons (local UI, nine live comp rows updated).**
  - [x] Here I Am highlights the existing (4,7) hex without increasing team capacity; old shared 29th-hex URLs migrate their unit onto an available regular hex.
  - [x] Full-hex draggable dummies/instruments block champions; Beach Pop 3/5 spawns one/two instruments with gold in-bounds neighbor aura; Rakan creates two faded item-mirroring clones; Rock 3/4/6/7 creates an idol; each Zz'Rot creates one positionable Voidling. Only instruments/dummies use team capacity.
  - [x] Moved three user assets into `public/builder/`; moved Prismatic Crownguard to Radiant catalog; restricted Bard Horn and Gu Feng scrolls to eligible holders; updated sync classification for future Riot/CDragon ingestion.
  - [x] Inspected all 40 live TFT19 `meta_comps` rows and updated the nine affected rows, preserving the other 31; read-back found zero remaining mismatches. Runtime enrichment also covers future imported rows.
  - [x] `npm run typecheck`, `node --import tsx scripts/test-builder-board-objects.ts`, `npm run build` (13/13 pages), and focused Chrome DevTools QA passed; see `docs/HANDOFF.md` for exact checks and remaining source uncertainty.

- [x] **Task 38 (Team Builder follow-up): unobstructed board dragging, additive champion placement, exclusive Gu Feng scrolls, and two-column workspace.**
  - [x] Removed the expanded champion hover card and native title from occupied builder hexes; clicking another roster champion or dropping it on an occupied hex now places it in the next free hex without replacing the existing unit.
  - [x] Limited each Gu Feng champion to one scroll across item clicks, drops, shared URL hydration, and runtime composition enrichment. Updated the five affected live `meta_comps` rows; read-back found no double-scroll holder among all 40 Set 19 rows.
  - [x] Put the board and champion/item picker in equal desktop columns; moved board stats, trait settings, and sharing below them. Verified desktop and mobile layout, board drag, additive placement, item picker restriction, and zero browser errors.

- [x] **Task 39: Set 19 reward odds reference on `/database` (local only).**
  - [x] Added `Tỉ Lệ Phần Thưởng` to the Mùa 19 dropdown and database tabs. Transcribed the supplied screenshots for Hyperpop, True Damage, Ionic Spark, Seraphine, and Miss Fortune; excluded Collab.
  - [x] Rendered compact milestone/probability tables with source labeling, responsive layout, item icons where exact live entities match, and safe icon fallbacks.
  - [x] Generated a focused Graphify knowledge graph for the database route, navigation, reward data and UI at `artifacts/set19-rewards-graph/`.
  - [x] Verified data structure, typecheck, Chrome tab switching and navigation, desktop/mobile width, and browser console. The tables are screenshot snapshots, not a live Riot API feed.
  - [ ] Reconcile reward values with an authoritative patch data source when one becomes available; add Collab only when requested.
  - [x] Audited reward visuals: `public/rewards` is empty; the tab currently resolves exact item names only, while gold, consumables, champion pools, charms, and section headers use generic icons. Identified numeric Seraphine rules as a layout issue rather than missing artwork.
  - [x] After the user supplied artwork, mapped unique reward assets, reused champion/item icons where accurate, and verified image loading in Chrome.
  - [x] Mapped supplied reward, trait, and emblem images; added Twisted Fate rewards/odds, champion and emblem pool previews with hover details, and corrected all 16 craftable emblem recipes. Verified local image loading, mobile layout, TypeScript, and focused data checks. Missing four reward art categories use generic fallback icons as requested; Collab remains deferred.

- [x] **Task 40: Set 19 augment reward odds extension (local only).**
  - [x] Added screenshot-derived static data for 20 augments inside the existing `/database?tab=rewards` tab, with compact category and augment selectors.
  - [x] Cheat Code shows one Silver/Gold/Prismatic reward tier at a time; Hard Commit offers all or one trait with stage 2–5 champion rows and existing full champion hover details.
  - [x] Reused available reward art, checked 20 unique catalog entries, passed typecheck, and checked Chrome desktop/mobile behavior, tooltip, broken images, page overflow, and console.
  - [ ] Confirm the exact 12 Hard Commit emblems from a labeled source, complete Booster Box rows from a sharper image, and add missing reward artwork when supplied.

- [x] **Task 41: Augment reward visual follow-up (local only).**
  - [x] Added all 20 supplied `public/arguments` icons to a 4-column, 5-row desktop picker; doubled reward imagery, used explicit cost portraits and alternate-cost separators, and corrected health, XP, random-emblem, and radiant-upgrade art.
  - [x] Added champion and emblem previews with hover information for Frontline Foundation and Backline Blueprint; added stage selection for Booster Pack, Booster Box, Expected Unexpectedness, and Reunion Show; added Reunion Show II (3-2), fixed Akali K/DA, and spread Call To Chaos across two columns.
  - [x] Checked 20 loaded augment icons, catalog structure, typecheck, 390px overflow, and broken images in Chrome.

- [x] **Task 42: Set 19 encounters and English augment labels (local only).**
  - [x] Added four screenshot-derived Encounters to the rewards page: Gold Subscription, Reroll Subscription, Beat Drop, and Scuttle Party.
  - [x] Localized augment names, descriptions, reward labels, and selectors for English mode.
  - [x] Passed typecheck; checked encounter selection and English augment names in Chrome. Further browser checks hit the automatic approval usage limit.

- [x] **Task 43: Nâng cấp Tính năng Collab 40 Bộ Cố Định, Dynamic Meta Matching & Sửa Lỗi UI Icon Tộc Hệ (TFT Mùa 19).**
  - [x] **R1 & Khảo sát:** Khảo sát cấu trúc codebase bằng Graphify, schema Supabase (`meta_comps`, `champions`, `traits`), quy ước `champion_id` chuẩn (55 tướng trong 40 bộ), và toàn bộ các vị trí render ảnh `/traits/`.
  - [x] **R2 — Dữ liệu cố định 40 tập Collab (`src/data/tft19-collab-groups.ts`):** Chuẩn hóa 40 tập tướng Collab Mùa 19 (OCR chuẩn 100%, Sona 7V cố định), suy xuất chính xác 55 tướng hợp lệ `COLLAB_ELIGIBLE_CHAMPIONS`, loại bỏ tướng ngoài (Kobuko, Ziggs, Neeko,...).
  - [x] **R3 — Nâng cấp UI/UX Collab Picker & Smart Narrowing (`CollabPoolPicker.tsx`, `CollabFlexClient.tsx`):** Bộ lọc thu hẹp thông minh thời gian thực (làm mờ/vô hiệu hóa tướng không khả thi, nút gạt ẩn tướng không khớp), nút 1-click Quick-fill "Thêm nhanh nốt các tướng", banner nhận diện chính xác 1 bộ duy nhất, thẻ chiến thuật Stage 2 (Nộp thuế Sona), cảnh báo tướng Mở Khóa, tự chấm điểm Tier S–D bộ Collab và đồng bộ `?collab=<id>`.
  - [x] **R4 — Dynamic Meta Matching (`src/lib/collab-meta-matcher.ts`):** Đối chiếu động với `meta_comps` (điểm trùng tướng, cộng hưởng tộc hệ, độ khả thi lên Cấp 10), toggle "Ưu tiên mở khóa Sona (Cấp 10)" tự động thu gọn các bài Reroll / Lõi Anh Hùng vào mục mở rộng riêng "Đội hình không khuyến nghị mở Sona (Xác suất lên 10 thấp)" kèm badge cảnh báo lý do, highlight tướng Collab/Sona trên thẻ đội hình gợi ý.
  - [x] **R5 — Sửa dứt điểm lỗi UI Icon Tộc Hệ (`public/traits/`):** Chuẩn hóa toàn bộ 49 asset ảnh sang RGBA không nền đặc (lưu backup trong `backups/traits-raw/`), tạo component dùng chung `<TraitIcon />` và `<TraitBadge />` / `<TraitBadgeHex />` (1 lớp khung/viền duy nhất, không còn 2 viền lồng nhau / "hộp vuông lồng trong hộp bo tròn"), phóng to icon to rõ (28px–34px), fit khít khung.
  - [x] **Nghiệm thu kiểm thử:** `npx tsx scripts/verify-collab-r2-r4.ts` (PASS), `npx tsx scripts/verify-trait-icons-r5.ts` (PASS), `npm run typecheck` (0 errors), `npm run build` (13/13 static/dynamic routes compile thành công).
  - [x] **Nghiệm thu trực quan bằng Browser:** Kiểm tra thành công luồng pick Kennen -> 5 bộ, Bard -> Bộ #3, 1-click Thêm nhanh, toggle Sona Cấp 10 thu gọn bài Reroll, kiểm tra badge Cổ Phong 4 to rõ không còn 2 viền trên cả Desktop (1280x900) và Mobile (390x844), console 0 error/0 hydration mismatch.

- [x] **Task 52: Khám tổng quát & Sửa toàn diện (Bảo mật P0, Logic/Data P1, UI/UX 390/768/1440 P2, Infra/CI/Test P3).**
  - [x] **Pha 0 (Bảo mật & Session):** Thay thế `localStorage`/`sessionStorage` chứa khóa admin bằng HTTP-only cookie `tft_admin_session` (`sameSite: 'strict'`, HMAC domain-separated v2); vá `verifyAdminRequest` (chấp nhận cookie hoặc header, chỉ tính fail khi gửi khóa/token sai), `verifySameOriginCsrf` (ưu tiên `host`), `extractClientIp` (`x-vercel-forwarded-for` / rightmost `x-forwarded-for`), tách `adminLockoutBuckets`, Unicode Riot tagLine validator, Server Action rate-limit + validation + `revalidateTag`/`revalidatePath`, `AbortSignal.timeout(8000)`, cooldown `?refresh=1` 5 phút trên `/api/leaderboard`, fix ReDoS `/builder`, thêm `supabase/migrations/007_tft_meta_and_constraints.sql`, `Cache-Control: no-store` cho `/admin*` & `/api/admin*`.
  - [x] **Pha 1 (Logic, Cache & Data Integrity):** Đồng bộ cache tags + `viewportFit: 'cover'`, khôi phục ISR 300s cho `/builder`, bọc `<Suspense>` cho `/collab`, chặn trộn Set 19 khi chạy non-Set-19, xóa số liệu `delta`/`avgPlacement` giả lập `stableHash` ở `/items`, thêm `'SPECIAL'` + xóa/clear field trong Admin editor, xử lý `AbortController` + guard race condition & thông điệp lỗi sạch ở `/player`, vá `.toLocaleString('en-US')` SSR hydration, tách `src/lib/config/set.ts`.
  - [x] **Pha 2 (UI/UX, Responsive & A11y):** Nâng độ tương phản Light mode (`--accent-primary: #92400E`, wordmark `#8A5A00`), thêm `.safe-area-*`, sửa chồng lấn toolbar tablet `768px`, `ResizeObserver` cho `+N →` trên `CompCard`, tăng touch target `< lg` (`>= 40px`), sửa key trùng và lỗi rò `.env.local`/SQL ở `/ai-meta`, chuẩn hóa thứ tự heading (`<h1>` đầu tiên, wing headings dùng `<div role="presentation">`), bổ sung cross-tab `storage` sync + `prefers-reduced-motion`, tạo `tier-list/loading.tsx`, `admin/loading.tsx`, `ai-meta/loading.tsx`, `units/[slug]/not-found.tsx`, `global-error.tsx`.
  - [x] **Pha 3 (Infra, CI/CD, Dependencies & Tests):** Cài `eslint@9.39.5` + `eslint-config-next@15.5.29` (`.eslintrc.json`), nâng `next@15.5.29` & `postcss@^8.5.33` override, bỏ `'unsafe-eval'` ở production & thu hẹp Supabase origin trong `next.config.ts`, thêm `vercel.json` (`sin1`), `.nvmrc` (`22`), `.github/workflows/ci.yml`, siết `permissions` + `concurrency` + shell env ở `.github/workflows/*.yml`, pin `scripts/kaggle/requirements.txt`, dời cache crawler sang `.cache/telemetry-audit`, xóa 5 file UI chết, cập nhật `scripts/verify-task10.ts` & viết `scripts/test-audit-regressions.ts`.
  - [x] **Nghiệm thu đầy đủ:** `npm run lint` (0 errors), `npm run typecheck` (0 errors), `npm test` (6/6 scripts PASS, 33/33 + 8/8 regressions), `npm run build` (14/14 static/dynamic routes), `npm audit --omit=dev` (0 vulnerabilities), kiểm tra live security headers + Playwright 27/27 viewport×route (`390x844`, `768x1024`, `1440x900`, Dark & Light) với `0` overflow & `0` lỗi JS/hydration.

- [x] **Task 53: Rà soát & Vá khép kín Quy trình Dữ liệu (Kaggle Notebook → GitHub Actions → Supabase → Vercel).**
  - [x] **Kaggle & LightGBM Pipeline (`scripts/kaggle/train_meta_v2.py` & `TFT-Meta-AI-v1.ipynb`):** Tự động đọc `RIOT_API_KEY` mới nhất từ `public.admin_secrets` trên Supabase (đồng bộ `/admin` 1 nơi dùng chung), bắt lỗi `RiotKeyExpiredError` ở cả pha thăm dò lẫn pha crawl, thêm ngưỡng bảo vệ `MIN_MATCHES_TO_TRAIN` (`25`) & `MIN_MATCHES_TO_PUBLISH` (`200`) chống ghi đè dữ liệu non/rỗng lên `public.tft_meta`, ghi nhận `system_sync_status` (`tft_meta_ai`) và đồng bộ 100% 7 cell sang `TFT-Meta-AI-v1.ipynb`.
  - [x] **GitHub Actions & Crawler (`.github/workflows/update-tft-meta.yml`, `scripts/crawl-meta.ts`):** Sửa lỗi biểu thức boolean `PUSH_TO_SUPABASE` (`format('{0}', ...)` giữ đúng `false` khi dry-run), tách `actions/cache/restore@v4` + `actions/cache/save@v4` (`if: always()`) để bảo toàn checkpoint ngay cả khi hết hạn Riot key giữa chừng; chặn `crawl-meta.ts` tự seed bài Mùa 18 vào `TFT19` khi thiếu `RIOT_API_KEY` và đổi `generateSeedComps()` sang `getBaselineComps(ACTIVE_SET_ID)`.
  - [x] **Vercel & SSR `/ai-meta` (`vercel.json`, `src/app/api/**/route.ts`, `src/app/ai-meta/page.tsx`, `src/app/admin/actions.ts`):** Chuẩn hóa `export const maxDuration = 30;` trực tiếp trong 5 App Router API routes (loại bỏ glob `functions` dễ lỗi khi deploy Vercel), bổ sung SSR `unstable_cache` (`revalidate: 300`, tag `ai-meta`) truyền `initialRow` cho `/ai-meta` (mở trang tức thì, không waterfall từ trình duyệt), và khóa toàn bộ hợp đồng pipeline bằng invariant #9 trong `scripts/test-audit-regressions.ts`.

- [x] **Task 44: Impeccable Design Init, Critique & Homepage/Shell Overhaul (`distill` → `harden` → `layout` → `clarify` → `typeset` → `polish`).**
  - [x] **Impeccable Init & Critique Baseline (`PRODUCT.md`, `.impeccable/`):** Created `PRODUCT.md` (`impeccable:product-schema 1`), `.impeccable/config.json` (`buildPath: "code"`), `.impeccable/live/config.json`, dev-only CSP allowance in `next.config.ts`, and completed dual-agent `/impeccable critique` (`22/40`, 5 priority issues).
  - [x] **Distill & Above-the-Fold Recovery (`CompListClient.tsx`, `MetaChangelogStrip.tsx`):** Removed 10-card Set 18 `AiMetaInsightsPanel` from `/` above-the-fold flow (added compact `/ai-meta` link in `MetaChangelogStrip`), removed `animate-ping`, enlarged `<h1>`, and added empty-state `"Đặt lại bộ lọc"` recovery CTA.
  - [x] **Harden Portraits, `Ghim` vs `Đề Xuất`, PBE Labels & Roll Tempo (`CompUnitPortrait.tsx`, `CompCard.tsx`, `CompExpandedPanel.tsx`, `set19-ground-truth.ts`):** Added `useEffect` reset + eager loading + underlying 2-letter fallback initials on unit portraits, separated editorial `Đề Xuất` from user `Ghim`, labeled PBE estimates honestly (`PBE*`), added `Fast 10 / 11 Exodia` roll-tempo steps, replaced `border-l-2` unlock box (`side-tab`), and localized `Ấn Tạo Hit`.
  - [x] **Compact Layout, Clarify & Typeset (`CompCard.tsx`, `MetaFilterToolbar.tsx`, `Navbar.tsx`, `BrandLogo.tsx`, `Footer.tsx`, `FloatingSettingsOrb.tsx`, `StageBoardSwitcher.tsx`, `UnlockGuideWidget.tsx`, `QuickRollOddsWidget.tsx`, `globals.css`):** Single-row 9-unit & 4-trait collapsed `CompCard` (eliminating `Sona` orphan wrap), click-only grouped `MetaFilterToolbar` with wider search & `"Đặt lại"`, `TFT Tool` brand alignment across shell & route metadata, concise `Collab` mobile tab + scroll fade, wrapped tactical tips, SVG icon replacements for emojis, WCAG AA `--text-muted` (`#8B93A3` dark / `#5B5B63` light) & light-mode tier contrast, `11px` interactive/stat labels, `Enter`/`Space` keyboard row expansion, and `>= 36px` mobile touch targets.
  - [x] **Verification:** `npm run typecheck` (0 errors), `npm run build` (14/14 routes), `impeccable detect` CLI scan (`0` warnings; `Plus Jakarta Sans` optional font suppressed in `.impeccable/config.json`), viewport scan drops (`1440×900`: `142 → 41`, `390×844`: `137 → 38`), and visual inspection at `1440×900`, `1680×1050`, and `390×844`.

- [x] **Task 45: Impeccable Pass 2 Overhaul (`harden` → `audit` → `distill` → `adapt` → `clarify` → `polish`, targeting `>= 32/40`).**
  - [x] **Harden (`CompUnitPortrait.tsx`, `CompCard.tsx`, `UnlockGuideWidget.tsx`):** Replaced `"b"` item text placeholders (`beast-scroll`, `bard-horn`, `record-contract`) with `SET19_SPECIALS` localized labels + SVG icons (`ScrollText`, `Music`, `Disc3`, `Sparkles`); sanitized `"Collab Group N"` → `"Hợp Tác"`; added Set 19 short names (`Wukong`, `Mundo`, `T. Kench`, `Morde`); shortened `UnlockGuideWidget` title to `"Sổ Tay Mở Khóa"`; made `handleCopyTeamPlanner` `async`/`await` with `TFT19` fallback.
  - [x] **Audit (`CompCard.tsx`, `CompListClient.tsx`, `CompUnitPortrait.tsx`, `QuickRollOddsWidget.tsx`):** Removed nested `role="button"`/`tabIndex={0}` from `CompCard` outer grid and moved semantic toggle onto `<button>` inside `<h3>` (with `text-balance`); added `<h2 className="sr-only">` landmark above comp stream (fixing `skipped-heading`); disabled `<md` `16px` item hitboxes (`pointer-events-none md:pointer-events-auto`); bumped `QuickRollOddsWidget` level & timing buttons to `h-9 md:h-6` in a balanced `grid-cols-3`.
  - [x] **Distill & Adapt (`CompListClient.tsx`, `MetaChangelogStrip.tsx`, `MetaFilterToolbar.tsx`, `CompCard.tsx`, `Navbar.tsx`):** Removed duplicate `Mùa 19 · 19.1 PBE`, `40`, and provenance badges across top bars; added visible `*Ước tính PBE` legend; added URL query sync (`tier`, `region`, `mode`, `sort`, `search`) and `toolbarRef.scrollIntoView` on collapse; added `<md` collapsible `Lọc` toggle in `MetaFilterToolbar` saving `~120px` above the fold; changed unit strip to `overflow-x-auto xl:overflow-visible` with right fade + `+N →` mobile carry indicator; tightened mobile nav tab padding (`px-2.5`).
  - [x] **Clarify (`globals.css`, `CompCard.tsx`, `UnlockGuideWidget.tsx`):** Raised dark `--tier-s` to `#F48484` (`~5.1:1` on `--tier-s-bg`, fixing `low-contrast`); bumped readable pills to `11px`; hid `VN2 +2` region pills in `pbe_curated` mode; flattened `LeftWing` `UnlockGuideWidget` to 1-layer hairline list wrapped in `<EntityTrigger type="unit">`.
  - [x] **Verification:** `impeccable detect` CLI (`0` warnings), viewport detector drops (`1440×900`: `41 → 6`, `390×844`: `38 → 6` — zero contrast, heading, or nested-card issues), visual inspection (`1440×900`, `1680×1050`, `1024×768`, `390×844`), and final `npm run typecheck` + `npm run build`.

- [x] **Task 46: Impeccable Pass 3 Overhaul (`optimize` → `adapt` → `clarify` → `distill` → `polish` following Critique #3 `26/40`).**
  - [x] **Optimize (`public/brand/logo-mark.png`, `src/app/icon.png`, `src/app/apple-icon.png`, `src/lib/data/compact-entities.ts`, `src/lib/adapters/entity-resolver.ts`, `src/app/layout.tsx`, `src/app/page.tsx`, `CompListClient.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`):** Compressed 3 `1.57 MB` brand PNGs down to `17 KB` / `9.2 KB` / `15 KB` via `sharp`; deduplicated `RootLayout` payload via `compactStaticEntityForShell` & `compactMetaCompForShell` (`app-shell-data-v3`) and stopped double-serializing `staticEntities`/`entityTelemetry` on `/` (`HTML: ~3.08 MB → 1.71 MB`, resolving `30s` URL `detect` timeouts); synced `loading.tsx` skeleton and added `error.tsx` & `not-found.tsx`.
  - [x] **Clarify & Interactive Item Matrix (`HoverItemMatrixWidget.tsx`, `i18n.ts`, `Navbar.tsx`, `AppShell.tsx`, `MetaChangelogStrip.tsx`, `PinnedCompsWidget.tsx`):** Upgraded `Ma Trận 10 Mảnh Đồ` to support hover preview (`120ms` grace) + click-to-pin (`Đã ghim` badge) + keyboard `focus`/`blur`; updated `wing_matrix_hint` copy; replaced duplicate `Wrench` on `Đồ & Roll` triggers with `SlidersHorizontal` (+ concise mobile `Đồ`/`Tools` label); differentiated clickable shift pills from dashed balance tooltip chips in `MetaChangelogStrip` + showed lead shift pill on mobile; standardized `'Bài Dị'`/`'Spicy'` across `MetaChangelogStrip` and `PinnedCompsWidget`.
  - [x] **Adapt (`Navbar.tsx`, `CompCard.tsx`, `CompListClient.tsx`, `globals.css`):** Fixed `1024×768` Navbar collision (`hidden xl:block` on season/patch pill + tighter `lg` tabs -> `81px` clearance on both sides); removed nested `<button>` inside `CompCard` `<h3>` + duplicate `aria-expanded` (`aria-controls={panelId}`); deduped repeated `"Lõi Anh Hùng"` pill; placed non-overlapping `+N →` unit overflow cues in Col 2 top row; removed duplicate mobile `"Ước tính PBE"`; fixed `390×844` `#pbe-sync-tooltip` overflow; defined `.scrollbar-none`.
  - [x] **Distill & Polish (`QuickAugmentTierWidget.tsx`, `QuickRollOddsWidget.tsx`, `UnlockGuideWidget.tsx`, `CompUnitPortrait.tsx`, `globals.css`):** Split augment filter pills into 2 rows with `Bạc/Vàng/KC` labels, hid dead-end `S`/`A` when telemetry empty, and added empty-state `Đặt lại`; compacted roll timings (`grid-cols-5`) & single-layer advisory footer; bumped unlock search to `text-xs` & `2 Ô` to `text-[11px]`; replaced `9px` `"★★★"` text with SVG stars, bumped `"2Ô"` to `text-[11px]`, moved `is_carry` indicator to subtle bottom gold pip (keeping cost borders pure), enabled keyboard focus on BiS items, and switched `cost7PrismaticBorderDark` zero-offset glow to `0 2px 8px`.
  - [x] **Verification:** `npm run typecheck` (`0` errors), `npm run build` (`14/14` routes), `impeccable detect --viewport 1440x900` (`0` anti-patterns, down from `15`), `impeccable detect --viewport 390x844` (`0` anti-patterns), HTTP `404` route check, and Playwright verification at `1024×768`, `1680×1050`, and `390×844`.

- [x] **Task 47: Impeccable Pass 4 Overhaul (`audit` → `harden` → `adapt` → `clarify` → `polish` following Critique #4 `28/40`).**
  - [x] **Audit (`MetaFilterToolbar.tsx`, `CompListClient.tsx`):** Switched popover menus (`Hạng`, `Khu Vực`, `Lối Chơi`) to conditional mounting (`hiddenFocusables: 21 → 0`), eliminating focus traps inside `aria-hidden="true"`, and soft-locked `Khu Vực: PBE` during `pbe_curated` mode with explanatory tooltip.
  - [x] **Harden (`meta-changelog.ts`, `MetaChangelogStrip.tsx`, `CompListClient.tsx`, `CompCard.tsx`):** Synced `tft19-gu-feng-level-11-sona-7g` to `A → S`, added `resolveChangelogShiftQuery` (`onSelectShift`) so all 4 changelog chips resolve live comps (`1` match each, `0` dead-end `0/40`), wrapped mobile balance notes (`line-clamp-2`) hiding `"Rê chuột xem chỉ số"`, surfaced active query in empty state, and added `execCommand('copy')` clipboard fallback in `CompCard`.
  - [x] **Adapt (`Navbar.tsx`, `i18n.ts`, `CompCard.tsx`, `MetaChangelogStrip.tsx`):** Added `shrink-0` to mobile nav tabs fixing `Đội Hìn` clipping (`Đội Hình`, `scrollW === 71`), added `AI Meta` to mobile nav strip & mobile changelog drawer, added trait strip mobile fade mask, turned Col 2 `+N →` badges into interactive smooth-scroll buttons (`+2 →` ↔ `←`), and raised mobile touch button heights.
  - [x] **Clarify (`Navbar.tsx`, `QuickAugmentTierWidget.tsx`, `set19-ground-truth.ts`, `set-mechanic.ts`):** Updated desktop left-wing button to `Ghim & Mở Khóa`, fixed `Tất Cả` idle active-gold paradox, suppressed duplicate `NV KC`/`Anh Hùng` row tags when filtered, localized remaining English trait leaks (`Classical` → `Cổ Phong`, `Choreographer` → `Biên Đạo`, `Frontman` → `Chủ Xướng`, `Renegade` → `Ngoại Đạo`, `Trickshot` → `Thiện Xạ`), and localized the 5 Prismatic Quest titles (`Nhiệm Vụ KC: ...`).
  - [x] **Polish (`HoverItemMatrixWidget.tsx`, `RightWing.tsx`, `CompUnitPortrait.tsx`, `CompListClient.tsx`, `CompCard.tsx`):** Removed colliding `<EntityTrigger>` from base component tiles, displayed inline base stats (`+10% SMCK`, etc.) in matrix panel header + outside-click dismiss, suppressed duplicate drawer `Công Cụ Trong Trận` header (`inDrawer`), replaced inline carry dot with centered gold bottom underline freeing `Smeech` (`54px` untruncated), and limited `✦ Đề Xuất` badge to top 2 featured comps.
  - [x] **Verification:** `npm run typecheck` (`0` errors), `npm run build` (`14/14` routes), `impeccable detect --viewport 1440x900` (`0`), `impeccable detect --viewport 390x844` (`0`), and Playwright checks across `1440×900`, `1680×1050`, `1024×768` (`49px` nav clearance both sides, working rail scroll button, `1` drawer header), and `390×844` (`Đội Hình` unclipped, `AI Meta` tab present, `horizOverflow = -5`).

- [x] **Task 48: Impeccable Pass 5 Final Overhaul (`distill` → `clarify` → `harden` → `adapt` → `polish` following Critique #5 `31/40`).**
  - [x] **Distill (`LeftWing.tsx`, `FriendsWatchlistWidget.tsx` deleted, `i18n.ts`):** Removed `Hội Anh Em VN2` (`FriendsWatchlistWidget`) completely from `LeftWing` and removed unused `wing_friends_*` translations so Left Wing focuses exclusively on `Khay Ghim Xoay Bài` and `Sổ Tay Mở Khóa`.
  - [x] **Clarify (`i18n.ts`, `Navbar.tsx`):** Unified wing trigger & drawer header labels (`Ghim & Mở Khóa` / `Pin & Unlocks`; `Đồ, Lõi & Roll` / `Items, Augs & Roll`) across Navbar, Settings popover, and Wing headers; added `AI Meta` (`/ai-meta`) into desktop `Công Cụ` dropdown + active route matching.
  - [x] **Harden (`MetaFilterToolbar.tsx`, `CompListClient.tsx`):** Hidden `Độ Phổ Biến` (`pick_rate`) sort option during `pbe_curated` mode with query-param fallback to `avg_placement`; replaced `disabled` on `Khu Vực: PBE` with `aria-disabled="true"` + focusable/clickable explanation popover (`role="status"`).
  - [x] **Adapt (`CompCard.tsx`, `FloatingSettingsOrb.tsx`):** Raised mobile `<sm` `+N →`/`←` button touch target to `min-h-[36px] min-w-[36px]` with widened trait strip breathing room (`pr-5`/`w-5`) and raised Settings gear button to `h-9 w-9 sm:h-8 sm:w-8`.
  - [x] **Polish (`QuickAugmentTierWidget.tsx`, `entity-resolver.ts`, `CompExpandedPanel.tsx`, `PinnedCompsWidget.tsx`):** Implemented `browseAll` toggle on `Tất Cả` in `Tra Nhanh Lõi` (opens top 40 Set 19 highlights immediately with gold active styling); prioritized `SET19_EMBLEM_BY_NORM` in `entity-resolver.ts` so `Ấn Hitmaker` resolves to `Ấn Tạo Hit`; added `<Hexagon>` fallback icon for augment chips lacking images in `CompExpandedPanel`; raised `PinnedCompsWidget` `C`/`T` (`9.5px`) and `CARRY`/`TANK` (`10px`) badges with `aria-label`.
  - [x] **Verification:** `npm run typecheck` (`0` errors), `npm run build` (`14/14` routes), `impeccable detect` (26 source files `0`, `1440×900` `0`, `390×844` `0`), and Playwright verification across `1680×1050`, `1440×900`, `1024×768`, and `390×844` (`headerHeight: 57`, `brokenImgs: 0`, `overflow: -5`, mobile gear `36×36px`, `+N →` `h >= 36px`, `Ấn Tạo Hit` & `<Hexagon>` verified).

- [x] **Task 49: Impeccable Pass 6 Final Polish (`harden` → `polish` following Critique #6 `36/40`).**
  - [x] **Harden (`entity-resolver.ts`):** Added `CLASSIC_AUGMENT_FALLBACKS` using 7 verified CommunityDragon hexcore URLs (`Thăng Cấp!`/`Lên Cấp`, `Kỷ Nguyên`, `Vé Kim Cương`, `Hộp Pandora`, `Khu Giao Dịch`, `Quỹ Phòng Hộ`, `Khảm Bảo Thạch`) plus diacritic/punctuation-stripped augment lookup (`foldUnicode`) so curated `CompExpandedPanel` augments render real CDragon art instead of generic hexagons.
  - [x] **Polish P1 (`PinnedCompsContext.tsx`, `PinnedCompsWidget.tsx`):** Increased snapshot unit limit from `8` to `10` (`grid-cols-5`, compact `w-9 h-9` tiles when `> 8` units) preserving 9th unit `Sona` 7g without horizontal overflow (`gridOverflow: 0`); resolved BiS Set 19 special items (`Cuộn Quái Thú`, `Kèn Của Lữ Khách`, `Hợp Đồng Thu Âm`, etc.) to crisp Lucide SVG badges + `resolveItem()`, eliminating all `[B]` fallback squares.
  - [x] **Polish P2 (`MetaChangelogStrip.tsx`, `CompListClient.tsx`):** Added `activeShiftSignature` highlighting (`aria-pressed`) and second-click filter clearing (`40 → 1 → 40`), prevented `390×844` right-edge clipping (`kobukoFits: true`), and updated desktop hint copy to `"Rê chuột / chạm xem chỉ số"`.
  - [x] **Polish P3 (`Navbar.tsx`, `FloatingSettingsOrb.tsx`, `CompCard.tsx`):** Raised mobile `<sm`/`<md` header buttons (`40px` height; Settings gear `40×40px`), nav ribbon pills (`min-h-[36px]`), `+N →` scroll button (`50×40px`), and card action buttons (`h-10 md:h-7`), and balanced mobile card action bar to `w-full justify-between md:w-auto md:justify-end`.
  - [x] **Verification:** `npm run typecheck` (`0` errors), `npm run build` (`14/14` routes), `impeccable detect` (`1440×900` `0`, `390×844` `0`), and Playwright live checks (`Thăng Cấp!`, `Đầu Tư++`, `Kỷ Nguyên` `hasImg: true, imgLoaded: true`; `pinnedUnitCount: 9` incl. `C Sona`, `0` `[B]` boxes; `Kobuko A→S` toggle `1 → 10`; `0` broken images; `0` overflow).

- [x] **Task 50: Impeccable Pass 7 Mobile & Accessibility Polish (`harden` → `polish` following Critique #7 `37/40`).**
  - [x] **Harden (`MetaFilterToolbar.tsx`):** Added `aria-describedby="pbe-region-lock-desc"` linked to `<span id="pbe-region-lock-desc" className="sr-only">` on `Khu Vực: PBE` and replaced hardcoded `#F5C518/60` focus ring with `var(--accent-primary)/45`.
  - [x] **Polish (`MetaChangelogStrip.tsx`, `MetaFilterToolbar.tsx`, `CompCard.tsx`, `PinnedCompsWidget.tsx`, `Navbar.tsx`):** Shortened `<sm` prefix/toggle (`Meta` / `Chi tiết`, `h: 36px`) so `Kobuko A→S` displays untruncated (`kobukoTruncated: false`); raised mobile Sort `CustomSelect` to `h-9` (`36px` matching `search` & `filter`); switched mobile trait pill strip to `overflow-x-auto scrollbar-none pr-3`; upgraded `PinnedCompsWidget` SVG contrast for light paper (`text-amber-600 dark:text-amber-400`, `text-purple-600 dark:text-purple-400`); squared mobile `Tìm nhanh` to `40×40px` matching `Tùy Chỉnh Hiển Thị`.
  - [x] **Verification:** `npm run typecheck` (`0`), `npm run build` (`14/14`), `impeccable detect` (`1440×900` `0`, `390×844` `0`), and Playwright verification (`descId: "pbe-region-lock-desc"`, `390×844` `searchBtn: 40×40`, `gearBtn: 40×40`, `toolbarHeights: 36/36/36`, `kobukoTruncated: false`, `detailBtnH: 36`, `0` broken images, `0` overflow).

- [x] **Task 51: Set 19 "Kết nối gián đoạn" (Disconnected) Orb-Position Map under `/database?tab=rewards`.**
  - [x] Created `src/lib/data/set19-disconnected.ts` (`SET19_DISCONNECTED_SLOTS`, `getDisconnectedOrbCoords`) mapping all 14 standard Set 19 1-cost units in exact counter-clockwise alphabetical order from Elise (`12:00`) through Zoe (`12:50`), excluding unlockable Kobuko.
  - [x] Built `src/components/database/Set19DisconnectedMap.tsx` with quick 14-unit selector strip, interactive arena oval ring, click-to-locate pickup vector & center readout (clock position, direction, `#index/14`, neighbor landmarks, Esc/reset), mandatory 1-cost border (`getCostBorderColor(1)`), semantic Cream Stone / Smoked Basalt tokens, and `<EntityTrigger type="unit" focusable={false}>` hover/focus tooltips.
  - [x] Wired `"Kết nối gián đoạn"` (`"Disconnected"`) sub-tab into `src/components/database/Set19RewardsTab.tsx` right next to `Tộc hệ & tướng`, `20 lõi`, and `Sự kiện`.
  - [x] Verified via Playwright MCP (`1440×900` desktop default + selected/hover `UnitTooltipCard` & `390×844` mobile), `npx tsc --noEmit`, and `npm run build`.

- [x] **Task 54 (Prep): Organize Google Stitch UI Templates & Extract `DESIGN_TOKENS.md` (No app code modified).**
  - [x] Inventoried all 10 Stitch screen HTML files + `tft.vn_bespoke_anime_tactical_hud.md` from `stitch_tft.vn_anime_tactical_hud/` mapped 1-to-1 across all 10 TFT.VN routes.
  - [x] Split and organized into `_stitch_templates/00-shell-and-tokens.html` through `10-admin.html`, extracted `_stitch_templates/DESIGN_TOKENS.md`, verified `_stitch_templates/` in `.gitignore`, and removed the redundant source folder.

- [x] **Task 55: Stitch UI/UX Redesign (`Bespoke Anime Tactical HUD`) Across `src/`.**
  - [x] **Phase 1 — Design Tokens, Global Shell & Shared UI Primitives:** Updated `globals.css`, `tailwind.config.ts`, `layout.tsx`, `PreferencesContext.tsx`, `utils.ts`; removed `StarfieldBackground.tsx`; refactored `AppShell.tsx`, `Navbar.tsx`, `Footer.tsx`, `FloatingSettingsOrb.tsx`, `CommandPalette.tsx`, and consolidated match wings into `UtilityDrawer.tsx`; standardized `BrandLogo.tsx`, `TierCrest.tsx`, `DeltaBadge.tsx`, `ChampionIcon.tsx`, `CompUnitPortrait.tsx`, `ItemIcon.tsx`, `TraitBadge.tsx`, `TraitIcon.tsx`, `CustomSelect.tsx`, `EntityTooltipPortal.tsx`, and all tooltip cards (`npx tsc --noEmit` -> 0 errors).
  - [x] **Phase 2 — Core 3 Screens (`/`, `/tier-list`, `/builder`):** Completed local handoff and Playwright QA at 1440×900 and 390×844. Fixed comp telemetry overlap and portrait overflow, moved tier labels to the start of each swimlane, and fitted the 28-hex boards to mobile. Accepted by the user on 1 Dec 2026.
  - [x] **Phase 3 — Analytics & Set 19 Tools (`/units/[slug]`, `/items`, `/collab`, `/database`).** Local verification passed in all 16 route, viewport, and theme combinations. Accepted by the user on 1 Dec 2026.
  - [x] **Phase 4 — Player Profile, AI Meta, Admin & Final QA (`/player`, `/ai-meta`, `/admin`, `npm run build`).** Production build and 12 Playwright configurations passed. Admin form QA used intercepted responses with zero forwarded write requests.
  - [x] **Post-review UI refinement:** Promoted Builder, Collab, and Set 19 to the primary navigation. Softened shared corners and restored the six original brand tier images. Verified five Playwright configurations.
  - [x] **Encounter follow-up:** Fixed mobile table overflow and verified all four panels and the Slightly Magic Roll translation at 390px and 1440px. Confirmed the published AI Meta row is readable.

- [x] **Task 56: Replace Set 19 champion artwork with local DataTFT assets.**
  - [x] Import all 94 card backgrounds from `#unit` and all 94 champion portraits from `#trait-grid` as named PNGs.
  - [x] Prefer the local artwork across champion displays, including both Akali forms and previously saved lineup portraits.
  - [x] Verify asset coverage, legacy URL overrides, TypeScript, the six regression suites, the production build, and desktop and mobile browser rendering.

- [x] **Task 57: Fix home special-item details and switch the default font to Google Sans Flex.**
  - [x] Display existing localized item information in compact and expanded comp views.
  - [x] Self-host the font with Vietnamese coverage and preserve alternate font preferences.
  - [x] Verify the tooltips, both viewport widths, the font preference, and the regression suites.

- [x] **Task 58: Restore Set 19 equipment data and remove duplicate armory entries.**
  - [x] Reconcile the 152 visible equipment IDs with DataTFT and restore or download local artwork.
  - [x] Route the item directory, Builder, tier list, recipes, and comp item displays through verified data.
  - [x] Verify desktop, tablet, and mobile displays, equip controls, seven regression scripts, and the production build.

- [x] **Task 59: Resolve diverged main and preserve both Set 19 updates.**
