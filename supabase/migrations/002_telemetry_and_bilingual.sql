-- Supabase Migration: 002_telemetry_and_bilingual.sql
-- TFT Tool Phase 1: Bilingual Entity Metadata, Match Board Persistence & Challenger Entity Telemetry
-- Idempotent, backward-compatible migration with Row Level Security (RLS)

-- ============================================================================
-- 1. STATIC ENTITIES: BILINGUAL SUPPORT
-- ============================================================================
-- Adds top-level English name column alongside structured bilingual fields in
-- `mechanics` JSONB: { name_en, desc_vi, desc_en, composition, category, stage_tags }
ALTER TABLE public.static_entities
    ADD COLUMN IF NOT EXISTS name_en TEXT;

CREATE INDEX IF NOT EXISTS idx_static_entities_name_en
    ON public.static_entities (set_id, name_en);

-- ============================================================================
-- 2. PROCESSED MATCHES: GAME VERSION & RAW PARTICIPANTS CACHE
-- ============================================================================
-- Allows crawl-meta.ts and recompute-telemetry.ts to persist full participant boards
-- so telemetry re-aggregation requires zero redundant Riot Match-v1 calls.
ALTER TABLE public.processed_matches
    ADD COLUMN IF NOT EXISTS game_version TEXT,
    ADD COLUMN IF NOT EXISTS raw_participants JSONB;

-- ============================================================================
-- 3. META COMPS: EXPAND TIER_OVERRIDE CHECK CONSTRAINT TO INCLUDE 'D'
-- ============================================================================
DO $$
DECLARE
    constraint_rec RECORD;
BEGIN
    FOR constraint_rec IN
        SELECT con.conname
        FROM pg_constraint con
        JOIN pg_class rel ON rel.oid = con.conrelid
        JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
        WHERE nsp.nspname = 'public'
          AND rel.relname = 'meta_comps'
          AND con.contype = 'c'
          AND pg_get_constraintdef(con.oid) ILIKE '%tier_override%'
    LOOP
        EXECUTE format('ALTER TABLE public.meta_comps DROP CONSTRAINT IF EXISTS %I', constraint_rec.conname);
    END LOOP;
END $$;

ALTER TABLE public.meta_comps
    ADD CONSTRAINT meta_comps_tier_override_check
    CHECK (tier_override IN ('S', 'A', 'B', 'C', 'D', 'Spicy'));

-- ============================================================================
-- 4. ENTITY TELEMETRY (Aggregated Unit, Item & Trait Challenger Stats)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.entity_telemetry (
    id TEXT NOT NULL,
    set_id TEXT NOT NULL,
    patch TEXT NOT NULL,
    entity_type TEXT NOT NULL CHECK (entity_type IN ('unit', 'item', 'trait', 'augment')),
    games_count INT NOT NULL DEFAULT 0,
    avg_placement NUMERIC(4, 2) NOT NULL DEFAULT 4.50,
    top4_rate NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
    win_rate NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
    pick_rate NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
    tier TEXT NOT NULL CHECK (tier IN ('S', 'A', 'B', 'C', 'D')),
    top_relations JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT pk_entity_telemetry PRIMARY KEY (id, set_id)
);

CREATE INDEX IF NOT EXISTS idx_entity_telemetry_set_type
    ON public.entity_telemetry (set_id, entity_type, avg_placement ASC);

CREATE INDEX IF NOT EXISTS idx_entity_telemetry_set_patch
    ON public.entity_telemetry (set_id, patch);

CREATE INDEX IF NOT EXISTS idx_entity_telemetry_tier
    ON public.entity_telemetry (set_id, tier);

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS) FOR ENTITY TELEMETRY
-- ============================================================================
ALTER TABLE public.entity_telemetry ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public Read entity_telemetry" ON public.entity_telemetry;
CREATE POLICY "Public Read entity_telemetry"
    ON public.entity_telemetry
    FOR SELECT
    TO public
    USING (true);

DROP POLICY IF EXISTS "Service Role All entity_telemetry" ON public.entity_telemetry;
CREATE POLICY "Service Role All entity_telemetry"
    ON public.entity_telemetry
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- ============================================================================
-- 6. UPDATED_AT TRIGGER FOR ENTITY TELEMETRY
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_entity_telemetry_updated_at ON public.entity_telemetry;
CREATE TRIGGER trigger_entity_telemetry_updated_at
    BEFORE UPDATE ON public.entity_telemetry
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at_timestamp();
