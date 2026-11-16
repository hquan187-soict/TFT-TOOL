# System Architecture & Technical Specifications

## 1. High-Level Architecture Overview

```mermaid
flowchart TD
    subgraph Data Ingestion Layer [$0 / month]
        CD[CommunityDragon vi_vn.json] -->|npm run sync:cdragon| SyncScript[scripts/sync-cdragon.ts]
        GH[GitHub Actions Cron: */30 * * * *] -->|npx tsx scripts/crawl-meta.ts| CrawlScript[scripts/crawl-meta.ts]
        RiotAPI[Riot Games TFT API\n4 Regions: vn2, kr, na1, euw1] --> CrawlScript
    end

    subgraph Persistence Layer [Supabase Free Tier]
        SyncScript -->|Batch Upsert 250| DBStatic[(public.static_entities)]
        CrawlScript -->|Jaccard >= 70% Safe Upsert| DBMeta[(public.meta_comps)]
        CrawlScript -->|Deduplication| DBMatches[(public.processed_matches)]
    end

    subgraph Client & Edge Delivery [Vercel Hobby Tier]
        DBStatic -->|Public SELECT RLS| NextISR[Next.js 15 App Router\nEdge ISR Cache: revalidate=300]
        DBMeta -->|Public SELECT RLS| NextISR
        NextISR --> ClientUI[Vietnamese TFT Player Client\nDesktop & Mobile Responsive]
        AdminUser[Admin Secret Mode] -->|Preserves Curated Tips| DBMeta
    end
```

## 2. End-to-End Data Pipelines

### A. Static Entity Ingestion Pipeline
- **Source:** `https://raw.communitydragon.org/latest/cdragon/tft/vi_vn.json`.
- **Worker:** `scripts/sync-cdragon.ts` executes on new patch release or on demand.
- **Transformations:**
  - Converts internal game texture paths (`.tex`, `.dds`) to sanitized CommunityDragon `.png` URLs.
  - Normalizes champion base stats, trait tiers, and items vs augments.
  - Resolves set-specific mechanics into generic `mechanics JSONB`.
  - Deduplicates by entity `id` via `Map` to prevent PostgreSQL batch collision.
- **Storage:** Batched in chunks of 250 items into Supabase `public.static_entities` on conflict `(id, set_id)`.

### B. Live Match Crawler & Clustering Pipeline
- **Schedule:** Automated by `.github/workflows/crawler.yml` running every 30 minutes.
- **Round-Robin Routing:** Alternates across 4 regional routing endpoints:
  - `vn2` $\rightarrow$ `sea.api.riotgames.com`
  - `kr` $\rightarrow$ `asia.api.riotgames.com`
  - `na1` $\rightarrow$ `americas.api.riotgames.com`
  - `euw1` $\rightarrow$ `europe.api.riotgames.com`
- **Rate-Limiter:** Token-bucket rate limiter (55ms interval, ~18 req/s) with exponential jittered backoff on HTTP `429`.
- **Match Sampling:** Queries top Challenger & Grandmaster summoners $\rightarrow$ fetches recent matches by PUUID $\rightarrow$ skips existing matches using `processed_matches`.
- **Jaccard Clustering:** Evaluates board core units:
  $$J(A, B) = \frac{|A \cap B|}{|A \cup B|}$$
  Boards with $J(A, B) \ge 0.70$ are merged into the target cluster.
- **BiS Item Calculation:** Tracks item equipping frequency per champion across the cluster; top 3 most equipped become the carry/tank Best-in-Slot trio.
- **Safe Upsert:** Queries existing `meta_comps` prior to upsert and merges data without overwriting admin-curated columns (`custom_name`, `tier_override`, `is_pinned`, `board_positioning`, `guide_notes`).

## 3. Set-Agnostic Architecture Strategy
To transition smoothly from Set 18 to Set 19 (and all future sets) with zero schema changes:
1. **Identifier Separation:** All database primary keys incorporate `set_id` (e.g., `PRIMARY KEY (id, set_id)` and `PRIMARY KEY (comp_signature, set_id, patch)`).
2. **Dynamic `mechanics JSONB` Column:** Stores arbitrary set mechanics:
   - Set 18: Charms, Anomalies (`{ type: "charm", charmTier: 1, anomalyEligible: true }`).
   - Set 19: Unlockable Champions (`{ type: "unlockable", unlockConditionVi: "...", isQuestReward: true }`).
3. **Adapter Isolation:** The frontend never reads raw mechanics directly; it calls `parseMechanicBadge()` from `src/lib/adapters/set-mechanic.ts` to generate UI badges and tooltips.

## 4. Security & Environment Variable Isolation
| Variable | Scope | Target |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Client & Server | Supabase REST endpoint |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client & Server | Public reads protected by RLS |
| `NEXT_PUBLIC_ACTIVE_SET_ID` | Client & Server | Global set filter (e.g. `TFT18`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server & Scripts ONLY | Admin database writes (RLS bypass) |
| `RIOT_API_KEY` | Scripts & Workers ONLY | High-ELO match crawler |
| `ADMIN_SECRET_KEY` | Server Action ONLY | Admin portal curation access |
