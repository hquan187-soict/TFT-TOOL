'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowSquareOut,
  CaretDown,
  CaretUp,
  Check,
  CopySimple,
  PushPin,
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
  suppressEditorialBadge?: boolean;
  totalGamesAnalyzed?: number;
  dataSource?: 'live_crawler' | 'pbe_curated';
}

export type DerivedTier = 'S' | 'A' | 'B' | 'C' | 'D' | 'SPECIAL';

export type EarnedStatusKind = 'pinned' | 'featured' | 'spicy' | 'trending';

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
  isPinned?: boolean;
  isUserPinned?: boolean;
  isEditorialFeatured?: boolean;
  isSpicy: boolean;
  isHotMeta: boolean;
  avgPlacement: number;
  language: SupportedLanguage;
}): EarnedStatusBadge | null {
  const {
    isPinned,
    isUserPinned,
    isEditorialFeatured,
    isSpicy,
    isHotMeta,
    avgPlacement,
    language,
  } = params;
  const isEn = language === 'en';
  const userPinned = isUserPinned ?? Boolean(isPinned);

  if (userPinned) {
    return {
      kind: 'pinned',
      label: isEn ? 'Pinned' : 'Đã Ghim',
      className:
        'bg-primary-container border-[var(--accent-border)] text-on-primary-container',
    };
  }

  if (isSpicy) {
    return {
      kind: 'spicy',
      label: isEn ? 'Off-Meta' : 'Bài Dị',
      className:
        'bg-surface-container border-tier-special text-tier-special',
    };
  }

  if (isHotMeta && avgPlacement <= 3.85) {
    return {
      kind: 'trending',
      label: isEn ? 'Hot' : 'Thịnh Hành',
      className:
        'bg-primary-container border-[var(--accent-border)] text-primary-text',
    };
  }

  if (isEditorialFeatured) {
    return {
      kind: 'featured',
      label: isEn ? 'Featured' : 'Đề Xuất',
      className:
        'bg-secondary-container border-hairline-strong text-on-secondary-container',
    };
  }

  return null;
}

function sanitizeCompDisplayTitle(title: string, language: SupportedLanguage): string {
  return title
    .replace(/\bCollab\s+Group\s+\d+\b/gi, language === 'en' ? 'Collab' : 'Hợp Tác')
    .replace(/\s{2,}/g, ' ')
    .trim();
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
      return sanitizeCompDisplayTitle(curatedEn, language);
    }
    return auto.en;
  }

  if (comp.custom_name && !isGarbageCompTitle(comp.custom_name)) {
    return sanitizeCompDisplayTitle(comp.custom_name, language);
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
    return isEn ? 'Hero Augment' : 'Lõi Anh Hùng';
  }
  if (psLower === 'slow roll 5' || psLower === 'slow roll lvl 5' || psLower.includes('roll 5')) {
    return isEn ? 'Reroll 1g' : 'Reroll 1V';
  }
  if (psLower === 'slow roll 6' || psLower === 'slow roll lvl 6' || psLower.includes('roll 6')) {
    return isEn ? 'Reroll 2g' : 'Reroll 2V';
  }
  if (psLower === 'slow roll 7' || psLower === 'slow roll lvl 7' || psLower.includes('roll 7')) {
    return isEn ? 'Reroll 3g' : 'Reroll 3V';
  }
  if (psLower === 'fast 8' || psLower === 'standard 4 tiền') {
    return 'Fast 8';
  }
  if (psLower.includes('fast 9') || psLower.includes('exodia') || psLower.includes('fast 10')) {
    return 'Fast 9';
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
      bias: pos.bias,
      icon_url: resolved?.iconUrl || pos.icon_url || matchedCore?.icon_url || '',
      traits: resolved?.traitsVi ?? [],
    });
  }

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

function getAvgPlacementColorClass(avg: number): string {
  if (avg <= 3.85) return 'text-secondary';
  if (avg <= 4.25) return 'text-on-surface';
  return 'text-delta-bad';
}

// ─── Main CompCard ───────────────────────────────────────────────────────────

export const CompCard: React.FC<CompCardProps> = ({
  comp,
  defaultExpanded = false,
  isSpicy,
  isHotMeta = false,
  suppressEditorialBadge = false,
  totalGamesAnalyzed,
  dataSource,
}) => {
  const panelId = useId();
  const unitRailRef = useRef<HTMLDivElement | null>(null);
  const copyToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pinToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [copiedCodeToast, setCopiedCodeToast] = useState(false);
  const [pinLimitToast, setPinLimitToast] = useState(false);
  const [isRailScrolledEnd, setIsRailScrolledEnd] = useState(false);
  const [hasUnitOverflow, setHasUnitOverflow] = useState(false);

  useEffect(() => {
    const el = unitRailRef.current;
    if (!el) return;
    const measure = () => {
      const overflows = el.scrollWidth > el.clientWidth + 4;
      setHasUnitOverflow(overflows);
      setIsRailScrolledEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 6);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [comp.core_units]);

  useEffect(() => {
    return () => {
      if (copyToastTimerRef.current) clearTimeout(copyToastTimerRef.current);
      if (pinToastTimerRef.current) clearTimeout(pinToastTimerRef.current);
    };
  }, []);

  const tooltipCtx = useOptionalEntityTooltip();
  const { language, t } = usePreferences();
  const { isPinned, togglePinComp, maxPinnedComps } = usePinnedComps();

  const fallbackIndex = useMemo(
    () => createEntityResolverIndex([], comp.set_id || 'TFT19'),
    [comp.set_id]
  );
  const resolverIndex = tooltipCtx?.resolverIndex ?? fallbackIndex;
  const resolveByIconUrl = tooltipCtx?.resolveItemByIconUrl;
  const isEn = language === 'en';

  const isUserPinned = isPinned(comp.comp_signature);
  const isEditorialFeatured = Boolean(comp.is_pinned) && !suppressEditorialBadge;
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
    isUserPinned,
    isEditorialFeatured,
    isSpicy: effectiveSpicy && crestTier !== 'SPECIAL',
    isHotMeta,
    avgPlacement: Number(comp.avg_placement),
    language,
  });

  const playstyleLabel = localizePlaystyle(comp.guide_notes?.playstyle, language);

  const regions = (comp.regions_seen ?? []) as RegionCode[];
  const regionLabel =
    regions.length === 0
      ? 'GLOBAL'
      : regions.length === 1
        ? regions[0].toUpperCase()
        : `${regions[0].toUpperCase()}+${regions.length - 1}`;

  // Active traits — with fallback computation from core_units when core_traits is empty
  const visibleTraits = useMemo(() => {
    const enriched = enrichResolvedTraits(comp.core_traits || [], {
      index: resolverIndex,
      lang: language,
    });
    if (enriched.length > 0) return enriched;

    const traitCountMap = new Map<string, { viName: string; count: number }>();
    for (const unit of comp.core_units || []) {
      const resolved =
        resolveUnit(unit.champion_id, { index: resolverIndex }) ??
        (unit.name ? resolveUnit(unit.name, { index: resolverIndex }) : null);
      if (!resolved) continue;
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
      if (count < 2 && !isUnique) continue;
      rawTraits.push({
        trait_id: traitResolved?.id || traitVi,
        name: traitVi,
        count,
        style: isUnique ? 'gold' : 'bronze',
      });
    }

    return enrichResolvedTraits(rawTraits, { index: resolverIndex, lang: language });
  }, [comp.core_traits, comp.core_units, resolverIndex, language]);

  const topTraits = useMemo(() => {
    const activeOnly = visibleTraits.filter(
      (tr) => tr.count >= 2 || tr.style === 'gold' || tr.style === 'prismatic'
    );
    return (activeOnly.length > 0 ? activeOnly : visibleTraits).slice(0, 3);
  }, [visibleTraits]);

  // Team Planner code & /builder URL
  const teamPlannerCode = useMemo(
    () =>
      encodeTeamPlannerCode(
        comp.core_units || [],
        comp.set_id || 'TFT19'
      ),
    [comp.core_units, comp.set_id]
  );

  const builderHref = useMemo(
    () => buildBuilderHref(comp, displayTitle, resolverIndex, resolveByIconUrl),
    [comp, displayTitle, resolverIndex, resolveByIconUrl]
  );

  const handleCopyTeamPlanner = async (e: React.MouseEvent) => {
    e.stopPropagation();
    let copied = false;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(teamPlannerCode);
        copied = true;
      } catch {
        copied = false;
      }
    }
    if (!copied && typeof document !== 'undefined') {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = teamPlannerCode;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }
    if (copied) {
      if (copyToastTimerRef.current) clearTimeout(copyToastTimerRef.current);
      setCopiedCodeToast(true);
      copyToastTimerRef.current = setTimeout(() => setCopiedCodeToast(false), 2400);
    }
  };

  const handleTogglePin = (e: React.MouseEvent) => {
    e.stopPropagation();
    const res = togglePinComp(comp);
    if (res.limitReached) {
      if (pinToastTimerRef.current) clearTimeout(pinToastTimerRef.current);
      setPinLimitToast(true);
      pinToastTimerRef.current = setTimeout(() => setPinLimitToast(false), 2600);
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
        'w-full border-b border-hairline transition-colors duration-100',
        expanded ? 'bg-surface-low' : 'bg-transparent'
      )}
    >
      {/* Inline Copy Confirmation Banner */}
      {copiedCodeToast && (
        <div
          role="status"
          className="bg-primary-container border-b border-hairline px-3.5 py-1.5 flex items-center justify-between gap-2 text-xs text-on-primary-container"
        >
          <div className="flex items-center gap-2 font-semibold">
            <Check className="w-3.5 h-3.5 shrink-0" weight="bold" aria-hidden="true" />
            <span>{t('copied_team_planner')}</span>
          </div>
          <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-sm bg-surface-lowest border border-hairline text-on-surface tabular-nums truncate max-w-[220px]">
            {teamPlannerCode}
          </span>
        </div>
      )}

      {/* Inline Pin Limit Feedback Banner */}
      {pinLimitToast && (
        <div
          role="status"
          className="bg-secondary-container border-b border-hairline px-3.5 py-1.5 flex items-center justify-between gap-2 text-xs text-on-secondary-container"
        >
          <div className="flex items-center gap-2 font-semibold">
            <PushPin className="w-3.5 h-3.5 shrink-0" weight="fill" aria-hidden="true" />
            <span>
              {isEn
                ? `Maximum ${maxPinnedComps} pinned comps reached. Open Quick Utilities to unpin one first.`
                : `Chỉ ghim tối đa ${maxPinnedComps} đội hình. Mở ngăn Tiện Ích để bỏ ghim 1 bài trước.`}
            </span>
          </div>
          <span className="font-mono text-[11px] font-bold tabular-nums shrink-0">
            {t('wing_pinned_count', {
              count: maxPinnedComps,
              max: maxPinnedComps,
            })}
          </span>
        </div>
      )}

      {/* ================================================================= */}
      {/* COLLAPSED TELEMETRY ROW (~80–86px on desktop)                     */}
      {/* ================================================================= */}
      <div
        onClick={(e) => {
          const target = e.target as HTMLElement | null;
          if (target?.closest('button, a, input, select, textarea')) return;
          setExpanded((prev) => !prev);
        }}
        className={cn(
          'reference-comp-summary py-2.5 px-3 cursor-pointer flex flex-col xl:flex-row xl:items-center justify-between gap-3 transition-colors duration-100',
          expanded ? 'hover:bg-surface-container' : 'hover:bg-surface-low'
        )}
      >
        {/* ── COL 1: Tier Stamp + Comp Title + Playstyle + Active Traits ── */}
        <div className="reference-comp-heading flex items-start gap-3 min-w-0 xl:w-[296px] shrink-0">
          <TierCrest tier={crestTier} size="md" className="mt-0.5 shrink-0" />

          <div className="flex flex-col gap-1.5 min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 title={displayTitle} className="font-headline text-[17px] font-semibold text-on-surface leading-tight truncate max-w-full">
                {displayTitle}
              </h3>
              <span className="font-mono text-[11px] font-semibold px-1.5 py-0.5 bg-surface-container border border-hairline-strong text-on-surface-muted rounded-sm leading-none whitespace-nowrap">
                {playstyleLabel}
              </span>
              {statusPill && (
                <span
                  className={cn(
                    'font-mono text-[11px] font-semibold px-1.5 py-0.5 border rounded-sm leading-none whitespace-nowrap',
                    statusPill.className
                  )}
                >
                  {statusPill.label}
                </span>
              )}
              {!isPbeCurated && (
                <span
                  className="font-mono text-[10px] font-semibold px-1 py-0.5 bg-surface-lowest border border-hairline text-on-surface-subtle rounded-sm leading-none whitespace-nowrap"
                  title={regions.map((r) => r.toUpperCase()).join(', ')}
                >
                  {regionLabel}
                </span>
              )}
            </div>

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
          </div>
        </div>

        {/* ── COL 2: Square Cost-Framed Champion Lineup ────────────────── */}
        <div className="relative flex items-center gap-1.5 min-w-0 flex-1">
          <div
            ref={unitRailRef}
            onScroll={(e) => {
              const el = e.currentTarget;
              setIsRailScrolledEnd(
                el.scrollLeft + el.clientWidth >= el.scrollWidth - 6
              );
            }}
            className="w-full overflow-x-auto scrollbar-none"
          >
            <div className="flex flex-nowrap items-start justify-start gap-1">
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

          {hasUnitOverflow && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                unitRailRef.current?.scrollBy({
                  left: isRailScrolledEnd ? -240 : 240,
                  behavior: 'smooth',
                });
              }}
              aria-label={
                isRailScrolledEnd
                  ? isEn
                    ? 'Scroll to start of units'
                    : 'Cuộn về đầu hàng tướng'
                  : isEn
                    ? 'Scroll to view more units'
                    : 'Xem thêm tướng cuối hàng'
              }
              className="shrink-0 h-8 px-2 inline-flex items-center justify-center rounded-sm bg-surface-container border border-hairline-strong text-xs font-mono font-bold text-primary-text tabular-nums cursor-pointer"
            >
              {isRailScrolledEnd
                ? '‹'
                : '›'}
            </button>
          )}
        </div>

        {/* ── COL 3: 4 Tabular Telemetry Columns + Minimal HUD Actions ─── */}
        <div className="reference-comp-metrics flex flex-col sm:flex-row sm:items-center justify-between xl:justify-end gap-2 sm:gap-4 xl:gap-5 pt-2 xl:pt-0 border-t xl:border-t-0 border-hairline shrink-0">
          {/* 4 Tabular Telemetry Columns: Hạng TB | Top 4% | Thắng% | Chọn%/PBE* */}
          <div
            className="grid grid-cols-4 gap-1 sm:gap-4 text-left xl:text-right tabular-nums"
            title={
              isPbeCurated
                ? isEn
                  ? 'Pre-release estimate. Ranked stats for this patch are pending.'
                  : 'Chỉ số ước tính trước ngày ra mắt. Đang chờ dữ liệu xếp hạng của bản hiện tại.'
                : undefined
            }
          >
            {/* Avg Place */}
            <div className="flex flex-col">
              <span className="font-label text-[11px] font-semibold text-on-surface-subtle whitespace-nowrap">
                {t('avg_place')}
              </span>
              <span
                className={cn(
                  'font-mono text-[15px] font-bold tabular-nums leading-tight mt-0.5',
                  getAvgPlacementColorClass(avgNum)
                )}
              >
                {avgNum.toFixed(2)}
              </span>
            </div>

            {/* Top 4 Rate */}
            <div className="flex flex-col">
              <span className="font-label text-[11px] font-semibold text-on-surface-subtle whitespace-nowrap">
                {t('top4_rate')}
              </span>
              <span className="font-mono text-[13px] font-semibold text-on-surface tabular-nums leading-tight mt-0.5">
                {top4Num.toFixed(1)}%
              </span>
            </div>

            {/* Win Rate */}
            <div className="flex flex-col">
              <span className="font-label text-[11px] font-semibold text-on-surface-subtle whitespace-nowrap">
                {t('win_rate')}
              </span>
              <span className="font-mono text-[13px] font-semibold text-delta-good tabular-nums leading-tight mt-0.5">
                {winRateNum.toFixed(1)}%
              </span>
            </div>

            {/* Pick Rate / PBE Source */}
            <div className="flex flex-col">
              <span className="font-label text-[11px] font-semibold text-on-surface-subtle whitespace-nowrap">
                {isPbeCurated
                  ? isEn
                    ? 'Source'
                    : 'Nguồn'
                  : hasTotalGames
                    ? t('pick_rate')
                    : t('games_count')}
              </span>
              <span className="font-mono text-[13px] font-semibold text-on-surface-muted tabular-nums leading-tight mt-0.5">
                {isPbeCurated ? (language === 'vi' ? 'Ước tính*' : 'Estimate*') : pickRateStr}
              </span>
            </div>
          </div>

          {/* Crisp HUD Action Strip */}
          <div className="flex items-center justify-end gap-1 shrink-0">
            {/* Pin Toggle */}
            <button
              type="button"
              onClick={handleTogglePin}
              className={cn(
                'w-8 h-8 inline-flex items-center justify-center rounded-sm border transition-colors duration-100 cursor-pointer',
                isUserPinned
                  ? 'bg-primary-container text-on-primary-container border-[var(--accent-solid)] hover:bg-primary hover:text-on-primary'
                  : 'bg-surface-low text-on-surface-muted border-hairline hover:text-on-surface hover:border-hairline-strong'
              )}
              title={isUserPinned ? t('wing_pinned_unpin') : t('wing_pinned_title')}
              aria-label={isUserPinned ? t('wing_pinned_unpin') : t('wing_pinned_title')}
              aria-pressed={isUserPinned}
            >
              <PushPin
                className="w-3.5 h-3.5"
                weight={isUserPinned ? 'fill' : 'regular'}
                aria-hidden="true"
              />
            </button>

            {/* Primary Chamfered Copy Team Planner Code CTA */}
            <button
              type="button"
              onClick={handleCopyTeamPlanner}
              className={cn(
                'chamfer-sm h-8 px-3 inline-flex items-center justify-center gap-1.5 font-label text-xs font-semibold whitespace-nowrap transition-colors duration-100 cursor-pointer',
                copiedCodeToast
                  ? 'bg-surface-high text-delta-good border border-hairline-strong'
                  : 'bg-primary text-on-primary hover:opacity-90'
              )}
              title={t('copy_team_planner')}
              aria-label={t('copy_team_planner')}
            >
              {copiedCodeToast ? (
                <Check className="w-3.5 h-3.5 shrink-0" weight="bold" aria-hidden="true" />
              ) : (
                <CopySimple className="w-3.5 h-3.5 shrink-0" weight="bold" aria-hidden="true" />
              )}
              <span>
                {copiedCodeToast
                  ? isEn
                    ? 'Copied'
                    : 'Đã Chép'
                  : isEn
                    ? 'Copy Code'
                    : 'Copy Mã'}
              </span>
            </button>

            {/* Open in /builder */}
            <Link
              href={builderHref}
              onClick={(e) => e.stopPropagation()}
              className="w-8 h-8 inline-flex items-center justify-center rounded-sm bg-surface-low text-on-surface-muted border border-hairline hover:text-on-surface hover:border-hairline-strong transition-colors duration-100"
              title={isEn ? 'Open in Team Builder' : 'Mở trong Team Builder'}
              aria-label={isEn ? 'Open in Team Builder' : 'Mở trong Team Builder'}
            >
              <ArrowSquareOut className="w-3.5 h-3.5" weight="bold" aria-hidden="true" />
            </Link>

            {/* Expand / Collapse Chevron */}
            <button
              type="button"
              onClick={handleToggleExpand}
              aria-expanded={expanded}
              aria-controls={panelId}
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
                'w-8 h-8 inline-flex items-center justify-center rounded-sm border transition-colors duration-100 cursor-pointer',
                expanded
                  ? 'bg-surface-container text-on-surface border-hairline-strong hover:border-primary'
                  : 'bg-surface-low text-on-surface-muted border-hairline hover:text-on-surface hover:border-hairline-strong'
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
      </div>

      {/* ================================================================= */}
      {/* EXPANDED TACTICAL PANEL                                           */}
      {/* ================================================================= */}
      {expanded && (
        <div id={panelId}>
          <CompExpandedPanel comp={comp} />
        </div>
      )}
    </article>
  );
};

export default CompCard;
