-- Supabase Migration: 007_tft_meta_and_constraints.sql
-- TFT Tool Phase 2 Audit Remediation:
--   1. Create & harden RLS on public.tft_meta (used by /ai-meta and Kaggle trainer)
--   2. Expand tier constraints to support 'SPECIAL' across meta_comps and curated_tiers
--   3. Provide atomic expired cache / rate-limit reaper helper

-- ============================================================================
-- 1. PUBLIC.TFT_META TABLE + LEAST-PRIVILEGE RLS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.tft_meta (
    id INT PRIMARY KEY,
    data JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.tft_meta ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
    v_pol RECORD;
BEGIN
    FOR v_pol IN
        SELECT policyname
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'tft_meta'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.tft_meta', v_pol.policyname);
    END LOOP;
END $$;

REVOKE ALL ON TABLE public.tft_meta FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.tft_meta TO anon, authenticated;
GRANT ALL ON TABLE public.tft_meta TO service_role;

CREATE POLICY "Public Read tft_meta"
    ON public.tft_meta
    FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "Service Role All tft_meta"
    ON public.tft_meta
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- ============================================================================
-- 2. EXPAND TIER CONSTRAINTS TO INCLUDE 'SPECIAL'
-- ============================================================================
ALTER TABLE public.meta_comps
    DROP CONSTRAINT IF EXISTS meta_comps_tier_override_check;

ALTER TABLE public.meta_comps
    ADD CONSTRAINT meta_comps_tier_override_check
    CHECK (tier_override IS NULL OR tier_override IN ('S', 'A', 'B', 'C', 'D', 'Spicy', 'SPECIAL'));

DO $$
BEGIN
    IF to_regclass('public.curated_tiers') IS NOT NULL THEN
        ALTER TABLE public.curated_tiers
            DROP CONSTRAINT IF EXISTS curated_tiers_tier_check;
        ALTER TABLE public.curated_tiers
            ADD CONSTRAINT curated_tiers_tier_check
            CHECK (tier IN ('S', 'A', 'B', 'C', 'D', 'SPECIAL'));
    END IF;
END $$;

-- ============================================================================
-- 3. EXPIRED CACHE & RATE-LIMIT REAPER (Service-Role Only)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.cleanup_expired_security_records()
RETURNS TABLE (
    deleted_cache_rows INT,
    deleted_rate_limit_rows INT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_cache_deleted INT := 0;
    v_rl_deleted INT := 0;
BEGIN
    IF to_regclass('public.riot_api_cache') IS NOT NULL THEN
        DELETE FROM public.riot_api_cache WHERE expires_at < NOW();
        GET DIAGNOSTICS v_cache_deleted = ROW_COUNT;
    END IF;

    IF to_regclass('public.api_rate_limits') IS NOT NULL THEN
        DELETE FROM public.api_rate_limits WHERE reset_at < NOW();
        GET DIAGNOSTICS v_rl_deleted = ROW_COUNT;
    END IF;

    deleted_cache_rows := v_cache_deleted;
    deleted_rate_limit_rows := v_rl_deleted;
    RETURN NEXT;
END;
$$;

REVOKE ALL ON FUNCTION public.cleanup_expired_security_records() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_expired_security_records() TO service_role;
