-- Supabase Migration: 005_sync_status_and_admin_secrets.sql
-- TFT Tool Operations Task 5: System Sync Telemetry & Protected Admin Secrets
-- Idempotent migration with Row Level Security (RLS) and updated_at triggers.

-- 1. Publicly readable sync status table (writes restricted to service_role)
CREATE TABLE IF NOT EXISTS public.system_sync_status (
    job_name TEXT PRIMARY KEY,
    active_set_id TEXT,
    detected_patch TEXT,
    status TEXT NOT NULL DEFAULT 'ok' CHECK (
        status IN (
            'ok',
            'waiting_for_live_set',
            'key_expired_403',
            'rate_limited_429',
            'error'
        )
    ),
    last_success_at TIMESTAMPTZ,
    last_run_at TIMESTAMPTZ,
    summary JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_system_sync_status_last_run
    ON public.system_sync_status (last_run_at DESC);

ALTER TABLE public.system_sync_status ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public Read system_sync_status" ON public.system_sync_status;
CREATE POLICY "Public Read system_sync_status"
    ON public.system_sync_status
    FOR SELECT
    TO anon, authenticated
    USING (true);

DROP POLICY IF EXISTS "Service Role All system_sync_status" ON public.system_sync_status;
CREATE POLICY "Service Role All system_sync_status"
    ON public.system_sync_status
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- 2. Strictly private admin secrets table (zero anon/authenticated/public access)
CREATE TABLE IF NOT EXISTS public.admin_secrets (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_verified_at TIMESTAMPTZ,
    last_status INT
);

ALTER TABLE public.admin_secrets ENABLE ROW LEVEL SECURITY;

-- Ensure zero anon, authenticated, or public policies exist on admin_secrets
DROP POLICY IF EXISTS "Public Read admin_secrets" ON public.admin_secrets;
DROP POLICY IF EXISTS "Anon Read admin_secrets" ON public.admin_secrets;
DROP POLICY IF EXISTS "Authenticated Read admin_secrets" ON public.admin_secrets;
DROP POLICY IF EXISTS "Service Role All admin_secrets" ON public.admin_secrets;

REVOKE ALL ON TABLE public.admin_secrets FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.admin_secrets TO service_role;

CREATE POLICY "Service Role All admin_secrets"
    ON public.admin_secrets
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- 3. Shared updated_at trigger function & table triggers
CREATE OR REPLACE FUNCTION public.set_updated_at_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_system_sync_status_updated_at ON public.system_sync_status;
CREATE TRIGGER trigger_system_sync_status_updated_at
    BEFORE UPDATE ON public.system_sync_status
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trigger_admin_secrets_updated_at ON public.admin_secrets;
CREATE TRIGGER trigger_admin_secrets_updated_at
    BEFORE UPDATE ON public.admin_secrets
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at_timestamp();
