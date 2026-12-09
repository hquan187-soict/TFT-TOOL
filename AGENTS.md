# AGENTS.md — Master Orchestrator & AI Operational Guide

## 1. Project Overview & Constraints
"TFT Tool" is a zero-cost ($0/month), cloud-native Teamfight Tactics meta analytics & utility web app for a community of ~20 Vietnamese players, pulling high-tier data from 4 regions (`vn2`, `kr`, `na1`, `euw1`).
- **Stack:** Next.js 15+ (App Router), React 19, TypeScript (Strict Mode, `no any`), Tailwind CSS, Supabase (PostgreSQL + RLS), GitHub Actions.
- **Constraints:** $0 infrastructure budget (Vercel + Supabase + GitHub Actions Free), zero desktop `.exe` / zero Vanguard risk, UI in Vietnamese, code/docs in English.

## 2. Standard Session Execution Loop (MANDATORY)

### Phase 1: Session Start (Context-Efficient)
At the start of EVERY session, read **ONLY** these files:
1. `AGENTS.md` (this file)
2. `docs/PROGRESS.md` (current status & blockers)
3. `docs/TASKS.md` (active checklist)
> [!IMPORTANT]
> DO NOT read other `docs/` files upfront. Only open `docs/ARCHITECTURE.md`, `docs/UI-REDESIGN-PLAN.md`, `docs/PRD.md`, or `docs/RULES.md` when directly relevant to your active task.

### Phase 2: Tool & Skill Routing
- **Codebase Exploration & Navigation:** Use `code-review-graph` or `serena-http` for surgical symbol inspection; avoid dumping full files into context.
- **UI & Frontend Design Standards:** Always enforce `design-taste-frontend`, `impeccable`, and `frontend-design` guidelines:
  - **Ban "AI Slop":** NO generic glowing gradient app icons, NO emoji clutter in headers/buttons/stats (`🔥`, `💡`, `🏆`, `📈`), NO bloated `rounded-2xl` cards with wasted empty space, NO clipped top headers.
  - **Aesthetic (UI redesign complete, owner-approved 3 Dec 2026):** Industry-standard "match scoreboard" at MetaTFT / TFT Academy / tactics.tools quality. The single source is the root `DESIGN.md` (tokens, rules, components) with its sidecar `.impeccable/design.json`; background and decisions are in `docs/UI-REDESIGN-PLAN.md` §10 and the direction contract in `.impeccable/surfaces/src-components-layout-appshell-tsx.md`. Use Google Sans Flex only, with `tabular-nums` for numbers and no monospace in the UI. Do not use text below 11 px. Red is not a brand accent; color is only for cost, tier, and stat quality. Archived specs (`docs/archive/`, local `_stitch_templates/`) are obsolete.
  - **Information Density:** Comp rows are about 84 px and show the full 8–10 units. The homepage shows at least 5 comps above the fold at 1440×800. Never render placeholder stats; show "—" when real telemetry is absent.
- **External Frameworks & SDKs:** Before writing/fixing code with `@supabase/supabase-js`, Next.js 15+, or Riot API, ALWAYS query `context7` MCP (`resolve-library-id` -> `query-docs`).
- **Bug Fixing & Diagnostics:** Activate the `debugging-and-error-recovery` skill. Formulate hypotheses, run targeted probes, and verify fixes.
- **Feature Development:**
  1. Read `src/types/tft.ts` (Single Source of Truth).
  2. Inspect relevant specification in `docs/ARCHITECTURE.md` or `docs/UI-REDESIGN-PLAN.md`.
  3. Activate `incremental-implementation` skill: build and verify ONE small step at a time.
  4. Always verify with `npm run typecheck` (`tsc --noEmit`) before ending turns.

### Phase 3: Session End (State Synchronization)
Before finishing, you MUST:
1. Update `docs/TASKS.md` to check off completed items.
2. Update `docs/PROGRESS.md` with accomplishments, discovered blockers, and the exact next step.

### Stuck-Task Escalation Rule (MANDATORY)
If any sub-task, subagent, or external call shows **no meaningful progress for ~2–3 minutes**:
1. **Stop immediately** — do NOT retry in a loop or wait indefinitely.
2. **Note the blocker** in `docs/PROGRESS.md` under a `## Blockers` section (task name, what was attempted, why it's stuck).
3. **Report to the user** with a concise summary of the blocker.
4. **Move on** to the next item in `docs/TASKS.md` backlog without waiting for user approval to skip.

## 3. Strict Architectural Guardrails
1. **Never Expose Secrets:** `RIOT_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `ADMIN_SECRET_KEY` belong strictly in server/script environments.
2. **Set-Agnostic Engine:** Never hardcode set numbers or champion names in UI. Filter by `NEXT_PUBLIC_ACTIVE_SET_ID` and parse dynamic mechanics via `src/lib/adapters/set-mechanic.ts`.
3. **Cost Border Mandate:** Every champion icon MUST render its cost border (`1g=#64748b`, `2g=#22c55e`, `3g=#3b82f6`, `4g=#a855f7`, `5g=#eab308`).
4. **No Broken Assets or Outdated Set Mock Data:** Never ship hardcoded dummy URLs (`assets/items/tft/` which 404) or outdated set mock data (Set 13 `Corki`, `Rumble`, `Tái Chế`). All fallbacks must strictly mirror live active set data (`NEXT_PUBLIC_ACTIVE_SET_ID`, currently `TFT19`).
