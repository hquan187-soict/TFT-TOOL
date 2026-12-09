-- Migration 009: Rename cdragon_pbe_sync -> live_static_sync & set display patch 19.1C
-- Safe, idempotent SQL for the Supabase SQL editor.
-- NOTE: Do NOT modify meta_comps, meta_tier_list, or entity_telemetry.patch (ranked data patch remains 19.1).

INSERT INTO public.system_sync_status (
  job_name,
  active_set_id,
  detected_patch,
  status,
  last_success_at,
  last_run_at,
  summary,
  updated_at
)
SELECT
  'live_static_sync' AS job_name,
  active_set_id,
  '19.1C' AS detected_patch,
  status,
  last_success_at,
  last_run_at,
  COALESCE(summary, '{}'::jsonb) || jsonb_build_object('migrated_from', 'cdragon_pbe_sync', 'patch_label', '19.1C'),
  NOW()
FROM public.system_sync_status
WHERE job_name = 'cdragon_pbe_sync'
ON CONFLICT (job_name) DO NOTHING;

DELETE FROM public.system_sync_status
WHERE job_name = 'cdragon_pbe_sync';

-- Ensure an existing live_static_sync row also reflects 19.1C until the next GitHub Actions sync runs
UPDATE public.system_sync_status
SET
  detected_patch = '19.1C',
  updated_at = NOW()
WHERE job_name = 'live_static_sync';

-- ---------------------------------------------------------------------------
-- Optional preview before triggering `Live Static Sync` via workflow_dispatch:
-- The sync script automatically upserts all 94 champions, 49 traits, 152 items,
-- and 360+ augments with Data Dragon icons and purges stale rows afterwards.
-- You can preview current per-type TFT19 counts first with:
--
-- SELECT entity_type, COUNT(*) AS row_count
-- FROM public.static_entities
-- WHERE set_id = 'TFT19'
-- GROUP BY entity_type
-- ORDER BY entity_type;
-- ---------------------------------------------------------------------------
