import type {
  CompLiveStats,
  DailyTierList,
  MetaComp,
} from '@/types/tft';
import { getBaselineComps } from '@/lib/data/baseline-comps';
import { attachReferenceGuides } from '@/lib/meta/attach-reference-guides';

export const OUTDATED_MOCK_SIGNATURES = new Set([
  'corki-rumble-gangplank-vi',
  'silco-sevika-singed-warwick',
]);

/**
 * Composes display-ready `MetaComp[]` from a `DailyTierList` and existing `meta_comps` rows.
 * - S/A entries use the live-patch `meta_comps` row (keeping admin edits), else `entry.comp`.
 * - Peak `admin_watch` entries prefer the admin row from `allComps` (any patch), else `entry.comp`.
 * - Other Peak entries use their `entry.comp` snapshot.
 */
export function composeDailyTierComps(
  list: DailyTierList,
  liveComps: MetaComp[],
  allComps: MetaComp[]
): MetaComp[] {
  const liveBySig = new Map<string, MetaComp>();
  for (const comp of liveComps) {
    if (comp.comp_signature && !liveBySig.has(comp.comp_signature)) {
      liveBySig.set(comp.comp_signature, comp);
    }
  }

  const adminBySig = new Map<string, MetaComp>();
  for (const comp of allComps) {
    if (!comp.comp_signature) continue;
    const prev = adminBySig.get(comp.comp_signature);
    if (!prev || (comp.guide_notes?.peak_watch && !prev.guide_notes?.peak_watch)) {
      adminBySig.set(comp.comp_signature, comp);
    }
  }

  const out: MetaComp[] = [];
  for (const entry of list.entries) {
    let base: MetaComp | undefined;
    if (entry.tier === 'Peak') {
      base =
        entry.peak?.kind === 'admin_watch'
          ? adminBySig.get(entry.comp_signature) ?? entry.comp
          : entry.comp;
    } else {
      base = liveBySig.get(entry.comp_signature) ?? entry.comp;
    }

    if (!base) continue;

    const existingLive: CompLiveStats = base.guide_notes?.live ?? { source: 'ai_live' };
    const nextLive: CompLiveStats = {
      ...existingLive,
      daily_tier: entry.tier,
      daily_rank: entry.rank,
      ...(typeof entry.days_in_list === 'number' ? { days_in_list: entry.days_in_list } : {}),
      ...(entry.tier === 'Peak' && entry.peak ? { peak: entry.peak } : {}),
    };

    const nextComp: MetaComp = {
      ...base,
      guide_notes: {
        ...base.guide_notes,
        live: nextLive,
      },
    };

    if (entry.tier === 'Peak' && entry.peak?.evidence) {
      const ev = entry.peak.evidence;
      nextComp.games_count = ev.boards;
      nextComp.avg_placement = ev.avg_placement;
      if (typeof ev.top4_rate === 'number') {
        nextComp.top4_rate = ev.top4_rate;
      }
      if (typeof ev.win_rate === 'number') {
        nextComp.win_rate = ev.win_rate;
      }
    }

    out.push(nextComp);
  }

  return out;
}

function dedupeBySignature(comps: MetaComp[]): MetaComp[] {
  const seen = new Set<string>();
  const out: MetaComp[] = [];
  for (const comp of comps) {
    const sig = comp?.comp_signature;
    if (!sig || seen.has(sig)) continue;
    seen.add(sig);
    out.push(comp);
  }
  return out;
}

export interface SelectDisplayCompsOptions {
  patchLabel: string;
  matchCount: number;
  dailyTierList?: DailyTierList | null;
  activeSetId: string;
}

export interface SelectDisplayCompsResult {
  comps: MetaComp[];
  hasRankedComps: boolean;
  hasDailyTierList: boolean;
}

/**
 * Single source of truth for selecting active `meta_comps` across `/`, `/tier-list`,
 * `/items`, and `CommandPalette`, deduplicated by `comp_signature`.
 */
export function selectDisplayComps(
  rawComps: MetaComp[],
  options: SelectDisplayCompsOptions
): SelectDisplayCompsResult {
  const { patchLabel, matchCount, dailyTierList, activeSetId } = options;
  const isSet19 = activeSetId.toUpperCase().includes('19');

  const cleaned = dedupeBySignature(
    rawComps.filter(
      (comp) =>
        comp &&
        Boolean(comp.comp_signature) &&
        !OUTDATED_MOCK_SIGNATURES.has(comp.comp_signature) &&
        (!isSet19 || !/^tft18-/i.test(comp.comp_signature))
    )
  );

  const rankedComps = cleaned.filter(
    (comp) => comp.patch === patchLabel && comp.games_count > 0
  );
  const hasRankedComps = matchCount > 0 && rankedComps.length > 0;
  const referenceComps = cleaned.filter((comp) => /pbe/i.test(comp.patch));

  const dailyComps =
    dailyTierList && hasRankedComps
      ? composeDailyTierComps(dailyTierList, rankedComps, cleaned)
      : [];
  const hasDailyTierList = dailyComps.length > 0;

  const selected = hasDailyTierList
    ? attachReferenceGuides(dailyComps, referenceComps)
    : hasRankedComps
      ? attachReferenceGuides(rankedComps, referenceComps)
      : referenceComps.length > 0
        ? referenceComps
        : getBaselineComps(activeSetId);

  return {
    comps: dedupeBySignature(selected),
    hasRankedComps,
    hasDailyTierList,
  };
}
