
import type { BuildRankBand, ChampionBuildFilters, ChampionBuildScope, RankBandFilter } from '@/types/tft';

export const RANK_OPTIONS: RankBandFilter[] = ['master_plus', 'diamond_plus', 'emerald_plus', 'platinum_plus', 'gold_plus'];
const BANDS: BuildRankBand[] = ['master_plus', 'diamond', 'emerald', 'platinum', 'gold'];
export const DAY_OPTIONS = [1, 3, 7, 'all'] as const;

const RANK_LABELS: Record<RankBandFilter, [string, string]> = {
  master_plus: ['Cao Thủ+', 'Master+'], diamond_plus: ['Kim Cương+', 'Diamond+'],
  emerald_plus: ['Lục Bảo+', 'Emerald+'], platinum_plus: ['Bạch Kim+', 'Platinum+'], gold_plus: ['Vàng+', 'Gold+'],
};

export function rankLabel(rank: RankBandFilter, isEn: boolean): string {
  return RANK_LABELS[rank][Number(isEn)];
}

export function rankFloor(raw?: string): RankBandFilter {
  if (raw === 'master') return 'master_plus';
  if (raw === 'gold') return 'gold_plus';
  return 'emerald_plus';
}

export function rankOptions(floor: RankBandFilter): RankBandFilter[] {
  return RANK_OPTIONS.slice(0, RANK_OPTIONS.indexOf(floor) + 1);
}

export function bandsForRank(rank: RankBandFilter, floor: RankBandFilter): BuildRankBand[] {
  const selected = BANDS.slice(0, RANK_OPTIONS.indexOf(rank) + 1);
  if (rank === floor && (rank === 'emerald_plus' || rank === 'gold_plus')) selected.push('unknown');
  return selected;
}

export function startDateForDays(latestDate: string, days: ChampionBuildFilters['days']): string | undefined {
  if (!latestDate || days === 'all') return undefined;
  const date = new Date(latestDate + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() - days + 1);
  return date.toISOString().slice(0, 10);
}

export type BuildSearchParams = Record<string, string | string[] | undefined>;

export function parseBuildScope(
  params: BuildSearchParams, scopes: readonly ChampionBuildScope[], activePatch: string, floor: RankBandFilter,
): ChampionBuildFilters {
  const defaultPatch = scopes.find(scope => scope.key === activePatch)?.key ?? activePatch;
  const rawPatch = typeof params.patch === 'string' ? params.patch.toUpperCase() : '';
  const patch = scopes.find(scope => scope.key.toUpperCase() === rawPatch)?.key ?? defaultPatch;
  const days = DAY_OPTIONS.find(value => String(value) === params.days) ?? 3;
  const rank = rankOptions(floor).find(value => value === params.rank) ?? floor;
  return { patch, days, rank };
}

export function patchLabel(scope: ChampionBuildScope, isEn: boolean) {
  return scope.label ?? (scope.basePatch + (isEn ? ' (all releases)' : ' (toàn bộ)'));
}

export function copyLabel(name: string, copy: number, isEn: boolean) {
  if (copy < 2) return name;
  return isEn ? (copy === 2 ? '2nd ' : '3rd ') + name : copy + ' × ' + name;
}
