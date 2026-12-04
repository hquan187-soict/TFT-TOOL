-- Supabase Migration: 008_meta_tier_list.sql
-- Daily tier list (S / A / Peak) written by the Meta AI pipeline once a day.

CREATE TABLE IF NOT EXISTS public.meta_tier_list (
    set_id       TEXT        NOT NULL,
    list_date    DATE        NOT NULL,          -- UTC date of the run
    patch        TEXT        NOT NULL,
    generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    entries      JSONB       NOT NULL DEFAULT '[]'::jsonb,
    context      JSONB       NOT NULL DEFAULT '{}'::jsonb,
    PRIMARY KEY (set_id, list_date),
    CONSTRAINT meta_tier_list_entries_is_array CHECK (jsonb_typeof(entries) = 'array'),
    CONSTRAINT meta_tier_list_context_is_object CHECK (jsonb_typeof(context) = 'object')
);

CREATE INDEX IF NOT EXISTS meta_tier_list_set_generated_idx
    ON public.meta_tier_list (set_id, generated_at DESC);

ALTER TABLE public.meta_tier_list ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
    v_pol RECORD;
BEGIN
    FOR v_pol IN
        SELECT policyname
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'meta_tier_list'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.meta_tier_list', v_pol.policyname);
    END LOOP;
END $$;

REVOKE ALL ON TABLE public.meta_tier_list FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.meta_tier_list TO anon, authenticated;
GRANT ALL ON TABLE public.meta_tier_list TO service_role;

CREATE POLICY "Public Read meta_tier_list"
    ON public.meta_tier_list
    FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "Service Role All meta_tier_list"
    ON public.meta_tier_list
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);
