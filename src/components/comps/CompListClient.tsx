'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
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
import { PageHeader } from '@/components/ui/PageHeader';
import { buttonClass } from '@/components/ui/Button';
import { getMetaChangelog, MetaTierShift } from '@/data/meta-changelog';
import { ChevronDown, ChevronUp, RotateCcw, SearchX } from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';
import { usePinnedComps } from '@/contexts/PinnedCompsContext';
import { useOptionalEntityTooltip } from '@/contexts/EntityTooltipContext';
import {
  createEntityResolverIndex,
  EntityResolverIndex,
  resolveItem,
  resolveTrait,
  resolveUnit,
} from '@/lib/adapters/entity-resolver';
import { resolveCompDisplayTitle } from '@/lib/comps/comp-display';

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
  hasDailyTierList?: boolean;
  tierListDate?: string | null;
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
  const isAdminTierOverride = Boolean(
    rawTier && !comp.guide_notes?.live?.owned?.tier_override
  );
  const dailyTier = comp.guide_notes?.live?.daily_tier;

  if (dailyTier && !isAdminTierOverride) {
    return dailyTier === 'Peak';
  }

  if (
    rawTier === 'SPECIAL' ||
    rawTier === 'SPICY' ||
    rawTier === 'DỊ' ||
    rawTier === 'DI' ||
    rawTier === 'PEAK'
  ) {
    return true;
  }
  if (comp.guide_notes?.is_spicy || dailyTier === 'Peak') {
    return true;
  }
  const sig = (comp.comp_signature || '').toLowerCase();
  const name = (comp.custom_name || '').toLowerCase();
  if (sig.includes('spicy') || name.includes('bài dị')) {
    return true;
  }
  return false;
}

export function formatDailyTierListDateLabel(
  generatedAtOrDate: string | null | undefined,
  language: 'vi' | 'en'
): string | null {
  if (!generatedAtOrDate || typeof generatedAtOrDate !== 'string') return null;
  const raw = generatedAtOrDate.trim();
  if (!raw) return null;

  let ddmm: string | null = null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const parts = raw.split('-');
    ddmm = `${parts[2]}/${parts[1]}`;
  } else {
    const ms = Date.parse(raw);
    if (!Number.isNaN(ms)) {
      const parts = new Intl.DateTimeFormat('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
        day: '2-digit',
        month: '2-digit',
      }).formatToParts(new Date(ms));
      const day = parts.find((p) => p.type === 'day')?.value;
      const month = parts.find((p) => p.type === 'month')?.value;
      if (day && month) {
        ddmm = `${day}/${month}`;
      }
    }
  }

  if (!ddmm) return null;
  return language === 'vi'
    ? `Bảng xếp hạng ngày ${ddmm}`
    : `Daily tier list ${ddmm}`;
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

  pushToken(tokens, resolveCompDisplayTitle(comp, index, 'vi'));
  pushToken(tokens, resolveCompDisplayTitle(comp, index, 'en'));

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

  for (const tok of uniqueTokens) {
    if (
      comps.some((c) => haystackMap.get(c.comp_signature)?.folded.includes(tok))
    ) {
      return tok;
    }
  }

  return (language === 'en' ? shift.nameEn : shift.nameVi)
    .split('&')[0]
    .trim();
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

    if (
      filters.region !== 'all' &&
      !comp.regions_seen?.includes(filters.region)
    ) {
      return false;
    }

    if (
      filters.mode === 'spicy' &&
      deriveCompTier(comp) !== 'SPECIAL' &&
      !computeIsSpicy(comp)
    ) {
      return false;
    }

    if (filters.mode === 'pinned' && !isPinnedFn(comp.comp_signature)) {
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
        (ps.includes('fast 8') &&
          !ps.includes('fast 9') &&
          !sig.includes('exodia'));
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
          return (
            resolveUnit(p.champion_id, { index: resolverIndex })?.cost === 7
          );
        });
      if (!hasCost7) return false;
    }

    if (filters.mode === 'unlock') {
      const hasUnlock =
        Boolean(
          comp.guide_notes?.unlock_chains &&
            comp.guide_notes.unlock_chains.length > 0
        ) ||
        Boolean(
          comp.core_units?.some((u) => {
            if (
              u.is_locked ||
              (u.mechanic_badge && u.mechanic_badge.includes('Khóa'))
            ) {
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
      case 'tier_list': {
        const tierOrder: Record<string, number> = { S: 0, A: 1, Peak: 2 };
        const tierA = a.guide_notes?.live?.daily_tier;
        const tierB = b.guide_notes?.live?.daily_tier;
        const groupA = tierA ? (tierOrder[tierA] ?? 3) : 3;
        const groupB = tierB ? (tierOrder[tierB] ?? 3) : 3;
        if (groupA !== groupB) return groupA - groupB;
        const rankA = a.guide_notes?.live?.daily_rank ?? Number.MAX_SAFE_INTEGER;
        const rankB = b.guide_notes?.live?.daily_rank ?? Number.MAX_SAFE_INTEGER;
        if (rankA !== rankB) return rankA - rankB;
        return Number(a.avg_placement) - Number(b.avg_placement);
      }
      case 'pick_rate': {
        const diff =
          (Number(b.games_count) || 0) - (Number(a.games_count) || 0);
        return diff !== 0
          ? diff
          : Number(a.avg_placement) - Number(b.avg_placement);
      }
      case 'win_rate': {
        const diff = (Number(b.win_rate) || 0) - (Number(a.win_rate) || 0);
        return diff !== 0
          ? diff
          : Number(a.avg_placement) - Number(b.avg_placement);
      }
      case 'top4_rate': {
        const diff = (Number(b.top4_rate) || 0) - (Number(a.top4_rate) || 0);
        return diff !== 0
          ? diff
          : Number(a.avg_placement) - Number(b.avg_placement);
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
    return language === 'vi'
      ? `${diffMinutes} phút trước`
      : `${diffMinutes}m ago`;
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

function CompQuerySync({
  onSync,
}: {
  onSync: (params: URLSearchParams) => void;
}) {
  const searchParams = useSearchParams();
  const serialized = searchParams.toString();
  useEffect(() => {
    onSync(new URLSearchParams(serialized));
  }, [serialized, onSync]);
  return null;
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
  hasDailyTierList = false,
  tierListDate = null,
}) => {
  const { t, language, isMounted } = usePreferences();
  const { isPinned } = usePinnedComps();
  const tooltipCtx = useOptionalEntityTooltip();

  const defaultSort: SortOption = hasDailyTierList ? 'tier_list' : 'avg_placement';
  const [filters, setFilters] = useState<MetaFilterState>({
    tier: 'all',
    region: 'all',
    mode: 'all',
    sort: defaultSort,
    search: '',
  });
  const [selectedCompSignature, setSelectedCompSignature] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const toolbarRef = useRef<HTMLDivElement | null>(null);
  const lastQueryStringRef = useRef<string | null>(null);

  const syncUrlParams = useCallback(
    (nextSignature: string | null, nextFilters: MetaFilterState) => {
      const params = new URLSearchParams();
      if (nextSignature) params.set('comp', nextSignature);
      if (nextFilters.tier !== 'all') params.set('tier', nextFilters.tier);
      if (nextFilters.region !== 'all') params.set('region', nextFilters.region);
      if (nextFilters.mode !== 'all') params.set('mode', nextFilters.mode);
      if (nextFilters.sort !== defaultSort) params.set('sort', nextFilters.sort);
      if (nextFilters.search.trim()) params.set('search', nextFilters.search.trim());
      const qs = params.toString();
      if (qs === lastQueryStringRef.current) return;
      lastQueryStringRef.current = qs;
      const nextUrl = qs
        ? `${window.location.pathname}?${qs}`
        : window.location.pathname;
      window.history.replaceState(null, '', nextUrl);
    },
    [defaultSort]
  );

  const applyUrlParams = useCallback(
    (params: URLSearchParams) => {
      const serialized = params.toString();
      if (serialized === lastQueryStringRef.current) {
        return;
      }
      lastQueryStringRef.current = serialized;

      const compParam = params.get('comp')?.trim() || '';
      const tierParam = params.get('tier');
      const regionParam = params.get('region');
      const modeParam = params.get('mode');
      const sortParam = params.get('sort');
      const searchParam = params.get('search');

      const validTiers: TierFilter[] = [
        'all',
        'spicy',
        'SPECIAL',
        'S',
        'A',
        'B',
        'C',
        'D',
      ];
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
      const validSorts: SortOption[] = [
        ...(hasDailyTierList ? (['tier_list'] as const) : []),
        ...(resolvedInitialDataSource === 'pbe_curated'
          ? (['avg_placement', 'win_rate', 'top4_rate'] as const)
          : (['avg_placement', 'pick_rate', 'win_rate', 'top4_rate'] as const)),
      ];

      setSelectedCompSignature(compParam || null);
      setFilters({
        tier:
          tierParam && validTiers.includes(tierParam as TierFilter)
            ? (tierParam as TierFilter)
            : 'all',
        region:
          regionParam && validRegions.includes(regionParam as RegionFilter)
            ? (regionParam as RegionFilter)
            : 'all',
        mode:
          modeParam && validModes.includes(modeParam as ModeFilter)
            ? (modeParam as ModeFilter)
            : 'all',
        sort:
          sortParam && validSorts.includes(sortParam as SortOption)
            ? (sortParam as SortOption)
            : defaultSort,
        search: searchParam && searchParam.trim() ? searchParam : '',
      });
    },
    [dataSource, totalGamesAnalyzed, hasDailyTierList, defaultSort]
  );

  // Hydrate URL query params on mount (client-side so `/` stays ISR-cacheable)
  useEffect(() => {
    applyUrlParams(new URLSearchParams(window.location.search));
  }, [applyUrlParams]);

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
      map.set(
        comp.comp_signature,
        buildCompSearchHaystack(comp, resolverIndex)
      );
    }
    return map;
  }, [comps, resolverIndex]);

  const hotMetaSignatures = useMemo(
    () => computeHotMetaSignatures(comps),
    [comps]
  );

  const resolvedDataSource: CompDataSource =
    dataSource ?? (totalGamesAnalyzed > 0 ? 'live_crawler' : 'pbe_curated');
  const effectiveFilters: MetaFilterState = useMemo(() => {
    if (resolvedDataSource === 'pbe_curated' && filters.sort === 'pick_rate') {
      return { ...filters, sort: 'avg_placement' };
    }
    if (!hasDailyTierList && filters.sort === 'tier_list') {
      return { ...filters, sort: 'avg_placement' };
    }
    return filters;
  }, [filters, resolvedDataSource, hasDailyTierList]);

  const filteredAndSorted = useMemo(() => {
    if (selectedCompSignature) {
      return comps.filter((comp) => comp.comp_signature === selectedCompSignature);
    }
    return filterAndSortComps({
      comps,
      filters: effectiveFilters,
      haystackMap,
      isPinnedFn: isPinned,
      resolverIndex,
    });
  }, [comps, effectiveFilters, haystackMap, isPinned, resolverIndex, selectedCompSignature]);

  const activeChangelog = useMemo(
    () => getMetaChangelog(activeSetId),
    [activeSetId]
  );
  const activeShiftSignature = useMemo(() => {
    const current = effectiveFilters.search.trim();
    if (!current) return null;
    const match = activeChangelog.tierShifts.find(
      (shift) =>
        resolveChangelogShiftQuery(shift, comps, haystackMap, language) ===
        current
    );
    return match?.compSignature ?? null;
  }, [activeChangelog, comps, effectiveFilters.search, haystackMap, language]);

  const displayedComps = useMemo(
    () => filteredAndSorted.slice(0, visibleCount),
    [filteredAndSorted, visibleCount]
  );

  const hasMore = visibleCount < filteredAndSorted.length;
  const isExpandedBeyondFirstPage = visibleCount > PAGE_SIZE;

  const setNumber = activeSetId.replace(/^TFT/i, '') || '19';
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
  const tierDateLabel = hasDailyTierList
    ? formatDailyTierListDateLabel(tierListDate, language)
    : null;
  const referenceTooltip =
    language === 'vi'
      ? 'Đội hình tham khảo từ trước ngày ra mắt. Thống kê xếp hạng sẽ hiển thị khi đã tổng hợp trận của bản hiện tại.'
      : 'Pre-release reference comps. Ranked stats appear once matches for the current patch have been aggregated.';

  const resetFilters = () => {
    const nextFilters: MetaFilterState = {
      tier: 'all',
      region: 'all',
      mode: 'all',
      sort: defaultSort,
      search: '',
    };
    setSelectedCompSignature(null);
    setFilters(nextFilters);
    syncUrlParams(null, nextFilters);
  };

  const handleFiltersChange = useCallback(
    (next: MetaFilterState) => {
      setSelectedCompSignature(null);
      setFilters(next);
      syncUrlParams(null, next);
    },
    [syncUrlParams]
  );

  return (
    <div className="flex flex-col gap-4">
      <Suspense fallback={null}>
        <CompQuerySync onSync={applyUrlParams} />
      </Suspense>
      <section aria-label={language === 'vi' ? 'Tổng quan meta' : 'Meta overview'} className="flex flex-col gap-3">
        <PageHeader
          title={language === 'vi' ? `Đội hình meta Mùa ${setNumber}` : `Set ${setNumber} meta comps`}
          meta={
            isLiveCrawler ? (
              [
                `${formattedGames} ${language === 'vi' ? 'trận' : 'games'}`,
                'VN2 · KR · NA1 · EUW1',
                `${language === 'vi' ? 'Cập nhật' : 'Updated'} ${formattedUpdated}`,
                `${language === 'vi' ? 'Bản' : 'Patch'} ${cleanPatch}`,
                ...(tierDateLabel ? [tierDateLabel] : []),
              ].join(' · ')
            ) : (
              <span title={referenceTooltip}>
                {[
                  language === 'vi' ? 'Giáo án tham khảo' : 'Reference comps',
                  language === 'vi' ? 'chưa có dữ liệu rank' : 'no ranked data yet',
                  `${language === 'vi' ? 'cập nhật' : 'updated'} ${formattedUpdated}`,
                  `${language === 'vi' ? 'bản' : 'patch'} ${cleanPatch}`,
                ].join(' · ')}
              </span>
            )
          }
        />

        <MetaChangelogStrip
          changelog={activeChangelog}
          resolverIndex={resolverIndex}
          language={language}
          activeShiftSignature={activeShiftSignature}
          onSelectCompName={(compName) => {
            setSelectedCompSignature(null);
            setFilters((prev) => {
              const next: MetaFilterState = {
                ...prev,
                tier: 'all',
                region: 'all',
                mode: 'all',
                search: prev.search.trim() === compName.trim() ? '' : compName,
              };
              syncUrlParams(null, next);
              return next;
            });
          }}
          onSelectShift={(shift) => {
            setSelectedCompSignature(null);
            if (shift.compSignature === activeShiftSignature) {
              setFilters((prev) => {
                const next: MetaFilterState = {
                  ...prev,
                  tier: 'all',
                  region: 'all',
                  mode: 'all',
                  search: '',
                };
                syncUrlParams(null, next);
                return next;
              });
              return;
            }
            const query = resolveChangelogShiftQuery(
              shift,
              comps,
              haystackMap,
              language
            );
            setFilters((prev) => {
              const next: MetaFilterState = {
                ...prev,
                tier: 'all',
                region: 'all',
                mode: 'all',
                search: query,
              };
              syncUrlParams(null, next);
              return next;
            });
          }}
        />
      </section>

      {/* ── Streamlined Horizontal Filter & Sort Toolbar ── */}
      <div ref={toolbarRef}>
        <MetaFilterToolbar
          filters={effectiveFilters}
          totalCount={comps.length}
          filteredCount={filteredAndSorted.length}
          onChange={handleFiltersChange}
          dataSource={resolvedDataSource}
          hasDailyTierList={hasDailyTierList}
        />
        {selectedCompSignature && (
          <div className="mt-2 flex items-center justify-between gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-label text-[var(--text-secondary)]">
            <span>
              {language === 'vi'
                ? 'Đang mở đội hình đã chọn'
                : 'Viewing selected composition'}
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="font-semibold text-[var(--text-primary)] hover:underline"
            >
              {language === 'vi'
                ? `Xem tất cả (${comps.length})`
                : `Show all (${comps.length})`}
            </button>
          </div>
        )}
      </div>

      {/* ── High-Clarity Composition Feed (Hairline-Separated Rows) ── */}
      <section aria-labelledby="meta-comps-heading">
        <h2 id="meta-comps-heading" className="sr-only">
          {language === 'vi'
            ? 'Danh sách đội hình Meta'
            : 'Meta Compositions List'}
        </h2>
        {filteredAndSorted.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-[var(--border-subtle)] px-6 py-12 text-center">
            <SearchX className="mb-3 h-5 w-5 text-[var(--text-muted)]" strokeWidth={1.75} aria-hidden="true" />
            <div className="text-title text-[var(--text-primary)]">
              {filters.search.trim()
                ? language === 'vi'
                  ? `Không tìm thấy đội hình khớp "${filters.search.trim()}"`
                  : `No compositions matching "${filters.search.trim()}"`
                : t('no_results')}
            </div>
            <p className="mt-1 max-w-md text-body-sm text-[var(--text-muted)]">
              {language === 'vi'
                ? 'Hãy nới rộng bộ lọc hạng, lối chơi hoặc xóa từ khóa tìm kiếm để xem lại toàn bộ meta.'
                : 'Relax your tier or playstyle filters, or clear the search query to view all meta compositions.'}
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className={buttonClass({ variant: 'secondary' }, 'mt-4')}
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>
                {language === 'vi' ? 'Đặt lại bộ lọc' : 'Reset filters'}
              </span>
            </button>
          </div>
        ) : (
          <div className="comp-list border-t border-[var(--border-subtle)]">
            {displayedComps.map((comp, idx) => (
              <CompCard
                key={comp.comp_signature}
                comp={comp}
                defaultExpanded={false}
                forceExpanded={selectedCompSignature === comp.comp_signature}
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

      {/* ── Pagination Bar ── */}
      {filteredAndSorted.length > PAGE_SIZE && (
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 tabular-nums">
          <span className="text-label text-[var(--text-muted)]">
            {language === 'vi'
              ? `Đang hiển thị ${Math.min(visibleCount, filteredAndSorted.length)} / ${filteredAndSorted.length} đội hình`
              : `Showing ${Math.min(visibleCount, filteredAndSorted.length)} / ${filteredAndSorted.length} comps`}
          </span>

          <div className="flex items-center gap-2 flex-wrap">
            {hasMore && (
              <button
                type="button"
                onClick={() =>
                  setVisibleCount((prev) =>
                    Math.min(prev + PAGE_SIZE, filteredAndSorted.length)
                  )
                }
                className={buttonClass({ variant: 'secondary' })}
              >
                <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>
                  {t('pagination_show_more', {
                    current: Math.min(visibleCount, filteredAndSorted.length),
                    total: filteredAndSorted.length,
                  })}
                </span>
              </button>
            )}

            {isExpandedBeyondFirstPage && (
              <button
                type="button"
                onClick={() => {
                  setVisibleCount(PAGE_SIZE);
                  toolbarRef.current?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start',
                  });
                }}
                className={buttonClass({ variant: 'ghost' })}
              >
                <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>{t('pagination_collapse', { count: PAGE_SIZE })}</span>
              </button>
            )}

            {hasMore && (
              <button
                type="button"
                onClick={() => setVisibleCount(filteredAndSorted.length)}
                className={buttonClass({ variant: 'ghost' })}
                title={
                  language === 'vi'
                    ? 'Hiển thị toàn bộ đội hình'
                    : 'Show all comps'
                }
              >
                {t('pagination_show_all', { total: filteredAndSorted.length })}
              </button>
            )}

            {!hasMore && (
              <span className="px-2 py-1 text-caption text-[var(--text-muted)]">
                {t('pagination_all_shown', { total: filteredAndSorted.length })}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
