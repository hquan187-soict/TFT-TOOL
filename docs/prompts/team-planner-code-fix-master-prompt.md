# Master Prompt — Fix in-game Team Planner codes for Set 19

You are working in the TFT Tool repo (Next.js 15, React 19, TypeScript strict, no `any`). Read `AGENTS.md`, `docs/PROGRESS.md`, `docs/TASKS.md` first and follow the session rules there (incremental, `npm run typecheck` + `npm test` before you finish, update PROGRESS/TASKS at the end). Work on a branch `fix/team-planner-set19`. Do not commit; the owner reviews.

## Problem (already diagnosed — do not re-investigate)

The "Copy team code" button produces codes like `024eb50e4db4fb4e64d950d50c4e2000TFTSet19`. The TFT client rejects them ("Mã Không Hợp Lệ").

Root cause: `src/lib/adapters/team-planner-code.ts` builds Set 19 champion IDs as `1201 + index` in `SET19_CHAMPIONS` order (`SET19_TEAM_PLANNER_CHAMPIONS`). Those numbers are invented; the file says so itself ("Deterministic internal 12-bit Team Planner codes … until official Riot Set 19 Team Planner IDs ship"). The game does not know them, so it rejects the whole code. The `02` prefix, 3-hex slots and `TFTSet19` suffix are fine; only the numbers are wrong.

There is no public source for the real numbers:
- CommunityDragon `tftchampions-teamplanner.json` (latest and pbe) has only `TFTSet17` and `TFTSet18`; TFT moved to the Unreal client and CDragon has no Set 19.
- Data Dragon `16.24.1` `tft-champion.json` has the 94 Set 19 units (`DA_19_Ahri`, `DA_AkaliKDA19`, `DA_Akali_TrueDamage19`, …) but no `team_planner_code`.
- Riot IDs are not stable across sets (Set 17: 0–104, Set 18: 1001–1085 in alphabetical order with gaps), so they cannot be guessed.

Ground truth must therefore come from codes the real game (or a site whose codes the game accepts, e.g. tactics.tools / MetaTFT) produced. The owner supplies them in Step 1.

Bonus bug: pinned comps store `team_planner_code` in localStorage, and `PinnedCompsWidget` copies the stored (bad) code instead of re-encoding.

## Step 1 — Calibration fixtures (owner input, blocking)

Create `src/lib/data/catalog/tft19-team-planner-calibration.json`:

```json
[
  { "code": "<code copied from the game>", "units": ["TFT19_Ahri", "TFT19_AkaliKDA", "..."] }
]
```

`units` are the repo's champion ids (keys of `src/lib/data/generated/ddragon-tft19.json`, which also maps each to its Data Dragon `ddId`), in the slot order the game shows. If the file has no real entries yet, stop after Step 1, leave the file as `[]` with a short note in `docs/PROGRESS.md` → `## Blockers`, and tell the owner what to provide: about 10 codes from the in-game Team Planner (10 champions each, covering all 94 units), or codes copied from tactics.tools/MetaTFT with their unit lists. Never invent numbers.

## Step 2 — Real ID table

1. Write a small script `scripts/build-team-planner-ids.ts` that reads the calibration file, decodes each code (reuse `decodeTeamPlannerCode`), pairs slot numbers with `units` in order, and writes `src/lib/data/catalog/tft19-team-planner.json`: `{ "suffix": "TFTSet19", "codes": { "TFT19_Ahri": 1234, … } }`. It must fail loudly if one champion gets two different numbers, one number maps to two champions, or the number of non-zero slots differs from `units.length`. Print which of the 94 champions in `ddragon-tft19.json` are still missing.
2. Also record the exact slot format the game uses (are empty slots padded to 10 × `000`, or does the code stop after the last unit plus one `000`? The client's own example `022e32f731e2ed2e12eb2ee2fc000TFTSet14` has 8 units + one `000` = 9 slots). The encoder must produce byte-for-byte what the game produces.

## Step 3 — Encoder / decoder (`src/lib/adapters/team-planner-code.ts`)

- Delete `SET19_TEAM_PLANNER_CHAMPIONS` (the `1201 + index` table) and build the Set 19 maps from `tft19-team-planner.json`. Keep the existing name/alias lookup (`TFT19_` ids, `DA_19_` ids via `ddragon-tft19.json`, folded VI/EN names, Akali K/DA vs True Damage) but point it at real numbers. Leave the Set 18 table as is.
- Delete the fallback that inserts `1201`/`1023` when nothing resolves.
- Strict rule: if any unit in the comp does not resolve to a real ID, `encodeTeamPlannerCode` returns `''`. No partial codes, no invented numbers.
- `isOfficialSetTeamPlannerSupported(setId)`: true when a real table exists for that set (Set 18, and Set 19 once the table covers all 94 units).
- Match the slot format found in Step 2.

## Step 4 — Callers

Grep every caller of `encodeTeamPlannerCode` / `isOfficialSetTeamPlannerSupported` and handle `''`:
- `src/components/comps/CompCard.tsx` (copy button + toast), `src/components/items/CompMatcher.tsx`, `src/components/builder/BuilderClient.tsx` (export + toast branch), `src/lib/tier-list/tier-data.ts` → `src/components/tier-list/TierTelemetryTable.tsx` (already disables on empty), `src/contexts/PinnedCompsContext.tsx`, `src/components/wings/PinnedCompsWidget.tsx`.
- Empty code → copy button disabled with tooltip `"Chưa có mã đội cho bản này"` / `"No team code for this patch yet"` (add to `src/lib/i18n.ts`). No success toast with an empty code.
- `PinnedCompsWidget`: always re-encode from `comp.core_units`; ignore the stored `team_planner_code` (old pins hold bad codes).
- UI rules from `DESIGN.md`: no emoji, no new colors, text ≥ 11 px.

## Step 5 — Tests

Extend `scripts/verify-task10.ts` (already in `npm test`):
- Golden test: for every calibration entry, `encodeTeamPlannerCode(units, 'TFT19') === code` exactly, and `decodeTeamPlannerCode(code)` returns the same champions.
- Every one of the 94 champions in `ddragon-tft19.json` has a code, and all codes are unique.
- A comp with one unknown unit returns `''`.
- No number in the Set 19 table equals `1201 + index` by construction (guard against the old table coming back): assert the old `SET19_TEAM_PLANNER_CHAMPIONS` export no longer exists.
- Keep the existing Set 18 assertions passing.

## Done when

- `npm run typecheck` and `npm test` pass.
- The Sona & Rakan comp on the homepage copies a code that the owner pastes into the game Team Planner and gets the right 9 champions (owner verifies; list this as the acceptance step in PROGRESS).
- `docs/TASKS.md` and `docs/PROGRESS.md` updated (what changed, which champions were calibrated, next step).
- Report: files changed, the slot format you found, any champion still unmapped.
