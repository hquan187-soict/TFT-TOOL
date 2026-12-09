# Prompt — Team Planner Set 19, step 2 (unblocked)

Continue on branch `fix/team-planner-set19`. The spec is `docs/prompts/team-planner-code-fix-master-prompt.md`; this prompt replaces its Steps 1–2. Follow AGENTS.md session rules. Do not commit.

## The calibration blocker is resolved — data is already in the repo

- `src/lib/data/catalog/tft19-team-planner.json` — real Riot Team Planner IDs for all 94 Set 19 units, keyed by repo champion id (`TFT19_Ahri: 1001`, … `TFT19_LeeSin: 1103`). Source: the unit table tactics.tools ships (its `code` field per `DA_*` unit), mapped to repo ids via `ddId` in `src/lib/data/generated/ddragon-tft19.json` (case-insensitive: tactics.tools spells `DA_KaiSa19`, Data Dragon `DA_Kaisa19`). Same numbering style as Set 18 (alphabetical from 1001 with gaps). Do not edit the numbers.
- `src/lib/data/catalog/tft19-team-planner-calibration.json` — 6 real Set 19 codes from tactics.tools comp pages with the units they decode to. Use them as decode fixtures.
- Skip `scripts/build-team-planner-ids.ts`; it is no longer needed.

## Slot format (use exactly this)

`"02"` + one 3-hex lowercase ID per unit + `"000"` repeated `max(0, 9 - unitCount)` times + `"TFTSet19"`.

This is the tactics.tools encoder and matches Riot's own example in the paste dialog (`022e32f731e2ed2e12eb2ee2fc000TFTSet14`: 8 units + one `000`). Our current encoder pads to 10 slots, which is wrong for < 9 units. Apply the same rule to Set 18. Max 10 units; keep comp order.

The decoder must accept any length: read 3-hex chunks between `02` and the `TFTSet\d+` suffix and ignore `000`.

## Do (Steps 3–5 of the master prompt, unchanged)

1. `team-planner-code.ts`: delete `SET19_TEAM_PLANNER_CHAMPIONS` (`1201 + index`) and the `1201`/`1023` fallback. Build the Set 19 maps from `tft19-team-planner.json`; keep the existing alias lookup (TFT19 ids, DA ids via `ddragon-tft19.json`, folded VI/EN names, Akali K/DA vs True Damage). Any unresolved unit → return `''`. `isOfficialSetTeamPlannerSupported` → true for Set 18 and Set 19.
2. Callers handle `''` (disabled button + tooltip `"Chưa có mã đội cho bản này"` / `"No team code for this patch yet"` in `src/lib/i18n.ts`): `CompCard`, `CompMatcher`, `BuilderClient` (the "web sharing code" toast branch becomes dead for Set 19), `tier-data.ts` / `TierTelemetryTable`, `PinnedCompsContext`. `PinnedCompsWidget` always re-encodes from `comp.core_units` and ignores the stored `team_planner_code`.
3. Tests in `scripts/verify-task10.ts`:
   - Each calibration code decodes to exactly its `units`.
   - Encoding each calibration entry's `units` gives the code with the padding rule above. The 10-unit entries must match byte for byte. The 8-unit entries on tactics.tools comp pages have no padding, so compare those after stripping trailing `000`.
   - All 94 ids in `ddragon-tft19.json` have a code, and all codes are unique.
   - 8 units → exactly one `000`; 10 units → none; unknown unit → `''`.
   - `SET19_TEAM_PLANNER_CHAMPIONS` is no longer exported.
   - Existing Set 18 assertions still pass; update any that assumed 10-slot padding.
4. Docs: remove the calibration blocker from `docs/PROGRESS.md` and record the data source. Tick the items in `docs/TASKS.md`. The remaining owner step is: paste a homepage comp code (for example Sona & Rakan) into the in-game Team Planner and confirm the champions.

## Done when

`npm run typecheck` and `npm test` pass. Report the files changed and the code the homepage now copies for the first 3 comps, with their unit lists, so the owner can paste them into the game.
