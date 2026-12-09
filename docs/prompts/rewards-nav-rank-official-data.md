# Implementation plan: official reward data, Rewards/Collab in the navbar, official rank emblems

Owner: TFT Tool. Implementer: Codex. Reviewer: Claude (acceptance before commit).
Branch: `feat/rewards-official-data` from `main`. Do not commit; the owner commits after review.

Read first: `AGENTS.md`, `DESIGN.md`, `src/types/tft.ts`, `src/lib/assets/official-art.ts`,
`src/lib/data/generated/ddragon-generator.ts`, `src/components/database/Set19RewardsTab.tsx`,
`src/lib/data/set19-reward-tables.ts`, `src/lib/data/set19-augment-rewards.ts`,
`src/lib/data/patches/apply-patch-changes.ts`, `src/components/layout/Navbar.tsx`, `src/components/ui/RankCrest.tsx`.

## 0. Findings (verified 9 Dec 2026 against Data Dragon 16.24.1)

Sources checked: the Riot developer API (match-v5, league-v1), Data Dragon (`ddragon.leagueoflegends.com`, Riot's official static CDN),
and CommunityDragon (no Set 19 since the Unreal client move; see PROGRESS "Live Patch Sync Audit").

| Data | Official source? | Notes |
|---|---|---|
| Drop tables (Hyperpop Hype thresholds, True Damage / Ionic Spark / Seraphine / Miss Fortune / Twisted Fate loot, augment loot odds) | **No** | Not in any Riot API or Data Dragon file. `tft-trait.json` only has `id`, `name`, `image`. Only source of changes: patch notes (already parsed into `tft19-releases.json`). |
| Augment headline text and numbers (Booster Pack 12/18/26 gold, Stats On Stats 2/3, Bundle o' Shrooms 11, Reunion Show 10/16, ...) | **Yes** | `tft-augments.json` `description`, in en_US and vi_VN. Already stored as `descEn` / `descVi` in `ddragon-tft19.json`. |
| Reward item icons and names (duplicators, item removers, Reforger, Masterwork Upgrade, Lucky chests, Ionic Spark charms, Thief's Gloves, Tactician items, Salvager) | **Yes** | `tft-item.json`. Already in `ddragon-tft19.json` `items` with official `nameVi`/`nameEn` (e.g. `DA_Consumable_ItemRemover` = "Nam Châm Ma Thuật" / "Item Remover"). |
| Trait emblems | **Yes, 21 of 22** | `DA_*19_Emblem` (renamed ids: Rock = `DA_DemonVision19_Emblem`, Slayer = `DA_Mosher19_Emblem`, Beach Pop = `DA_Oceansong19_Emblem`, Classical = `DA_Virtuosos19_Emblem`, Prodigy = `TFT_Emblem_CHANGEME`). No Hyperpop emblem in Data Dragon. |
| Gold, XP, shop reroll, Health, Golden Egg, 1–5-cost champion orbs, random component/emblem/Radiant/Tactician item, component/completed/artifact anvils | **No** | Keep local `/public/rewards/*.png`. |
| Ranked emblems Iron → Challenger | **Yes** | `tft-regalia.json` → `https://ddragon.leagueoflegends.com/cdn/<ver>/img/tft-regalia/<Tier>.png` (Iron, Bronze, Silver, Gold, Platinum, Emerald, Diamond, Master, Grandmaster, Challenger, Provisional). 512×512 PNG, about 190 KB each. Today `RankCrest` draws hand-made SVGs. |

Concrete drift found in the current snapshot:

1. **Twisted Fate 4-of-a-kind (19.1C) is not applied to the rewards tab.** It still shows "2 Tướng 4 vàng" and "8 vàng". Patch: 2× 4-cost → 1× 4-cost + 1× 3-cost, 8 → 6 gold. The manual override only targets the champion tooltip.
2. **Stats On Stats**: local says 3 (Silver) / 4 (Gold); Data Dragon says 2 (`DA_StatsOnStats`) / 3 (`DA_StatsOnStatsII`).
3. **Bundle o' Shrooms**: local has Silver 6 + Gold 11; Data Dragon only has the 11-mushroom version (`DA_BundleOShrooms`, "Bó Nấm II").
4. **Hard Commit is not in live Data Dragon.** Its local VI title "Chỉ Một Con Đường" is the official name of a different augment (Verticality, `DA_VerticalityI`).
5. Official VI names differ: Slightly Magic Roll = "Quay Trúng Thưởng" (local "Lăn Xúc Xắc"), Stats On Stats = "Bội Thu Chỉ Số", Magic Roll = "Xúc Xắc Ma Pháp", Backline Blueprint = "Sơ Đồ Tuyến Sau".
6. Missing headline clauses: Expedition "Gain a 3-cost champion now", High Rolling "Gain a Qiyana", Unearthed Treasure "Gain a Taric, a Zoe, and a Renekton".
7. English labels are invented: "Magnetic Remover" (official "Item Remover"), "Golden Remover" (official "Golden Item Remover").

Principle: **anything Data Dragon has comes from Data Dragon** (and refreshes through the existing `Live Static Sync` workflow).
Hand-collected drop tables stay, but a test must fail when a patch touches them and nobody updated the table.

---

## Phase 1: Reward item and emblem art from Data Dragon

1. In `src/lib/assets/official-art.ts` add `officialItemByName(name: string)`: a folded-name index over `ddMap.items`
   (`nameVi` and `nameEn`, fold accents/case/punctuation like `foldKey` in the generator) returning `{ ddId, nameVi, nameEn, url }`.
   Add a few aliases for local vocabulary that differs from the official name, e.g.
   "rương trang bị may mắn ánh sáng" → `DA_RadiantLuckyItemChest`.
2. `Set19RewardsTab.rewardIcon` lookup order: official item by name → champion → official emblem → local `REWARD_ASSETS`.
3. Shrink `REWARD_ASSETS` to the local-only tokens in the table above. Remove the entries Data Dragon covers
   (tiny/lesser/champion duplicator, magnetic-remover, golden-magnet, reforger, upgrade-radiant-item, lucky-item-chest,
   lucky-radiant-chest, the four charms). Then delete those PNGs from `public/rewards/` after `grep` shows no other user.
   Add the comment `// Local art only: Data Dragon has no icon for these reward tokens.`
4. Emblems: `PoolReward` (`/emblem/${name}.png`) and the augment "champion · trait" pair must use the official emblem
   (`officialArt('item', emblemId)` or the name index with `"<Trait> Emblem"`). Keep the local file only for Hyperpop.
   Delete the 21 `public/emblem/*.png` files that become unused (grep first).
5. Header icons for `hyperpop` / `true-damage` / `ionic-spark`: use `officialArt('trait', <TFT19 trait id>)`; keep the local file as fallback only if the
   official glyph is unreadable at 22 px (check visually).
6. English mode: for an official item, show its Data Dragon `nameEn` (fixes "Magnetic Remover"/"Golden Remover"). Vietnamese mode: show its `nameVi`.
7. Keep the cost border mandate on champion icons. Item icons keep the neutral border.

## Phase 2: Augment headline text from Data Dragon

1. Add `ddIds: string[]` to `Set19AugmentReward` (one id per tier, in tier order):
   slightly-magic-roll `DA_SlightlyMagicRoll`; cheat-code `DA_CheatCode, DA_CheatCodeGold, DA_CheatCodePrismatic`;
   stats-on-stats `DA_StatsOnStats, DA_StatsOnStatsII`; bundle-o-shrooms `DA_BundleOShrooms`; reunion-show `DA_ReunionShowI, DA_ReunionShowII`;
   expedition `DA_Expedition`; warpath `DA_Warpath`; magic-roll `DA_MagicRoll`; frontline-foundation `DA_FrontlineFoundation`;
   backline-blueprint `DA_BacklineBlueprint`; booster-pack `DA_BoosterPack, DA_BoosterPackPlus, DA_BoosterPackPlusPlus`;
   high-rolling `DA_Renegade19_HighRolling`; star-power `DA_KDA19_StarPower`; the-golden-egg `DA_GoldenEgg`;
   expected-unexpectedness `DA_ExpectedUnexpectedness`; call-to-chaos `DA_CallToChaos`; trait-ladder `DA_TraitLadder`;
   booster-box `DA_BoosterBox`; unearthed-treasure `DA_Oceansong19_EconAugment`; hard-commit `[]`.
2. In the augment panel, render per tier: official icon (`officialArt('augment', id)`), official name, and official description
   (`descVi` / `descEn` from `getOfficialArtMeta('augment', id)`). Local `titleVi` / `descriptionVi` / `descriptionEn` become fallbacks only.
   The selector chips use the official name of the first tier.
3. Label the hand-collected loot groups below it as a reference table: VI "Bảng tỉ lệ tham khảo (tổng hợp thủ công)",
   EN "Reference odds (hand-collected)". No emoji; follow `DESIGN.md`.
4. Fix the snapshot where Data Dragon contradicts it: Stats On Stats counts (2/3), Bundle o' Shrooms (drop the Silver/6 variant and the
   Silver-only guarantee note), and the missing clauses in finding 6 (they now come from Data Dragon automatically).
5. Hard Commit: add `live: false` and hide entries with `live === false` from the selector (keep the data so it can return).
   Remove the wrong VI title "Chỉ Một Con Đường".

## Phase 3: Patch coverage for hand-collected reward tables

1. `ManualOverridesMap` becomes `Record<string, ManualOverrideOp | ManualOverrideOp[]>`. Normalize to an array at both read sites
   (`apply-patch-changes.ts` around lines 653 and 803). Existing JSON stays valid.
2. Add to `rewardTable` ops: `rewardReplacements?: Array<{ group: string; find: string; replace: string[] }>`. It replaces one exact
   reward entry (whole string, not substring) inside the group whose `titleVi` equals `group`, splicing `replace` in.
3. Add a `rewardTable` op (entityId `twisted-fate`) to both TF 19.1C change ids in `tft19-manual-overrides.json`:
   group "4 lá cùng giá": `"2 Tướng 4 vàng"` → `["Tướng 4 vàng", "Tướng 3 vàng"]`; `"8 vàng"` → `["6 vàng"]`.
   Keep the existing champion op for each id.
4. Guard (in `scripts/test-set19-reward-tables.ts`): define `REWARD_SOURCE_IDS` = the entity ids that own a reward table
   (Twisted Fate, Seraphine, Miss Fortune champions; Hyperpop, True Damage, Ionic Spark traits; use the real ids from
   `set19-ground-truth.ts`) plus every `ddIds` id from Phase 2. For every release change whose `entityId` is in that set and whose
   `statLabelEn` mentions reward/loot/cashout/Hype/drop/orb/chest (case-insensitive), the test fails unless the override for that change
   includes a `rewardTable` op, or the override has `"rewardReviewed": "<one line why the table is unaffected>"`.
   Add `rewardReviewed` to `ManualOverrideOp`. This makes the Live Static Sync PR fail CI until a human updates the table.
5. Optional, only if under 15 lines: move the Ionic Spark 22% → 25% special case in `buildPatchedRewardTables` into a normal override op.

## Phase 4: `/rewards` route and navbar

1. New `src/app/rewards/page.tsx` (+ `loading.tsx` copied from `/collab`): `notFound()` when `!IS_SET_19`; metadata title
   "Phần thưởng Mùa 19 | TFT Tool"; `revalidate = 3600`; load `getDatabaseReferencePayload()` and pass to `Set19RewardsTab`
   only the fields it reads (`id, name, name_en, icon_url, set_id, cost`), not the full 1.2 MB payload. H1 "Phần thưởng" / "Rewards".
2. Remove the `rewards` tab from `DatabaseHubClient` (type, normalizer, tab list, render, `db_source_rewards` usage if orphaned).
   Add a redirect in `next.config.ts`: `/database` with `has: [{ type: 'query', key: 'tab', value: 'rewards' }]` → `/rewards`, `permanent: false`.
   The tools dock entry `rewards` (`FloatingTools`) stays as it is.
3. Navbar (`NAV_GROUPS`), desktop order:
   `Đội hình · Tier list · Phần thưởng · Xoay bài Collab · Công cụ ▾ · Dữ liệu · Người chơi`.
   New i18n key `nav_rewards`: "Phần thưởng" / "Rewards". Icons `Gift` and `Shuffle` (already used by the dock).
   Remove `/collab` from the Công cụ dropdown on desktop so no route is listed twice.
4. Mobile (decision D1, default below; the owner may change it before handing this to Codex):
   the bottom bar keeps its 5 tabs (7 tabs at 390 px would truncate labels at the 11 px floor). Mark the two new groups
   `desktopOnly: true`; the bottom bar and `SectionNav` group lookup skip `desktopOnly` groups. Add `/collab` and `/rewards` to the
   Công cụ links with `mobileOnly: true` (filtered out of the desktop dropdown and out of desktop active-state checks), so on mobile they
   appear in the Công cụ section bar and the Công cụ tab is active on those routes.
5. Command palette: add a `/rewards` entry next to the existing `/collab` entry (`CommandPalette.tsx` ~line 353).
6. Layout check: no header overflow at 1024, 1280, 1440 px. If 1024 px overflows, use the label "Collab" for the desktop link only.

## Phase 5: Official rank emblems

1. Generator (`ddragon-generator.ts`): also fetch `${base}/en_US/tft-regalia.json` and store
   `regalia: Record<string, string>` from `data.RANKED_TFT` (tier name → `image.full`) in `DDragonSet19Map`.
   Regenerate `ddragon-tft19.json` with the existing generate-only path (`npm run sync:static -- --generate-only`); the diff should only add `regalia`.
2. `official-art.ts`: `officialRankArt(tier: RankTier): string | undefined` → `${DDRAGON_IMG_BASE}/tft-regalia/${file}`.
   `UNRANKED` uses `Provisional`.
3. `RankCrest.tsx`: replace the inline SVG artwork with `next/image` (no `unoptimized`, so Vercel serves a resized WebP instead of
   the 190 KB PNG; `ddragon.leagueoflegends.com` is already in `remotePatterns` and CSP `img-src`). Keep the props, sizes, `role="img"`,
   `aria-label`, `title`, and `data-rank-crest`. On load error, show a neutral circle with the tier initial. Delete the SVG artwork.
   The 5 call sites (`PlayerHeaderCard`, `ChallengerLeaderboard` ×2, `RankCutoffsCard` ×2) must not change.
4. The emblems have transparent padding; check they read at 18/24/32/44 px in dark and light themes. Scale inside the box if needed.

## Tests and verification (all must pass before handing back)

- `scripts/test-set19-reward-tables.ts`: TF 4-of-a-kind group equals `["Tướng 4 vàng","Tướng 3 vàng"]`, `["6 vàng"]`, and the third option;
  no other TF row changed; every `ddIds` id resolves in `ddragon-tft19.json` (except `live: false` entries); every reward label naming an
  official item resolves to a Data Dragon URL; no `REWARD_ASSETS` entry duplicates a Data Dragon item; the Phase 3 guard.
- `scripts/test-live-patch-sync.ts` (or a new suite added to `npm test`): `officialRankArt` returns Data Dragon URLs for all 10 tiers and Provisional.
- `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.
- Browser (Playwright or manual), 1440×800, 1024×768, 390×844, dark and light:
  `/rewards` (all categories, VI and EN), `/database?tab=rewards` redirects to `/rewards`, `/collab`, `/player` with the leaderboard open and one
  profile. Zero 404 image requests; no request to a deleted `/rewards/*.png` or `/emblem/*.png`; no horizontal overflow; no text under 11 px.
- Update `docs/TASKS.md` and `docs/PROGRESS.md` (what changed, what still needs a human: drop tables after each patch).

## Out of scope

- Drop-table probabilities: no official source exists. They stay hand-collected, guarded by Phase 3.
- Collab 19.1B "reward value lowered on Stage 3/4/5" and "lower 3-cost chance": the patch notes give no numbers. Leave display-only.
- Supabase schema, workflows (the existing `Live Static Sync` already refreshes `ddragon-tft19.json`), Python pipeline, npm dependencies.
