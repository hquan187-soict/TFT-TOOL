-- Supabase Migration: 001_init_schema.sql
-- TFT Tool Initial Schema
-- Production-ready, Set-Agnostic with JSONB mechanics & Row Level Security (RLS)

-- Enable pgcrypto for UUID generation if needed
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. STATIC ENTITIES (Champions, Traits, Items, Augments)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.static_entities (
    id TEXT NOT NULL,
    set_id TEXT NOT NULL,                                  -- e.g., 'TFT18', 'TFT19'
    entity_type TEXT NOT NULL CHECK (entity_type IN ('champion', 'trait', 'item', 'augment')),
    name TEXT NOT NULL,                                    -- Vietnamese name
    icon_url TEXT NOT NULL,
    cost INTEGER DEFAULT 1,                               -- 1-5 for champions, 0 for items/traits
    traits JSONB DEFAULT '[]'::jsonb,                     -- Array of trait names or keys
    stats JSONB DEFAULT '{}'::jsonb,                      -- Base stats (hp, armor, mr, ad, etc.)
    mechanics JSONB DEFAULT '{}'::jsonb,                  -- Flexible set mechanics (Set 18 charms, Set 19 unlockables, etc.)
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT pk_static_entities PRIMARY KEY (id, set_id)
);

CREATE INDEX IF NOT EXISTS idx_static_entities_set_type ON public.static_entities (set_id, entity_type);
CREATE INDEX IF NOT EXISTS idx_static_entities_cost ON public.static_entities (set_id, cost);

-- ============================================================================
-- 2. PROCESSED MATCHES (Deduplication & Raw Ingestion Tracking)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.processed_matches (
    match_id TEXT NOT NULL,                               -- e.g., 'VN2_1234567890'
    region TEXT NOT NULL,                                 -- 'vn2', 'kr', 'na1', 'euw1'
    set_id TEXT NOT NULL,                                 -- e.g., 'TFT18', 'TFT19'
    patch TEXT NOT NULL,                                  -- e.g., '14.23', '15.1'
    played_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT pk_processed_matches PRIMARY KEY (match_id)
);

CREATE INDEX IF NOT EXISTS idx_processed_matches_played_at ON public.processed_matches (played_at DESC);
CREATE INDEX IF NOT EXISTS idx_processed_matches_set_patch ON public.processed_matches (set_id, patch);

-- ============================================================================
-- 3. META COMPS (Aggregated Clustered Compositions)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.meta_comps (
    comp_signature TEXT NOT NULL,                         -- Sorted primary carry/tank unit ids hash
    set_id TEXT NOT NULL,                                 -- e.g., 'TFT18', 'TFT19'
    patch TEXT NOT NULL,                                  -- e.g., '14.23'
    core_units JSONB NOT NULL DEFAULT '[]'::jsonb,        -- Array of CompUnit objects with BiS items & star levels
    core_traits JSONB NOT NULL DEFAULT '[]'::jsonb,       -- Active traits and tiers
    games_count INTEGER NOT NULL DEFAULT 1,
    avg_placement NUMERIC(4, 2) NOT NULL DEFAULT 4.50,
    top4_rate NUMERIC(5, 2) NOT NULL DEFAULT 50.00,       -- Percentage e.g. 54.25%
    win_rate NUMERIC(5, 2) NOT NULL DEFAULT 12.50,        -- Percentage e.g. 14.80%
    regions_seen JSONB NOT NULL DEFAULT '[]'::jsonb,      -- Array of regions where this comp succeeded
    custom_name TEXT,                                     -- Curated Vietnamese name (e.g. 'Tái Chế Corki Carry')
    tier_override TEXT CHECK (tier_override IN ('S', 'A', 'B', 'C', 'Spicy')),
    is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
    board_positioning JSONB NOT NULL DEFAULT '[]'::jsonb, -- 28-hex coordinates [{champion_id, row, col}]
    guide_notes JSONB NOT NULL DEFAULT '{}'::jsonb,       -- { early_game: [], playstyle: '', vietnamese_tips: [] }
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT pk_meta_comps PRIMARY KEY (comp_signature, set_id, patch)
);

CREATE INDEX IF NOT EXISTS idx_meta_comps_ranking ON public.meta_comps (set_id, patch, avg_placement ASC);
CREATE INDEX IF NOT EXISTS idx_meta_comps_pinned ON public.meta_comps (is_pinned DESC);

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
-- Enable RLS on all tables
ALTER TABLE public.static_entities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.processed_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meta_comps ENABLE ROW LEVEL SECURITY;

-- Public READ access for all users and frontend clients
CREATE POLICY "Public Read static_entities"
    ON public.static_entities
    FOR SELECT
    TO public
    USING (true);

CREATE POLICY "Public Read processed_matches"
    ON public.processed_matches
    FOR SELECT
    TO public
    USING (true);

CREATE POLICY "Public Read meta_comps"
    ON public.meta_comps
    FOR SELECT
    TO public
    USING (true);

-- Restrict INSERT, UPDATE, DELETE to service_role only
CREATE POLICY "Service Role All static_entities"
    ON public.static_entities
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Service Role All processed_matches"
    ON public.processed_matches
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Service Role All meta_comps"
    ON public.meta_comps
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- ============================================================================
-- 5. AUTOMATIC UPDATED_AT TRIGGER
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_static_entities_updated_at ON public.static_entities;
CREATE TRIGGER trigger_static_entities_updated_at
    BEFORE UPDATE ON public.static_entities
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trigger_meta_comps_updated_at ON public.meta_comps;
CREATE TRIGGER trigger_meta_comps_updated_at
    BEFORE UPDATE ON public.meta_comps
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at_timestamp();
