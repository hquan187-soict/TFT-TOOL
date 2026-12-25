'use client';

import { IS_SET_19 } from '@/lib/config/set';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  Search,
  X,
  UserSearch,
  ArrowUpRight,
  CornerDownLeft,
  Hexagon,
  Swords,
  Package,
  Users,
  Wrench,
} from 'lucide-react';
import { TraitIcon } from '@/components/ui/TraitIcon';
import { StarText } from '@/components/ui/UnitStars';
import { TierCrest } from '@/components/ui/TierCrest';
import { MetaComp, StaticEntity, TierRating } from '@/types/tft';
import { usePreferences } from '@/context/PreferencesContext';
import { getSupabaseClient } from '@/lib/supabase/client';
import { selectDisplayComps } from '@/lib/comps/select-comps';
import { getCostBorderColor } from '@/lib/utils';
import { getBaselineComps } from '@/lib/data/baseline-comps';
import { TFT_ALL_ITEMS, TFT_BASE_COMPONENTS } from '@/lib/items';
import { previousEquipmentName } from '@/lib/data/catalog/equipment';
import {
  createEntityResolverIndex,
  normalizeEntitySlug,
  resolveItem,
  resolveUnit,
  ResolvedUnit,
  ResolvedTrait,
} from '@/lib/adapters/entity-resolver';
import { localizePlaystyle, resolveCompDisplayTitle } from '@/lib/comps/comp-display';
import { ItemIcon } from '@/components/ui/ItemIcon';

export interface CommandPaletteProps {
  dataPatch?: string;
  isOpen: boolean;
  onClose: () => void;
  staticEntities?: StaticEntity[];
  metaComps?: MetaComp[];
}

type SearchResultGroup = 'player' | 'tools' | 'champions' | 'items' | 'traits' | 'comps';

interface SearchResultItem {
  id: string;
  group: SearchResultGroup;
  href: string;
  label: string;
  sublabel?: string;
  badge?: string;
  iconUrl?: string;
  itemSlug?: string;
  cost?: number;
  tier?: TierRating;
  avgPlacement?: number;
}

// Module-level cache for lazy Supabase fallback when props are omitted
let cachedSupabaseEntities: StaticEntity[] | null = null;
let cachedSupabaseComps: MetaComp[] | null = null;
let pendingLazyLoad: Promise<{
  entities: StaticEntity[];
  comps: MetaComp[];
}> | null = null;

async function loadPaletteFallbackData(
  activeSetId: string, dataPatch: string
): Promise<{ entities: StaticEntity[]; comps: MetaComp[] }> {
  if (cachedSupabaseEntities && cachedSupabaseComps) {
    return { entities: cachedSupabaseEntities, comps: cachedSupabaseComps };
  }
  if (pendingLazyLoad) {
    return pendingLazyLoad;
  }

  const fallbackComps = getBaselineComps(activeSetId);
  pendingLazyLoad = (async () => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      cachedSupabaseEntities = [];
      cachedSupabaseComps = fallbackComps;
      return { entities: [], comps: fallbackComps };
    }

    try {
      const [entityRes, compRes] = await Promise.all([
        supabase
          .from('static_entities')
          .select('*')
          .eq('set_id', activeSetId)
          .in('entity_type', ['champion', 'trait', 'item'])
          .limit(1000),
        supabase
          .from('meta_comps')
          .select('*')
          .eq('set_id', activeSetId)
          .order('avg_placement', { ascending: true }),
      ]);

      const entities =
        !entityRes.error && Array.isArray(entityRes.data)
          ? (entityRes.data as StaticEntity[])
          : [];
      const rawComps =
        !compRes.error && Array.isArray(compRes.data) && compRes.data.length > 0
          ? (compRes.data as MetaComp[])
          : fallbackComps;
      const comps = selectDisplayComps(rawComps, {
        patchLabel: dataPatch,
        matchCount: rawComps.some((c) => c.games_count > 0) ? 1 : 0,
        activeSetId,
      }).comps;

      cachedSupabaseEntities = entities;
      cachedSupabaseComps = comps;
      return { entities, comps };
    } catch {
      return {
        entities: cachedSupabaseEntities ?? [],
        comps: cachedSupabaseComps ?? fallbackComps,
      };
    } finally {
      pendingLazyLoad = null;
    }
  })();

  return pendingLazyLoad;
}

function foldForSearch(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .trim();
}

function getEffectiveTier(comp: MetaComp): TierRating {
  if (comp.tier_override) return comp.tier_override;
  if (comp.guide_notes?.is_spicy) return 'Spicy';
  if (comp.avg_placement <= 3.9) return 'S';
  if (comp.avg_placement <= 4.2) return 'A';
  if (comp.avg_placement <= 4.5) return 'B';
  if (comp.avg_placement <= 4.8) return 'C';
  return 'D';
}

const GROUP_ORDER: SearchResultGroup[] = ['player', 'tools', 'champions', 'items', 'traits', 'comps'];

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  dataPatch,
  isOpen,
  onClose,
  staticEntities,
  metaComps,
}) => {
  const router = useRouter();
  const { language, t } = usePreferences();
  const activeSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19';

  const [recent, setRecent] = useState<SearchResultItem[]>([]);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [lazyEntities, setLazyEntities] = useState<StaticEntity[]>(
    () => cachedSupabaseEntities ?? []
  );
  const [lazyComps, setLazyComps] = useState<MetaComp[]>(
    () => cachedSupabaseComps ?? getBaselineComps(activeSetId)
  );

  const inputRef = useRef<HTMLInputElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const hasPropsEntities = Boolean(staticEntities && staticEntities.length > 0);
  const hasPropsComps = Boolean(metaComps && metaComps.length > 0);

  // Lazy-load from Supabase only when opened and props were omitted/empty
  useEffect(() => {
    if (!isOpen) return;
    if (hasPropsEntities && hasPropsComps) return;

    let cancelled = false;
    if (!dataPatch) return;
    loadPaletteFallbackData(activeSetId, dataPatch).then(({ entities, comps }) => {
      if (cancelled) return;
      if (!hasPropsEntities && entities.length > 0) {
        setLazyEntities(entities);
      }
      if (!hasPropsComps && comps.length > 0) {
        setLazyComps(comps);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [isOpen, hasPropsEntities, hasPropsComps, activeSetId, dataPatch]);

  // Reset and auto-focus on open
  useEffect(() => {
    if (isOpen) {
      const previousFocus = document.activeElement;
      setQuery('');
      setActiveIndex(0);
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 10);
      return () => {
        clearTimeout(timer);
        if (previousFocus instanceof HTMLElement) previousFocus.focus({ preventScroll: true });
      };
    }
    return undefined;
  }, [isOpen]);

  const effectiveEntities = useMemo(
    () => (hasPropsEntities ? (staticEntities as StaticEntity[]) : lazyEntities),
    [hasPropsEntities, staticEntities, lazyEntities]
  );

  const effectiveComps = useMemo(
    () => (hasPropsComps ? (metaComps as MetaComp[]) : lazyComps),
    [hasPropsComps, metaComps, lazyComps]
  );

  const resolverIndex = useMemo(
    () => createEntityResolverIndex(effectiveEntities, activeSetId),
    [effectiveEntities, activeSetId]
  );

  // Deduplicated champion catalog
  const allUnits = useMemo<ResolvedUnit[]>(() => {
    return Array.from(new Set(resolverIndex.units.values())).sort(
      (a, b) => a.cost - b.cost || a.nameVi.localeCompare(b.nameVi, 'vi')
    );
  }, [resolverIndex]);

  // Deduplicated trait catalog
  const allTraits = useMemo<ResolvedTrait[]>(() => {
    return Array.from(new Set(resolverIndex.traits.values())).sort((a, b) =>
      a.nameVi.localeCompare(b.nameVi, 'vi')
    );
  }, [resolverIndex]);

  // The active catalog already contains the bilingual item entries and their aliases.
  const allItems = useMemo<
    Array<{
      id: string;
      nameVi: string;
      nameEn: string;
      iconUrl: string;
      category: string;
    }>
  >(() => {
    const indexItems = Array.from(new Set(resolverIndex.items.values()));
    if (activeSetId.toUpperCase() === 'TFT19') return indexItems;

    const seen = new Map<
      string,
      { id: string; nameVi: string; nameEn: string; iconUrl: string; category: string }
    >();

    for (const item of indexItems) {
      const slug = normalizeEntitySlug(item.id, 'item') || item.id.toLowerCase();
      if (!seen.has(slug)) {
        seen.set(slug, {
          id: item.id,
          nameVi: item.nameVi,
          nameEn: item.nameEn,
          iconUrl: item.iconUrl,
          category: item.category,
        });
      }
    }

    for (const comp of TFT_BASE_COMPONENTS) {
      const slug = normalizeEntitySlug(comp.id, 'item') || comp.id.toLowerCase();
      const resolved = resolveItem(comp.id, { index: resolverIndex });
      if (!seen.has(slug)) {
        seen.set(slug, {
          id: comp.id,
          nameVi: resolved?.nameVi || comp.name,
          nameEn: resolved?.nameEn || comp.id,
          iconUrl: resolved?.iconUrl || comp.iconUrl,
          category: 'component',
        });
      }
    }

    for (const item of Object.values(TFT_ALL_ITEMS)) {
      const slug = normalizeEntitySlug(item.id, 'item') || item.id.toLowerCase();
      const resolved = resolveItem(item.id, { index: resolverIndex });
      if (!seen.has(slug)) {
        seen.set(slug, {
          id: item.id,
          nameVi: resolved?.nameVi || item.name,
          nameEn: resolved?.nameEn || item.name,
          iconUrl: resolved?.iconUrl || item.icon_url,
          category: item.category || 'standard',
        });
      }
    }

    return Array.from(seen.values());
  }, [activeSetId, resolverIndex]);

  // Compute filtered & grouped search results
  const matches = useMemo<SearchResultItem[]>(() => {
    const trimmed = query.trim();
    const folded = foldForSearch(trimmed);
    const itemsList: SearchResultItem[] = [];

    // 1. Riot ID direct jump when query includes `#` and non-empty gameName
    const matchedPlayers: SearchResultItem[] = [];
    if (trimmed.includes('#')) {
      const hashIdx = trimmed.indexOf('#');
      const rawName = trimmed.slice(0, hashIdx).trim();
      const rawTag = trimmed.slice(hashIdx + 1).trim();
      if (rawName.length > 0) {
        const tagUpper = rawTag.toUpperCase();
        const inferredRegion =
          tagUpper === 'KR1' || tagUpper === 'KR'
            ? 'kr'
            : tagUpper === 'NA1' || tagUpper === 'NA'
            ? 'na1'
            : tagUpper.startsWith('EUW')
            ? 'euw1'
            : 'vn2';
        const resolvedTag = rawTag || inferredRegion.toUpperCase();
        const normalizedRiotId = `${rawName}#${resolvedTag}`;
        matchedPlayers.push({
          id: `player:${normalizedRiotId}`,
          group: 'player',
          href: `/player?q=${encodeURIComponent(normalizedRiotId)}&region=${inferredRegion}`,
          label: t('search_jump_player', { riotId: normalizedRiotId }),
          sublabel: `${inferredRegion.toUpperCase()} · Riot Account-v1`,
        });
      }
    }

    // 1b. Tools & reference routes
    const toolEntries: Array<{
      id: string;
      href: string;
      label: string;
      sublabel: string;
      badge?: string;
      keywords: string;
    }> = [
      {
        id: 'tool:collab',
        href: '/collab',
        label: t('nav_dd_tool_collab'),
        sublabel:
          language === 'en'
            ? 'Set 19 · Collab Flex Solver & Pool Tier Evaluator'
            : 'Mùa 19 · Đánh giá pool Hợp Tác & gợi ý xoay bài',
        badge: t('nav_badge_set19'),
        keywords:
          'collab xoay bai hop tac sona nha san xuat colab flex solver random pool evaluator',
      },
      ...(IS_SET_19 ? [{
        id: 'tool:rewards',
        href: '/rewards',
        label: t('nav_rewards'),
        sublabel: language === 'en'
          ? 'Trait, champion, and augment rewards'
          : 'Phần thưởng tộc hệ, tướng và lõi nâng cấp',
        keywords: 'rewards loot phan thuong ti le odds',
      }] : []),
      {
        id: 'tool:champion-builds',
        href: '/builds',
        label: t('nav_champion_builds'),
        sublabel: language === 'en' ? 'Ranked champion and item statistics' : 'Số liệu tướng và trang bị trong đấu xếp hạng',
        keywords: 'champion build item stats do theo tuong trang bi',
      },
      {
        id: 'tool:builder',
        href: '/builder',
        label: t('nav_dd_tool_builder'),
        sublabel:
          language === 'en'
            ? '28-Hex Board · 94 Units & In-Game Team Code'
            : 'Bàn cờ 28 ô · 94 tướng & Mã Đội hình in-game',
        keywords:
          'builder xep co xep doi hinh team planner board hex code ma doi',
      },
      {
        id: 'tool:items',
        href: '/items',
        label: t('nav_dd_tool_items'),
        sublabel:
          language === 'en'
            ? '10-Piece Bench · Slam Items & Carousel Priority'
            : 'Hàng chờ mảnh đồ · Ghép đồ Slam & Ưu tiên Đi Chợ',
        keywords:
          'items xoay bai theo do ghep do trang bi item flex pivot slam bench carousel',
      },
    ];

    const matchedTools: SearchResultItem[] = [];
    for (const entry of toolEntries) {
      const haystack = foldForSearch(
        `${entry.label} ${entry.sublabel} ${entry.keywords} ${entry.href}`
      );
      if (!folded || haystack.includes(folded)) {
        matchedTools.push({
          id: entry.id,
          group: 'tools',
          href: entry.href,
          label: entry.label,
          sublabel: entry.sublabel,
          badge: entry.badge,
        });
      }
    }

    // 2. Meta Comps
    const matchedComps: SearchResultItem[] = [];
    for (const comp of effectiveComps) {
      const viName = resolveCompDisplayTitle(comp, resolverIndex, 'vi');
      const enName = resolveCompDisplayTitle(comp, resolverIndex, 'en');
      const displayName = language === 'en' ? enName : viName;
      const playstyleLabel = comp.guide_notes?.playstyle
        ? localizePlaystyle(comp.guide_notes.playstyle, language)
        : 'Meta';

      const unitNames = (comp.core_units || []).map((u) => {
        const resolved = resolveUnit(u.champion_id, { index: resolverIndex });
        return `${u.name} ${resolved?.nameVi || ''} ${resolved?.nameEn || ''}`;
      });
      const traitNames = (comp.core_traits || []).map((tr) => tr.name);
      const haystack = foldForSearch(
        `${viName} ${enName} ${comp.custom_name || ''} ${comp.guide_notes?.custom_name_en || ''} ${comp.guide_notes?.playstyle || ''} ${playstyleLabel} ${unitNames.join(' ')} ${traitNames.join(' ')}`
      );

      if (!folded || haystack.includes(folded)) {
        const tier = getEffectiveTier(comp);
        matchedComps.push({
          id: `comp:${comp.comp_signature}`,
          group: 'comps',
          href: `/?comp=${encodeURIComponent(comp.comp_signature)}`,
          label: displayName,
          // Curated guides have no ranked games; show their figures only when real.
          sublabel: comp.games_count > 0
            ? `${playstyleLabel} · ${comp.games_count} ${t('matches')}`
            : playstyleLabel,
          tier,
          avgPlacement: comp.games_count > 0 ? Number(comp.avg_placement) : undefined,
        });
      }
      if (matchedComps.length >= (folded ? 5 : 4)) break;
    }

    // 3. Champions
    const matchedChampions: SearchResultItem[] = [];
    for (const unit of allUnits) {
      const displayName = language === 'en' ? unit.nameEn : unit.nameVi;
      const haystack = foldForSearch(
        `${unit.nameVi} ${unit.nameEn} ${unit.traitsVi.join(' ')} ${unit.traitsEn.join(' ')}`
      );
      if (!folded || haystack.includes(folded)) {
        const displayTraits = language === 'en' ? unit.traitsEn : unit.traitsVi;
        matchedChampions.push({
          id: `champ:${unit.id}`,
          group: 'champions',
          href: `/units/${normalizeEntitySlug(unit.id, 'unit') || encodeURIComponent(unit.id)}`,
          label: displayName,
          sublabel: displayTraits.join(' · '),
          iconUrl: unit.iconUrl,
          cost: unit.cost,
        });
        if (folded) matchedChampions.push({
          id: `champ:builds:${unit.id}`,
          group: 'champions',
          href: `/builds/${normalizeEntitySlug(unit.id, 'unit') || encodeURIComponent(unit.id)}`,
          label: displayName,
          sublabel: t('nav_champion_builds'),
          iconUrl: unit.iconUrl,
          cost: unit.cost,
        });
      }
      if (matchedChampions.length >= (folded ? 12 : 4)) break;
    }

    // 4. Items
    const matchedItems: SearchResultItem[] = [];
    if (folded) {
      for (const item of allItems) {
        const displayName = language === 'en' ? item.nameEn : item.nameVi;
        const haystack = foldForSearch(`${item.nameVi} ${item.nameEn} ${item.id} ${previousEquipmentName(item.id) ?? ''}`);
        if (haystack.includes(folded)) {
          matchedItems.push({
            id: `item:${item.id}`,
            group: 'items',
            href: `/database?tab=items&q=${encodeURIComponent(displayName)}`,
            label: displayName,
            iconUrl: item.iconUrl,
            itemSlug: item.id,
          });
        }
        if (matchedItems.length >= 5) break;
      }
    }

    // 5. Traits
    const matchedTraits: SearchResultItem[] = [];
    if (folded) {
      for (const tr of allTraits) {
        const displayName = language === 'en' ? tr.nameEn : tr.nameVi;
        const haystack = foldForSearch(`${tr.nameVi} ${tr.nameEn} ${tr.id}`);
        if (haystack.includes(folded)) {
          matchedTraits.push({
            id: `trait:${tr.id}`,
            group: 'traits',
            href: `/database?tab=traits&q=${encodeURIComponent(displayName)}`,
            label: displayName,
            iconUrl: tr.iconUrl,
          });
        }
        if (matchedTraits.length >= 5) break;
      }
    }

    // Assemble results strictly in GROUP_ORDER so results[activeIndex] always matches rendered flatIndex
    const grouped: Record<SearchResultGroup, SearchResultItem[]> = {
      player: matchedPlayers,
      tools: matchedTools,
      champions: matchedChampions,
      items: matchedItems,
      traits: matchedTraits,
      comps: matchedComps,
    };
    for (const groupKey of GROUP_ORDER) {
      itemsList.push(...grouped[groupKey]);
    }

    return itemsList;
  }, [query, effectiveComps, allUnits, allItems, allTraits, resolverIndex, language, t]);

  const showRecent = !query.trim() && recent.length > 0;
  const results = useMemo(
    () => showRecent ? [...recent, ...matches] : matches,
    [matches, recent, showRecent]
  );

  // Keep activeIndex within bounds when results change
  useEffect(() => {
    setActiveIndex((prev) => {
      if (results.length === 0) return 0;
      return Math.min(prev, results.length - 1);
    });
  }, [results.length]);

  const navigateToResult = useCallback(
    (item: SearchResultItem) => {
      setRecent((prev) => [item, ...prev.filter((entry) => entry.id !== item.id)].slice(0, 4));
      onClose();
      router.push(item.href);
    },
    [onClose, router]
  );

  // Global modal keyboard navigation (Escape, ArrowUp, ArrowDown, Enter)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && modalRef.current) {
        const controls = modalRef.current.querySelectorAll<HTMLElement>('input:enabled, button:enabled');
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (!modalRef.current.contains(document.activeElement) ||
            document.activeElement === (e.shiftKey ? first : last)) {
          e.preventDefault();
          (e.shiftKey ? last : first)?.focus();
        }
        return;
      }
      if (results.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % results.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
      } else if (e.key === 'Enter' && e.target === inputRef.current) {
        e.preventDefault();
        const selected = results[activeIndex];
        if (selected) {
          navigateToResult(selected);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, results, activeIndex, onClose, navigateToResult]);

  // Keep active row scrolled into view
  useEffect(() => {
    const el = itemRefs.current[activeIndex];
    if (el) {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex]);

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
      onClose();
    }
  };

  if (!isOpen) return null;

  // Group results preserving flat global index for keyboard navigation
  const groupOrder = showRecent ? ['recent' as const, ...GROUP_ORDER] : GROUP_ORDER;
  const groupLabels: Record<SearchResultGroup, string> = {
    player: 'Riot ID',
    tools: t('search_group_tools'),
    champions: t('search_group_champions'),
    items: t('search_group_items'),
    traits: t('search_group_traits'),
    comps: t('search_group_comps'),
  };

  const groupIcons: Record<SearchResultGroup, React.ReactNode> = {
    player: <UserSearch className="w-3.5 h-3.5" strokeWidth={1.75} />,
    tools: <Wrench className="w-3.5 h-3.5" strokeWidth={1.75} />,
    champions: <Users className="w-3.5 h-3.5" strokeWidth={1.75} />,
    items: <Package className="w-3.5 h-3.5" strokeWidth={1.75} />,
    traits: <Hexagon className="w-3.5 h-3.5" strokeWidth={1.75} />,
    comps: <Swords className="w-3.5 h-3.5" strokeWidth={1.75} />,
  };

  let runningIndex = 0;

  return (
    <div
      onClick={handleBackdropClick}
      className="fixed inset-0 z-[110] flex items-center justify-center p-3 station-scrim"
      role="dialog"
      aria-modal="true"
      aria-label={t('search_trigger')}
    >
      <div
        ref={modalRef}
        className="w-full max-w-2xl bg-[var(--bg-surface)] border-2 border-[var(--edge)] rounded-lg overflow-hidden flex flex-col max-h-[min(38rem,85dvh)]"
      >
        {/* Search Input Header */}
        <div className="flex items-center gap-2.5 px-3 py-2 border-b border-[var(--border-subtle)] bg-[var(--route-tint)]">
          <Search
            className="w-4 h-4 shrink-0 text-[var(--text-muted)]"
            strokeWidth={1.75}
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            aria-label={t('search_trigger')}
            placeholder={t('search_placeholder')}
            className="flex-1 min-w-0 bg-transparent border-none text-body text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            autoComplete="off"
            spellCheck={false}
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setActiveIndex(0);
                inputRef.current?.focus();
              }}
              className="station-target inline-grid place-items-center rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-slot)] transition-colors"
              aria-label={t('search_clear_query')}
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="station-button px-1.5 py-0.5 rounded-sm bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-caption tabular-nums font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
          >
            ESC
          </button>
        </div>

        {/* Search Results Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-2 space-y-2">
          {results.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--text-muted)]">
              {t('search_no_results')}
            </div>
          ) : (
            groupOrder.map((groupKey) => {
              const groupItems = groupKey === 'recent' ? recent : matches.filter((r) => r.group === groupKey);
              if (groupItems.length === 0) return null;

              return (
                <div key={groupKey} className="space-y-1">
                  {groupKey !== 'player' && (
                    <div className="flex items-center gap-1.5 px-2.5 pt-1 pb-0.5 text-label font-bold text-[var(--route-text)]">
                      {groupKey !== 'recent' && groupIcons[groupKey]}
                      <span>{groupKey === 'recent' ? t('search_recent') : groupLabels[groupKey]}</span>
                    </div>
                  )}

                  {groupItems.map((item) => {
                    const flatIndex = runningIndex++;
                    const isSelected = flatIndex === activeIndex;

                    return (
                      <button
                        key={item.id}
                        ref={(el) => {
                          itemRefs.current[flatIndex] = el;
                        }}
                        type="button"
                        onMouseEnter={() => setActiveIndex(flatIndex)}
                        onClick={() => navigateToResult(item)}
                        className={`w-full min-h-11 flex items-center justify-between gap-2 px-2.5 py-2 rounded-md text-left transition-colors duration-100 border ${
                          isSelected
                            ? 'bg-[var(--route-tint)] border-[var(--route-text)]'
                            : 'bg-transparent border-transparent hover:bg-[var(--bg-slot)]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          {/* Icon / Avatar / Badge */}
                          {item.group === 'player' && (
                            <div className="w-7 h-7 rounded-xs bg-[var(--bg-container)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0 text-[var(--text-secondary)]">
                              <UserSearch className="w-4 h-4" strokeWidth={1.75} />
                            </div>
                          )}

                          {item.group === 'tools' && (
                            <div className="w-7 h-7 rounded-xs bg-[var(--bg-container)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0 text-[var(--text-secondary)]">
                              <Wrench className="w-4 h-4" strokeWidth={1.75} />
                            </div>
                          )}

                          {item.group === 'champions' && (
                            <div
                              className={`w-7 h-7 rounded-xs overflow-hidden shrink-0 bg-[var(--bg-slot)] champion-cost-border ${
                                (item.cost ?? 1) >= 7 ? 'cost-7-prismatic' : ''
                              }`}
                              style={{
                                border: `2px solid ${getCostBorderColor(item.cost ?? 1)}`,
                              }}
                            >
                              {item.iconUrl ? (
                                <Image
                                  src={item.iconUrl}
                                  alt={item.label}
                                  width={28}
                                  height={28}
                                  className="w-full h-full object-cover"
                                  unoptimized
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-caption font-bold text-[var(--text-secondary)]">
                                  {item.label.slice(0, 2)}
                                </div>
                              )}
                            </div>
                          )}

                          {item.group === 'items' && (
                            <div className="w-7 h-7 rounded-xs bg-[var(--bg-slot)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                              <ItemIcon
                                item={item.iconUrl || item.itemSlug || item.label}
                                name={item.label}
                                size={22}
                                showTooltip={false}
                              />
                            </div>
                          )}

                          {item.group === 'traits' && (
                            <TraitIcon
                              iconUrl={item.iconUrl}
                              name={item.label}
                              size={28}
                              variant="tile"
                              tone="adaptive"
                            />
                          )}

                          {item.group === 'comps' && item.tier && (
                            <TierCrest tier={item.tier} size={28} />
                          )}

                          {/* Text */}
                          <div className="min-w-0 flex-1">
                            <div className="text-body-sm font-semibold text-[var(--text-primary)] [overflow-wrap:anywhere]">
                              <StarText text={item.label} language={language} />
                            </div>
                            {item.sublabel && (
                              <div className="text-caption text-[var(--text-muted)] [overflow-wrap:anywhere]">
                                <StarText text={item.sublabel} language={language} />
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Right Meta */}
                        <div className="flex items-center gap-2 shrink-0">
                          {item.group === 'tools' && item.badge && (
                            <span className="px-1.5 py-0.5 rounded-xs border border-[var(--border-subtle)] text-caption font-semibold text-[var(--text-secondary)]">
                              {item.badge}
                            </span>
                          )}

                          {item.group === 'champions' && item.cost !== undefined && (
                            <span
                              className="px-1.5 py-0.5 rounded-xs bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-caption font-bold tabular-nums"
                              style={{ color: 'var(--text-primary)' }}
                            >
                              {item.cost}g
                            </span>
                          )}

                          {item.group === 'comps' && item.avgPlacement !== undefined && (
                            <span className="text-xs font-bold text-[var(--text-primary)] tabular-nums">
                              {item.avgPlacement.toFixed(2)}
                            </span>
                          )}

                          <ArrowUpRight
                            className={`w-3.5 h-3.5 transition-colors ${
                              isSelected
                                ? 'text-[var(--text-primary)]'
                                : 'text-[var(--text-muted)]'
                            }`}
                            strokeWidth={1.75}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>

        {/* Footer Hints */}
        <div className="flex items-center justify-between px-3.5 py-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-caption text-[var(--text-muted)]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <CornerDownLeft className="w-3 h-3" strokeWidth={1.75} />
              <span>{t('search_hint_enter')}</span>
            </span>
            <span>{t('search_hint_esc')}</span>
          </div>
          <span className="tabular-nums font-medium">
            {results.length}
          </span>
        </div>
      </div>
    </div>
  );
};
