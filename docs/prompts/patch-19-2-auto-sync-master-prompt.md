# Patch 19.2 auto-sync, patch source of truth, VI consistency, dock tooltip: Codex master prompt

Written 16 Dec 2026 by Claude after auditing `main` at `a142f6c`. Codex implements; Claude runs the acceptance review before the owner commits. Do **not** commit, push, or merge.

---

## MASTER PROMPT (paste this into Codex)

> You are working in the TFT Tool repo (Next.js 15, React 19, TS strict, Supabase, GitHub Actions; $0 budget; UI in Vietnamese, code and docs in English).
> Read `AGENTS.md`, `docs/PROGRESS.md` (top entry only), `docs/TASKS.md`, then this file, `docs/prompts/patch-19-2-auto-sync-master-prompt.md`, completely. Implement Phases 0–6 **in order**, one phase at a time. After each phase run the phase's verification commands and do not start the next phase until they pass.
> Rules:
> - Smallest complete change. Reuse existing helpers (`parse-patch-notes.ts`, `apply-patch-changes.ts`, `sync-status.ts`, `i18n.ts`). No new dependencies.
> - Never hardcode set numbers or champion names in UI code (AGENTS §3.2). Data and fixtures may name them.
> - Query `context7` before changing Next.js caching or `@supabase/supabase-js` calls.
> - Do not commit, push, or merge. Do not edit secrets or `.env*` except `.env.example` where this file says so.
> - The final gate: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `python scripts/kaggle/test_meta_pipeline.py`, `python scripts/kaggle/sync_notebook.py --check`, and the Playwright checks in Phase 6 all pass.
> - At the end, update `docs/TASKS.md` and add a top entry to `docs/PROGRESS.md` (what changed per phase, command results, open issues, and the owner steps from §8 of this file). Then stop and report; Claude will review.

---

## 1. Findings (root causes, verified 16 Dec 2026)

| # | Symptom | Root cause | Evidence |
|---|---|---|---|
| A | Website says 19.2 "has no balance changes" | Riot changed the patch-notes layout for 19.2. `parsePatchArticleHtml` only reads `<h2>` headings inside `rich-text-html`. The 19.2 article has **no `<h2>`**: sections are `<section id="LARGE CHANGES">`, `id="ITEMS"`, etc., and each block's heading is `<p data-testid="character-ability-title">TRAITS</p>` / `CHAMPIONS: TIER 1`. Result: `19.2 (0 changes, 0 fixes)`, and nothing fails. | `npx tsx scripts/fetch-patch-notes.ts --check` → `19.2 (0 changes, 0 fixes)`. Fixture saved: `scripts/fixtures/tft-patch-19-2.html`. |
| B | `main` is red right now | The bot PR changed `tft19-releases.json`, and `scripts/test-live-patch-sync.ts` still expects exactly `[19.1, 19.1B, 19.1C]` and `getDisplayPatch('TFT19','19.1') === '19.1C'`. CI never ran on that PR: **PRs opened and pushes made with `GITHUB_TOKEN` do not trigger other workflows.** | `npx tsx scripts/test-live-patch-sync.ts` → `ERR_ASSERTION … [ '19.2', 0 ]`. |
| C | Header/navbar still shows 19.1 (or 19.1C), and the comps data is still 19.1 | The patch is hand-pinned in three places: Vercel env `CURRENT_PATCH=19.1`, repo variable or `.env.example` `CURRENT_PATCH=19.1` read by `update-tft-meta.yml` (`TARGET_PATCH_MODE`), and `getDisplayPatch()`, which only shows `currentLabel` when its `basePatch` equals `CURRENT_PATCH`. Now that `currentLabel=19.2` (basePatch 19.2 ≠ 19.1), it falls back to `19.1`. The crawler stays pinned to 19.1, so no 19.2 data is ever published. | `src/lib/config/set.ts:13-46`, `.github/workflows/update-tft-meta.yml:68-84`, `.env.example:21`. |
| D | The owner must merge the bot PR by hand | `sync-live-static.yml` only runs `gh pr create`. Even if it merged, a `GITHUB_TOKEN` merge would not trigger the `push` trigger, so the `sync` job (Supabase static entities) would not run. On Vercel Hobby with a private repo, bot-authored commits may also be blocked from deploying. | `.github/workflows/sync-live-static.yml:48-89`. |
| E | Mixed Vietnamese/English text | (1) **54 of 94** champion ability descriptions in VI mode are the English text: `sync-live-static.ts:747` falls back to EN, and CommunityDragon (`latest` and `pbe`) **no longer contains Set 19 at all**, so they cannot be re-synced. (2) `translateStatLabelVi()` does fragment replacement for unknown labels, producing half-translated strings such as "6-Piece Teamwide SMPT". (3) Various hardcoded UI strings (to be found by the audit in Phase 5). Note: trait names such as Heartsteel, K/DA, Pentakill, Ionic Spark, Illbeats, Hyperpop, Beach Pop, Jazz, EDM **are Riot's official VN names** (Data Dragon `nameVi`) and must stay. | `src/lib/data/catalog/tft19-pbe-11-18-champions.json` (e.g. `TFT19_Illaoi` `description === description_en`), `parse-patch-notes.ts:183-199`. |
| F | Dock tooltip (e.g. "Lõi nâng cấp") is hidden behind page content | The dock `<aside>` is `md:sticky` with no z-index. Sticky creates a stacking context at z-auto, so later positioned content in `<main>` (e.g. the `z-30` sticky `MetaFilterToolbar`, the changelog panel) paints over the tooltip. | `src/components/layout/FloatingToolLauncher.tsx:48-50`, `MetaFilterToolbar.tsx:293`. |
| G | Empty-state text is wrong for non-launch patches | `MetaChangelogStrip.tsx:507-512` says "Bản ra mắt mùa" for **any** release with 0 changes. | — |

Minor: locally, `fetch-patch-notes.ts --check` reports "out of date" only because of CRLF (`core.autocrlf`). Compare content with line endings normalized.

---

## 2. Phase 0: Restore a green `main` (do last within Phase 1, but plan for it)

`scripts/test-live-patch-sync.ts` must reflect the real release list after Phase 1: `[19.1, 19.1B, 19.1C, 19.2]` with 19.2 having **> 0** changes. Replace the `getDisplayPatch('TFT19','19.1') === '19.1C'` assertion with the new semantics from Phase 2. Do not weaken it into "any value".

Verify: `npx tsx scripts/test-live-patch-sync.ts` passes.

---

## 3. Phase 1: Parser supports the new Riot layout (fixes A)

File: `src/lib/data/patches/parse-patch-notes.ts` (+ `scripts/fetch-patch-notes.ts`).

1. **Section-based base parsing.** In `parsePatchArticleHtml`, for the pre-`MID-PATCH UPDATES` part:
   - If the article contains `<section … id="X">` blades with `data-testid="character-change-N"` blocks, iterate sections in order; for each block, the heading = trimmed `character-ability-title` text, **or the section id when the title is empty**. Feed each block's `rich-text-html` to the section parser with that heading.
   - Otherwise keep the current `<h2>` path unchanged (the 19.1 fixture must still produce identical output).
2. **Extend `headingMeta`:**
   - `TRAITS` → trait; `/^CHAMPIONS:\s*TIER\s*(\d+)\+?$/` → champion, `unitCost = N`; keep `N-COST UNITS`.
   - `AUGMENTS` → augment; `ITEMS` and `ARTIFACTS` → item.
   - `SYSTEM CHANGES`, `LARGE CHANGES`, `SMALL CHANGES`, `BALANCE CHANGES` → balance (category from the resolved entity).
   - `BUG FIXES` → bugfix.
   - Skip: `PATCH HIGHLIGHTS`, `DOUBLE UP`, `KNOWN ISSUES`, `MID-PATCH UPDATES` (handled separately), anything starting with `COSMETICS`, and unknown headings.
3. **Replace the fixed 2/3-level nesting with one recursive walker** over `ParsedLiNode`:
   - A node whose own text contains `→` is a leaf change. Its **entity** = the nearest ancestor (or the node's own `Entity:` prefix in flat lines) that `resolveEntityName` resolves. Non-entity ancestors between that entity and the leaf (e.g. `B-Side`, `Gold Per Kill`, `Stage 4`, `Double Up`) become a stat-label prefix joined with `: `.
   - A leaf without a colon (e.g. Lich Bane `200/200/… → 175/175/…`) uses the nearest non-entity ancestor text, or `''`, as the stat label.
   - A leaf with no arrow (`Now applies to non champion allies`, `Prismatic trait waves of fans now ramp up over combat.`) becomes a `display-only` note attached to its entity (category = entity's category, else `system`).
   - Group headers that are not entities (`Champions`, `4 Cost`, `Three-star 4-costs`, `Three-star 5-Costs`, `Crest & Crown Augments`, `Champion Augments`, `Prismatic Quests`, `New Augments`, `Augments`, `Gold Outputs`) must never become `entityNameEn`.
   - Trim `&nbsp;`/` ` from all text (the article has `" Ziggs"`).
   - The 19.1 mid-patch blocks must produce the same IDs and values as today: run the 19.1 fixture before and after, and diff.
4. **Unmapped entities stop being fatal**, which keeps Riot's new augments from blocking the pipeline. Emit them with `entityId: null`, `applyStatus: 'display-only'`, and return them in `unmappedEntities`. `fetch-patch-notes.ts` prints them and writes them to `$GITHUB_STEP_SUMMARY` and to a file `.patch-sync-report.json` (gitignored) for the workflow to put in the PR body. It still exits 1 when **more than 20 %** of a release's changes are unmapped (that signals a parser break, not new content).
5. **Empty-release guard.** `fetch-patch-notes.ts` exits 1 with a clear message when any base release whose patch number is ≥ 2 (`19.2`, `19.3`, …) has 0 balance changes ("Riot layout probably changed; parser found no changes in <url>"). This is what would have caught today's bug.
6. **Tests** (extend `scripts/test-live-patch-sync.ts`, offline only; add an `--offline` path that reads both fixtures):
   - 19.1 fixture: output identical to the current committed 19.1/19.1B/19.1C entries.
   - 19.2 fixture: ≥ 60 balance changes; `bugFixCount` ≥ 30; and these exact changes exist:
     - trait Arcanist `6-Piece Teamwide AP`: `30%` → `35%`
     - champion Lillia, `unitCost 1`, `Heal`: `305/375/575/775 AP` → `330/400/600/800 AP`
     - champion Varus `Base mana`: `30/70` → `30/65`
     - item Nashor's Tooth `AS`: `10%` → `15%`; artifact Rapid Firecannon `Damage amp`: `5%` → `8%`
     - True Damage `B-Side: Penalty on Loss`: `20%` → `10%`
     - Garen three-star `Heal`: `2400 AP` → `1500 AP`
   - No change has `entityNameEn` in the group-header list above; no Double Up `>>` lines are parsed.
7. Regenerate `src/lib/data/patches/tft19-releases.json` from the **live** site (`npx tsx scripts/fetch-patch-notes.ts`) and confirm it equals the fixture-based output for 19.2. Check `applyPatchChanges` output: list how many 19.2 changes are `applied` vs `manual`; add entries to `tft19-manual-overrides.json` only for numeric champion/trait/item stats that the drawer displays (e.g. ability numbers in `description`). Report the rest.

Verify: `npx tsx scripts/test-live-patch-sync.ts`, `npx tsx scripts/fetch-patch-notes.ts --check` (content equal ignoring CRLF), `npm run typecheck`.

---

## 4. Phase 2: One source of truth for the patch (fixes C, G)

Concepts, which must stay separate:
- **Release patch** = the newest official release in `tft19-releases.json` (`currentLabel`, e.g. `19.2`, `19.2B`; `basePatch` `19.2`). Used for the navbar badge and the changelog.
- **Data patch** = the patch the Meta AI pipeline **actually published** (`system_sync_status.tft_meta_ai.detected_patch` on its last success, same set). Used for every Supabase query of comps, telemetry, tier list, and builds. On patch day it can lag the release patch by 1–2 days; that is correct.

Changes:
1. `src/lib/config/set.ts`
   - `getReleasePatch(setId)`: returns the `basePatch` of `currentLabel` when the set matches, otherwise `${setNumber}.1`.
   - `getDisplayPatch(setId)`: returns `currentLabel` when the set matches. The env `CURRENT_PATCH` **no longer gates it**.
   - Keep `getConfiguredPatch(setId, configured)` as the **fallback data patch**: `CURRENT_PATCH` if set and valid (an emergency pin, documented as such), else `getReleasePatch(setId)`. Update its JSDoc.
2. New server-only helper `getDataPatch(setId): Promise<string>` next to `resolveLiveRankedSource` in `src/lib/sync/sync-status.ts`. It reads the already-cached sync-status fetch (reuse the existing cached reader; do not add a second Supabase round trip per request) and returns `tft_meta_ai.detected_patch` when the job's last success is for this set and has published matches, else `getConfiguredPatch(setId)`.
3. Switch the data-patch call sites to `await getDataPatch(...)`: `src/app/page.tsx:276`, `src/app/items/page.tsx:395`, `src/lib/data/collab-payload.ts:306`, `src/lib/tier-list/tier-data.ts:2669`, `src/app/api/floating-tools/route.ts:52`, `src/lib/champion-builds/queries.ts:86-102` (scopes still come from `getPatchReleases`). Client components (`CommandPalette.tsx:116`, `AiMetaInsightsPanel.tsx:146`) must not import server code: pass the data patch down through the existing shell payload/props.
4. UI honesty: when `dataPatch !== releaseBasePatch`, the comps header (`CompListClient.tsx` ~L729 and the "Bản …" meta line) shows the data patch and one muted line: VI `Dữ liệu trận của bản {data}; đang thu thập đủ trận bản {release}.` / EN `Match data from patch {data}; collecting enough {release} games.` The navbar badge shows `getDisplayPatch()`.
5. `MetaChangelogStrip.tsx:507-512`: show "Bản ra mắt mùa…" only when the release is the set's `.1` base release. Otherwise show VI `Chưa đọc được thay đổi của bản này.` + the existing source link / EN `Couldn't read this patch's changes.` After Phase 1 this should never appear for 19.2.
6. `scripts/sync-live-static.ts:201` keeps `getDisplayPatch` (static data follows the release).
7. Update `scripts/test-audit-regressions.ts:446-449` and `test-live-patch-sync.ts` for the new semantics, including: env `19.1` + release `19.2` → display `19.2`, fallback data patch `19.1` (pin honored); no env → `19.2`.

Verify: typecheck, `npm test`, and `npm run build` (the routes must stay static/ISR as before; compare the route table with the previous build output).

---

## 5. Phase 3: The pipeline follows the live patch automatically (fixes C)

1. `.github/workflows/update-tft-meta.yml` "Resolve target" step: stop falling back to `.env.example`. `patch="${CONFIGURED_PATCH:-latest}"` (the repo variable remains an explicit pin). Remove `CURRENT_PATCH` from `.env.example`, or comment it as an "emergency pin; leave unset".
2. `scripts/kaggle/train_meta_v2.py` `run_crawler().infer()`: in `latest` mode, choose the newest patch **only if** the checkpoint plus probe holds ≥ `MIN_MATCHES_TO_PUBLISH` valid matches for it; otherwise choose the newest patch that does. Log `[Patch] newest=19.2 (n=…) below threshold, staying on 19.1`.
3. Verify that matches from a newer patch are **kept in the checkpoint and never written to the skip list** while the pipeline still targets the older patch (see `load_existing_checkpoint` ~L814-835), so they accumulate for the switch. Fix it if they are skipped.
4. `report_sync_status` must write the patch actually published as `detected_patch` (the web's `getDataPatch` depends on it).
5. Tests in `test_meta_pipeline.py`: (a) 150 matches of 19.2 + 900 of 19.1 → target 19.1; (b) 250 of 19.2 → 19.2; (c) newer-patch IDs are not added to `skipped_ids`. Run `sync_notebook.py` and `--check`.

Verify: `python scripts/kaggle/test_meta_pipeline.py`, `python scripts/kaggle/test_crawl_rollover.py`, `python scripts/kaggle/sync_notebook.py --check`; the workflow YAML parses (js-yaml).

---

## 6. Phase 4: Safe auto-merge of the static patch PR (fixes D, B)

File: `.github/workflows/sync-live-static.yml`.

1. In `detect`, after generating, add **gates** before creating the PR: `npx tsx scripts/test-live-patch-sync.ts`, `npm run typecheck`, `npm test`. (CI does not run on bot PRs, so these replace it. They run only when there is a diff, about once per patch, which fits the Actions budget.)
2. Create or update the PR as today, adding to the body the unmapped entities and unknown stat labels from `.patch-sync-report.json`.
3. **Auto-merge rule:** if the gates passed **and** there are 0 unresolved `manual` changes **and** 0 unmapped entities → `gh pr merge "$PR" --squash --delete-branch`. Otherwise add the label `needs-review` (create it with `gh label create … || true`), keep the PR open, and write the reason in `$GITHUB_STEP_SUMMARY`. Expose `outputs.merged=true|false`.
4. Because a `GITHUB_TOKEN` merge triggers no workflows: make `sync` `needs: detect` with `if: always() && github.ref == 'refs/heads/main' && (needs.detect.result == 'success' || needs.detect.result == 'skipped')`, and check out with `ref: main` so it syncs the merged data. Push-triggered runs still work (detect is skipped).
5. After a successful merge, if `secrets.VERCEL_DEPLOY_HOOK_URL` is set, `curl -fsS -X POST "$VERCEL_DEPLOY_HOOK_URL"` (a deploy hook bypasses Vercel Hobby's commit-author check for bot commits). Skip silently when unset.
6. Keep the daily cron at 02:00 UTC. Add `workflow_dispatch` input `force_merge` (boolean, default false) that lets the owner merge a `needs-review` PR from the Actions tab after reading it.
7. Extend `scripts/test-audit-regressions.ts` with a YAML assertion: `sync` needs `detect`, and the merge command is guarded by the gate outputs.

Verify: both workflow files parse; `actionlint` if available; dry-run the bash of the merge decision locally with a fake report (document the command in PROGRESS).

---

## 7. Phase 5: Vietnamese consistency (fixes E)

1. **Stat labels:** remove the fragment-replacement branch in `translateStatLabelVi()`. Output is either a full VI label from the dictionary or the **full English label** (no mixed strings). Add dictionary entries until **every** label in the committed 19.1B, 19.1C, and 19.2 releases is translated (e.g. `6-Piece Teamwide AP` → `SMPT toàn đội (6)`, `Penalty on Loss` → `Phạt khi thua`, `Bling Per Loss` → `Bling mỗi trận thua`, `Base mana` → `Năng lượng khởi đầu`, `Damage amp` → `Khuếch đại sát thương`). Use the terms already used in `i18n.ts` and the catalog (`SMCK`, `SMPT`, `Năng lượng`, `Độ Bền`, `Giáp`, `Kháng phép`, `Tốc đánh`). Test: `unknownStatLabels` is empty for the committed releases.
2. **Ability descriptions:** add `src/lib/data/i18n/tft19-ability-vi.json` = `{ "<apiName>": { "description": "<VI>" } }` for the 54 champions whose VI `description === description_en` (list them with a script). Translate with the glossary from the 40 existing VI descriptions. **Every number, `/`-separated tuple, `%`, and placeholder must stay byte-identical** to the EN text. Apply it as an override where the catalog is loaded (`patched-catalog.ts` / ground-truth adapter, before patch application, so 19.2 number changes still apply), and make `sync-live-static.ts:747` prefer the override over the EN fallback. Tests: every TFT19 champion has VI ≠ EN, and the multiset of numeric tokens in VI equals EN for each champion.
3. **UI string audit:** add `scripts/audit-vi-text.ts` (Playwright, already used in this repo; no new dependency). It loads `/`, `/tier-list`, `/database`, `/items`, `/builds`, `/rewards`, `/flex-toc-he`, one `/units/[slug]` and one `/builds/[slug]` with language VI, collects visible text, and flags tokens from an English stopword list (`the, and, with, deal, deals, damage, gain, gains, heal, champion, champions, item, items, when, after, every, your, patch, build, loading, error, no data`). Allowlist: Data Dragon VI trait/champion/item/augment names (read them from `ddragon-tft19.json`, not a hand list), plus community terms `Fast 9, Reroll, Top 4, AI, Collab, Tier list, Meta, BETA, Ctrl K`. Fix every flagged hardcoded string through `i18n.ts` or the existing `isEn ? … : …` pattern. Commit the script; record the before/after counts in PROGRESS.

Verify: typecheck, `npm test`, and the audit reports 0 flags (or only allowlisted items, listed in PROGRESS).

---

## 8. Phase 6: Dock tooltip and final verification (fixes F)

1. `FloatingToolLauncher.tsx` `<aside>`: add `md:z-40`. It is inside the `relative z-10` grid stacking context, so it rises above `MetaFilterToolbar` (`z-30`) but stays below the page header (`z-40` in the root context). Change nothing else.
2. Playwright at 1440×800 and 1024×768, VI and EN, dark and light: hover and keyboard-focus each dock button on `/` (before and after scrolling 600 px, so the sticky toolbar is under it) and on `/database`. Assert the label's bounding box is fully visible and `document.elementFromPoint` at its center is the label itself.
3. Full gate (see master prompt). In addition, Playwright on `/`: the navbar badge shows `19.2`; the changelog strip on the 19.2 tab lists the changes grouped (traits / champions / augments / items); no text below 11 px; no console errors; no horizontal overflow at 390×844.

### Owner steps (Codex: copy these into PROGRESS; do not do them)
1. Vercel → Project → Settings → Environment Variables: **delete `CURRENT_PATCH`** (or keep it only as a deliberate pin). Redeploy.
2. GitHub → repo → Settings → Secrets and variables → Actions → Variables: **delete `CURRENT_PATCH`** if present.
3. Optional: Vercel → Settings → Git → Deploy Hooks → create a hook for `main` → save its URL as the Actions secret `VERCEL_DEPLOY_HOOK_URL`.
4. GitHub → Settings → Actions → General: "Workflow permissions" = Read and write, and allow GitHub Actions to create and approve pull requests (already on, since the bot PR was created). If branch protection on `main` requires reviews, auto-merge will fail; then either remove that rule or rely on `force_merge`.
5. After Claude's review and the commit: run "Live Static Sync" once (workflow_dispatch) and "update-tft-meta" once; check that the sync row's `detected_patch` moves to 19.2 once ≥ 200 matches of 19.2 exist.

---

## 9. Acceptance checklist (Claude will check each item)

- [ ] `fetch-patch-notes.ts` on the 19.2 fixture: ≥ 60 changes, the 7 named changes exact, no group headers as entities, bug fixes ≥ 30; 19.1 output unchanged.
- [ ] An empty ≥ x.2 release makes the script exit 1.
- [ ] `getDisplayPatch` = `currentLabel` regardless of env; data queries use `getDataPatch`; client components do not import server code.
- [ ] The comps header shows the honest data-patch line during the transition.
- [ ] `infer()` threshold plus no newer-patch IDs in the skip list, with tests.
- [ ] `sync-live-static.yml`: gates → PR → conditional squash merge → `sync` needs `detect` on fresh `main` → optional deploy hook; `needs-review` path; `force_merge` input.
- [ ] No mixed-language stat labels; 0 unknown labels on committed releases; 94/94 VI abilities with identical numeric tokens.
- [ ] VI text audit 0 flags; dock tooltip fully visible in all 8 combinations.
- [ ] Full gate green; PROGRESS/TASKS updated; nothing committed.
