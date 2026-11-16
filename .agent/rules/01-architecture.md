# Rule 01: Backend & Database Architecture

## 1. Type Safety & Strictness
- **Strict Mode Enforced:** TypeScript must be compiled with `strict: true`, `noImplicitAny: true`, and `exactOptionalPropertyTypes: true` where appropriate.
- **No `any`:** Never use `any`. Always use typed unions, generics, or `unknown` with runtime type narrowing.
- **Contract Source of Truth:** All entities, comp representations, and adapter inputs must conform to interfaces defined in `src/types/tft.ts`.

## 2. Security & Environment Variable Isolation
- **Secret Isolation:**
  - `RIOT_API_KEY`: Used ONLY in server scripts (`scripts/crawl-meta.ts`) or edge worker routes. Never prefix with `NEXT_PUBLIC_`.
  - `SUPABASE_SERVICE_ROLE_KEY`: Used ONLY in server scripts (`scripts/*.ts`) and server actions.
  - `ADMIN_SECRET_KEY`: Used for validating maintenance or trigger endpoints.
- **Client Access:**
  - Client components must only access `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_ACTIVE_SET_ID`.
  - Public queries must run against Row Level Security (RLS) protected tables using the anon client.

## 3. Set-Agnostic Design Principles
- **No Hardcoded Set Numbers or Mechanics:**
  - Do not hardcode strings like `"TFT18"` or `"TFT19"` directly in application logic or SQL queries.
  - Read `process.env.NEXT_PUBLIC_ACTIVE_SET_ID` or query parameter `set_id`.
- **Dynamic Mechanics Column (`JSONB`):**
  - Set-specific rules (e.g., Set 18 Charms/Bùa, Set 19 Unlockable Champions/Nhiệm Vụ Mở Khóa, Set 17 Encounters) must be stored inside the flexible `mechanics` JSONB column of `static_entities` and `meta_comps`.
  - UI components must access mechanics via adapter functions in `src/lib/adapters/set-mechanic.ts`.

## 4. Riot API Rate Limiting & Resilience
- **Development Key Limits:**
  - 20 requests per 1 second
  - 100 requests per 2 minutes
- **Queue & Backoff Requirements:**
  - All outgoing requests must pass through a token bucket or queue rate limiter.
  - On receiving HTTP `429` (Rate Limited):
    - Parse `Retry-After` header if present.
    - Implement exponential jittered backoff (initial delay: 2000ms, multiplier: 2x, max delay: 30000ms).
  - Never crash the crawler on transient errors (HTTP 500/503/504) — retry up to 3 times before skipping the match.

## 5. Zero-Cost Infrastructure Budgeting
- **Database Storage Limits (Supabase Free Tier: 500MB):**
  - Retain raw match records only for the active patch. Prune records older than 14 days.
  - Pre-aggregate match records into `meta_comps` so client queries only fetch pre-computed clustered records.
- **Edge Caching:**
  - Use Next.js Incremental Static Regeneration (ISR) (`revalidate = 300`) or Next Cache for meta comp pages to reduce Supabase queries to near-zero.
