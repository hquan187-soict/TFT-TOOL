-- Supabase Migration: 003_curated_tiers.sql
-- TFT Tool Phase 5: Unified Admin-Curated S-D Tiers for Comps, Units, Items, Traits & Augments
-- Idempotent, backward-compatible migration with Row Level Security (RLS)

CREATE TABLE IF NOT EXISTS public.curated_tiers (
    entity_id TEXT NOT NULL,
    set_id TEXT NOT NULL,
    entity_type TEXT NOT NULL CHECK (entity_type IN ('comp', 'unit', 'item', 'trait', 'augment')),
    tier TEXT NOT NULL CHECK (tier IN ('S', 'A', 'B', 'C', 'D')),
    stage_tags TEXT[] NOT NULL DEFAULT '{}'::text[],
    notes_vi TEXT,
    notes_en TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT pk_curated_tiers PRIMARY KEY (entity_id, set_id)
);

CREATE INDEX IF NOT EXISTS idx_curated_tiers_set_type
    ON public.curated_tiers (set_id, entity_type);

CREATE INDEX IF NOT EXISTS idx_curated_tiers_set_tier
    ON public.curated_tiers (set_id, tier);

ALTER TABLE public.curated_tiers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public Read curated_tiers" ON public.curated_tiers;
CREATE POLICY "Public Read curated_tiers"
    ON public.curated_tiers
    FOR SELECT
    TO public
    USING (true);

DROP POLICY IF EXISTS "Service Role All curated_tiers" ON public.curated_tiers;
CREATE POLICY "Service Role All curated_tiers"
    ON public.curated_tiers
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.set_updated_at_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_curated_tiers_updated_at ON public.curated_tiers;
CREATE TRIGGER trigger_curated_tiers_updated_at
    BEFORE UPDATE ON public.curated_tiers
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at_timestamp();
