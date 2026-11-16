# Operational Rules & AI Engineering Guardrails

## 1. Type Safety & Code Quality (Strict Mode)
- **Zero `any` Policy:** TypeScript Strict Mode is enforced across the entire repository. Never use `any`. Use discriminated unions, generics, or `unknown` with runtime type guards.
- **Single Source of Truth:** All entity, comp, and board structures must strictly conform to interfaces in `src/types/tft.ts`. Never define ad-hoc parallel data interfaces.

## 2. Secrets & Security Isolation
- **Client Bundles:** Never expose `RIOT_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, or `ADMIN_SECRET_KEY` in files accessible by the browser (`src/app/`, `src/components/`, or client-side utilities).
- **Client Client:** Client components and public pages must strictly use `src/lib/supabase/client.ts` with `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- **Server Client:** `src/lib/supabase/admin.ts` (`SUPABASE_SERVICE_ROLE_KEY`) is strictly restricted to server actions and `scripts/*.ts`.

## 3. Set-Agnostic Design Principles
- **No Hardcoded Constants:** Never hardcode set strings (e.g. `"TFT18"`, `"TFT19"`), champion names, or specific traits into UI component markup or database queries.
- **Dynamic Resolution:** Filter by `process.env.NEXT_PUBLIC_ACTIVE_SET_ID` or database `set_id`.
- **Mechanics Abstraction:** Always access dynamic set mechanics through `src/lib/adapters/set-mechanic.ts`.

## 4. MCP & Context Optimization Rules
- **Library Documentation (`context7`):** ALWAYS consult `context7` MCP (`resolve-library-id` $\rightarrow$ `query-docs`) before writing or debugging `@supabase/supabase-js`, Next.js 15+, or Tailwind v3/v4 integrations to prevent deprecated API usage or hallucinated options.
- **Surgical Code Navigation (`code-review-graph` / `serena-http`):** Use surgical graph inspection and line-range reading tools instead of loading entire large files into the context window.
- **Context Minimization:** Keep all operational notes and summaries high-signal, structured, and token-efficient.

## 5. Execution Workflow Guardrail (`incremental-implementation`)
- Complete and verify **ONE** task at a time.
- After every code modification, run `npm run typecheck` (`tsc --noEmit`) to verify zero errors before proceeding to subsequent tasks.
- Keep `docs/TASKS.md` and `docs/PROGRESS.md` updated at the end of each operational step.
