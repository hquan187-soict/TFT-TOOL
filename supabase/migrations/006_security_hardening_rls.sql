-- Supabase Migration: 006_security_hardening_rls.sql
-- TFT Tool Security Task 6: Comprehensive RLS Audit, Least-Privilege Policies & Atomic Rate Limiter
-- Idempotent migration safe across partial deployments (checks table existence via to_regclass).

-- ============================================================================
-- 1. SERVERLESS RATE LIMITS TABLE (Service-Role Only)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.api_rate_limits (
    bucket_key TEXT PRIMARY KEY,
    count INT NOT NULL DEFAULT 1,
    reset_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_api_rate_limits_reset_at
    ON public.api_rate_limits (reset_at);

-- ============================================================================
-- 2. ATOMIC RATE LIMIT CHECK & INCREMENT RPC
-- ============================================================================
CREATE OR REPLACE FUNCTION public.check_and_increment_rate_limit(
    p_bucket_key TEXT,
    p_limit INT,
    p_window_seconds INT
)
RETURNS TABLE (
    allowed BOOLEAN,
    current_count INT,
    retry_after_seconds INT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_count INT;
    v_reset_at TIMESTAMPTZ;
BEGIN
    IF p_bucket_key IS NULL OR length(trim(p_bucket_key)) = 0 THEN
        RAISE EXCEPTION 'p_bucket_key must not be empty';
    END IF;
    IF p_limit < 1 OR p_window_seconds < 1 THEN
        RAISE EXCEPTION 'p_limit and p_window_seconds must be positive';
    END IF;

    INSERT INTO public.api_rate_limits (bucket_key, count, reset_at)
    VALUES (
        p_bucket_key,
        1,
        NOW() + make_interval(secs => p_window_seconds)
    )
    ON CONFLICT (bucket_key) DO UPDATE
    SET
        count = CASE
            WHEN public.api_rate_limits.reset_at <= NOW() THEN 1
            ELSE public.api_rate_limits.count + 1
        END,
        reset_at = CASE
            WHEN public.api_rate_limits.reset_at <= NOW() THEN NOW() + make_interval(secs => p_window_seconds)
            ELSE public.api_rate_limits.reset_at
        END
    RETURNING public.api_rate_limits.count, public.api_rate_limits.reset_at
    INTO v_count, v_reset_at;

    allowed := v_count <= p_limit;
    current_count := v_count;
    retry_after_seconds := GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_reset_at - NOW())))::INT);

    RETURN NEXT;
END;
$$;

REVOKE ALL ON FUNCTION public.check_and_increment_rate_limit(TEXT, INT, INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_and_increment_rate_limit(TEXT, INT, INT) TO service_role;

-- ============================================================================
-- 3. STRICT LEAST-PRIVILEGE RLS AUDIT ACROSS ALL TABLES
-- ============================================================================
-- Public Read-Only Tables:
--   static_entities, meta_comps, entity_telemetry, curated_tiers, system_sync_status
-- Strictly Private / Internal Tables (ZERO anon/authenticated access):
--   admin_secrets, riot_api_cache, processed_matches, api_rate_limits

DO $$
DECLARE
    v_public_tables TEXT[] := ARRAY[
        'static_entities',
        'meta_comps',
        'entity_telemetry',
        'curated_tiers',
        'system_sync_status'
    ];
    v_private_tables TEXT[] := ARRAY[
        'admin_secrets',
        'riot_api_cache',
        'processed_matches',
        'api_rate_limits'
    ];
    v_table TEXT;
    v_pol RECORD;
BEGIN
    -- Harden public read-only tables
    FOREACH v_table IN ARRAY v_public_tables LOOP
        IF to_regclass(format('public.%I', v_table)) IS NOT NULL THEN
            EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', v_table);

            -- Drop any existing policies (including accidental permissive INSERT/UPDATE/DELETE policies)
            FOR v_pol IN
                SELECT policyname
                FROM pg_policies
                WHERE schemaname = 'public'
                  AND tablename = v_table
            LOOP
                EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', v_pol.policyname, v_table);
            END LOOP;

            -- Least-privilege table grants
            EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated', v_table);
            EXECUTE format('GRANT SELECT ON TABLE public.%I TO anon, authenticated', v_table);
            EXECUTE format('GRANT ALL ON TABLE public.%I TO service_role', v_table);

            -- Strict SELECT-only policy for anon & authenticated
            EXECUTE format(
                'CREATE POLICY %I ON public.%I FOR SELECT TO anon, authenticated USING (true)',
                'Public Read ' || v_table,
                v_table
            );

            -- Full service_role policy
            EXECUTE format(
                'CREATE POLICY %I ON public.%I FOR ALL TO service_role USING (true) WITH CHECK (true)',
                'Service Role All ' || v_table,
                v_table
            );
        END IF;
    END LOOP;

    -- Harden strictly private / internal tables (ZERO anon/authenticated access)
    FOREACH v_table IN ARRAY v_private_tables LOOP
        IF to_regclass(format('public.%I', v_table)) IS NOT NULL THEN
            EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', v_table);

            -- Drop all existing policies so no public/anon/authenticated SELECT or write remains
            FOR v_pol IN
                SELECT policyname
                FROM pg_policies
                WHERE schemaname = 'public'
                  AND tablename = v_table
            LOOP
                EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', v_pol.policyname, v_table);
            END LOOP;

            -- Revoke all privileges from PUBLIC, anon, and authenticated
            EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated', v_table);
            EXECUTE format('GRANT ALL ON TABLE public.%I TO service_role', v_table);

            -- Service-role-only policy
            EXECUTE format(
                'CREATE POLICY %I ON public.%I FOR ALL TO service_role USING (true) WITH CHECK (true)',
                'Service Role All ' || v_table,
                v_table
            );
        END IF;
    END LOOP;
END $$;
