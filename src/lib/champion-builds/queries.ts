
import 'server-only';

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { unstable_cache } from 'next/cache';
import type { BuildContext, ChampionBuildDailyRow, ChampionBuildFilters, ChampionBuildScope, RankBandFilter } from '@/types/tft';
import { getDataPatch } from '@/lib/sync/sync-status';
import { getPatchReleases, getReleaseForDay } from '@/lib/config/set';
import { getSupabaseClient } from '@/lib/supabase/client';
import { bandsForRank, parseBuildScope, rankFloor, startDateForDays, type BuildSearchParams } from './labels';
import {
  average, buildRows, conservativeScore, countsOf, itemChampionRow, mergeDailyRows, mergeSummaries,
  popularItemIds, STARS, sumCounts, TOTALS_ID, withTiers,
} from './merge';

type ListRow = Pick<ChampionBuildDailyRow, 'champion_id' | 'instances' | 'sum_place' | 'top4' | 'top1' | 'matches' | 'items'>;
type ScopeRow = Pick<ChampionBuildDailyRow, 'base_patch' | 'patch_label' | 'stat_date' | 'updated_at'>;
const CACHE_OPTIONS = { tags: ['champion-builds'], revalidate: 3600 };
// PostgREST returns at most 1,000 rows per request by default; fewer round trips on a cache miss.
const PAGE_SIZE = 1000;
const LIST_COLUMNS = 'base_patch,patch_label,stat_date,champion_id,instances,sum_place,top4,top1,matches,items';

function fixtureEnabled() {
  return process.env.NODE_ENV !== 'production' && process.env.CHAMPION_BUILDS_FIXTURE === '1';
}

async function fixtureRows(setId: string): Promise<ChampionBuildDailyRow[]> {
  const raw = await readFile(path.join(process.cwd(), 'scripts/fixtures/champion-builds/daily.json'), 'utf8');
  return (JSON.parse(raw) as ChampionBuildDailyRow[]).filter(row => row.set_id === setId);
}

interface ReadOptions {
  scope?: ChampionBuildScope;
  filters?: ChampionBuildFilters;
  floor?: RankBandFilter;
  champions?: string[];
}

async function readRows<T>(setId: string, columns: string, options: ReadOptions) {
  const { scope, filters, floor, champions } = options;
  const bands = filters && floor ? bandsForRank(filters.rank, floor) : null;
  const since = scope && filters ? startDateForDays(scope.latestDate, filters.days) : undefined;
  // Older runs assigned all masked games to the launch patch. Exclude stale rows without rewriting history.
  const tracked = getPatchReleases(setId).length > 0;
  const valid = (row: Pick<ScopeRow, 'base_patch' | 'patch_label' | 'stat_date'>) => {
    if (!tracked) return true;
    const release = getReleaseForDay(setId, row.stat_date);
    return release && release.basePatch === row.base_patch && release.label === row.patch_label;
  };
  if (fixtureEnabled()) {
    return (await fixtureRows(setId)).filter(row => valid(row) &&
      (!champions || champions.includes(row.champion_id)) &&
      (!scope || (row.base_patch === scope.basePatch && (!scope.label || row.patch_label === scope.label))) &&
      (!bands || bands.includes(row.rank_band)) && (!since || row.stat_date >= since)) as T[];
  }
  const db = getSupabaseClient();
  if (!db) return [];
  const rows: T[] = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    let query = db.from('champion_build_daily').select(columns).eq('set_id', setId);
    if (scope) {
      query = query.eq('base_patch', scope.basePatch);
      if (scope.label) query = query.eq('patch_label', scope.label);
    }
    if (bands) query = query.in('rank_band', bands);
    if (since) query = query.gte('stat_date', since);
    if (champions) query = query.in('champion_id', champions);
    const { data, error } = await query.order('stat_date').order('patch_label').order('rank_band')
      .order('champion_id').range(offset, offset + PAGE_SIZE - 1);
    if (error?.code === 'PGRST205' || error?.code === '42P01') return [];
    if (error) throw new Error('Champion Builds query failed: ' + error.message);
    if (data) rows.push(...(data as unknown as (T & ScopeRow)[]).filter(valid));
    if (!data || data.length < PAGE_SIZE) return rows;
  }
}

function keepLatest(scopes: Map<string, ChampionBuildScope>, key: string, label: string | null, row: ScopeRow) {
  const previous = scopes.get(key);
  scopes.set(key, {
    key, label, basePatch: row.base_patch,
    latestDate: row.stat_date > (previous?.latestDate ?? '') ? row.stat_date : previous!.latestDate,
    updatedAt: row.updated_at > (previous?.updatedAt ?? '') ? row.updated_at : previous!.updatedAt,
  });
}

async function readScopes(setId: string, current: string) {
  const rows = await readRows<ScopeRow>(setId, 'base_patch,patch_label,stat_date,updated_at', { champions: [TOTALS_ID] });
  const scopes = new Map<string, ChampionBuildScope>();
  for (const row of rows) {
    if (row.patch_label !== 'transition') keepLatest(scopes, row.patch_label, row.patch_label, row);
    keepLatest(scopes, row.base_patch + '-all', null, row);
  }
  if (!scopes.has(current)) {
    scopes.set(current, { key: current, label: current, basePatch: current.replace(/[B-Z]$/, ''), latestDate: '', updatedAt: '' });
  }
  return [...scopes.values()].sort((a, b) => b.latestDate.localeCompare(a.latestDate) ||
    b.key.localeCompare(a.key, 'en', { numeric: true }));
}

const cachedScopes = unstable_cache(readScopes, ['champion-build-scopes'], CACHE_OPTIONS);
export async function getBuildScopes(setId: string, dataPatch?: string) {
  const patch = dataPatch ?? await getDataPatch(setId);
  return fixtureEnabled() ? readScopes(setId, patch) : cachedScopes(setId, patch);
}

export async function getBuildContext(setId: string, params: BuildSearchParams): Promise<BuildContext> {
  const patch = await getDataPatch(setId);
  const scopes = await getBuildScopes(setId, patch);
  const floor = rankFloor(process.env.SEED_RANK_FLOOR ?? process.env.NEXT_PUBLIC_SEED_RANK_FLOOR);
  return { scopes, floor, filters: parseBuildScope(params, scopes, patch, floor) };
}

function readOptions(context: BuildContext, champions?: string[]): ReadOptions {
  return { scope: context.scopes.find(scope => scope.key === context.filters.patch),
    filters: context.filters, floor: context.floor, champions };
}

async function readSummaries(setId: string, options: ReadOptions) {
  const rows = await readRows<ListRow>(setId, LIST_COLUMNS, options);
  return mergeSummaries(rows).map(({ items, ...row }) => ({ ...row, popularItems: popularItemIds(items) }));
}

async function readDetails(setId: string, options: ReadOptions) {
  const rows = await readRows<ChampionBuildDailyRow>(setId, '*', options);
  const totals = rows.filter(row => row.champion_id === TOTALS_ID);
  const champions = rows.filter(row => row.champion_id !== TOTALS_ID);
  const series = [...new Set(champions.map(row => row.stat_date))].sort().map(date => ({
    date,
    counts: sumCounts(champions.filter(row => row.stat_date === date).map(countsOf)),
    matches: totals.filter(row => row.stat_date === date).reduce((count, row) => count + row.matches, 0),
  }));
  return {
    merged: mergeDailyRows(champions), series,
    matches: totals.reduce((count, row) => count + row.matches, 0),
    boards: totals.reduce((count, row) => count + row.instances, 0),
  };
}

async function readItemUsage(setId: string, options: ReadOptions, itemId: string) {
  const rows = await readRows<ListRow>(setId, LIST_COLUMNS, options);
  const totals = rows.filter(row => row.champion_id === TOTALS_ID);
  const pickedRows = rows.filter(row => row.champion_id !== TOTALS_ID).map(row => ({
    ...row, items: row.items.filter(([id]) => id === itemId),
  }));
  const usage = mergeSummaries(pickedRows).flatMap(summary => {
    const row = itemChampionRow(summary, itemId);
    return row ? [row] : [];
  });
  return {
    usage: withTiers(usage),
    counts: sumCounts(usage.map(row => row.counts)),
    matches: totals.reduce((count, row) => count + row.matches, 0),
    boards: totals.reduce((count, row) => count + row.instances, 0),
  };
}

const cachedSummaries = unstable_cache(readSummaries, ['champion-build-summaries'], CACHE_OPTIONS);
const cachedDetails = unstable_cache(readDetails, ['champion-build-detail'], CACHE_OPTIONS);
const cachedItems = unstable_cache(readItemUsage, ['champion-build-item'], CACHE_OPTIONS);

export function getChampionSummaries(setId: string, context: BuildContext) {
  return (fixtureEnabled() ? readSummaries : cachedSummaries)(setId, readOptions(context));
}

export function getChampionDetailRows(setId: string, championId: string, context: BuildContext) {
  return (fixtureEnabled() ? readDetails : cachedDetails)(setId, readOptions(context, [championId, TOTALS_ID]));
}

export function getItemUsage(setId: string, itemId: string, context: BuildContext) {
  return (fixtureEnabled() ? readItemUsage : cachedItems)(setId, readOptions(context), itemId);
}

export function getPreviousBuildContext(setId: string, context: BuildContext): BuildContext | null {
  const current = context.scopes.find(scope => scope.key === context.filters.patch);
  if (!current?.label) return null;
  const officialLabels = getPatchReleases(setId).map(release => release.label);
  const index = officialLabels.indexOf(current.label);
  const previous = officialLabels[index - 1];
  if (index <= 0 || !context.scopes.some(scope => scope.key === previous)) return null;
  return { ...context, filters: { ...context.filters, patch: previous } };
}

export async function getFloatingChampionBuilds(setId: string, id: string) {
  const context = await getBuildContext(setId, {});
  const { merged } = await getChampionDetailRows(setId, id, context);
  return {
    hasData: merged.counts[0] > 0,
    builds: buildRows(merged, { stars: STARS, sizes: [3], artifacts: true, items: [], categories: {} })
      .filter(row => row.counts[0] >= 3)
      .sort((a, b) => conservativeScore(a) - conservativeScore(b)).slice(0, 3)
      .map(row => ({ itemIds: row.itemIds, avg: average(row.counts), count: row.counts[0] })),
  };
}
