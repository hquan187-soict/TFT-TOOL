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
> DO NOT read other `docs/` files upfront. Only open `docs/ARCHITECTURE.md`, `docs/DESIGN.md`, `docs/PRD.md`, or `docs/RULES.md` when directly relevant to your active task.

### Phase 2: Tool & Skill Routing
- **Codebase Exploration & Navigation:** Use `code-review-graph` or `serena-http` for surgical symbol inspection; avoid dumping full files into context.
- **UI & Frontend Design Standards:** Always enforce `design-taste-frontend`, `impeccable`, and `frontend-design` guidelines:
  - **Ban "AI Slop":** NO generic glowing gradient app icons, NO emoji clutter in headers/buttons/stats (`🔥`, `💡`, `🏆`, `📈`), NO bloated `rounded-2xl` cards with wasted empty space, NO clipped top headers.
  - **Aesthetic:** Pro Esports Telemetry (Tactics.tools / TFT Academy style) — Deep obsidian canvas (`#090B10`), elevated row surface (`#11141D`), hover surface (`#161B26`), razor-thin 1px borders (`border-white/[0.08]`), compact corners (`rounded-md` / `rounded-lg`).
  - **Information Density:** High density (`tabular-nums` monospace numbers, compact collapsed rows `~72px–84px`, 5–6 meta comps scannable above the fold).
- **External Frameworks & SDKs:** Before writing/fixing code with `@supabase/supabase-js`, Next.js 15+, or Riot API, ALWAYS query `context7` MCP (`resolve-library-id` -> `query-docs`).
- **Bug Fixing & Diagnostics:** Activate the `debugging-and-error-recovery` skill. Formulate hypotheses, run targeted probes, and verify fixes.
- **Feature Development:**
  1. Read `src/types/tft.ts` (Single Source of Truth).
  2. Inspect relevant specification in `docs/ARCHITECTURE.md` or `docs/DESIGN.md`.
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
4. **No Broken Assets or Outdated Set Mock Data:** Never ship hardcoded dummy URLs (`assets/items/tft/` which 404) or outdated set mock data (Set 13 `Corki`, `Rumble`, `Tái Chế`). All fallbacks must strictly mirror live active set data (`TFT18`).
