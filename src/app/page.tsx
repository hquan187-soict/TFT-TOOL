import React from 'react';
import { MetaComp, StaticEntity, CompUnit, HexPosition } from '@/types/tft';
import { getSupabaseClient } from '@/lib/supabase/client';
import { CompListClient } from '@/components/meta/CompListClient';
import { TFT18_BASELINE_COMPS } from '@/lib/data/baseline-comps';
import { resolveItemEntity, buildItemEntityMap } from '@/lib/adapters/item-resolver';
import { buildTraitEntityMap, enrichCoreTraits } from '@/lib/adapters/trait-resolver';
import { Activity, ShieldCheck, Database } from 'lucide-react';

export const revalidate = 300; // ISR: revalidate every 5 minutes

// ─── Tier sort order ─────────────────────────────────────────────────────────

const TIER_ORDER: Record<string, number> = {
  S: 0,
  A: 1,
  B: 2,
  C: 3,
  D: 4,
  Spicy: 5,
};

function sortComps(comps: MetaComp[]): MetaComp[] {
  return [...comps].sort((a, b) => {
    // 1) Pinned first
    const pinA = a.is_pinned ? 0 : 1;
    const pinB = b.is_pinned ? 0 : 1;
    if (pinA !== pinB) return pinA - pinB;

    // 2) Tier (S > A > B > C > Spicy)
    const tierA = TIER_ORDER[a.tier_override ?? 'B'] ?? 2;
    const tierB = TIER_ORDER[b.tier_override ?? 'B'] ?? 2;
    if (tierA !== tierB) return tierA - tierB;

    // 3) avg_placement ascending (lower is better)
    return Number(a.avg_placement) - Number(b.avg_placement);
  });
}

// ─── Champion key normalizer for Supabase static_entities ───────────────────

function normalizeChampionKey(idOrName: string): string {
  return idOrName
    .toLowerCase()
    .replace(/^tft\d+_/, '')
    .replace(/^tft_/, '')
    .replace(/^da_\d+_/, '')
    .replace(/^da_/, '')
    .replace(/\d+$/, '') // strip trailing set numbers e.g. karma18 -> karma
    .replace(/[^a-z0-9]/g, '');
}

function findChampionEntity(
  idOrName: string,
  entityMap: Map<string, StaticEntity>
): StaticEntity | undefined {
  if (!idOrName) return undefined;
  const rawKey = idOrName.toLowerCase();
  const cleanKey = normalizeChampionKey(idOrName);
  return (
    entityMap.get(idOrName) ??
    entityMap.get(rawKey) ??
    entityMap.get(cleanKey) ??
    entityMap.get(`da_18_${cleanKey}`) ??
    entityMap.get(`da_${cleanKey}`) ??
    entityMap.get(`tft18_${cleanKey}`) ??
    entityMap.get(`tft_${cleanKey}`)
  );
}

function enrichCompUnits(
  units: CompUnit[],
  championMap: Map<string, StaticEntity>,
  itemMap: Map<string, StaticEntity>
): CompUnit[] {
  return units.map((unit) => {
    const entity =
      findChampionEntity(unit.champion_id, championMap) ??
      findChampionEntity(unit.name, championMap);

    const resolvedBisItems = (unit.bis_items || []).map((rawItem) => {
      const resolved = resolveItemEntity(rawItem, itemMap);
      return resolved.icon_url || rawItem;
    });

    return {
      ...unit,
      name: entity?.name || unit.name,
      icon_url: entity?.icon_url || unit.icon_url,
      cost: (entity?.cost as CompUnit['cost']) || unit.cost,
      bis_items: resolvedBisItems,
    };
  });
}

function enrichBoardPositioning(
  positions: HexPosition[],
  championMap: Map<string, StaticEntity>,
  itemMap: Map<string, StaticEntity>
): HexPosition[] {
  return positions.map((pos) => {
    const entity = findChampionEntity(pos.champion_id, championMap);
    const resolvedItems = (pos.items || []).map((rawItem) => {
      const resolved = resolveItemEntity(rawItem, itemMap);
      return resolved.icon_url || rawItem;
    });

    return {
      ...pos,
      icon_url: entity?.icon_url || pos.icon_url,
      cost: (entity?.cost as HexPosition['cost']) || pos.cost,
      items: resolvedItems,
    };
  });
}

const OUTDATED_MOCK_SIGNATURES = new Set([
  'corki-rumble-gangplank-vi',
  'silco-sevika-singed-warwick',
]);

function enrichBaselineComps(comps: MetaComp[], activeSetId: string): MetaComp[] {
  const fallbackTraitMap = buildTraitEntityMap([], activeSetId);
  return sortComps(
    comps.map((c) => ({
      ...c,
      core_traits: enrichCoreTraits(c.core_traits || [], fallbackTraitMap),
    }))
  );
}

// ─── Server-side data fetching ───────────────────────────────────────────────

async function getMetaComps(): Promise<{ comps: MetaComp[]; isLiveDb: boolean }> {
  const activeSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT18';

  try {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { comps: enrichBaselineComps(TFT18_BASELINE_COMPS, activeSetId), isLiveDb: false };
    }

    // Fetch meta_comps, champions, traits, and items in parallel
    const [compsResult, championsResult, traitsResult, itemsResult] = await Promise.all([
      supabase
        .from('meta_comps')
        .select('*')
        .eq('set_id', activeSetId),
      supabase
        .from('static_entities')
        .select('id, name, icon_url, cost, entity_type, mechanics')
        .eq('set_id', activeSetId)
        .eq('entity_type', 'champion'),
      supabase
        .from('static_entities')
        .select('id, set_id, name, icon_url, cost, entity_type, traits, mechanics')
        .eq('set_id', activeSetId)
        .eq('entity_type', 'trait'),
      supabase
        .from('static_entities')
        .select('id, name, icon_url, cost, entity_type, mechanics')
        .eq('set_id', activeSetId)
        .eq('entity_type', 'item')
        .limit(1000),
    ]);

    if (compsResult.error || !compsResult.data || compsResult.data.length === 0) {
      return { comps: enrichBaselineComps(TFT18_BASELINE_COMPS, activeSetId), isLiveDb: false };
    }

    // Build champion lookup map with normalized indexing keys
    const championMap = new Map<string, StaticEntity>();
    for (const e of championsResult.data ?? []) {
      const entity = e as StaticEntity;
      championMap.set(entity.id, entity);
      championMap.set(entity.id.toLowerCase(), entity);
      championMap.set(normalizeChampionKey(entity.id), entity);
      if (entity.name) {
        championMap.set(entity.name, entity);
        championMap.set(entity.name.toLowerCase(), entity);
        championMap.set(normalizeChampionKey(entity.name), entity);
      }
    }

    // Build trait & item lookup maps
    const traitMap = buildTraitEntityMap(
      (traitsResult.data as StaticEntity[]) ?? [],
      activeSetId
    );
    const itemMap = buildItemEntityMap((itemsResult.data as StaticEntity[]) ?? []);

    // Filter out any legacy Set 13 mock rows & enrich units, traits, and positioning
    const validLiveComps = (compsResult.data as MetaComp[]).filter(
      (comp) => !OUTDATED_MOCK_SIGNATURES.has(comp.comp_signature)
    );

    const enriched: MetaComp[] = validLiveComps.map((comp) => ({
      ...comp,
      core_units: enrichCompUnits(
        Array.isArray(comp.core_units) ? comp.core_units : [],
        championMap,
        itemMap
      ),
      core_traits: enrichCoreTraits(
        Array.isArray(comp.core_traits) ? comp.core_traits : [],
        traitMap
      ),
      board_positioning: enrichBoardPositioning(
        Array.isArray(comp.board_positioning) ? comp.board_positioning : [],
        championMap,
        itemMap
      ),
    }));

    return { comps: sortComps(enriched), isLiveDb: true };
  } catch {
    return { comps: enrichBaselineComps(TFT18_BASELINE_COMPS, activeSetId), isLiveDb: false };
  }
}

// ─── Page Component ──────────────────────────────────────────────────────────

export default async function HomePage() {
  const { comps, isLiveDb } = await getMetaComps();
  const totalMatchesSampled = comps.reduce((acc, c) => acc + (c.games_count || 0), 0);

  return (
    <div className="space-y-4">
      {/* ── Single-Row Compact Telemetry Header (py-3) ── */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold tracking-tight text-[var(--text-primary)] truncate">
            Bảng Xếp Hạng Đội Hình Meta ĐTCL
          </h1>
          <p className="text-xs text-[var(--text-secondary)] truncate">
            Dữ liệu Rank Thách Đấu từ 4 khu vực (VN2, KR, NA1, EUW1) • Gom cụm Jaccard
          </p>
        </div>

        {/* Precision Telemetry Badges */}
        <div className="flex items-center gap-3 bg-[var(--bg-slot)] px-3 py-1.5 rounded-md border border-[var(--border-subtle)] shrink-0 self-start sm:self-auto tabular-nums">
          <div>
            <div className="text-[10px] text-[var(--text-muted)] font-semibold uppercase tracking-wider">
              Trận
            </div>
            <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)] flex items-center gap-1">
              <Activity className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
              <span>{totalMatchesSampled.toLocaleString()}</span>
            </div>
          </div>

          <div className="w-px h-5 bg-[var(--border-subtle)]" />

          <div>
            <div className="text-[10px] text-[var(--text-muted)] font-semibold uppercase tracking-wider">
              Nguồn
            </div>
            <div className="text-xs font-semibold flex items-center gap-1">
              {isLiveDb ? (
                <>
                  <ShieldCheck className="w-3.5 h-3.5 text-[var(--tier-c)] shrink-0" />
                  <span style={{ color: 'var(--tier-c)' }}>Trực Tiếp</span>
                </>
              ) : (
                <>
                  <Database className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                  <span className="text-[var(--accent-primary)]">Mùa 18</span>
                </>
              )}
            </div>
          </div>

          <div className="w-px h-5 bg-[var(--border-subtle)]" />

          <div>
            <div className="text-[10px] text-[var(--text-muted)] font-semibold uppercase tracking-wider">
              Đội Hình
            </div>
            <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
              {comps.length}
            </div>
          </div>
        </div>
      </div>

      {/* ── Filter + Comp List (High-Density Client Component) ──────── */}
      <CompListClient comps={comps} />
    </div>
  );
}
