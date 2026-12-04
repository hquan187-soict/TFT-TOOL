import {
  ChampionMechanic,
  ChampionStats,
  MetaComp,
  StaticEntity,
} from '@/types/tft';

/**
 * Strips duplicate description, telemetry-relation, and unlock-condition keys from
 * `StaticEntity` payloads serialized into the global `RootLayout` `<AppShell>` shell.
 * Keeps `stats.ability` intact so `UnitTooltipCard` renders full champion telemetry.
 */
export function compactStaticEntityForShell(entity: StaticEntity): StaticEntity {
  const mechRecord = entity.mechanics as unknown as Record<string, unknown> | undefined;
  const statsRecord = entity.stats as unknown as Record<string, unknown> | undefined;

  let nextStats: Partial<ChampionStats> = entity.stats;
  if (statsRecord && typeof statsRecord === 'object') {
    const clonedStats: Record<string, unknown> = { ...statsRecord };
    const hasMechDescVi =
      typeof mechRecord?.desc_vi === 'string' && mechRecord.desc_vi.trim().length > 0;
    const hasMechDescEn =
      typeof mechRecord?.desc_en === 'string' && mechRecord.desc_en.trim().length > 0;

    if (hasMechDescVi) {
      delete clonedStats.descriptionVi;
    }
    if (hasMechDescEn) {
      delete clonedStats.descriptionEn;
    }
    if (mechRecord && 'top_relations' in mechRecord && mechRecord.top_relations !== undefined) {
      delete clonedStats.top_relations;
    }
    nextStats = clonedStats as Partial<ChampionStats>;
  }

  let nextMechanics: ChampionMechanic = entity.mechanics;
  if (mechRecord && typeof mechRecord === 'object') {
    const clonedMech: Record<string, unknown> = { ...mechRecord };
    if (
      typeof clonedMech.unlockCondition_vi === 'string' &&
      clonedMech.unlockCondition_vi.trim().length > 0
    ) {
      delete clonedMech.unlockConditionVi;
    }
    if (
      typeof clonedMech.unlockCondition_en === 'string' &&
      clonedMech.unlockCondition_en.trim().length > 0
    ) {
      delete clonedMech.unlockCondition;
    }
    nextMechanics = clonedMech as unknown as ChampionMechanic;
  }

  return {
    ...entity,
    stats: nextStats,
    mechanics: nextMechanics,
  };
}

/**
 * Slims `MetaComp` payloads passed to `RootLayout` `<AppShell>` (`CommandPalette`,
 * `UnitTooltipCard`, `ItemTooltipCard`) by removing `board_positioning` and heavy guide notes
 * while retaining full comp arrays on the dedicated homepage route.
 */
export function compactMetaCompForShell(comp: MetaComp): MetaComp {
  const guide = comp.guide_notes;
  return {
    comp_signature: comp.comp_signature,
    set_id: comp.set_id,
    patch: comp.patch,
    custom_name: comp.custom_name,
    tier_override: comp.tier_override,
    avg_placement: comp.avg_placement,
    top4_rate: comp.top4_rate,
    win_rate: comp.win_rate,
    games_count: comp.games_count,
    is_pinned: comp.is_pinned,
    regions_seen: comp.regions_seen ?? [],
    updated_at: comp.updated_at,
    core_traits: comp.core_traits ?? [],
    core_units: (comp.core_units ?? []).map((u) => ({
      champion_id: u.champion_id,
      name: u.name,
      cost: u.cost,
      icon_url: u.icon_url,
      star_level: u.star_level,
      is_carry: u.is_carry,
      is_main_tank: u.is_main_tank,
      bis_items: u.bis_items ?? [],
    })),
    board_positioning: [],
    guide_notes: {
      playstyle: guide?.playstyle ?? 'Fast 8',
      category: guide?.category,
      custom_name_en: guide?.custom_name_en,
      is_spicy: guide?.is_spicy,
      vietnamese_tips: [],
      ...(guide?.live
        ? {
            live: {
              source: guide.live.source,
              ...(guide.live.daily_tier ? { daily_tier: guide.live.daily_tier } : {}),
              ...(guide.live.owned ? { owned: guide.live.owned } : {}),
            },
          }
        : {}),
    },
  };
}
