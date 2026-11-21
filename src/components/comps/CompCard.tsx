'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  CaretDown,
  CaretUp,
  Check,
  ClipboardText,
  Lightning,
  Lock,
  PushPin,
  TrendUp,
  Wrench,
} from '@phosphor-icons/react';
import {
  ChampionCost,
  CompUnit,
  MetaComp,
  PlaystyleTag,
  RegionCode,
  SupportedLanguage,
} from '@/types/tft';
import { cn, getCostBorderColor } from '@/lib/utils';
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
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { TraitBadgeHex } from '@/components/comps/TraitBadgeHex';
import { CompExpandedPanel } from '@/components/comps/CompExpandedPanel';

export interface CompCardProps {
  comp: MetaComp;
  defaultExpanded?: boolean;
  isSpicy?: boolean;
  isHotMeta?: boolean;
  totalGamesAnalyzed?: number;
  dataSource?: 'live_crawler' | 'pbe_curated';
}

export type DerivedTier = 'S' | 'A' | 'B' | 'C' | 'D';

export type EarnedStatusKind = 'pinned' | 'spicy' | 'trending';

export interface EarnedStatusBadge {
  kind: EarnedStatusKind;
  label: string;
  className: string;
}

// ─── Pure Exported Domain Helpers (UI & Verification Ready) ──────────────────

export function deriveCompTier(comp: MetaComp): DerivedTier {
  const raw = comp.tier_override;
  if (raw === 'S' || raw === 'A' || raw === 'B' || raw === 'C' || raw === 'D') {
    return raw;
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
  switch (playstyle) {
    case 'Fast 8':
      return 'Fast 8';
    case 'Slow Roll Lvl 5':
      return 'Slow Roll Lv5';
    case 'Slow Roll Lvl 6':
      return 'Slow Roll Lv6';
    case 'Slow Roll Lvl 7':
      return 'Slow Roll Lv7';
    case 'Hyper Roll':
      return 'Hyper Roll';
    case 'Lên 9 Exodia':
      return isEn ? 'Fast 9 Exodia' : 'Lên 9 Exodia';
    case 'Standard 4 Tiền':
      return isEn ? 'Standard 4-Cost' : 'Chuẩn 4 Tiền';
    default:
      return playstyle || 'Standard';
  }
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

function getTierSquareStyle(tier: DerivedTier): React.CSSProperties {
  const key = tier.toLowerCase();
  return {
    color: `var(--tier-${key})`,
    backgroundColor: `var(--tier-${key}-bg)`,
    borderColor: `color-mix(in srgb, var(--tier-${key}) 34%, transparent)`,
  };
}

function getAvgPlacementColorClass(avg: number): string {
  if (avg <= 3.80) return 'text-[#10b981]';
  if (avg <= 4.30) return 'text-[var(--text-primary)]';
  return 'text-[var(--tier-a)]';
}

interface UnitSlotProps {
  unit: CompUnit;
  index: EntityResolverIndex;
  language: SupportedLanguage;
  resolveByIconUrl?: (url: string) => ResolvedItem | null;
}

const UnitPortraitSlot: React.FC<UnitSlotProps> = ({
  unit,
  index,
  language,
  resolveByIconUrl,
}) => {
  const [imgErr, setImgErr] = useState(false);

  const resolvedUnit = useMemo(
    () =>
      resolveUnit(unit.champion_id, { index, lang: language }) ??
      (unit.name ? resolveUnit(unit.name, { index, lang: language }) : null),
    [unit.champion_id, unit.name, index, language]
  );

  const canonicalId = resolvedUnit?.id ?? unit.champion_id;
  const displayName = resolvedUnit?.name ?? unit.name;
  const cost: ChampionCost = resolvedUnit?.cost ?? unit.cost ?? 1;
  const iconUrl = resolvedUnit?.iconUrl || unit.icon_url;
  const borderColor = getCostBorderColor(cost);
  const isCost7 = cost === 7;

  const isLocked =
    unit.is_locked ||
    Boolean(
      resolvedUnit?.entity?.mechanics &&
        'isLocked' in resolvedUnit.entity.mechanics &&
        resolvedUnit.entity.mechanics.isLocked
    );
  const slotsRequired =
    unit.slots_required ||
    (resolvedUnit?.entity?.mechanics &&
    'slotsRequired' in resolvedUnit.entity.mechanics &&
    typeof resolvedUnit.entity.mechanics.slotsRequired === 'number'
      ? resolvedUnit.entity.mechanics.slotsRequired
      : 1);

  const dockedItems = useMemo(() => {
    return (unit.bis_items ?? []).slice(0, 3).map((raw) => {
      const resolved =
        resolveItem(raw, { index, lang: language }) ??
        resolveByIconUrl?.(raw) ??
        null;
      return {
        id: resolved?.id ?? raw,
        name: resolved?.name ?? raw,
        iconUrl: resolved?.iconUrl || (raw.startsWith('http') ? raw : ''),
      };
    });
  }, [unit.bis_items, index, language, resolveByIconUrl]);

  return (
    <div className="flex flex-col items-center shrink-0 select-none">
      {/* Role Micro-Indicator (Aligned Baseline Across All Portraits) */}
      <div className="h-3.5 flex items-center justify-center mb-0.5">
        {unit.is_carry && (
          <span className="text-[7.5px] font-black uppercase tracking-wider px-1 py-[1px] rounded bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/40 leading-none">
            CARRY
          </span>
        )}
        {unit.is_main_tank && !unit.is_carry && (
          <span className="text-[7.5px] font-black uppercase tracking-wider px-1 py-[1px] rounded bg-cyan-500/15 text-cyan-800 dark:text-cyan-300 border border-cyan-500/40 leading-none">
            TANK
          </span>
        )}
      </div>

      {/* Relative Portrait + Docked Sibling Items */}
      <div className="relative">
        <EntityTrigger
          type="unit"
          id={canonicalId}
          ariaLabel={`${displayName} (${cost}g)`}
          className="block"
        >
          <div
            className={cn(
              'relative w-[44px] h-[44px] xl:w-[48px] xl:h-[48px] rounded-[8px] overflow-hidden bg-[var(--bg-slot)] champion-cost-border transition-transform duration-150 hover:scale-105',
              isCost7 && 'cost-7-prismatic'
            )}
            style={{
              border: isCost7 ? '2px solid var(--cost-7)' : `2px solid ${borderColor}`,
            }}
          >
            {!imgErr && iconUrl ? (
              <Image
                src={iconUrl}
                alt={displayName}
                width={48}
                height={48}
                className="w-full h-full object-cover"
                unoptimized
                onError={() => setImgErr(true)}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-[var(--bg-slot)] text-[10px] font-bold text-[var(--text-primary)]">
                {displayName.slice(0, 3)}
              </div>
            )}

            {/* Subtle ★★★★ Cyan Crown on 4-Star Units (Set 19 K/DA) */}
            {unit.star_level === 4 && (
              <span
                className="absolute top-0.5 left-1/2 -translate-x-1/2 px-1 rounded text-[7px] font-black leading-tight text-cyan-400 whitespace-nowrap z-10"
                style={{ backgroundColor: 'rgba(19, 21, 25, 0.85)' }}
              >
                ★★★★
              </span>
            )}

            {/* Subtle ★★★ Gold Crown on 3-Star Units */}
            {unit.star_level === 3 && (
              <span
                className="absolute top-0.5 left-1/2 -translate-x-1/2 px-1 rounded text-[7px] font-extrabold leading-tight text-[#eab308] whitespace-nowrap z-10"
                style={{ backgroundColor: 'rgba(19, 21, 25, 0.85)' }}
              >
                ★★★
              </span>
            )}

            {/* Lock Badge (Top Right) */}
            {isLocked && (
              <div
                className="absolute top-0.5 right-0.5 w-3.5 h-3.5 rounded-[4px] bg-amber-500/95 text-neutral-950 flex items-center justify-center shadow z-10"
                title={
                  language === 'en'
                    ? 'Unlockable unit — requires in-game unlock condition'
                    : 'Tướng yêu cầu điều kiện mở khóa trong trận'
                }
                aria-label={
                  language === 'en' ? 'Unlockable unit' : 'Tướng mở khóa'
                }
              >
                <Lock className="w-2.5 h-2.5" weight="bold" aria-hidden="true" />
              </div>
            )}

            {/* 2-Slot Unit Badge */}
            {slotsRequired === 2 && (
              <div
                className="absolute top-0.5 px-1 py-0.2 rounded bg-teal-500/90 text-neutral-950 font-black text-[7px] leading-tight uppercase tracking-tighter shadow z-10"
                style={{ right: isLocked ? '18px' : '2px' }}
                title="Tướng chiếm 2 ô bàn cờ"
              >
                2Ô
              </div>
            )}
          </div>
        </EntityTrigger>

        {/* Up to 3 15x15px BiS Item Icons Docked Along Bottom Edge (Siblings for 0ms Tooltip Swap) */}
        {dockedItems.length > 0 && (
          <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 flex items-center gap-[1px] z-10">
            {dockedItems.map((it, idx) => (
              <EntityTrigger
                key={`${it.id}-${idx}`}
                type="item"
                id={it.id}
                ariaLabel={it.name}
              >
                <span className="w-[15px] h-[15px] rounded-[3px] overflow-hidden bg-[var(--bg-slot)] border border-[var(--border-strong)] flex items-center justify-center shadow-xs">
                  {it.iconUrl ? (
                    <Image
                      src={it.iconUrl}
                      alt={it.name}
                      width={15}
                      height={15}
                      className="w-full h-full object-cover"
                      unoptimized
                    />
                  ) : (
                    <span className="text-[7px] font-bold text-[var(--text-secondary)]">
                      {it.name.slice(0, 1)}
                    </span>
                  )}
                </span>
              </EntityTrigger>
            ))}
          </div>
        )}
      </div>

      {/* Compact Truncated Name (Locked Width -> Zero Layout Shift) */}
      <span className="mt-2 w-[44px] xl:w-[48px] text-[10px] leading-tight font-medium text-[var(--text-secondary)] truncate text-center">
        {displayName}
      </span>
    </div>
  );
};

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
        'w-full surface-card',
        expanded ? 'border-[var(--border-strong)]' : 'surface-interactive'
      )}
    >
      {/* Inline Copy Confirmation Banner */}
      {copiedCodeToast && (
        <div className="bg-[var(--accent-subtle)] border-b border-[var(--border-strong)] rounded-t-[13px] px-4 py-1.5 flex items-center justify-between text-xs text-[var(--accent-primary)]">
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
          className="bg-[var(--tier-a-bg)] border-b border-[var(--border-subtle)] rounded-t-[13px] px-4 py-1.5 flex items-center justify-between text-xs"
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
      {/* COLLAPSED GRID: lg:grid-cols-[224px_minmax(0,1fr)_296px]           */}
      {/* ================================================================= */}
      <div
        onClick={() => setExpanded((prev) => !prev)}
        className={cn(
          'px-3.5 py-2.5 cursor-pointer grid grid-cols-1 lg:grid-cols-[224px_minmax(0,1fr)_296px] items-center gap-3 transition-colors',
          expanded
            ? 'rounded-t-[13px] bg-[var(--bg-elevated)]/30'
            : 'rounded-[13px] hover:bg-[var(--bg-elevated)]/40'
        )}
      >
        {/* ── COL 1: Identity (224px) ──────────────────────────────────── */}
        <div className="flex items-start gap-2.5 min-w-0">
          {/* Pastel Tier Square (36x36px) */}
          <div
            className="w-9 h-9 rounded-[8px] font-black text-base flex items-center justify-center shrink-0 border select-none tracking-tight mt-0.5"
            style={getTierSquareStyle(tier)}
            aria-label={`Tier ${tier}`}
          >
            {tier}
          </div>

          <div className="flex-1 min-w-0">
            {/* Clean Localized Comp Title (max 2 lines) */}
            <h3 className="text-[13px] font-bold text-[var(--text-primary)] leading-snug line-clamp-2">
              {displayTitle}
            </h3>

            {/* Playstyle + Region + At Most ONE Earned Status Pill */}
            <div className="flex items-center gap-1 mt-1 flex-wrap">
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
          <div className="w-full overflow-x-auto md:overflow-visible pb-0.5 md:pb-0 scrollbar-none">
            <div className="flex flex-nowrap md:flex-wrap items-start justify-start gap-1 xl:gap-1.5 px-0.5 md:px-0">
              {(comp.core_units ?? []).map((unit, idx) => (
                <UnitPortraitSlot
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
        <div className="flex flex-col gap-2 pt-2 lg:pt-0 border-t lg:border-t-0 border-[var(--border-subtle)] shrink-0">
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
                  'h-7 px-2 inline-flex items-center justify-center gap-1 rounded-[8px] border text-[10px] font-semibold whitespace-nowrap transition-all duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/45',
                  isUserPinned
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)] shadow-[0_0_0_1px_var(--accent-border)]'
                    : 'bg-[var(--bg-slot)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:border-[var(--accent-border)] hover:bg-[var(--accent-subtle)] hover:shadow-[0_0_0_1px_var(--accent-border),var(--accent-glow)]'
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
                  'h-7 px-2 inline-flex items-center justify-center gap-1 rounded-[8px] border text-[10px] font-semibold whitespace-nowrap transition-all duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/45',
                  copiedCodeToast
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)] shadow-[0_0_0_1px_var(--accent-border)]'
                    : 'bg-[var(--bg-slot)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:border-[var(--accent-border)] hover:bg-[var(--accent-subtle)] hover:shadow-[0_0_0_1px_var(--accent-border),var(--accent-glow)]'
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
                className="h-7 px-2 inline-flex items-center gap-1 rounded-[8px] border bg-[var(--bg-slot)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:border-[var(--accent-border)] hover:bg-[var(--accent-subtle)] hover:shadow-[0_0_0_1px_var(--accent-border),var(--accent-glow)] transition-all duration-150 active:scale-[0.985] text-[10px] font-semibold whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/45"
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
                  'h-7 w-7 inline-flex items-center justify-center rounded-[8px] border transition-all duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/45',
                  expanded
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)]'
                    : 'bg-[var(--bg-slot)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:bg-[var(--accent-subtle)] hover:shadow-[0_0_0_1px_var(--accent-border)]'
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
