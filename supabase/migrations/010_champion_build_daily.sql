-- Daily final-board telemetry written by the Meta AI pipeline.
CREATE TABLE IF NOT EXISTS public.champion_build_daily (
    set_id TEXT NOT NULL,
    stat_date DATE NOT NULL,
    base_patch TEXT NOT NULL,
    patch_label TEXT NOT NULL,
    rank_band TEXT NOT NULL CHECK (rank_band IN ('master_plus','diamond','emerald','platinum','gold','unknown')),
    champion_id TEXT NOT NULL,
    matches INT NOT NULL DEFAULT 0,
    instances INT NOT NULL DEFAULT 0,
    sum_place INT NOT NULL DEFAULT 0,
    top4 INT NOT NULL DEFAULT 0,
    top1 INT NOT NULL DEFAULT 0,
    stars JSONB NOT NULL DEFAULT '{}'::jsonb,
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    builds JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (set_id, stat_date, patch_label, rank_band, champion_id),
    CONSTRAINT cbd_items_array CHECK (jsonb_typeof(items) = 'array'),
    CONSTRAINT cbd_builds_array CHECK (jsonb_typeof(builds) = 'array'),
    CONSTRAINT cbd_stars_object CHECK (jsonb_typeof(stars) = 'object'),
    CONSTRAINT cbd_valid_counts CHECK (
        matches >= 0 AND instances >= matches AND sum_place >= 0
        AND top1 >= 0 AND top1 <= top4 AND top4 <= instances
    )
);
CREATE INDEX IF NOT EXISTS cbd_champion_idx ON public.champion_build_daily (set_id, champion_id, stat_date DESC);
CREATE INDEX IF NOT EXISTS cbd_patch_idx ON public.champion_build_daily (set_id, base_patch, patch_label, stat_date DESC);

-- Guard concurrent upserts even if a writer read the previous counts before another publish.
CREATE OR REPLACE FUNCTION public.guard_champion_build_instances()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF NEW.instances < OLD.instances THEN
        RETURN NULL;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS champion_build_instances_monotonic ON public.champion_build_daily;
CREATE TRIGGER champion_build_instances_monotonic
    BEFORE UPDATE ON public.champion_build_daily
    FOR EACH ROW EXECUTE FUNCTION public.guard_champion_build_instances();

ALTER TABLE public.champion_build_daily ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
    v_pol RECORD;
BEGIN
    FOR v_pol IN
        SELECT policyname
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'champion_build_daily'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.champion_build_daily', v_pol.policyname);
    END LOOP;
END $$;

REVOKE ALL ON TABLE public.champion_build_daily FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.champion_build_daily TO anon, authenticated;
GRANT ALL ON TABLE public.champion_build_daily TO service_role;

CREATE POLICY "Public Read champion_build_daily"
    ON public.champion_build_daily
    FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "Service Role All champion_build_daily"
    ON public.champion_build_daily
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- SELECT pg_size_pretty(pg_total_relation_size('public.champion_build_daily'));
