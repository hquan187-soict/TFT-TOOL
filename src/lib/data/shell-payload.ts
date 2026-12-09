import { unstable_cache } from 'next/cache';
import { getSupabaseClient } from '@/lib/supabase/client';
import { getSystemSyncStatuses, resolveLiveRankedSource } from '@/lib/sync/sync-status';
import { getDailyTierList } from '@/lib/meta/daily-tier-list';
import { getDisplayPatch } from '@/lib/config/set';
import { selectDisplayComps } from '@/lib/comps/select-comps';
import { enrichSet19CompSpecialItems, getBaselineComps } from '@/lib/data/baseline-comps';
import { equipmentForSet } from '@/lib/data/catalog/equipment';
import { referenceAugments } from '@/lib/data/catalog/database-reference';
import {
  compactMetaCompForShell,
  compactStaticEntityForShell,
} from '@/lib/data/compact-entities';
import { EntityTelemetry, MetaComp, StaticEntity } from '@/types/tft';

export interface ShellData {
  staticEntities: StaticEntity[];
  metaComps: MetaComp[];
  entityTelemetry: EntityTelemetry[];
  patchLabel: string;
}

/** Adds catalog augments that comps recommend but the entity list lacks, so guides show names, not raw ids. */
function withReferencedAugments(activeSetId: string, entities: StaticEntity[], comps: MetaComp[]): StaticEntity[] {
  const known = new Set(entities.map((entity) => entity.id.toLowerCase()));
  const refs = comps.flatMap((comp) => comp.guide_notes?.recommended_augments ?? []);
  return [...entities, ...referenceAugments(activeSetId, refs).filter((augment) => !known.has(augment.id.toLowerCase()))];
}

export const getCachedShellData = unstable_cache(
  async (activeSetId: string, patchLabel: string): Promise<ShellData> => {
    const fallbackComps = getBaselineComps(activeSetId);

    const supabase = getSupabaseClient();
    if (!supabase) {
      return {
        staticEntities: withReferencedAugments(activeSetId, equipmentForSet(activeSetId, []), fallbackComps).map(compactStaticEntityForShell),
        metaComps: fallbackComps,
        entityTelemetry: [],
        patchLabel,
      };
    }

    let staticEntities: StaticEntity[] = [];
    let rawComps: MetaComp[] = fallbackComps;
    let entityTelemetry: EntityTelemetry[] = [];
    let matchCount = 0;
    let dailyTierList: Awaited<ReturnType<typeof getDailyTierList>> = null;

    try {
      const fetchAllStaticEntities = async (): Promise<StaticEntity[]> => {
        const all: StaticEntity[] = [];
        const pageSize = 1000;
        let offset = 0;
        while (true) {
          const { data, error } = await supabase
            .from('static_entities')
            .select('id, set_id, entity_type, name, icon_url, cost, traits, stats, mechanics')
            .eq('set_id', activeSetId)
            .order('id', { ascending: true })
            .range(offset, offset + pageSize - 1);
          if (error || !Array.isArray(data) || data.length === 0) break;
          all.push(...(data as StaticEntity[]));
          if (data.length < pageSize) break;
          offset += pageSize;
        }
        return all;
      };

      const [allEntities, compsRes, syncStatus, fetchedDailyTierList] = await Promise.all([
        fetchAllStaticEntities(),
        supabase
          .from('meta_comps')
          .select('*')
          .eq('set_id', activeSetId)
          .order('is_pinned', { ascending: false })
          .order('avg_placement', { ascending: true }),
        getSystemSyncStatuses(),
        getDailyTierList(activeSetId, patchLabel),
      ]);

      staticEntities = allEntities;
      dailyTierList = fetchedDailyTierList;
      matchCount = resolveLiveRankedSource(syncStatus?.byJob, activeSetId, patchLabel)?.matchCount ?? 0;

      if (!compsRes.error && Array.isArray(compsRes.data) && compsRes.data.length > 0) {
        rawComps = compsRes.data as MetaComp[];
      }
    } catch {
      // Fall back gracefully to baseline comps when DB is unreachable
    }

    const metaComps = selectDisplayComps(rawComps, {
      patchLabel,
      matchCount,
      dailyTierList,
      activeSetId,
    }).comps;

    try {
      const telemetryRes = await supabase
        .from('entity_telemetry')
        .select('*')
        .eq('set_id', activeSetId)
        .limit(500);

      if (!telemetryRes.error && Array.isArray(telemetryRes.data)) {
        entityTelemetry = telemetryRes.data as EntityTelemetry[];
      }
    } catch {
      // Migration 002 may not be applied yet; gracefully return []
      entityTelemetry = [];
    }

    return {
      staticEntities: withReferencedAugments(activeSetId, [
        ...staticEntities.filter((entity) => entity.entity_type !== 'item'),
        ...equipmentForSet(activeSetId, staticEntities),
      ], metaComps).map(compactStaticEntityForShell),
      metaComps: metaComps.map((comp) => compactMetaCompForShell(enrichSet19CompSpecialItems(comp, staticEntities))),
      entityTelemetry,
      patchLabel: getDisplayPatch(activeSetId, patchLabel),
    };
  },
  ['app-shell-data-v6'],
  { revalidate: 3600, tags: ['shell-data', 'meta-comps', 'curated-tiers'] }
);
