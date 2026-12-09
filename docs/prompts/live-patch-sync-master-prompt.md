# MASTER PROMPT — Live Static Sync, Patch Versioning (19.1 / 19.1B / 19.1C) & Official Riot Assets

> Hand this whole file to the coding agent (Codex / Antigravity). It is self-contained.
> Audit date: 2026-12-09. Repo HEAD at audit time: `02335a2` (origin/main).

---

## 0. Ground rules for you (the agent)

1. Read `AGENTS.md`, `docs/PROGRESS.md`, `docs/TASKS.md` first, as AGENTS.md requires. Then read `src/types/tft.ts`.
2. Run `git pull --ff-only` before starting. Work on a new branch, `feat/live-patch-sync`.
3. **Do NOT commit, push, or open a PR.** Leave every change uncommitted. The owner reviews and tests it before anything ships.
4. **Do NOT write to the production Supabase.** `.env` holds a service-role key. Run the sync script only with `--dry-run`. Put every DB change in a SQL file (section 7). The owner pastes it into the Supabase SQL editor.
5. Never print or log `RIOT_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY` or `ADMIN_SECRET_KEY`. Static data needs **no** Riot key, because Data Dragon is public. Do not add the Riot key to the static sync.
6. UI copy is Vietnamese. Code, comments and docs are English. Follow the design rules in AGENTS.md §2: no emoji, `tabular-nums`, 1px borders, `rounded-md`/`rounded-lg`, dense rows.
7. Keep the codebase's existing structure. Do not add dependencies; the patch-notes HTML is simple enough to parse without one (see §3.2). Prefer one shared function over edits in 50 files.
8. Work in thin slices. After each phase, run `npm run typecheck` and `npm test` and fix failures before moving on.
9. Stuck-task rule from AGENTS.md: if a step makes no progress for about 3 minutes, log it under `## Blockers` in `docs/PROGRESS.md` and move on.

---

## 1. Audit findings (verified 2026-12-09, do not re-derive)

### 1.1 The "CDragon PBE" sync never syncs live data
- `.github/workflows/sync-cdragon.yml` is named **"CDragon PBE Static Sync"**. It runs `scripts/sync-cdragon.ts` every 12 hours.
- `scripts/sync-cdragon.ts:194`: `CDRAGON_BRANCH = env || (SET_NUM === '19' ? 'pbe' : 'latest')`. The workflow does not pass `CDRAGON_BRANCH`, so it always uses **pbe**.
- `scripts/sync-cdragon.ts:195`: `DETECTED_PATCH` falls back to `"19.1 PBE"`. The live `system_sync_status` row is `job_name='cdragon_pbe_sync', detected_patch='19.1 PBE'`.
- **CommunityDragon has no Set 19 at all**, on either `latest` (16.23) or `pbe` (17.1). The `cdragon/tft/en_us.json` files on both branches are byte-identical, and the newest set prefix in them is `TFT17_`. There are no `tft19_*` character folders and no `TFT19_` strings in `map22.bin.json`. Cause: TFT moved to a separate **Unreal** client (see Riot's article `faq-tft-unreal-migration`), and CommunityDragon only unpacks the League client. **Treat CommunityDragon as a dead source for Set 19 game data.**
- So the sync's Set 19 branch (`sync-cdragon.ts:1174-1195`) just re-uploads the hand-written snapshot `src/lib/adapters/set19-ground-truth.ts` (7,487 lines) plus `src/lib/data/catalog/tft19-pbe-11-18-*.json`. Both are a **PBE snapshot from 18 Nov 2026**.

### 1.2 Numbers are stale (not 19.1B, not 19.1C)
In the repo and in the live DB (`static_entities`, set `TFT19`):
| Entity | Repo/DB value | Official value now | Changed in |
|---|---|---|---|
| Seraphine ability damage 3★ | 550/825/**1240** | 1160 | 19.1B (Dec 2) |
| Illaoi Fame per cast | **2** | 3 | 19.1C (Dec 8) |
| Illaoi Fame needed | 185 | 175 | 19.1C |
| Kai'Sa ability damage | 33/50/80 | 35/53/85 | 19.1C |

### 1.3 The patch label cannot express B/C
- `src/lib/config/set.ts` `getConfiguredPatch()` only accepts `^\d+\.\d+$`. `19.1C` is rejected and becomes `19.1`.
- Used by: `src/app/layout.tsx:43` (navbar pill), `src/app/page.tsx:276` (home header "Bản 19.1"), `src/app/items/page.tsx`, `src/app/api/floating-tools/route.ts`, `src/components/layout/CommandPalette.tsx`, `src/lib/data/collab-payload.ts`, `src/lib/tier-list/tier-data.ts`, and the test at `scripts/test-audit-regressions.ts:451-454`.
- The match data cannot detect B/C either. Riot masks Set 19 `game_version` as `TFT Unreal Version ?.?.?.?` (see `scripts/kaggle/train_meta_v2.py:match_patch`). Data Dragon also only bumps on major patches.
- The **only official, machine-readable source for B/C** is the official patch-notes article. Its **MID-PATCH UPDATES** section is appended over time with dated subsections (see §3.2).

### 1.4 The header changelog shows comp tier shifts only
- `src/components/comps/MetaChangelogStrip.tsx` ("Biến động bản:") only renders `DailyTierShiftItem[]` from `src/lib/meta/daily-tier-list.ts`, which is AI Meta S/A/Peak shifts. It returns `null` when there are no shifts. There is no champion/trait/item/augment balance-change data anywhere (the old `src/data/meta-changelog.ts` was deleted).

### 1.5 Images do not come from Riot
- DB `static_entities` (TFT19, 534 rows): **champion** `icon_url` = League client portraits (`raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/.../champion-icons/420.png`). That is League art, not TFT art. Ability `icon_url` is also League art. Traits use local `/traits/*`. Augments use CDragon `pbe`/`latest` (372 + 18).
- The frontend largely ignores the DB icons and uses local art scraped from a third-party site:
  `public/units/{icon,background}` (28 MB, mapped by `src/lib/data/set19-unit-art.json` and `getSet19UnitArt()`), `public/arguments` (augments, 18 MB), `public/item` (16 MB), `public/traits` (6 MB), `public/emblem`, `public/rewards`, `public/builder`.
- Only 3 `TFT19` item rows exist in `static_entities` (versus 151 for `TFT18`). The items UI reads the TS catalogs instead. Investigate and make the DB consistent (see §6).

### 1.6 Official Riot static source exists: Data Dragon
- `https://ddragon.leagueoflegends.com/api/versions.json` → latest `16.24.1`. No key is needed.
- `https://ddragon.leagueoflegends.com/cdn/{v}/data/{vi_VN|en_US}/{file}.json` for `tft-champion` (94 Set 19 units), `tft-trait` (50), `tft-item` (171, including 39 Set 19 specials), `tft-augments` (345, of which 44 are `DA_19_*`).
- Fields: **name (localized), cost, image file names only.** Augments also have a localized `description` with numbers. **Champions, traits and items have no stats, ability text, scaling, or breakpoints.**
- Images: `https://ddragon.leagueoflegends.com/cdn/{v}/img/{group}/{file}`. Groups: `tft-champion` (icon 128×128, e.g. `DA_Ziggs19.png`; splash 256×152, `DA_Ziggs19_Splash.png`), `tft-trait`, `tft-item`, `tft-augment`.
- ID formats differ from the repo's ids (`TFT19_Ziggs`, `TFT19_Hyperpop`). Data Dragon uses `DA_Ziggs19`, `DA_19_Ahri`, `DA_Akali_TrueDamage19`, `DA_Seraphine19_Indie`, traits `DA_EDM19` / `DA_GlitterBomb19` / `DA_Alistar19_UniqueTrait`, and items `DA_RabadonsDeathcap`, `DA_Bard19_UniqueItem`, `DA_Oceansong19_Emblem`.
- Covered by Data Dragon: Bard's horn (`DA_Bard19_UniqueItem`), all Set 19 emblems, Ionic Spark consumables and Encores, Prismatic Quest items, and Heavenscale scrolls.
- **Not** in Data Dragon (keep local assets): Beach Pop instruments and other board objects (`src/lib/builder/board-objects.ts`), reward/loot art (`public/rewards`), the Disconnected map, ability icons, and anything else with no `DA_*` match.

### 1.7 Other stale bits
- `meta_comps` has rows with patch `19.1` (ranked) and `19.1 PBE` (reference guides). This is intended and should stay.
- `system_sync_status.riot_meta_crawler` has been `waiting_for_live_set` since 2026-11-26. The legacy crawler only runs manually, and `tft_meta_ai` is the live source. Leave it alone.
- AGENTS.md §3.4 still says fallbacks must mirror `TFT18`. Update it to the active set.

---

## 2. Target architecture (keep it this small)

```
Official patch notes (en-us article)  ──► scripts/fetch-patch-notes.ts ──► src/lib/data/patches/tft19-releases.json   (committed)
Data Dragon (vi_VN + en_US, latest v) ──► scripts/sync-live-static.ts  ──► src/lib/data/generated/ddragon-tft19.json (committed)
                                                │
set19-ground-truth.ts (BASE snapshot) ──► applyPatchChanges(BASE, releases) ──► same export names, now effective values
                                                │
                     every importer (50+ files) gets correct numbers with zero import changes
                                                │
scripts/sync-live-static.ts upserts effective values + Data Dragon icons into Supabase static_entities
```

- **Display patch** (`19.1C`) comes from the releases JSON. **Data patch** (`19.1`, used for match queries, `meta_comps.patch`, `meta_tier_list.patch`, `entity_telemetry.patch`) stays major.minor, because Riot masks match versions and every ranked table is keyed by it. Never write `19.1C` into those tables.
- No new Supabase tables are needed. The changelog is served from the committed JSON.

---

## 3. Phase A — Patch releases & balance changes

### 3.1 Data file: `src/lib/data/patches/tft19-releases.json`
Shape (add the TS types to `src/types/tft.ts`):
```ts
interface PatchRelease {
  label: string;          // "19.1", "19.1B", "19.1C"
  basePatch: string;      // "19.1"
  publishedDate: string;  // "2026-12-08" (date heading in the article, as written by Riot)
  sourceUrl: string;
  changes: PatchChange[]; // balance only
  bugFixCount: number;    // shown as a count, not listed
}
interface PatchChange {
  id: string;             // stable: `${label}:${entityId}:${slug(statLabel)}`
  category: 'trait' | 'champion' | 'augment' | 'item' | 'system';
  entityId: string | null;   // repo id, e.g. "TFT19_Illaoi"; null for system rows like "Collab: Reward value lowered"
  entityNameEn: string;      // as written in notes
  statLabelEn: string;       // "Base Fame Per Cast"
  statLabelVi: string;       // from dictionary (§3.4); EN label if unknown
  before: string;            // "2"
  after: string;             // "3"
  direction: 'buff' | 'nerf' | 'adjust'; // §3.3
  unitCost?: number;         // from section heading "4-COST UNITS"
  applyStatus: 'applied' | 'already-applied' | 'manual' | 'display-only';
}
interface PatchReleaseFile { setId: 'TFT19'; currentLabel: string; releases: PatchRelease[] }
```

### 3.2 Script: `scripts/fetch-patch-notes.ts`
- Discover the newest article for the active set from `https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/`. Match links `/en-us/news/game-updates/teamfight-tactics-patch-{set}-{n}` and take the highest `n` for `{set}` = 19. Also re-parse all earlier `19-*` articles so the whole set history is in the file.
- Fetch with a browser-like `User-Agent`. The article is server-rendered HTML, so `fetch` + regex is enough. Verified structure:
  - The main body is the patch `19.{n}` itself. For later patches (19.2+), the main body contains balance lines; 19.1 is a set launch and has none.
  - `<h2>MID-PATCH UPDATES</h2>`, followed by date headings `DECEMBER 8TH`, `DECEMBER 7TH`, `DECEMBER 2ND` (newest first), each followed by `<h2>` category headings: `TRAITS`, `2-COST UNITS` … `5-COST + UNITS`, `AUGMENTS`, `ITEMS`, `BALANCE CHANGES`, `BUG FIXES`, `KNOWN ISSUES`.
  - **Two line formats you must both handle:**
    - Nested (Dec 8): `<ul><li>Illaoi<ul><li>Base Fame Per Cast: 2 → 3</li><li>Fame Needed: 185 → 175</li></ul></li></ul>`
    - Flat (Dec 2): `<li>Seraphine 3-star Ability Damage: 1240 AP → 1160 AP</li>`, `<li>Kayle: Bonus Ability Damage Per Sword: 42/63 AP → 45/68 AP</li>`, `<li>Collab: Reward value lowered on Stage 3/4/5</li>`. Split the entity name off by matching the **longest known English entity name** (Data Dragon `en_US` names plus ground-truth `name_en`) at the start of the line.
  - Decode `&nbsp;`, `&#x27;`, `&amp;` and the arrow `→`. Strip unit suffixes (`AP`, `AD`, `AD/AP`, `%`) only for matching, and keep them for display.
- **Letter assignment:** the main article is `19.{n}`. Walk the mid-patch dates **oldest → newest**. Each date section that contains at least one balance change (anything outside `BUG FIXES` / `KNOWN ISSUES`) gets the next letter: B, C, D… A date with only bug fixes gets no letter; add its `bugFixCount` to the previous release. For 19.1 today this must produce **19.1 (Dec 1) → 19.1B (Dec 2) → 19.1C (Dec 8)**, with the Dec 7 bug fixes folded into 19.1B. Support a small `LABEL_OVERRIDES` map in the script (date → label) in case Riot's naming ever disagrees. Note in a comment that the text itself references "our 19.1B patch".
- `currentLabel` = the last release's label.
- Map `entityNameEn` → repo `entityId` through ground-truth `name_en`, with an explicit alias map for mismatches (curly apostrophes as in `Kai’Sa`, `Akali (True Damage)` → `TFT19_AkaliTD`, `Twisted Fate`, `Lee Sin`, `Heartsteel Prismatic Tour` (augment), `The Collector (Artifact)`, `Prodigy Emblem`). Unmapped non-system lines make the script exit non-zero and list them.
- `--check` flag: exit 1 if the generated file would change. The workflow uses it (§8).

### 3.3 Direction
Default: compare the leading numbers. Higher is a buff for damage, health, AP/AD, shield, heal, armor pen, gold, and so on. These labels invert (lower is a buff): `Mana` (start/total), `Fame Needed`, `… Required`, `Requirement`, `Cooldown`, `Cost`. Ambiguous cases become `adjust`. Examples you must get right: Garen "Synthwave Shield Amount 50%→40%" = nerf; Aphelios "Mana: 40/180 → 50/180" = nerf; "Damage Mitigated Requirement: 150,000 → 130,000" = buff; Sona "Total Mana: 220 → 240" = nerf; Twisted Fate "8 gold → 6 gold" = nerf.

### 3.4 Vietnamese stat labels
Add a small dictionary to the fetch script (EN → VI) for the common labels: Ability Damage → Sát thương kỹ năng, Health → Máu, Mana → Năng lượng, Total Mana → Năng lượng tối đa, Damage Reduction → Giảm sát thương, Armor Penetration → Xuyên giáp, Heal → Hồi máu, Shield Amount → Lượng lá chắn, Duration → Thời gian, AD/AP → SMCK/SMPT, and so on. Match on substring, case-insensitively. Fall back to the EN label for unknown labels, and print them in the script output so they can be added. The Vietnamese article (`/vi-vn/...`) has **no** mid-patch section; it was verified as truncated, so do not depend on it.

### 3.5 Applying changes to the numbers: `src/lib/data/patches/apply-patch-changes.ts`
- Pure function `applyPatchChanges(base, releases)` → new objects. It must be **idempotent**:
  - For each change in release order, locate the `before` value sequence in the target entity's numeric fields: `stats.*`, `ability.scaling[].values`, the `description`/`description_en` ability text, `mechanics.desc_vi/desc_en`, trait breakpoint effect strings, item/augment description and effects.
  - Match number sequences with tolerant separators (`315/475` matches `315 / 475` and the prefix of `315/475/2250`). Replace only the positions given and keep trailing values (4★, 7-cost extras).
  - "3-star X: 1240 → 1160" means replace only the 3rd position of that sequence.
  - Exactly one match → `applied`. `before` not found but `after` found → `already-applied` (Data Dragon or a re-baseline caught up). Zero or ambiguous matches → `manual`.
  - System lines (Collab reward odds, Double Up requirements) → `display-only`.
- `src/lib/data/patches/tft19-manual-overrides.json`: explicit `{ changeId: { path: "ability.scaling[1].values", value: "..." } }` for every `manual` change. **Goal: 0 `manual` changes left unresolved** for 19.1B + 19.1C (the test enforces this).
- **Wire it in one place.** In `set19-ground-truth.ts`, rename the big literals to `BASE_SET19_*`, then export the existing names (`SET19_CHAMPIONS`, `SET19_TRAITS`, emblems, augments, `SET19_REWORKED_ITEMS`, …) as the patched result. Do the same for `src/lib/data/catalog/tft19-pbe-11-18-*.json` consumers (`entity-resolver.ts`, `catalog/equipment.ts`, `catalog/database-reference.ts`, `builder/board-objects.ts`, `flex/catalog.ts`): load the JSON through one patched accessor. **Before writing code, list every module that holds Set 19 numeric values** (`grep -rn "TFT19_" src/lib --include=*.ts -l`, plus the reward tables and `supabase/*.sql` reference imports). Make sure each one reads patched values. Rename the `pbe-11-18` files to `tft19-base-*.json` only if the rename stays mechanical.
- Importers must need **zero** changes. Builder hover, trait sidebar breakpoints, database codex, tooltips, flex, collab, and tier-list all read the same patched exports.

---

## 4. Phase B — Official Riot (Data Dragon) assets

### 4.1 Generated map: `src/lib/data/generated/ddragon-tft19.json`
Produced by the static sync script (§6). Shape: `{ version: "16.24.1", champions: { "TFT19_Ziggs": { ddId, icon, splash, nameVi, nameEn, cost } }, traits: {...}, items: {...}, augments: {...} }`, where `icon`/`splash` are file names only.
- Pick the newest Data Dragon version whose `tft-champion.json` contains the active set (`/19/` in ids). Fall back to older versions if the newest lacks it.
- ID matching: normalize Data Dragon ids (`DA_`, `19_`/`19` affix, `_UniqueTrait`, `_Emblem`) and compare with the repo ids. Otherwise match on `en_US` name versus ground-truth `name_en`. Add an explicit alias table for leftovers (Akali TD/KDA, Seraphine Indie, Hyperpop ↔ GlitterBomb, Rock ↔ DemonVision, Beach Pop ↔ Oceansong, Classical ↔ Virtuosos, and so on). **Champion coverage must be 94/94.** Trait coverage must equal the playable trait count. Report anything unmatched.
- Data Dragon `cost` must equal ground-truth cost for every champion. If they disagree, Data Dragon wins and the test prints the diff.
- Data Dragon `vi_VN` names are the official Vietnamese names. Where they differ from ground truth, use the Data Dragon name for `name`.

### 4.2 One resolver: `src/lib/assets/official-art.ts`
```ts
officialArt(kind: 'champion'|'champion-splash'|'trait'|'item'|'augment', repoId: string): string | undefined
// → `https://ddragon.leagueoflegends.com/cdn/${version}/img/${group}/${file}`
```
Route the existing getters through it, official first and local second:
- `getSet19UnitArt()` (`src/lib/data/set19-unit-art.ts`): `icon` → Data Dragon champion icon, `background` → Data Dragon splash. Keep the local file only as a fallback.
- The trait icon resolver (`src/lib/adapters/trait-resolver.ts` and `src/components/ui/TraitIcon*`), the item resolver (`src/lib/adapters/item-resolver.ts`, `ItemIcon.tsx`, `EmblemCompositeIcon.tsx`), and the augment icon paths (`public/arguments` users).
- **Keep local** where Data Dragon has nothing: Beach Pop instruments and board objects, rewards, the Disconnected map, ability icons, and any id with no `DA_*` match. Leave a comment `// no Data Dragon asset for this` at each kept fallback.
- `next.config.*` already allows `ddragon.leagueoflegends.com`. If `<Image>` is used with fixed sizes, use 128 for icons. The splash is only 256×152; if it looks visibly blurry where backgrounds render large, report it in the handoff instead of silently keeping the third-party art.
- Every champion icon must still render its cost border (AGENTS.md §3.3).
- Do **not** delete `public/units`, `public/item`, `public/traits` or `public/arguments` in this task. List which files are now unused in the handoff so the owner can decide.

---

## 5. Phase C — Display the correct patch everywhere

- `src/lib/config/set.ts`: keep `getConfiguredPatch()` returning major.minor (the data patch). Add `getDisplayPatch(setId)`, which returns `releases.currentLabel` (e.g. `19.1C`) when its `basePatch` equals `getConfiguredPatch()`, otherwise the data patch. Also make `getConfiguredPatch` tolerate a letter suffix in `CURRENT_PATCH` (`19.1C` → `19.1`) and add test cases for that next to `scripts/test-audit-regressions.ts:451`.
- Use `getDisplayPatch` for every **label** shown to users: navbar pill (`layout.tsx`), home header "Bản …" (`page.tsx` → `CompListClient`), AI Meta header, tier list, items page, command palette, floating tools, and admin System Health. Keep `getConfiguredPatch` for every **query/filter**.
- Remove "PBE" wording where it describes live data: the sync job name, the admin panel label, comments like "Đồng bộ PBE". Keep the "PBE"/reference wording for the `19.1 PBE` reference guides, which really are pre-release.

---

## 6. Phase D — Rename the sync to "Live Static Sync" and fix the DB

- `git mv .github/workflows/sync-cdragon.yml .github/workflows/sync-live-static.yml`. Set the name to **`Live Static Sync`**. Also `git mv scripts/sync-cdragon.ts scripts/sync-live-static.ts`, and update `package.json` (`"sync:static"`) and docs references.
- In the script:
  - Remove the PBE default. Set 19+ static data comes from **Data Dragon** (names, cost, icons, augment text) + **patched ground truth** (stats, abilities, traits, items). Keep CommunityDragon only for evergreen assets that still resolve (≈403/409 current CDragon URLs in `src/` return 200). Remove the `pbe/game` → `latest/game` probing for Set 19.
  - `job_name: 'live_static_sync'`, `detected_patch: currentLabel` (e.g. `19.1C`). Add `ddragon_version`, `patch_label` and the `applied`/`manual` counts to `summary`.
  - Upsert `static_entities` with the **patched** values and **Data Dragon icon URLs**, for champions, traits, augments, and **all Set 19 items** (fix the 3-row gap: find out why items for TFT19 aren't published and publish them).
  - Regenerate `src/lib/data/generated/ddragon-tft19.json`.
  - `--dry-run` must print a per-type diff summary versus the current DB (read with the anon key) and write nothing.
- Update `SyncJobName` (`src/lib/sync/sync-status.ts`), `src/components/admin/SystemHealthPanel.tsx` (label "Đồng bộ dữ liệu tĩnh (Live)"), and `src/types/tft.ts`. Accept the old `cdragon_pbe_sync` row as a read fallback until the SQL runs.

---

## 7. SQL for the owner — `supabase/migrations/009_live_static_sync.sql`

Write it, don't run it. It must be idempotent and safe to paste into the Supabase SQL editor:
- Move the status row: `system_sync_status.job_name` is the PRIMARY KEY (see migration 005). Insert `live_static_sync` from the old row's values `ON CONFLICT DO NOTHING`, then delete `cdragon_pbe_sync`. Set `detected_patch = '19.1C'`.
- Do **not** touch `meta_comps`, `meta_tier_list` or `entity_telemetry` patch values. Data patch stays `19.1`.
- Add any other SQL your changes truly need. You probably need none, because the sync script upserts the entity rows after merge. If you think a one-off data fix is required (for example deleting stale `TFT19` rows that the new sync no longer produces), write it as a separate, commented, reviewed block that starts with a `SELECT` preview.
- Mention in the handoff that after the SQL runs, the owner triggers **Live Static Sync** once via `workflow_dispatch`.

---

## 8. Phase E — Workflow automation

`sync-live-static.yml`:
- Triggers: `schedule` (keep every 12h, plus one run at 02:00 UTC, about 09:00 VN, to catch overnight Riot updates), `workflow_dispatch`, and `push` to `main` on paths `src/lib/data/patches/**`, `src/lib/data/generated/**`, `src/lib/adapters/set19-ground-truth.ts`.
- Job 1 `detect`: run `fetch-patch-notes.ts` and the Data Dragon map generation. If files changed, open a PR `auto/patch-<label>` with `peter-evans/create-pull-request`-style logic using plain `git` + `gh pr create` (no new marketplace action unless already used), containing the diff and the `manual` list. Needs `permissions: contents: write, pull-requests: write`. Note in the handoff that the owner must enable *Settings → Actions → General → "Allow GitHub Actions to create and approve pull requests"*.
- Job 2 `sync` (on `main` only): `npm ci` → `npx tsx scripts/sync-live-static.ts` with the existing secrets. Fail if `manual > 0` changes are unresolved.
- Keep `timeout-minutes` small. The Data Dragon JSONs are well under 1 MB each.

---

## 9. Phase F — Header: "Biến động bản" with balance changes

Extend `src/components/comps/MetaChangelogStrip.tsx` (and its caller in `CompListClient.tsx`):
- The collapsed row (keep the current height) shows the release pill `19.1C`, the existing tier-shift preview chips, and a compact count such as `12 tướng · 5 tộc hệ · 2 lõi · 2 trang bị`, in buff/nerf colors.
- Expanded (it already toggles with "Thu gọn"):
  - **Release tabs**: `19.1C · 08/12`, `19.1B · 02/12`, `19.1 · 01/12`. The current release is selected by default.
  - The existing **"Thay đổi hạng đội hình"** block stays, only for the current release.
  - **"Thay đổi cân bằng"** table, grouped in this order: Tộc hệ → Tướng (sub-grouped 1–5+ vàng, from `unitCost`) → Lõi nâng cấp → Trang bị → Hệ thống. Each row shows the entity icon (official art, champion with cost border), the Vietnamese name, the stat label (VI), `trước → sau` in `tabular-nums`, and a buff/nerf/adjust marker (colored chevron, no emoji). Use the existing `delta-good`/`delta-bad` tokens. Wrap entity names in the existing `EntityTrigger` so hover shows the **patched** tooltip.
  - Each group is collapsible. A footer line reads "Nguồn: Riot Games — Ghi chú bản cập nhật" and links `sourceUrl`, followed by "+N sửa lỗi".
- The strip must render when there are balance changes even if `shifts` is empty (today it returns `null`).
- Server-load the releases JSON in `page.tsx` and pass only the needed slice to the client.
- Match the dense telemetry look: rows ≤ 32px, `rounded-md`, `border-white/[0.08]`, no gradients. Check at 1440px and 390px widths with no overflow.

---

## 10. Tests (add `scripts/test-live-patch-sync.ts` to `npm test`)

Use a saved HTML fixture of the 19.1 article (`scripts/fixtures/tft-patch-19-1.html`; fetch it once and commit it) so tests run offline. Assert:
1. Releases parse to `["19.1","19.1B","19.1C"]` with dates `2026-12-01`, `2026-12-02`, `2026-12-08`; Dec 7 is folded into 19.1B; `currentLabel === "19.1C"`.
2. Both line formats parse. Examples: `Illaoi / Base Fame Per Cast / 2 → 3` (nested), `Seraphine / 3-star Ability Damage / 1240 AP → 1160 AP` (flat), and `Collab: Reward value lowered…` as a `system` row.
3. Patched values (from the exports importers use):
   - Seraphine ability damage `550/825/1160` (B)
   - Ahri Foxfire `27/40` (B)
   - Sona total mana `240` (B)
   - Yone: B `Primary Target Damage 185/280 → 200/300` **and** C `Final Strike Damage 200/300 → 235/350`. Chained changes must apply in order.
   - Illaoi Fame per cast `3`, needed `175` (C)
   - Kai'Sa `35/53/85` (C)
   - Vayne damage reduction `40%` (C)
   - Lee Sin HP `1300` and base damage `200/320` (C)
   - Aphelios mana `50/180` (C)
   - Smeech AoE `225/350` (C)
   - Illbeats decibels `10/16/18` (C)
   - Pentakill AD/AP `15/35/40%` (C)
   - K/DA 3★ mana reduction `8%` (C)
   - Prodigy Emblem `15` mana per 1% HP (C)
   - The Collector gold chance `25%` (C)
   - Lifeguard on Duty `9%` (C)
4. Idempotence: applying twice equals applying once. A base that already contains `after` yields `already-applied`.
5. Zero `manual` changes without an override. Zero unmapped entity names.
6. Data Dragon map: 94/94 champions, all playable traits, every Set 19 emblem, Bard's horn; costs agree; all URLs are built for the same `version`. One live HEAD check behind `--online` only, sampling 10 URLs; it stays out of the default `npm test`.
7. `getDisplayPatch` returns `19.1C`; `getConfiguredPatch('TFT19','19.1C') === '19.1'`.
8. Existing suites still pass, especially `test-trait-calc`, `test-builder-board-objects`, `test-equipment-sync`, `test-database-reference`, `test-flex-traits`. If one fails only because it hard-codes an old (pre-B) number, update the expected value **and** say so in the handoff. Never delete or skip a test.

---

## 11. Manual verification checklist (run `npm run dev`)

- Navbar pill and home header read **19.1C**. GitHub Actions shows **Live Static Sync**.
- Header strip: collapsed preview shows counts; expanded shows release tabs and grouped balance table; hover on Illaoi shows Fame `3`.
- `/builder`: place Seraphine → hover shows `1160` at 3★. Add 3 Pentakill → trait sidebar shows `15/35/40%`. Add Illbeats → decibels `10/16/18`.
- `/database` (champions, traits, items, augments tabs), `/units/[slug]`, `/items`, `/tier-list`, `/flex-toc-he`, `/collab`, AI Meta tab: same numbers and Data Dragon icons everywhere. Champion icons still have cost borders.
- Network tab: champion/trait/item/augment icons load from `ddragon.leagueoflegends.com`. Only the documented exceptions load from `/units`, `/item`, `/traits`, `/arguments`, `/emblem`, `/rewards`, `/builder`.
- `npx tsx scripts/sync-live-static.ts --dry-run` prints the diff, writes nothing, and reports `patch_label=19.1C`.

---

## 12. Handoff (final message + docs)

Update `docs/TASKS.md` and `docs/PROGRESS.md` as AGENTS.md requires. Then reply with:
1. Files changed/added/renamed, grouped by phase.
2. Test output (`npm run typecheck`, `npm test`) pasted verbatim.
3. The full contents of `supabase/migrations/009_live_static_sync.sql`.
4. The list of `manual` overrides you wrote, with a one-line justification each.
5. Assets still served locally, and why. Local files now unused.
6. Anything you could not verify, any test expectation you changed, and anything that needs the owner (GitHub setting, Vercel env, the one-time `workflow_dispatch`).
7. Confirmation that nothing was committed, pushed, or written to production Supabase.
