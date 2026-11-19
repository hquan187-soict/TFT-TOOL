-- Supabase Migration: 004_riot_serverless_cache.sql
-- TFT Tool Task 7: Vercel Serverless-Safe Shared Cache for Riot API Responses
-- Stores /api/player (5-min TTL) and /api/leaderboard (30-min TTL) JSONB payloads.
-- Idempotent migration with Row Level Security (RLS) and expiration index.

CREATE TABLE IF NOT EXISTS public.riot_api_cache (
    cache_key TEXT PRIMARY KEY,
    payload JSONB NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_riot_api_cache_expires_at
    ON public.riot_api_cache (expires_at);

ALTER TABLE public.riot_api_cache ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public Read riot_api_cache" ON public.riot_api_cache;
CREATE POLICY "Public Read riot_api_cache"
    ON public.riot_api_cache
    FOR SELECT
    TO public
    USING (true);

DROP POLICY IF EXISTS "Service Role All riot_api_cache" ON public.riot_api_cache;
CREATE POLICY "Service Role All riot_api_cache"
    ON public.riot_api_cache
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

DROP TRIGGER IF EXISTS trigger_riot_api_cache_updated_at ON public.riot_api_cache;
CREATE TRIGGER trigger_riot_api_cache_updated_at
    BEFORE UPDATE ON public.riot_api_cache
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at_timestamp();
