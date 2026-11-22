'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CaretDown,
  CaretUp,
  Check,
  ClipboardText,
  Lightning,
  PushPin,
  Sparkle,
  TrendUp,
  Wrench,
} from '@phosphor-icons/react';
import {
  CompUnit,
  MetaComp,
  PlaystyleTag,
  RegionCode,
  SupportedLanguage,
} from '@/types/tft';
import { cn } from '@/lib/utils';
import {
  createEntityResolverIndex,
  enrichResolvedTraits,
  EntityResolverIndex,
  generateBilingualCompTitle,
  isGarbageCompTitle,
  ResolvedItem,
  resolveItem,
  resolveTrait,
  resolveUnit,
} from '@/lib/adapters/entity-resolver';
import { encodeTeamPlannerCode } from '@/lib/adapters/team-planner-code';
import { BuilderHexUnit, encodeBoardState } from '@/lib/builder-codec';
import { useOptionalEntityTooltip } from '@/contexts/EntityTooltipContext';
import { usePinnedComps } from '@/contexts/PinnedCompsContext';
import { usePreferences } from '@/context/PreferencesContext';
import { TierCrest } from '@/components/ui/TierCrest';
import { TraitBadgeHex } from '@/components/comps/TraitBadgeHex';
import { CompUnitPortrait } from '@/components/comps/CompUnitPortrait';
import { CompExpandedPanel } from '@/components/comps/CompExpandedPanel';

export interface CompCardProps {
  comp: MetaComp;
  defaultExpanded?: boolean;
  isSpicy?: boolean;
  isHotMeta?: boolean;
  totalGamesAnalyzed?: number;
  dataSource?: 'live_crawler' | 'pbe_curated';
}

export type DerivedTier = 'S' | 'A' | 'B' | 'C' | 'D' | 'SPECIAL';

export type EarnedStatusKind = 'pinned' | 'spicy' | 'trending';

export interface EarnedStatusBadge {
  kind: EarnedStatusKind;
  label: string;
  className: string;
}

// ─── Pure Exported Domain Helpers (UI & Verification Ready) ──────────────────

export function deriveCompTier(comp: MetaComp): DerivedTier {
  const raw = (comp.tier_override || '').trim().toUpperCase();
  if (
    raw === 'SPECIAL' ||
    raw === 'SPICY' ||
    raw === 'DỊ' ||
    raw === 'DI' ||
    raw === 'PEAK'
  ) {
    return 'SPECIAL';
  }
  if (raw === 'S' || raw === 'A' || raw === 'B' || raw === 'C' || raw === 'D') {
    return raw as DerivedTier;
  }

  // Tự động phân loại SPECIAL nếu comp được gán cờ is_spicy hoặc có từ khóa bài dị
  const sig = (comp.comp_signature || '').toLowerCase();
  const name = (comp.custom_name || '').toLowerCase();
  if (
    comp.guide_notes?.is_spicy ||
    sig.includes('spicy') ||
    name.includes('bài dị')
  ) {
    return 'SPECIAL';
  }

  const avg = Number(comp.avg_placement);
  if (!Number.isFinite(avg)) return 'B';
  if (avg <= 3.85) return 'S';
  if (avg <= 4.10) return 'A';
  if (avg <= 4.35) return 'B';
  if (avg <= 4.65) return 'C';
  return 'D';
}

export function resolveEarnedStatusPill(params: {
  isPinned: boolean;
  isSpicy: boolean;
  isHotMeta: boolean;
  avgPlacement: number;
  language: SupportedLanguage;
}): EarnedStatusBadge | null {
  const { isPinned, isSpicy, isHotMeta, avgPlacement, language } = params;
  const isEn = language === 'en';

  if (isPinned) {
    return {
      kind: 'pinned',
      label: isEn ? 'Pinned' : 'Ghim',
      className:
        'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/35',
    };
  }

  if (isSpicy) {
    return {
      kind: 'spicy',
      label: isEn ? 'Spicy' : 'Bài Dị',
      className:
        'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/35',
    };
  }

  if (isHotMeta && avgPlacement <= 3.85) {
    return {
      kind: 'trending',
      label: isEn ? 'Trending' : 'Thịnh Hành',
      className:
        'bg-[var(--tier-s-bg)] text-[var(--tier-s)] border-[var(--tier-s)]/35',
    };
  }

  return null;
}

export function resolveCompDisplayTitle(
  comp: MetaComp,
  index: EntityResolverIndex,
  language: SupportedLanguage
): string {
  const auto = generateBilingualCompTitle(
    comp.core_traits || [],
    comp.core_units || [],
    index
  );

  if (language === 'en') {
    const curatedEn = comp.guide_notes?.custom_name_en;
    if (curatedEn && !isGarbageCompTitle(curatedEn)) {
      return curatedEn.trim();
    }
    return auto.en;
  }

  if (comp.custom_name && !isGarbageCompTitle(comp.custom_name)) {
    return comp.custom_name.trim();
  }
  return auto.vi;
}

export function localizePlaystyle(
  playstyle: PlaystyleTag | string | undefined,
  language: SupportedLanguage
): string {
  const isEn = language === 'en';
  const ps = (playstyle || '').trim();
  const psLower = ps.toLowerCase();

  if (psLower.includes('hero augment') || psLower.includes('lõi anh hùng')) {
    return isEn ? 'Hero Slow Roll' : 'Lõi Anh Hùng';
  }
  if (psLower === 'slow roll 5' || psLower === 'slow roll lvl 5' || psLower.includes('roll 5')) {
    return isEn ? 'Reroll 1-Cost (Lv 5)' : 'Reroll 1V (Cấp 5)';
  }
  if (psLower === 'slow roll 6' || psLower === 'slow roll lvl 6' || psLower.includes('roll 6')) {
    return isEn ? 'Reroll 2-Cost (Lv 6)' : 'Reroll 2V (Cấp 6)';
  }
  if (psLower === 'slow roll 7' || psLower === 'slow roll lvl 7' || psLower.includes('roll 7')) {
    return isEn ? 'Reroll 3-Cost (Lv 7)' : 'Reroll 3V (Cấp 7)';
  }
  if (psLower === 'fast 8' || psLower === 'standard 4 tiền') {
    return 'Fast 8';
  }
  if (psLower.includes('fast 9') || psLower.includes('exodia') || psLower.includes('fast 10')) {
    return isEn ? 'Fast 9 / Exodia' : 'Fast 9 / Exodia';
  }
  if (psLower === 'hyper roll') {
    return 'Hyper Roll';
  }

  return playstyle || 'Standard';
}

export function buildBuilderBoardUnits(
  comp: MetaComp,
  index: EntityResolverIndex,
  resolveByIconUrl?: (url: string) => ResolvedItem | null
): BuilderHexUnit[] {
  const coreByCanonical = new Map<string, CompUnit>();
  const coreByRawLower = new Map<string, CompUnit>();

  for (const unit of comp.core_units ?? []) {
    const resolved =
      resolveUnit(unit.champion_id, { index }) ??
      (unit.name ? resolveUnit(unit.name, { index }) : null);
    const canonicalId = resolved?.id ?? unit.champion_id;
    coreByCanonical.set(canonicalId, unit);
    coreByRawLower.set(unit.champion_id.toLowerCase(), unit);
  }

  const normalizeItemIds = (rawItems: string[] | undefined): string[] => {
    if (!rawItems || rawItems.length === 0) return [];
    return rawItems.slice(0, 3).map((raw) => {
      const resolved =
        resolveItem(raw, { index }) ?? resolveByIconUrl?.(raw) ?? null;
      return resolved?.id ?? raw;
    });
  };

  const occupiedHexes = new Set<string>();
  const placedUnitIds = new Set<string>();
  const result: BuilderHexUnit[] = [];

  // 1. Place positioned units from board_positioning merged with core_units
  for (const pos of comp.board_positioning ?? []) {
    const resolved = resolveUnit(pos.champion_id, { index });
    const canonicalId = resolved?.id ?? pos.champion_id;
    const matchedCore =
      coreByCanonical.get(canonicalId) ??
      coreByRawLower.get(pos.champion_id.toLowerCase());

    const row = Math.min(Math.max(Number(pos.row) || 0, 0), 3);
    const col = Math.min(Math.max(Number(pos.col) || 0, 0), 6);
    const hexKey = `${row}-${col}`;
    if (occupiedHexes.has(hexKey)) continue;

    occupiedHexes.add(hexKey);
    placedUnitIds.add(canonicalId);

    const rawItems =
      pos.items && pos.items.length > 0
        ? pos.items
        : matchedCore?.bis_items ?? [];

    result.push({
      champion_id: canonicalId,
      name: resolved?.nameVi ?? matchedCore?.name ?? canonicalId,
      row,
      col,
      cost: resolved?.cost ?? pos.cost ?? matchedCore?.cost ?? 1,
      star_level: matchedCore?.star_level ?? 2,
      items: normalizeItemIds(rawItems),
      icon_url: resolved?.iconUrl || pos.icon_url || matchedCore?.icon_url || '',
      traits: resolved?.traitsVi ?? [],
    });
  }

  // 2. Place any remaining core_units not already in board_positioning
  const findFreeHex = (preferFront: boolean): { row: number; col: number } | null => {
    const rowOrder = preferFront ? [0, 1, 2, 3] : [3, 2, 1, 0];
    const colOrder = [3, 2, 4, 1, 5, 0, 6];
    for (const r of rowOrder) {
      for (const c of colOrder) {
        if (!occupiedHexes.has(`${r}-${c}`)) {
          return { row: r, col: c };
        }
      }
    }
    return null;
  };

  for (const unit of comp.core_units ?? []) {
    const resolved =
      resolveUnit(unit.champion_id, { index }) ??
      (unit.name ? resolveUnit(unit.name, { index }) : null);
    const canonicalId = resolved?.id ?? unit.champion_id;
    if (placedUnitIds.has(canonicalId)) continue;

    const free = findFreeHex(Boolean(unit.is_main_tank) || (unit.cost <= 2 && !unit.is_carry));
    if (!free) break;

    occupiedHexes.add(`${free.row}-${free.col}`);
    placedUnitIds.add(canonicalId);

    result.push({
      champion_id: canonicalId,
      name: resolved?.nameVi ?? unit.name,
      row: free.row,
      col: free.col,
      cost: resolved?.cost ?? unit.cost ?? 1,
      star_level: unit.star_level ?? 2,
      items: normalizeItemIds(unit.bis_items),
      icon_url: resolved?.iconUrl || unit.icon_url || '',
      traits: resolved?.traitsVi ?? [],
    });
  }

  return result;
}

export function buildBuilderHref(
  comp: MetaComp,
  displayTitle: string,
  index: EntityResolverIndex,
  resolveByIconUrl?: (url: string) => ResolvedItem | null
): string {
  const units = buildBuilderBoardUnits(comp, index, resolveByIconUrl);
  if (units.length === 0) return '/builder';
  const code = encodeBoardState(displayTitle, units);
  return code ? `/builder?code=${code}` : '/builder';
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function getAvgPlacementColorClass(avg: number): string {
  if (avg <= 3.80) return 'text-[#10b981]';
  if (avg <= 4.30) return 'text-[var(--text-primary)]';
  return 'text-[var(--tier-a)]';
}

// ─── Main CompCard ───────────────────────────────────────────────────────────

export const CompCard: React.FC<CompCardProps> = ({
  comp,
  defaultExpanded = false,
  isSpicy,
  isHotMeta = false,
  totalGamesAnalyzed,
  dataSource,
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [copiedCodeToast, setCopiedCodeToast] = useState(false);
  const [pinLimitToast, setPinLimitToast] = useState(false);

  const tooltipCtx = useOptionalEntityTooltip();
  const { language, t } = usePreferences();
  const { isPinned, togglePinComp, maxPinnedComps } = usePinnedComps();

  const fallbackIndex = useMemo(() => createEntityResolverIndex(), []);
  const resolverIndex = tooltipCtx?.resolverIndex ?? fallbackIndex;
  const resolveByIconUrl = tooltipCtx?.resolveItemByIconUrl;
  const isEn = language === 'en';

  const isUserPinned = isPinned(comp.comp_signature);
  const hasPinnedStatus = isUserPinned || Boolean(comp.is_pinned);
  const effectiveSpicy = Boolean(
    isSpicy ??
      (comp.guide_notes?.is_spicy ||
        comp.tier_override === 'Spicy' ||
        (comp.games_count < 600 && comp.avg_placement < 3.65))
  );

  const tier = deriveCompTier(comp);
  const hasExplicitStandardOverride =
    comp.tier_override === 'S' ||
    comp.tier_override === 'A' ||
    comp.tier_override === 'B' ||
    comp.tier_override === 'C' ||
    comp.tier_override === 'D';
  const isSpecialCrest =
    comp.tier_override === 'Spicy' ||
    (effectiveSpicy && !hasExplicitStandardOverride);
  const crestTier = isSpecialCrest ? 'SPECIAL' : tier;

  const displayTitle = useMemo(
    () => resolveCompDisplayTitle(comp, resolverIndex, language),
    [comp, resolverIndex, language]
  );

  const statusPill = resolveEarnedStatusPill({
    isPinned: hasPinnedStatus,
    isSpicy: effectiveSpicy,
    isHotMeta,
    avgPlacement: Number(comp.avg_placement),
    language,
  });

  const playstyleLabel = localizePlaystyle(comp.guide_notes?.playstyle, language);

  const isHeroAugment = Boolean(
    comp.guide_notes?.category === 'hero_augment' ||
      comp.comp_signature.toLowerCase().includes('hero') ||
      comp.custom_name?.toLowerCase().includes('lõi anh hùng')
  );

  const regions = (comp.regions_seen ?? []) as RegionCode[];
  const regionLabel =
    regions.length === 0
      ? 'GLOBAL'
      : regions.length === 1
      ? regions[0].toUpperCase()
      : `${regions[0].toUpperCase()} +${regions.length - 1}`;

  // Active traits — with fallback computation from core_units when core_traits is empty
  const visibleTraits = useMemo(() => {
    const enriched = enrichResolvedTraits(comp.core_traits || [], {
      index: resolverIndex,
      lang: language,
    });
    if (enriched.length > 0) return enriched;

    // Fallback: compute trait counts from core_units via resolveUnit
    const traitCountMap = new Map<string, { viName: string; count: number }>();
    for (const unit of comp.core_units || []) {
      const resolved =
        resolveUnit(unit.champion_id, { index: resolverIndex }) ??
        (unit.name ? resolveUnit(unit.name, { index: resolverIndex }) : null);
      if (!resolved) continue;
      // Use Vietnamese trait names as keys for deduplication
      for (const traitVi of resolved.traitsVi) {
        const existing = traitCountMap.get(traitVi);
        traitCountMap.set(traitVi, {
          viName: traitVi,
          count: (existing?.count ?? 0) + 1,
        });
      }
    }

    const rawTraits: import('@/types/tft').CompTraitInfo[] = [];
    for (const [traitVi, { count }] of traitCountMap.entries()) {
      const traitResolved = resolveTrait(traitVi, { index: resolverIndex });
      const isUnique = traitResolved?.isUnique || false;
      if (count < 2 && !isUnique) continue; // skip unactivated traits unless solo unique
      rawTraits.push({
        trait_id: traitResolved?.id || traitVi,
        name: traitVi,
        count,
        style: isUnique ? 'gold' : 'bronze',
      });
    }

    return enrichResolvedTraits(rawTraits, { index: resolverIndex, lang: language });
  }, [comp.core_traits, comp.core_units, resolverIndex, language]);
  const topTraits = visibleTraits.slice(0, 5);

  // Team Planner code & /builder URL
  const teamPlannerCode = useMemo(
    () =>
      encodeTeamPlannerCode(
        comp.core_units || [],
        comp.set_id || 'TFTSet18'
      ),
    [comp.core_units, comp.set_id]
  );

  const builderHref = useMemo(
    () => buildBuilderHref(comp, displayTitle, resolverIndex, resolveByIconUrl),
    [comp, displayTitle, resolverIndex, resolveByIconUrl]
  );

  const handleCopyTeamPlanner = (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      navigator.clipboard.writeText(teamPlannerCode);
      setCopiedCodeToast(true);
      setTimeout(() => setCopiedCodeToast(false), 2400);
    } catch {
      // ignore clipboard permission errors
    }
  };

  const handleTogglePin = (e: React.MouseEvent) => {
    e.stopPropagation();
    const res = togglePinComp(comp);
    if (res.limitReached) {
      setPinLimitToast(true);
      setTimeout(() => setPinLimitToast(false), 2600);
    }
  };

  const handleToggleExpand = (e: React.MouseEvent) => {
    e.stopPropagation();
    setExpanded((prev) => !prev);
  };

  const avgNum = Number(comp.avg_placement);
  const winRateNum = Number(comp.win_rate);
  const top4Num = Number(comp.top4_rate);

  const hasTotalGames =
    typeof totalGamesAnalyzed === 'number' && totalGamesAnalyzed > 0;
  const isPbeCurated =
    dataSource === 'pbe_curated' ||
    (dataSource === undefined &&
      ((comp.patch || '').toLowerCase().includes('pbe') || !hasTotalGames));
  const pickRateStr = hasTotalGames
    ? `${((comp.games_count / totalGamesAnalyzed) * 100).toFixed(1)}%`
    : comp.games_count > 999
    ? `${(comp.games_count / 1000).toFixed(1)}k`
    : String(comp.games_count);

  return (
    <article
      className={cn(
        'w-full surface-card transition-[background-color,border-color] duration-150',
        expanded
          ? 'border-[var(--border-strong)]'
          : 'hover:bg-[var(--bg-elevated)] hover:border-[var(--accent-border)]'
      )}
    >
      {/* Inline Copy Confirmation Banner */}
      {copiedCodeToast && (
        <div className="bg-[var(--accent-subtle)] border-b border-[var(--divider-hairline)] rounded-t-[11px] px-4 py-1.5 flex items-center justify-between text-xs text-[var(--accent-primary)]">
          <div className="flex items-center gap-2 font-medium">
            <Check className="w-3.5 h-3.5 shrink-0" weight="bold" />
            <span>{t('copied_team_planner')}</span>
          </div>
          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-[6px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] tabular-nums">
            {teamPlannerCode}
          </span>
        </div>
      )}

      {/* Inline Pin Limit Feedback Banner */}
      {pinLimitToast && (
        <div
          className="bg-[var(--tier-a-bg)] border-b border-[var(--divider-hairline)] rounded-t-[11px] px-4 py-1.5 flex items-center justify-between text-xs"
          style={{ color: 'var(--tier-a)' }}
        >
          <div className="flex items-center gap-2 font-medium">
            <PushPin className="w-3.5 h-3.5 shrink-0" weight="duotone" />
            <span>
              {isEn
                ? `Maximum ${maxPinnedComps} pinned comps reached. Unpin one in the left wing first.`
                : `Chỉ ghim tối đa ${maxPinnedComps} đội hình. Hãy bỏ ghim 1 bài ở cánh trái trước.`}
            </span>
          </div>
          <span className="font-mono text-[10px] font-bold tabular-nums">
            {t('wing_pinned_count', {
              count: maxPinnedComps,
              max: maxPinnedComps,
            })}
          </span>
        </div>
      )}

      {/* ================================================================= */}
      {/* COLLAPSED GRID: lg:grid-cols-[228px_minmax(0,1fr)_296px]           */}
      {/* ================================================================= */}
      <div
        onClick={() => setExpanded((prev) => !prev)}
        className={cn(
          'px-3.5 py-2.5 cursor-pointer grid grid-cols-1 lg:grid-cols-[228px_minmax(0,1fr)_296px] items-center gap-3',
          expanded ? 'rounded-t-[11px]' : 'rounded-[11px]'
        )}
      >
        {/* ── COL 1: Identity (228px) ──────────────────────────────────── */}
        <div className="flex items-start gap-2.5 min-w-0">
          {/* Bespoke Tier Crest (40x40px) */}
          <TierCrest
            tier={crestTier}
            size="md"
            className="mt-0.5 shrink-0"
          />

          <div className="flex-1 min-w-0">
            {/* Clean Localized Comp Title (max 2 lines) */}
            <h3 className="text-[13px] font-bold text-[var(--text-primary)] leading-snug line-clamp-2">
              {displayTitle}
            </h3>

            {/* Playstyle + Region + At Most ONE Earned Status Pill */}
            <div className="flex items-center gap-1 mt-1 flex-wrap">
              {isHeroAugment && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[6px] text-[9.5px] font-bold border leading-none whitespace-nowrap bg-amber-500/[0.14] text-amber-500 dark:text-amber-400 border-amber-500/35">
                  <Sparkle className="w-2.5 h-2.5 shrink-0" weight="fill" />
                  {isEn ? 'Hero Augment' : 'Lõi Anh Hùng'}
                </span>
              )}

              {statusPill && (
                <span
                  className={cn(
                    'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[6px] text-[9.5px] font-bold border leading-none whitespace-nowrap',
                    statusPill.className
                  )}
                >
                  {statusPill.kind === 'pinned' && <PushPin className="w-2.5 h-2.5 shrink-0" weight="fill" />}
                  {statusPill.kind === 'spicy' && <Lightning className="w-2.5 h-2.5 shrink-0" weight="fill" />}
                  {statusPill.kind === 'trending' && <TrendUp className="w-2.5 h-2.5 shrink-0" weight="bold" />}
                  {statusPill.label}
                </span>
              )}

              <span className="inline-flex items-center px-1.5 py-0.5 rounded-[6px] text-[9.5px] font-medium bg-[var(--bg-slot)] text-[var(--text-secondary)] border border-[var(--border-subtle)] leading-none whitespace-nowrap">
                {playstyleLabel}
              </span>

              <span
                className="inline-flex items-center px-1.5 py-0.5 rounded-[6px] text-[9.5px] font-bold bg-[var(--bg-slot)] text-[var(--text-muted)] border border-[var(--border-subtle)] leading-none uppercase tracking-wider whitespace-nowrap"
                title={regions.map((r) => r.toUpperCase()).join(', ')}
              >
                {regionLabel}
              </span>
            </div>
          </div>
        </div>

        {/* ── COL 2: Traits + Units (minmax(0,1fr)) ────────────────────── */}
        <div className="flex flex-col gap-1.5 min-w-0">
          {/* Top Strip: TraitBadgeHex Pills */}
          {topTraits.length > 0 && (
            <div className="flex items-center gap-1 flex-wrap">
              {topTraits.map((trait) => (
                <TraitBadgeHex
                  key={trait.trait_id || trait.name}
                  trait={trait}
                  activeCount={trait.count}
                  compact
                />
              ))}
            </div>
          )}

          {/* Bottom Strip: Left-aligned 8-9 Champions (overflow-x-auto ONLY below 768px) */}
          <div className="w-full overflow-x-auto md:overflow-visible py-1 md:py-0 scrollbar-none">
            <div className="flex flex-nowrap md:flex-wrap items-start justify-start gap-1 xl:gap-1.5 px-0.5 md:px-0">
              {(comp.core_units ?? []).map((unit, idx) => (
                <CompUnitPortrait
                  key={`${unit.champion_id}-${idx}`}
                  unit={unit}
                  index={resolverIndex}
                  language={language}
                  resolveByIconUrl={resolveByIconUrl}
                />
              ))}
            </div>
          </div>
        </div>

        {/* ── COL 3: Micro-Actions + 4 Fixed-Width Stats (296px) ──────── */}
        <div className="flex flex-col gap-2 pt-2 lg:pt-0 border-t lg:border-t-0 border-[var(--divider-hairline)] shrink-0">
          {/* Top-Right Micro-Action Bar */}
          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-1.5">
            <span className="text-[10px] font-medium text-[var(--text-muted)] tabular-nums lg:hidden whitespace-nowrap">
              {isPbeCurated
                ? isEn
                  ? 'PBE Curated'
                  : 'Giáo án PBE'
                : `${comp.games_count.toLocaleString()} ${t('matches')}`}
            </span>

            <div className="flex items-center gap-1">
              {/* Pin Toggle */}
              <button
                type="button"
                onClick={handleTogglePin}
                className={cn(
                  'h-7 px-2 inline-flex items-center justify-center gap-1 rounded-[8px] border text-[10px] font-semibold whitespace-nowrap transition-colors duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/45',
                  isUserPinned
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)]'
                    : 'bg-[var(--bg-slot)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:border-[var(--accent-border)] hover:bg-[var(--accent-subtle)]'
                )}
                title={isUserPinned ? t('wing_pinned_unpin') : t('wing_pinned_title')}
                aria-label={isUserPinned ? t('wing_pinned_unpin') : t('wing_pinned_title')}
                aria-pressed={isUserPinned}
              >
                <PushPin
                  className="w-3 h-3 shrink-0"
                  weight={isUserPinned ? 'fill' : 'duotone'}
                  aria-hidden="true"
                />
                <span>
                  {isUserPinned
                    ? isEn
                      ? 'Pinned'
                      : 'Đã Ghim'
                    : isEn
                    ? 'Pin'
                    : 'Ghim'}
                </span>
              </button>

              {/* 1-Click Copy In-Game Team Planner Code */}
              <button
                type="button"
                onClick={handleCopyTeamPlanner}
                className={cn(
                  'h-7 px-2 inline-flex items-center justify-center gap-1 rounded-[8px] border text-[10px] font-semibold whitespace-nowrap transition-colors duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/45',
                  copiedCodeToast
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)]'
                    : 'bg-[var(--bg-slot)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:border-[var(--accent-border)] hover:bg-[var(--accent-subtle)]'
                )}
                title={t('copy_team_planner')}
                aria-label={t('copy_team_planner')}
              >
                {copiedCodeToast ? (
                  <Check className="w-3 h-3 shrink-0" weight="bold" aria-hidden="true" />
                ) : (
                  <ClipboardText className="w-3 h-3 shrink-0" weight="duotone" aria-hidden="true" />
                )}
                <span>
                  {copiedCodeToast
                    ? isEn
                      ? 'Copied'
                      : 'Đã Chép'
                    : isEn
                    ? 'Copy'
                    : 'Copy Mã'}
                </span>
              </button>

              {/* Open in /builder */}
              <Link
                href={builderHref}
                onClick={(e) => e.stopPropagation()}
                className="h-7 px-2 inline-flex items-center gap-1 rounded-[8px] border bg-[var(--bg-slot)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:border-[var(--accent-border)] hover:bg-[var(--accent-subtle)] transition-colors duration-150 active:scale-[0.985] text-[10px] font-semibold whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/45"
                title={isEn ? 'Open in Team Builder' : 'Mở trong Xếp Cờ'}
                aria-label={isEn ? 'Open in Team Builder' : 'Mở trong Xếp Cờ'}
              >
                <Wrench className="w-3 h-3 shrink-0" weight="duotone" aria-hidden="true" />
                <span>{isEn ? 'Builder' : 'Xếp Cờ'}</span>
              </Link>

              {/* Expand Chevron Button */}
              <button
                type="button"
                onClick={handleToggleExpand}
                aria-expanded={expanded}
                title={
                  expanded
                    ? isEn
                      ? 'Collapse comp details'
                      : 'Thu gọn chi tiết'
                    : isEn
                    ? 'Expand comp details'
                    : 'Xem chi tiết đội hình'
                }
                aria-label={
                  expanded
                    ? isEn
                      ? 'Collapse comp details'
                      : 'Thu gọn chi tiết'
                    : isEn
                    ? 'Expand comp details'
                    : 'Xem chi tiết đội hình'
                }
                className={cn(
                  'h-7 w-7 inline-flex items-center justify-center rounded-[8px] border transition-colors duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/45',
                  expanded
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)]'
                    : 'bg-[var(--bg-slot)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:bg-[var(--accent-subtle)]'
                )}
              >
                {expanded ? (
                  <CaretUp className="w-3.5 h-3.5" weight="bold" aria-hidden="true" />
                ) : (
                  <CaretDown className="w-3.5 h-3.5" weight="bold" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* 4 Fixed-Width Tabular-Nums Stat Columns */}
          <div className="grid grid-cols-4 gap-1.5 text-center">
            {/* Avg Place */}
            <div className="min-w-0">
              <div className="text-[9px] uppercase font-bold text-[var(--text-muted)] tracking-wider truncate">
                {t('avg_place')}
              </div>
              <div
                className={cn(
                  'text-[13px] font-black tabular-nums leading-tight mt-0.5',
                  getAvgPlacementColorClass(avgNum)
                )}
              >
                #{avgNum.toFixed(2)}
              </div>
            </div>

            {/* Pick Rate / Games (or Honest PBE Editorial Source) */}
            <div
              className="min-w-0"
              title={
                isPbeCurated
                  ? isEn
                    ? 'Curated PBE editorial benchmark (live match crawler pending)'
                    : 'Giáo án PBE tuyển chọn (chưa có dữ liệu trận đấu thực tế)'
                  : undefined
              }
            >
              <div className="text-[9px] uppercase font-bold text-[var(--text-muted)] tracking-wider truncate">
                {isPbeCurated
                  ? isEn
                    ? 'Source'
                    : 'Nguồn'
                  : hasTotalGames
                  ? t('pick_rate')
                  : t('games_count')}
              </div>
              <div className="text-[13px] font-bold text-[var(--text-secondary)] tabular-nums leading-tight mt-0.5">
                {isPbeCurated ? 'PBE' : pickRateStr}
              </div>
            </div>

            {/* Win Rate */}
            <div className="min-w-0">
              <div className="text-[9px] uppercase font-bold text-[var(--text-muted)] tracking-wider truncate">
                {t('win_rate')}
              </div>
              <div
                className="text-[13px] font-black tabular-nums leading-tight mt-0.5"
                style={{ color: 'var(--tier-b)' }}
              >
                {winRateNum.toFixed(1)}%
              </div>
            </div>

            {/* Top 4 Rate */}
            <div className="min-w-0">
              <div className="text-[9px] uppercase font-bold text-[var(--text-muted)] tracking-wider truncate">
                {t('top4_rate')}
              </div>
              <div className="text-[13px] font-black text-[var(--accent-primary)] tabular-nums leading-tight mt-0.5">
                {top4Num.toFixed(1)}%
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* EXPANDED PANEL                                                    */}
      {/* ================================================================= */}
      {expanded && <CompExpandedPanel comp={comp} />}
    </article>
  );
};

export default CompCard;
