'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  EntityTelemetry,
  MetaComp,
  StaticEntity,
} from '@/types/tft';
import { CompCard, deriveCompTier } from './CompCard';
import {
  MetaFilterState,
  MetaFilterToolbar,
  ModeFilter,
  RegionFilter,
  SortOption,
  TierFilter,
} from './MetaFilterToolbar';
import { MetaChangelogStrip } from './MetaChangelogStrip';
import { getMetaChangelog, MetaTierShift } from '@/data/meta-changelog';
import { ChevronDown, ChevronUp, Layers, RotateCcw, SearchX } from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';
import { usePinnedComps } from '@/contexts/PinnedCompsContext';
import { useOptionalEntityTooltip } from '@/contexts/EntityTooltipContext';
import {
  createEntityResolverIndex,
  EntityResolverIndex,
  generateBilingualCompTitle,
  resolveItem,
  resolveTrait,
  resolveUnit,
} from '@/lib/adapters/entity-resolver';

export type CompDataSource = 'live_crawler' | 'pbe_curated';

export interface CompListClientProps {
  comps: MetaComp[];
  staticEntities?: StaticEntity[];
  entityTelemetry?: EntityTelemetry[];
  lastUpdated: string | null;
  totalGamesAnalyzed: number;
  patchLabel: string;
  activeSetId: string;
  dataSource?: CompDataSource;
}

export interface CompSearchHaystack {
  raw: string;
  folded: string;
}

const PAGE_SIZE = 10;

// ─── Pure Classification, Search & Sort Helpers ──────────────────────────────

export function normalizeSearchFold(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

export function computeIsSpicy(comp: MetaComp): boolean {
  const rawTier = (comp.tier_override || '').trim().toUpperCase();
  if (
    rawTier === 'SPECIAL' ||
    rawTier === 'SPICY' ||
    rawTier === 'DỊ' ||
    rawTier === 'DI' ||
    rawTier === 'PEAK'
  ) {
    return true;
  }
  if (comp.guide_notes?.is_spicy) {
    return true;
  }
  const sig = (comp.comp_signature || '').toLowerCase();
  const name = (comp.custom_name || '').toLowerCase();
  if (sig.includes('spicy') || name.includes('bài dị')) {
    return true;
  }
  return false;
}

export { deriveCompTier };

export function computeHotMetaSignatures(comps: MetaComp[]): Set<string> {
  const top3 = [...comps]
    .filter((comp) => Number(comp.avg_placement) <= 3.85)
    .sort((a, b) => (Number(b.games_count) || 0) - (Number(a.games_count) || 0))
    .slice(0, 3);

  return new Set(top3.map((comp) => comp.comp_signature));
}

function pushToken(tokens: Set<string>, value?: string | null): void {
  if (!value || typeof value !== 'string') return;
  const trimmed = value.trim().toLowerCase();
  if (trimmed) {
    tokens.add(trimmed);
  }
}

export function buildCompSearchHaystack(
  comp: MetaComp,
  index: EntityResolverIndex
): CompSearchHaystack {
  const tokens = new Set<string>();

  pushToken(tokens, comp.comp_signature);
  pushToken(tokens, comp.custom_name);
  pushToken(tokens, comp.guide_notes?.custom_name_en);

  const generated = generateBilingualCompTitle(
    comp.core_traits || [],
    comp.core_units || [],
    index
  );
  pushToken(tokens, generated.vi);
  pushToken(tokens, generated.en);

  const addItemTokens = (rawItem: string) => {
    pushToken(tokens, rawItem);
    const resolvedItem = resolveItem(rawItem, { index });
    if (resolvedItem) {
      pushToken(tokens, resolvedItem.id);
      pushToken(tokens, resolvedItem.nameVi);
      pushToken(tokens, resolvedItem.nameEn);
    }
  };

  for (const unit of comp.core_units || []) {
    pushToken(tokens, unit.champion_id);
    pushToken(tokens, unit.name);
    const resolvedUnit =
      resolveUnit(unit.champion_id, { index }) ??
      (unit.name ? resolveUnit(unit.name, { index }) : null);
    if (resolvedUnit) {
      pushToken(tokens, resolvedUnit.id);
      pushToken(tokens, resolvedUnit.nameVi);
      pushToken(tokens, resolvedUnit.nameEn);
    }

    for (const rawItem of unit.bis_items || []) {
      addItemTokens(rawItem);
    }
  }

  for (const trait of comp.core_traits || []) {
    pushToken(tokens, trait.trait_id);
    pushToken(tokens, trait.name);
    const resolvedTrait =
      resolveTrait(trait.trait_id, { index }) ??
      (trait.name ? resolveTrait(trait.name, { index }) : null);
    if (resolvedTrait) {
      pushToken(tokens, resolvedTrait.id);
      pushToken(tokens, resolvedTrait.nameVi);
      pushToken(tokens, resolvedTrait.nameEn);
    }
  }

  for (const pos of comp.board_positioning || []) {
    pushToken(tokens, pos.champion_id);
    const resolvedUnit = resolveUnit(pos.champion_id, { index });
    if (resolvedUnit) {
      pushToken(tokens, resolvedUnit.nameVi);
      pushToken(tokens, resolvedUnit.nameEn);
    }
    for (const rawItem of pos.items || []) {
      addItemTokens(rawItem);
    }
  }

  const raw = Array.from(tokens).join(' | ');
  const folded = normalizeSearchFold(raw);
  return { raw, folded };
}

const SHIFT_STOP_WORDS = new Set([
  'tft19',
  'tft18',
  'lv',
  'lv11',
  'level',
  'cap',
  '7g',
  '7',
  'vang',
  'cost',
  'va',
]);

export function resolveChangelogShiftQuery(
  shift: MetaTierShift,
  comps: MetaComp[],
  haystackMap: Map<string, CompSearchHaystack>,
  language: 'vi' | 'en'
): string {
  const exact = comps.find((c) => c.comp_signature === shift.compSignature);
  if (exact) {
    const title =
      language === 'en'
        ? exact.guide_notes?.custom_name_en || exact.custom_name
        : exact.custom_name || exact.guide_notes?.custom_name_en;
    if (title && title.trim()) return title.trim();
    return exact.comp_signature;
  }

  const rawTokens = [
    ...shift.compSignature.split(/[-_\s]+/),
    ...shift.nameVi.split(/[\s&/(),]+/),
    ...shift.nameEn.split(/[\s&/(),]+/),
  ]
    .map((tok) => normalizeSearchFold(tok))
    .filter((tok) => tok.length >= 3 && !SHIFT_STOP_WORDS.has(tok));

  const uniqueTokens = Array.from(new Set(rawTokens));

  let bestComp: MetaComp | null = null;
  let bestScore = 0;
  let bestHitToken = '';

  for (const comp of comps) {
    const haystack = haystackMap.get(comp.comp_signature);
    if (!haystack) continue;
    let score = 0;
    let hitTok = '';
    for (const tok of uniqueTokens) {
      if (haystack.folded.includes(tok)) {
        score += 1;
        if (!hitTok || tok.length > hitTok.length) {
          hitTok = tok;
        }
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestComp = comp;
      bestHitToken = hitTok;
    }
  }

  if (bestComp) {
    const title =
      language === 'en'
        ? bestComp.guide_notes?.custom_name_en || bestComp.custom_name
        : bestComp.custom_name || bestComp.guide_notes?.custom_name_en;
    if (title && title.trim()) return title.trim();
    if (bestHitToken) return bestHitToken;
    return bestComp.comp_signature;
  }

  // Fallback: single most informative token that still matches at least one comp, or primary unit keyword
  for (const tok of uniqueTokens) {
    if (comps.some((c) => haystackMap.get(c.comp_signature)?.folded.includes(tok))) {
      return tok;
    }
  }

  return (language === 'en' ? shift.nameEn : shift.nameVi).split('&')[0].trim();
}

export function matchesCompSearch(
  haystack: CompSearchHaystack | undefined,
  rawQuery: string
): boolean {
  const qLower = rawQuery.trim().toLowerCase();
  if (!qLower) return true;
  if (!haystack) return false;

  const qFolded = normalizeSearchFold(qLower);
  if (qLower !== qFolded) {
    return haystack.raw.includes(qLower);
  }
  return haystack.raw.includes(qLower) || haystack.folded.includes(qFolded);
}

export function filterAndSortComps(params: {
  comps: MetaComp[];
  filters: MetaFilterState;
  haystackMap: Map<string, CompSearchHaystack>;
  isPinnedFn: (signature: string) => boolean;
  resolverIndex?: EntityResolverIndex;
}): MetaComp[] {
  const { comps, filters, haystackMap, isPinnedFn, resolverIndex } = params;

  const filtered = comps.filter((comp) => {
    if (filters.tier !== 'all') {
      if (filters.tier === 'spicy' || filters.tier === 'SPECIAL') {
        if (deriveCompTier(comp) !== 'SPECIAL' && !computeIsSpicy(comp)) {
          return false;
        }
      } else if (deriveCompTier(comp) !== filters.tier) {
        return false;
      }
    }

    if (filters.region !== 'all' && !comp.regions_seen?.includes(filters.region)) {
      return false;
    }

    if (filters.mode === 'spicy' && deriveCompTier(comp) !== 'SPECIAL' && !computeIsSpicy(comp)) {
      return false;
    }

    if (
      filters.mode === 'pinned' &&
      !isPinnedFn(comp.comp_signature)
    ) {
      return false;
    }

    const sig = (comp.comp_signature || '').toLowerCase();
    const ps = (comp.guide_notes?.playstyle || '').toLowerCase();
    const cat = (comp.guide_notes?.category || '').toLowerCase();
    const name = (comp.custom_name || '').toLowerCase();

    if (filters.mode === 'hero_augment') {
      const isHero =
        cat === 'hero_augment' ||
        sig.includes('hero') ||
        name.includes('lõi anh hùng') ||
        ps.includes('hero');
      if (!isHero) return false;
    }

    if (filters.mode === 'reroll_1g') {
      const isReroll1g =
        cat === 'reroll_1g' ||
        sig.includes('reroll-1g') ||
        ps.includes('roll 5') ||
        ps.includes('roll lvl 5') ||
        ps.includes('reroll 1');
      if (!isReroll1g) return false;
    }

    if (filters.mode === 'reroll_2g') {
      const isReroll2g =
        cat === 'reroll_2g' ||
        sig.includes('reroll-2g') ||
        ps.includes('roll 6') ||
        ps.includes('roll lvl 6') ||
        ps.includes('reroll 2');
      if (!isReroll2g) return false;
    }

    if (filters.mode === 'reroll_3g') {
      const isReroll3g =
        cat === 'reroll_3g' ||
        sig.includes('reroll-3g') ||
        ps.includes('roll 7') ||
        ps.includes('roll lvl 7') ||
        ps.includes('reroll 3');
      if (!isReroll3g) return false;
    }

    if (filters.mode === 'fast8') {
      const isFast8 =
        cat === 'fast_8' ||
        sig.includes('fast8') ||
        (ps.includes('fast 8') && !ps.includes('fast 9') && !sig.includes('exodia'));
      if (!isFast8) return false;
    }

    if (filters.mode === 'fast9') {
      const isFast9 =
        cat === 'exodia_fast9_10' ||
        sig.includes('fast9') ||
        sig.includes('exodia') ||
        ps.includes('fast 9') ||
        ps.includes('fast 10') ||
        ps.includes('lên 9') ||
        ps.includes('exodia');
      if (!isFast9) return false;
    }

    if (filters.mode === 'cost7') {
      const hasCost7 =
        comp.core_units?.some((u) => {
          if (u.cost === 7) return true;
          if (!resolverIndex) return false;
          const resolved =
            resolveUnit(u.champion_id, { index: resolverIndex }) ??
            (u.name ? resolveUnit(u.name, { index: resolverIndex }) : null);
          return resolved?.cost === 7;
        }) ||
        comp.board_positioning?.some((p) => {
          if (p.cost === 7) return true;
          if (!resolverIndex) return false;
          return resolveUnit(p.champion_id, { index: resolverIndex })?.cost === 7;
        });
      if (!hasCost7) return false;
    }

    if (filters.mode === 'unlock') {
      const hasUnlock =
        Boolean(comp.guide_notes?.unlock_chains && comp.guide_notes.unlock_chains.length > 0) ||
        Boolean(
          comp.core_units?.some((u) => {
            if (u.is_locked || (u.mechanic_badge && u.mechanic_badge.includes('Khóa'))) {
              return true;
            }
            if (!resolverIndex) return false;
            const resolved =
              resolveUnit(u.champion_id, { index: resolverIndex }) ??
              (u.name ? resolveUnit(u.name, { index: resolverIndex }) : null);
            return Boolean(
              resolved?.entity?.mechanics &&
                'isLocked' in resolved.entity.mechanics &&
                resolved.entity.mechanics.isLocked
            );
          })
        );
      if (!hasUnlock) return false;
    }

    if (filters.search.trim()) {
      const haystack = haystackMap.get(comp.comp_signature);
      if (!matchesCompSearch(haystack, filters.search)) {
        return false;
      }
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (filters.sort) {
      case 'pick_rate': {
        const diff = (Number(b.games_count) || 0) - (Number(a.games_count) || 0);
        return diff !== 0 ? diff : Number(a.avg_placement) - Number(b.avg_placement);
      }
      case 'win_rate': {
        const diff = (Number(b.win_rate) || 0) - (Number(a.win_rate) || 0);
        return diff !== 0 ? diff : Number(a.avg_placement) - Number(b.avg_placement);
      }
      case 'top4_rate': {
        const diff = (Number(b.top4_rate) || 0) - (Number(a.top4_rate) || 0);
        return diff !== 0 ? diff : Number(a.avg_placement) - Number(b.avg_placement);
      }
      case 'avg_placement':
      default: {
        const diff = Number(a.avg_placement) - Number(b.avg_placement);
        return diff !== 0
          ? diff
          : (Number(b.games_count) || 0) - (Number(a.games_count) || 0);
      }
    }
  });
}

// ─── Deterministic Telemetry Time Formatter ──────────────────────────────────

function formatLastUpdated(
  iso: string | null,
  language: 'vi' | 'en',
  isMounted: boolean
): string {
  if (!iso) {
    return language === 'vi' ? 'Dữ liệu nền' : 'Baseline';
  }

  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) {
    return language === 'vi' ? 'Dữ liệu nền' : 'Baseline';
  }

  const d = new Date(parsed);
  if (!isMounted) {
    const day = String(d.getUTCDate()).padStart(2, '0');
    const month = String(d.getUTCMonth() + 1).padStart(2, '0');
    const hh = String(d.getUTCHours()).padStart(2, '0');
    const mm = String(d.getUTCMinutes()).padStart(2, '0');
    return `${hh}:${mm} ${day}/${month}`;
  }

  const diffMinutes = Math.max(0, Math.floor((Date.now() - parsed) / 60000));
  if (diffMinutes < 1) {
    return language === 'vi' ? 'Vừa xong' : 'Just now';
  }
  if (diffMinutes < 60) {
    return language === 'vi' ? `${diffMinutes} phút trước` : `${diffMinutes}m ago`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return language === 'vi' ? `${diffHours} giờ trước` : `${diffHours}h ago`;
  }
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm} ${day}/${month}`;
}

// ─── Client Component ────────────────────────────────────────────────────────

export const CompListClient: React.FC<CompListClientProps> = ({
  comps,
  staticEntities,
  entityTelemetry,
  lastUpdated,
  totalGamesAnalyzed,
  patchLabel,
  activeSetId,
  dataSource,
}) => {
  const { t, language, isMounted } = usePreferences();
  const { isPinned } = usePinnedComps();
  const tooltipCtx = useOptionalEntityTooltip();

  const [filters, setFilters] = useState<MetaFilterState>({
    tier: 'all',
    region: 'all',
    mode: 'all',
    sort: 'avg_placement',
    search: '',
  });
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const toolbarRef = useRef<HTMLDivElement | null>(null);
  const hasHydratedQueryRef = useRef(false);

  // Hydrate URL query params on mount (client-side so `/` stays ISR-cacheable)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tierParam = params.get('tier');
    const regionParam = params.get('region');
    const modeParam = params.get('mode');
    const sortParam = params.get('sort');
    const searchParam = params.get('search');

    const validTiers: TierFilter[] = ['all', 'spicy', 'SPECIAL', 'S', 'A', 'B', 'C', 'D'];
    const validRegions: RegionFilter[] = ['all', 'vn2', 'kr', 'na1', 'euw1'];
    const validModes: ModeFilter[] = [
      'all',
      'hero_augment',
      'reroll_1g',
      'reroll_2g',
      'reroll_3g',
      'fast8',
      'fast9',
      'cost7',
      'unlock',
      'spicy',
      'pinned',
    ];
    const resolvedInitialDataSource: CompDataSource =
      dataSource ?? (totalGamesAnalyzed > 0 ? 'live_crawler' : 'pbe_curated');
    const validSorts: SortOption[] =
      resolvedInitialDataSource === 'pbe_curated'
        ? ['avg_placement', 'win_rate', 'top4_rate']
        : ['avg_placement', 'pick_rate', 'win_rate', 'top4_rate'];

    setFilters((prev) => ({
      tier: tierParam && validTiers.includes(tierParam as TierFilter) ? (tierParam as TierFilter) : prev.tier,
      region:
        regionParam && validRegions.includes(regionParam as RegionFilter)
          ? (regionParam as RegionFilter)
          : prev.region,
      mode: modeParam && validModes.includes(modeParam as ModeFilter) ? (modeParam as ModeFilter) : prev.mode,
      sort: sortParam && validSorts.includes(sortParam as SortOption) ? (sortParam as SortOption) : prev.sort,
      search: searchParam && searchParam.trim() ? searchParam : prev.search,
    }));
    hasHydratedQueryRef.current = true;
  }, [dataSource, totalGamesAnalyzed]);

  // Sync active filters to URL query string without navigation reload
  useEffect(() => {
    if (!hasHydratedQueryRef.current) return;
    const params = new URLSearchParams();
    if (filters.tier !== 'all') params.set('tier', filters.tier);
    if (filters.region !== 'all') params.set('region', filters.region);
    if (filters.mode !== 'all') params.set('mode', filters.mode);
    if (filters.sort !== 'avg_placement') params.set('sort', filters.sort);
    if (filters.search.trim()) params.set('search', filters.search.trim());
    const qs = params.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState(null, '', nextUrl);
  }, [filters]);
  // Sync homepage entities & telemetry into global Singleton Tooltip Engine when explicitly provided
  const syncStaticData = tooltipCtx?.syncStaticData;
  useEffect(() => {
    if (
      syncStaticData &&
      ((staticEntities && staticEntities.length > 0) ||
        (entityTelemetry && entityTelemetry.length > 0))
    ) {
      syncStaticData(staticEntities, entityTelemetry);
    }
  }, [syncStaticData, staticEntities, entityTelemetry]);

  // Reset pagination whenever active filters or sort change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [filters]);

  const fallbackResolverIndex = useMemo(
    () => createEntityResolverIndex(staticEntities ?? [], activeSetId),
    [staticEntities, activeSetId]
  );
  const resolverIndex = tooltipCtx?.resolverIndex ?? fallbackResolverIndex;

  const haystackMap = useMemo(() => {
    const map = new Map<string, CompSearchHaystack>();
    for (const comp of comps) {
      map.set(comp.comp_signature, buildCompSearchHaystack(comp, resolverIndex));
    }
    return map;
  }, [comps, resolverIndex]);

  const hotMetaSignatures = useMemo(
    () => computeHotMetaSignatures(comps),
    [comps]
  );

  const resolvedDataSource: CompDataSource =
    dataSource ?? (totalGamesAnalyzed > 0 ? 'live_crawler' : 'pbe_curated');
  const effectiveFilters: MetaFilterState = useMemo(
    () =>
      resolvedDataSource === 'pbe_curated' && filters.sort === 'pick_rate'
        ? { ...filters, sort: 'avg_placement' }
        : filters,
    [filters, resolvedDataSource]
  );

  const filteredAndSorted = useMemo(
    () =>
      filterAndSortComps({
        comps,
        filters: effectiveFilters,
        haystackMap,
        isPinnedFn: isPinned,
        resolverIndex,
      }),
    [comps, effectiveFilters, haystackMap, isPinned, resolverIndex]
  );

  const activeChangelog = useMemo(() => getMetaChangelog(activeSetId), [activeSetId]);
  const activeShiftSignature = useMemo(() => {
    const current = effectiveFilters.search.trim();
    if (!current) return null;
    const match = activeChangelog.tierShifts.find(
      (shift) =>
        resolveChangelogShiftQuery(shift, comps, haystackMap, language) === current
    );
    return match?.compSignature ?? null;
  }, [activeChangelog, comps, effectiveFilters.search, haystackMap, language]);

  const displayedComps = useMemo(
    () => filteredAndSorted.slice(0, visibleCount),
    [filteredAndSorted, visibleCount]
  );

  const hasMore = visibleCount < filteredAndSorted.length;
  const isExpandedBeyondFirstPage = visibleCount > PAGE_SIZE;

  const setNumber = activeSetId.replace(/^TFT/i, '') || '18';
  const patchParts = patchLabel?.split('.') ?? [];
  const patchMajor = patchParts[0] || setNumber;
  const cleanPatch =
    patchMajor === setNumber
      ? patchLabel || `${setNumber}.1`
      : `${setNumber}.${patchParts[1] || '1'}`;
  const formattedUpdated = formatLastUpdated(lastUpdated, language, isMounted);
  const isLiveCrawler =
    resolvedDataSource === 'live_crawler' && totalGamesAnalyzed > 0;
  const formattedGames = totalGamesAnalyzed.toLocaleString('en-US');
  const pbeSyncTooltip =
    language === 'vi'
      ? 'Dữ liệu PBE từ CommunityDragon tự động đồng bộ mỗi 12 giờ. Trận đấu rank thật sẽ tự kích hoạt khi Mùa 19 ra mắt chính thức.'
      : `PBE data from CommunityDragon auto-syncs every 12 hours. Live ranked matches will auto-activate when Set ${setNumber} launches officially.`;

  const resetFilters = () => {
    setFilters({
      tier: 'all',
      region: 'all',
      mode: 'all',
      sort: 'avg_placement',
      search: '',
    });
  };

  return (
    <div className="space-y-2.5">
      {/* ── Single-Line Telemetry Title Bar (Zero Duplicate Set/Count Badges) ── */}
      <div className="surface-card px-4 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
        <h1 className="text-[20px] sm:text-[22px] font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap truncate leading-tight">
          {language === 'vi' ? 'Đội Hình Meta' : 'Meta Compositions'}
        </h1>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-secondary)] tabular-nums">
          {isLiveCrawler ? (
            <>
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <span className="text-[var(--text-muted)]">
                  {language === 'vi' ? 'Cập nhật:' : 'Updated:'}
                </span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {formattedUpdated}
                </span>
              </span>
              <span className="text-[var(--text-muted)]" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <span className="font-semibold text-[var(--text-primary)]">
                  {formattedGames}
                </span>
                <span className="text-[var(--text-muted)]">
                  {language === 'vi' ? 'trận phân tích' : 'games analyzed'}
                </span>
              </span>
            </>
          ) : (
            <>
              <span className="inline-flex items-center px-2 py-0.5 rounded-[6px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-primary)] whitespace-nowrap">
                {language === 'vi' ? 'Giáo án PBE' : 'PBE Curated'}
              </span>
              <span className="text-[var(--text-muted)]" aria-hidden="true">
                ·
              </span>
              <span
                tabIndex={0}
                title={pbeSyncTooltip}
                aria-describedby="pbe-sync-tooltip"
                className="relative inline-flex items-center gap-1 whitespace-nowrap group cursor-help focus-visible:outline-none rounded-sm"
              >
                <span className="text-[var(--text-muted)]">
                  {language === 'vi' ? 'Đồng bộ:' : 'Sync:'}
                </span>
                <span className="font-semibold text-[var(--text-primary)] underline decoration-dotted decoration-[var(--border-strong)] underline-offset-4">
                  {formattedUpdated}
                </span>
                <span
                  id="pbe-sync-tooltip"
                  role="tooltip"
                  className="pointer-events-none opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-visible:opacity-100 group-focus-visible:visible transition-opacity duration-150 absolute right-0 top-full mt-2 z-50 w-64 sm:w-72 max-w-[calc(100vw-2rem)] whitespace-normal rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2 text-[11px] leading-relaxed text-[var(--text-secondary)] shadow-lg"
                >
                  {pbeSyncTooltip}
                </span>
              </span>
              <span className="text-[var(--text-muted)]" aria-hidden="true">
                ·
              </span>
              <span className="text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                {language === 'vi' ? '*Ước tính PBE' : '*PBE est.'}
              </span>
            </>
          )}
        </div>
      </div>

      {/* ── Compact Editorial Meta Changelog Strip ── */}
      <MetaChangelogStrip
        changelog={activeChangelog}
        resolverIndex={resolverIndex}
        language={language}
        activeShiftSignature={activeShiftSignature}
        onSelectCompName={(compName) =>
          setFilters((prev) => ({
            ...prev,
            tier: 'all',
            region: 'all',
            mode: 'all',
            search: prev.search.trim() === compName.trim() ? '' : compName,
          }))
        }
        onSelectShift={(shift) => {
          if (shift.compSignature === activeShiftSignature) {
            setFilters((prev) => ({
              ...prev,
              tier: 'all',
              region: 'all',
              mode: 'all',
              search: '',
            }));
            return;
          }
          const query = resolveChangelogShiftQuery(
            shift,
            comps,
            haystackMap,
            language
          );
          setFilters((prev) => ({
            ...prev,
            tier: 'all',
            region: 'all',
            mode: 'all',
            search: query,
          }));
        }}
      />

      {/* ── Single-Bar Filter & Sort Toolbar ── */}
      <div ref={toolbarRef}>
        <MetaFilterToolbar
          filters={effectiveFilters}
          totalCount={comps.length}
          filteredCount={filteredAndSorted.length}
          onChange={setFilters}
          dataSource={resolvedDataSource}
        />
      </div>

      {/* ── Comp Cards Stream (Semantic h2 landmark above h3 cards) ── */}
      <section aria-labelledby="meta-comps-heading">
        <h2 id="meta-comps-heading" className="sr-only">
          {language === 'vi' ? 'Danh sách đội hình Meta' : 'Meta Compositions List'}
        </h2>
        {filteredAndSorted.length === 0 ? (
        <div className="surface-card flex flex-col items-center justify-center py-14 text-center p-6">
          <div className="w-10 h-10 rounded-full bg-[var(--bg-slot)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-muted)] mb-3">
            <SearchX className="w-5 h-5" />
          </div>
          <div className="text-sm font-bold text-[var(--text-primary)]">
            {filters.search.trim()
              ? language === 'vi'
                ? `Không tìm thấy đội hình khớp "${filters.search.trim()}"`
                : `No compositions matching "${filters.search.trim()}"`
              : t('no_results')}
          </div>
          <div className="text-xs mt-1 text-[var(--text-muted)]">
            {language === 'vi'
              ? 'Thử điều chỉnh bộ lọc hoặc xóa từ khóa tìm kiếm'
              : 'Try adjusting filters or clear your search query'}
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 h-9 px-3.5 rounded-[8px] bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-strong)] hover:border-[var(--accent-border)] inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{language === 'vi' ? 'Đặt lại bộ lọc' : 'Reset filters'}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {displayedComps.map((comp, idx) => (
            <CompCard
              key={comp.comp_signature}
              comp={comp}
              defaultExpanded={false}
              isSpicy={computeIsSpicy(comp)}
              isHotMeta={hotMetaSignatures.has(comp.comp_signature)}
              suppressEditorialBadge={idx >= 2}
              totalGamesAnalyzed={isLiveCrawler ? totalGamesAnalyzed : 0}
              dataSource={resolvedDataSource}
            />
          ))}
        </div>
      )}
      </section>

      {/* ── Pagination & Load More Row ── */}
      {filteredAndSorted.length > PAGE_SIZE && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 pb-6 border-t border-[var(--border-subtle)] tabular-nums">
          <div className="text-xs text-[var(--text-muted)] font-medium flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
            {language === 'vi' ? (
              <span>
                Đang hiển thị{' '}
                <strong className="text-[var(--text-primary)] font-bold">
                  {Math.min(visibleCount, filteredAndSorted.length)}
                </strong>{' '}
                /{' '}
                <strong className="text-[var(--text-primary)] font-bold">
                  {filteredAndSorted.length}
                </strong>{' '}
                đội hình
              </span>
            ) : (
              <span>
                Showing{' '}
                <strong className="text-[var(--text-primary)] font-bold">
                  {Math.min(visibleCount, filteredAndSorted.length)}
                </strong>{' '}
                of{' '}
                <strong className="text-[var(--text-primary)] font-bold">
                  {filteredAndSorted.length}
                </strong>{' '}
                comps
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {hasMore && (
              <button
                type="button"
                onClick={() =>
                  setVisibleCount((prev) =>
                    Math.min(prev + PAGE_SIZE, filteredAndSorted.length)
                  )
                }
                className="flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--border-strong)] hover:border-[var(--accent-primary)]/45 text-xs font-bold text-[var(--text-primary)] transition-all duration-150 active:scale-[0.985]"
              >
                <ChevronDown className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>
                  {t('pagination_show_more', {
                    current: Math.min(visibleCount, filteredAndSorted.length),
                    total: filteredAndSorted.length,
                  })}
                </span>
              </button>
            )}

            {hasMore && (
              <button
                type="button"
                onClick={() => setVisibleCount(filteredAndSorted.length)}
                className="px-3 py-2 rounded-[8px] bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-all duration-150 active:scale-[0.985]"
                title={
                  language === 'vi' ? 'Hiển thị toàn bộ đội hình' : 'Show all comps'
                }
              >
                {t('pagination_show_all', { total: filteredAndSorted.length })}
              </button>
            )}

            {isExpandedBeyondFirstPage && (
              <button
                type="button"
                onClick={() => {
                  setVisibleCount(PAGE_SIZE);
                  toolbarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-[8px] bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-all duration-150 active:scale-[0.985]"
              >
                <ChevronUp className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                <span>{t('pagination_collapse', { count: PAGE_SIZE })}</span>
              </button>
            )}

            {!hasMore && (
              <span className="text-[11px] text-[var(--text-muted)] italic px-2 py-1">
                {t('pagination_all_shown', { total: filteredAndSorted.length })}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
