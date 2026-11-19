'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import { ChevronRight, Lock } from 'lucide-react';
import {
  CompTraitInfo,
  CompUnit,
  HexPosition,
  MetaComp,
  PlaystyleTag,
  SupportedLanguage,
} from '@/types/tft';
import { cn, getCostBorderColor } from '@/lib/utils';
import {
  createEntityResolverIndex,
  enrichResolvedTraits,
  EntityResolverIndex,
  ResolvedItem,
  resolveAugment,
  resolveItem,
  resolveTrait,
  resolveUnit,
} from '@/lib/adapters/entity-resolver';
import { COMPONENT_NAME_TO_ID, resolveItem as resolveLegacyItem } from '@/lib/items';
import { useOptionalEntityTooltip } from '@/contexts/EntityTooltipContext';
import { usePreferences } from '@/context/PreferencesContext';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { EmblemCompositeIcon } from '@/components/ui/EmblemCompositeIcon';
import { getSet19EmblemVisual } from '@/lib/adapters/item-resolver';
import { TraitBadgeHex } from '@/components/comps/TraitBadgeHex';

export interface CompExpandedPanelProps {
  comp: MetaComp;
}

const HEX_CLIP_PATH =
  'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)';

const BOARD_ROWS = [0, 1, 2, 3] as const;
const BOARD_COLS = [0, 1, 2, 3, 4, 5, 6] as const;

// ─── Pure Carousel Component Priority Derivation ─────────────────────────────

function resolveBaseComponentIds(
  rawItem: string,
  index: EntityResolverIndex,
  lang: SupportedLanguage,
  resolveByIconUrl?: (url: string) => ResolvedItem | null
): string[] {
  const resolved =
    resolveItem(rawItem, { index, lang }) ?? resolveByIconUrl?.(rawItem) ?? null;

  if (resolved) {
    if (resolved.category === 'component') {
      return [resolved.id];
    }
    if (resolved.composition && resolved.composition.length > 0) {
      return resolved.composition;
    }
  }

  // Fallback to static item recipe dictionary when DB item lacks composition
  const legacy = resolveLegacyItem(rawItem);
  if (legacy.recipe && legacy.recipe.length === 2) {
    const mapped: string[] = [];
    for (const compName of legacy.recipe) {
      const compId = COMPONENT_NAME_TO_ID[compName] || compName;
      const compResolved = resolveItem(compId, { index, lang });
      mapped.push(compResolved?.id ?? compId);
    }
    if (mapped.length > 0) return mapped;
  }

  return [];
}

export function deriveCarouselComponents(
  comp: MetaComp,
  index: EntityResolverIndex,
  lang: SupportedLanguage,
  resolveByIconUrl?: (url: string) => ResolvedItem | null
): ResolvedItem[] {
  const scores = new Map<string, { item: ResolvedItem; score: number; order: number }>();
  let orderCounter = 0;

  const addComponentHit = (compRawId: string, weight: number) => {
    const compItem = resolveItem(compRawId, { index, lang });
    if (!compItem) return;
    const existing = scores.get(compItem.id);
    if (existing) {
      existing.score += weight;
    } else {
      scores.set(compItem.id, {
        item: compItem,
        score: weight,
        order: orderCounter++,
      });
    }
  };

  // 1. Primary source: guide_notes.item_priority
  const priorityList = comp.guide_notes?.item_priority ?? [];
  if (priorityList.length > 0) {
    priorityList.forEach((rawEntry, idx) => {
      const weight = Math.max(1, priorityList.length - idx);
      const compIds = resolveBaseComponentIds(
        rawEntry,
        index,
        lang,
        resolveByIconUrl
      );
      for (const compId of compIds) {
        addComponentHit(compId, weight);
      }
    });
  }

  // 2. Fallback/supplement: core_units[].bis_items compositions
  if (scores.size === 0) {
    for (const unit of comp.core_units ?? []) {
      const unitWeight = unit.is_carry ? 3 : unit.is_main_tank ? 2 : 1;
      for (const rawBis of unit.bis_items ?? []) {
        const compIds = resolveBaseComponentIds(
          rawBis,
          index,
          lang,
          resolveByIconUrl
        );
        for (const compId of compIds) {
          addComponentHit(compId, unitWeight);
        }
      }
    }
  }

  return Array.from(scores.values())
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.order - b.order;
    })
    .slice(0, 3)
    .map((entry) => entry.item);
}

// ─── Leveling & Roll Tempo Steps ─────────────────────────────────────────────

interface RollTempoStep {
  stage: string;
  levelLabel: string;
  note: string;
}

function getRollTempoSteps(
  playstyle: PlaystyleTag | string | undefined,
  lang: SupportedLanguage
): RollTempoStep[] {
  const isEn = lang === 'en';

  switch (playstyle) {
    case 'Slow Roll Lvl 5':
      return [
        {
          stage: 'Stage 2',
          levelLabel: isEn ? 'Lv4 · Econ' : 'Cấp 4 · Tích tiền',
          note: isEn ? 'Hold 1-cost pairs, save 50g' : 'Giữ đôi 1g, tích 50 vàng',
        },
        {
          stage: '3-1 / 3-2',
          levelLabel: 'Lv5 Slow Roll',
          note: isEn ? 'Stay 50g+, roll 1-cost 3★' : 'Giữ 50V+, roll 1g 3★',
        },
        {
          stage: '4-2+',
          levelLabel: isEn ? 'Lv6–Lv8 Cap' : 'Đẩy Cấp 6–8',
          note: isEn ? 'Push levels for trait caps' : 'Lên cấp kẹp thêm tộc/hệ',
        },
      ];
    case 'Slow Roll Lvl 6':
      return [
        {
          stage: 'Stage 2',
          levelLabel: '2-1 Lv4 · 2-5 Lv5',
          note: isEn ? 'Preserve HP & build 50g' : 'Giữ máu & tích lợi tức',
        },
        {
          stage: '3-2',
          levelLabel: 'Lv6 Slow Roll',
          note: isEn ? 'Roll above 50g for 2-cost 3★' : 'Roll trên 50V tìm 2g 3★',
        },
        {
          stage: '4-2 / 4-5',
          levelLabel: 'Lv7–Lv8 Cap',
          note: isEn ? 'Push levels after hitting 3★' : 'Đẩy cấp sau khi lên 3★',
        },
      ];
    case 'Slow Roll Lvl 7':
      return [
        {
          stage: 'Stage 2',
          levelLabel: '2-1 Lv4 · 2-5 Lv5',
          note: isEn ? 'Play strongest early board' : 'Giữ khung đầu trận ổn định',
        },
        {
          stage: '3-2',
          levelLabel: isEn ? 'Lv6 Stabilize' : '3-2 Cấp 6',
          note: isEn ? 'Stabilize & eco to 50g' : 'Giữ máu, tích 50 vàng',
        },
        {
          stage: '4-1 / 4-2',
          levelLabel: 'Lv7 Slow Roll',
          note: isEn ? 'Roll above 50g for 3-cost 3★' : 'Roll trên 50V tìm 3g 3★',
        },
      ];
    case 'Hyper Roll':
      return [
        {
          stage: 'Stage 2',
          levelLabel: isEn ? 'No XP Buy' : 'Không Mua XP',
          note: isEn ? 'Collect core 1-costs' : 'Gom tướng 1g, giữ lợi tức',
        },
        {
          stage: '3-1',
          levelLabel: 'Lv4–Lv5 Roll',
          note: isEn ? 'Roll down to hit 1-cost 3★' : 'Xả tiền tìm chủ lực 3★',
        },
        {
          stage: '4-2+',
          levelLabel: isEn ? 'Catch-up Lv' : 'Đuổi Cấp',
          note: isEn ? 'Rebuild econ & push 7–8' : 'Tích lại tiền đẩy cấp 7–8',
        },
      ];
    case 'Lên 9 Exodia':
      return [
        {
          stage: 'Stage 2',
          levelLabel: '2-1 Lv4 · 2-5 Lv5',
          note: isEn ? 'Win-streak with flex items' : 'Đánh chuỗi thắng giữ máu',
        },
        {
          stage: '3-2 / 4-1',
          levelLabel: 'Lv6 → Lv8',
          note: isEn ? 'Roll lightly, keep high HP' : 'Roll nhẹ giữ máu lên cấp',
        },
        {
          stage: '5-1',
          levelLabel: 'Lv9 Exodia',
          note: isEn ? 'Roll down for 5-cost 2★' : 'Xả vàng chốt khung 5g 2★',
        },
      ];
    case 'Fast 8':
    case 'Standard 4 Tiền':
    default:
      return [
        {
          stage: 'Stage 2',
          levelLabel: '2-1 Lv4 · 2-5 Lv5',
          note: isEn ? 'Slam flexible items, save HP' : 'Ghép đồ sớm giữ máu',
        },
        {
          stage: '3-2',
          levelLabel: '3-2 Lv6',
          note: isEn ? 'Hold 30–50g, light stabilize' : 'Giữ 30–50V, nâng nhẹ khung',
        },
        {
          stage: '4-2',
          levelLabel: '4-2 Lv8',
          note: isEn ? 'Roll down for 4-cost 2★' : 'Xả vàng hoàn thiện 4g 2★',
        },
      ];
  }
}

// ─── Sub-components for Clean Board & Chip Rendering ─────────────────────────

interface BoardHexCellProps {
  row: number;
  col: number;
  unit?: HexPosition;
  starLevel?: 1 | 2 | 3 | 4;
  index: EntityResolverIndex;
  lang: SupportedLanguage;
  resolveByIconUrl?: (url: string) => ResolvedItem | null;
}

const BoardHexCell: React.FC<BoardHexCellProps> = ({
  unit,
  starLevel,
  index,
  lang,
  resolveByIconUrl,
}) => {
  const [imgErr, setImgErr] = useState(false);

  const resolvedUnit = useMemo(() => {
    if (!unit) return null;
    return resolveUnit(unit.champion_id, { index, lang });
  }, [unit, index, lang]);

  const cost = resolvedUnit?.cost ?? unit?.cost ?? 1;
  const isCost7 = cost === 7;
  const borderColor = unit
    ? isCost7
      ? 'var(--cost-7)'
      : getCostBorderColor(cost)
    : 'var(--border-strong)';
  const displayName =
    resolvedUnit?.name ||
    (unit
      ? unit.champion_id
          .replace(/^DA_\d+_/, '')
          .replace(/^DA_/, '')
          .replace(/^TFT\d+_/, '')
          .replace(/\d+$/, '')
      : '');
  const iconUrl = resolvedUnit?.iconUrl || unit?.icon_url || '';
  const canonicalUnitId = resolvedUnit?.id || unit?.champion_id || '';

  const equippedItems = useMemo(() => {
    if (!unit?.items || unit.items.length === 0) return [];
    return unit.items.slice(0, 3).map((raw) => {
      const resolved =
        resolveItem(raw, { index, lang }) ?? resolveByIconUrl?.(raw) ?? null;
      return {
        id: resolved?.id ?? raw,
        name: resolved?.name ?? raw,
        iconUrl: resolved?.iconUrl || (raw.startsWith('http') ? raw : ''),
      };
    });
  }, [unit?.items, index, lang, resolveByIconUrl]);

  if (!unit) {
    return (
      <div
        className="relative select-none shrink-0"
        style={{ width: '46px', height: '52px' }}
      >
        <div
          className="w-full h-full flex items-center justify-center"
          style={{
            clipPath: HEX_CLIP_PATH,
            backgroundColor: borderColor,
          }}
        >
          <div
            className="w-[42px] h-[48px] flex items-center justify-center"
            style={{
              clipPath: HEX_CLIP_PATH,
              backgroundColor: 'var(--bg-slot)',
            }}
          >
            <div className="w-1 h-1 rounded-full bg-[var(--text-muted)]/35" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative select-none shrink-0"
      style={{
        width: '46px',
        height: '52px',
        filter: isCost7 ? 'drop-shadow(0 0 6px var(--cost-7-glow))' : undefined,
      }}
    >
      {/* Unit Trigger (Sibling to equipped item triggers for 0ms instant swap) */}
      <EntityTrigger
        type="unit"
        id={canonicalUnitId}
        ariaLabel={displayName}
        className="block w-full h-full"
      >
        <div
          className={cn(
            'w-[46px] h-[52px] flex items-center justify-center transition-transform duration-150 hover:scale-105 champion-cost-border',
            isCost7 && 'cost-7-prismatic'
          )}
          style={{
            clipPath: HEX_CLIP_PATH,
            backgroundColor: borderColor,
          }}
        >
          <div
            className="relative w-[42px] h-[48px] overflow-hidden flex items-center justify-center"
            style={{
              clipPath: HEX_CLIP_PATH,
              backgroundColor: 'var(--bg-page)',
            }}
          >
            {!imgErr && iconUrl ? (
              <Image
                src={iconUrl}
                alt={displayName}
                width={44}
                height={44}
                className="w-full h-full object-cover scale-110"
                unoptimized
                onError={() => setImgErr(true)}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-[var(--bg-slot)] text-[10px] font-black text-[var(--text-primary)]">
                {displayName.slice(0, 3)}
              </div>
            )}

            {starLevel === 4 && (
              <span
                className="absolute top-1 left-1/2 -translate-x-1/2 px-1 rounded text-[7px] font-black leading-tight text-cyan-400"
                style={{ backgroundColor: 'rgba(19, 21, 25, 0.85)' }}
              >
                ★★★★
              </span>
            )}
            {starLevel === 3 && (
              <span
                className="absolute top-1 left-1/2 -translate-x-1/2 px-1 rounded text-[7px] font-extrabold leading-tight text-[#eab308]"
                style={{ backgroundColor: 'rgba(19, 21, 25, 0.85)' }}
              >
                ★★★
              </span>
            )}
          </div>
        </div>
      </EntityTrigger>

      {/* Equipped Items Overlay (Sibling triggers along bottom edge of hex) */}
      {equippedItems.length > 0 && (
        <div className="absolute -bottom-0.5 left-0 right-0 flex items-center justify-center gap-[1px] z-10">
          {equippedItems.map((it, idx) => (
            <EntityTrigger
              key={`${it.id}-${idx}`}
              type="item"
              id={it.id}
              ariaLabel={it.name}
            >
              <span className="w-[13px] h-[13px] rounded-[2px] overflow-hidden bg-[var(--bg-slot)] border border-[var(--border-strong)] flex items-center justify-center shadow-sm">
                {it.iconUrl ? (
                  <Image
                    src={it.iconUrl}
                    alt={it.name}
                    width={13}
                    height={13}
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
  );
};

interface MiniThumbProps {
  src: string;
  alt: string;
  size: number;
  fallbackText: string;
  className?: string;
}

const MiniThumb: React.FC<MiniThumbProps> = ({
  src,
  alt,
  size,
  fallbackText,
  className,
}) => {
  const [err, setErr] = useState(false);

  if (!err && src) {
    return (
      <Image
        src={src}
        alt={alt}
        width={size}
        height={size}
        className={cn('w-full h-full object-cover', className)}
        unoptimized
        onError={() => setErr(true)}
      />
    );
  }

  return (
    <span className="w-full h-full flex items-center justify-center bg-[var(--bg-slot)] text-[9px] font-bold text-[var(--text-secondary)]">
      {fallbackText}
    </span>
  );
};

// ─── Main CompExpandedPanel ──────────────────────────────────────────────────

export const CompExpandedPanel: React.FC<CompExpandedPanelProps> = ({ comp }) => {
  const tooltipCtx = useOptionalEntityTooltip();
  const { language, t } = usePreferences();

  const fallbackIndex = useMemo(() => createEntityResolverIndex(), []);
  const resolverIndex = tooltipCtx?.resolverIndex ?? fallbackIndex;
  const resolveByIconUrl = tooltipCtx?.resolveItemByIconUrl;

  const isEn = language === 'en';

  // Full deduplicated & localized traits list
  const visibleTraits: CompTraitInfo[] = useMemo(
    () =>
      enrichResolvedTraits(comp.core_traits || [], {
        index: resolverIndex,
        lang: language,
      }),
    [comp.core_traits, resolverIndex, language]
  );

  // Map (row-col) -> HexPosition and star level lookup from core_units
  const { posMap, starByUnitId } = useMemo(() => {
    const pMap = new Map<string, HexPosition>();
    for (const pos of comp.board_positioning ?? []) {
      pMap.set(`${pos.row}-${pos.col}`, pos);
    }

    const sMap = new Map<string, 1 | 2 | 3 | 4>();
    for (const u of comp.core_units ?? []) {
      const resolved = resolveUnit(u.champion_id, { index: resolverIndex });
      if (resolved) {
        sMap.set(resolved.id, u.star_level);
      }
      sMap.set(u.champion_id.toLowerCase(), u.star_level);
    }

    return { posMap: pMap, starByUnitId: sMap };
  }, [comp.board_positioning, comp.core_units, resolverIndex]);

  // Carousel Component Priority (Comp 1 > Comp 2 > Comp 3)
  const carouselComponents = useMemo(
    () => deriveCarouselComponents(comp, resolverIndex, language, resolveByIconUrl),
    [comp, resolverIndex, language, resolveByIconUrl]
  );

  // Structured 3-step Leveling & Roll Tempo
  const rollSteps = useMemo(
    () => getRollTempoSteps(comp.guide_notes?.playstyle, language),
    [comp.guide_notes?.playstyle, language]
  );

  // Early / Flex Unit Options
  const flexUnits = useMemo(() => {
    const explicit = comp.guide_notes?.early_game_units ?? [];
    const source: CompUnit[] =
      explicit.length > 0
        ? explicit
        : (comp.core_units ?? []).filter((u) => u.cost <= 2).slice(0, 4);

    return source.map((u) => {
      const resolved =
        resolveUnit(u.champion_id, { index: resolverIndex, lang: language }) ??
        (u.name ? resolveUnit(u.name, { index: resolverIndex, lang: language }) : null);
      return {
        id: resolved?.id ?? u.champion_id,
        name: resolved?.name ?? u.name,
        cost: resolved?.cost ?? u.cost ?? 1,
        iconUrl: resolved?.iconUrl || u.icon_url,
      };
    });
  }, [comp.guide_notes?.early_game_units, comp.core_units, resolverIndex, language]);

  // Matching Emblem Items for active traits
  const emblemOptions = useMemo(() => {
    const traitTokens = new Set<string>();
    for (const tr of visibleTraits) {
      traitTokens.add(tr.trait_id.toLowerCase());
      traitTokens.add(tr.name.toLowerCase());
      const resolved = resolveTrait(tr.trait_id, { index: resolverIndex });
      if (resolved) {
        traitTokens.add(resolved.nameVi.toLowerCase());
        traitTokens.add(resolved.nameEn.toLowerCase());
      }
    }

    const found = new Map<string, ResolvedItem>();
    for (const item of resolverIndex.items.values()) {
      if (found.has(item.id) || item.category !== 'emblem') continue;
      const assoc = item.entity.mechanics?.associated_traits ?? [];
      const matchesAssoc = assoc.some((a) => traitTokens.has(a.toLowerCase()));
      const matchesName = Array.from(traitTokens).some(
        (tk) =>
          tk.length >= 3 &&
          (item.nameVi.toLowerCase().includes(tk) ||
            item.nameEn.toLowerCase().includes(tk))
      );

      if (matchesAssoc || matchesName) {
        found.set(item.id, {
          ...item,
          name: isEn ? item.nameEn : item.nameVi,
          description: isEn ? item.descEn : item.descVi,
        });
      }
      if (found.size >= 3) break;
    }

    return Array.from(found.values());
  }, [visibleTraits, resolverIndex, isEn]);

  // Recommended Augments resolved to EntityTrigger where possible
  const resolvedAugments = useMemo(() => {
    const rawAugs = comp.guide_notes?.recommended_augments ?? [];
    return rawAugs.map((raw) => {
      const resolved = resolveAugment(raw, { index: resolverIndex, lang: language });
      if (resolved) {
        return {
          raw,
          id: resolved.id,
          name: resolved.name,
          iconUrl: resolved.iconUrl,
          isEntity: true as const,
        };
      }
      return {
        raw,
        id: raw,
        name: raw,
        iconUrl: '',
        isEntity: false as const,
      };
    });
  }, [comp.guide_notes?.recommended_augments, resolverIndex, language]);

  return (
    <div className="bg-[var(--bg-elevated)] border-t border-[var(--border-subtle)] rounded-b-[13px] p-4 sm:p-5 space-y-4 animate-in fade-in duration-150">
      {/* Full Active Traits Row */}
      {visibleTraits.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pb-3 border-b border-[var(--border-subtle)]">
          <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider mr-1">
            {isEn ? 'Active Synergies:' : 'Tộc / Hệ Kích Hoạt:'}
          </span>
          {visibleTraits.map((trait) => (
            <TraitBadgeHex
              key={trait.trait_id || trait.name}
              trait={trait}
              activeCount={trait.count}
            />
          ))}
        </div>
      )}

      {/* Two-Zone Tactical Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* ── LEFT ZONE: 28-Hex Board + Carousel Component Priority ──────── */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          {/* 28-Hex Positioning Board */}
          <div className="bg-[var(--bg-surface)] p-3 sm:p-4 rounded-lg border border-[var(--border-subtle)]">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-[11px] font-bold text-[var(--text-primary)] uppercase tracking-wider">
                {isEn
                  ? '28-Hex Positioning Board'
                  : 'Trận Địa 28 Ô (Cuối Trận)'}
              </span>
              <span className="text-[10px] text-[var(--text-muted)] font-medium">
                {isEn ? 'Challenger Positioning' : 'Đội Hình Chuẩn Thách Đấu'}
              </span>
            </div>

            <div className="w-full overflow-x-auto select-none py-1">
              <div className="min-w-[390px] mx-auto flex flex-col items-center bg-[var(--bg-elevated)]/60 rounded-lg border border-[var(--border-subtle)] p-3">
                {/* Top Frontline / Backline Indicator */}
                <div className="w-full flex items-center justify-between text-[10px] font-semibold tracking-wider text-[var(--text-secondary)] uppercase mb-2 px-1">
                  <span className="flex items-center gap-1.5">
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: 'var(--tier-c)' }}
                    />
                    {t('frontline')}
                  </span>
                  <span className="text-[var(--text-muted)] font-bold tabular-nums">
                    {isEn ? '4 × 7 Hex Grid' : 'Bàn Cờ 4 × 7'}
                  </span>
                  <span className="flex items-center gap-1.5 text-[var(--text-muted)]">
                    {t('backline')}
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)]" />
                  </span>
                </div>

                {/* 4x7 Staggered Hex Matrix */}
                <div className="flex flex-col py-1">
                  {BOARD_ROWS.map((row) => {
                    const isOddRow = row % 2 === 1;
                    return (
                      <div
                        key={row}
                        className="flex items-center gap-1 -my-1"
                        style={{
                          paddingLeft: isOddRow ? '24px' : '0px',
                          paddingRight: isOddRow ? '0px' : '24px',
                        }}
                      >
                        {BOARD_COLS.map((col) => {
                          const unit = posMap.get(`${row}-${col}`);
                          const resolved = unit
                            ? resolveUnit(unit.champion_id, { index: resolverIndex })
                            : null;
                          const star = unit
                            ? starByUnitId.get(resolved?.id ?? '') ??
                              starByUnitId.get(unit.champion_id.toLowerCase())
                            : undefined;

                          return (
                            <BoardHexCell
                              key={`${row}-${col}`}
                              row={row}
                              col={col}
                              unit={unit}
                              starLevel={star}
                              index={resolverIndex}
                              lang={language}
                              resolveByIconUrl={resolveByIconUrl}
                            />
                          );
                        })}
                      </div>
                    );
                  })}
                </div>

                {/* Cost Legend */}
                <div className="w-full flex items-center justify-center flex-wrap gap-3 sm:gap-4 text-[10px] text-[var(--text-muted)] font-medium mt-2.5 pt-2 border-t border-[var(--border-subtle)] tabular-nums">
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-[2px] bg-[#64748b]" /> 1g
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-[2px] bg-[#22c55e]" /> 2g
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-[2px] bg-[#3b82f6]" /> 3g
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-[2px] bg-[#a855f7]" /> 4g
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-[2px] bg-[#eab308]" /> 5g
                  </span>
                  <span
                    className="flex items-center gap-1 font-semibold"
                    style={{ color: 'var(--cost-7)' }}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-[3px] border cost-7-prismatic"
                      style={{ backgroundColor: 'var(--cost-7-bg)' }}
                    />
                    7g
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Carousel Component Priority (Comp 1 > Comp 2 > Comp 3) */}
          {carouselComponents.length > 0 && (
            <div className="bg-[var(--bg-surface)] p-3 rounded-lg border border-[var(--border-subtle)]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                  {isEn
                    ? 'Carousel Component Priority'
                    : 'Ưu Tiên Mảnh Đồ Vòng Đi Chợ'}
                </span>
                <span className="text-[10px] text-[var(--text-muted)] tabular-nums">
                  {isEn ? 'Priority Order' : 'Thứ Tự Ưu Tiên'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {carouselComponents.map((compItem, idx) => (
                  <React.Fragment key={compItem.id}>
                    <EntityTrigger
                      type="item"
                      id={compItem.id}
                      ariaLabel={compItem.name}
                    >
                      <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors">
                        <span className="text-[10px] font-bold text-[var(--accent-primary)] tabular-nums">
                          {idx + 1}.
                        </span>
                        <span className="w-5 h-5 rounded overflow-hidden bg-[var(--bg-elevated)] border border-[var(--border-strong)] shrink-0">
                          <MiniThumb
                            src={compItem.iconUrl}
                            alt={compItem.name}
                            size={20}
                            fallbackText={compItem.name.slice(0, 1)}
                          />
                        </span>
                        <span className="text-[11px] font-semibold text-[var(--text-primary)] whitespace-nowrap">
                          {compItem.name}
                        </span>
                      </div>
                    </EntityTrigger>
                    {idx < carouselComponents.length - 1 && (
                      <ChevronRight
                        className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── RIGHT ZONE: Roll Tempo, Flex/Emblems/Augments & Guide Notes ── */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          {/* Leveling & Roll Timing (3-Step Strip + Roll Note) */}
          <div className="bg-[var(--bg-surface)] p-3 sm:p-4 rounded-lg border border-[var(--border-subtle)] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                {t('roll_timing')}
              </span>
              {comp.guide_notes?.playstyle && (
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                  {comp.guide_notes.playstyle}
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {rollSteps.map((step) => (
                <div
                  key={step.stage}
                  className="bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-md p-2 flex flex-col gap-0.5"
                >
                  <span className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)] tabular-nums">
                    {step.stage}
                  </span>
                  <span className="text-[11px] font-bold text-[var(--text-primary)] tabular-nums leading-tight">
                    {step.levelLabel}
                  </span>
                  <span className="text-[10px] text-[var(--text-secondary)] leading-snug">
                    {step.note}
                  </span>
                </div>
              ))}
            </div>

            {comp.guide_notes?.roll_timing && (
              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed bg-[var(--bg-slot)]/60 border border-[var(--border-subtle)] rounded px-2.5 py-2">
                {comp.guide_notes.roll_timing}
              </p>
            )}
          </div>

          {/* Emblem / Flex Unit Options & Recommended Augments */}
          {(flexUnits.length > 0 ||
            emblemOptions.length > 0 ||
            resolvedAugments.length > 0) && (
            <div className="bg-[var(--bg-surface)] p-3 sm:p-4 rounded-lg border border-[var(--border-subtle)] space-y-3">
              {/* Flex / Early Bridge Units & Emblems */}
              {(flexUnits.length > 0 || emblemOptions.length > 0) && (
                <div>
                  <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block mb-2">
                    {isEn
                      ? 'Emblem & Early / Flex Options'
                      : 'Ấn Tộc/Hệ & Tướng Giữ Máu / Xoay Bài'}
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    {flexUnits.map((unit, idx) => {
                      const isCost7 = unit.cost === 7;
                      return (
                        <EntityTrigger
                          key={`${unit.id}-${idx}`}
                          type="unit"
                          id={unit.id}
                          ariaLabel={unit.name}
                        >
                          <div className="flex items-center gap-1.5 pr-2 rounded-[6px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors">
                            <span
                              className={cn(
                                'w-7 h-7 rounded-l-[6px] overflow-hidden shrink-0 champion-cost-border',
                                isCost7 && 'cost-7-prismatic'
                              )}
                              style={{
                                border: isCost7
                                  ? '2px solid var(--cost-7)'
                                  : `2px solid ${getCostBorderColor(unit.cost)}`,
                              }}
                            >
                              <MiniThumb
                                src={unit.iconUrl}
                                alt={unit.name}
                                size={28}
                                fallbackText={unit.name.slice(0, 2)}
                              />
                            </span>
                            <span className="text-[11px] font-semibold text-[var(--text-secondary)] whitespace-nowrap">
                              {unit.name}
                            </span>
                          </div>
                        </EntityTrigger>
                      );
                    })}

                    {emblemOptions.map((emblem) => (
                      <EntityTrigger
                        key={emblem.id}
                        type="item"
                        id={emblem.id}
                        ariaLabel={emblem.name}
                      >
                        <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-[var(--accent-subtle)] border border-[var(--accent-primary)]/30 text-[11px] font-semibold text-[var(--accent-primary)]">
                          {getSet19EmblemVisual(emblem.id, emblem.name) ? (
                            <EmblemCompositeIcon
                              emblemIdOrName={emblem.id}
                              fallbackName={emblem.name}
                              iconUrl={emblem.iconUrl}
                              size={16}
                              roundedClassName="rounded"
                              showCraftPip={false}
                            />
                          ) : (
                            <span className="w-4 h-4 rounded overflow-hidden shrink-0 bg-[var(--bg-slot)]">
                              <MiniThumb
                                src={emblem.iconUrl}
                                alt={emblem.name}
                                size={16}
                                fallbackText="E"
                              />
                            </span>
                          )}
                          <span className="whitespace-nowrap">{emblem.name}</span>
                        </div>
                      </EntityTrigger>
                    ))}
                  </div>
                </div>
              )}

              {/* Recommended Augments */}
              {resolvedAugments.length > 0 && (
                <div
                  className={
                    flexUnits.length > 0 || emblemOptions.length > 0
                      ? 'pt-2.5 border-t border-[var(--border-subtle)]'
                      : ''
                  }
                >
                  <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block mb-1.5">
                    {t('recommended_augments')}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {resolvedAugments.map((aug, idx) =>
                      aug.isEntity ? (
                        <EntityTrigger
                          key={`${aug.id}-${idx}`}
                          type="augment"
                          id={aug.id}
                          ariaLabel={aug.name}
                        >
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[11px] font-semibold text-[var(--text-secondary)] transition-colors">
                            {aug.iconUrl && (
                              <span className="w-3.5 h-3.5 rounded-sm overflow-hidden shrink-0">
                                <MiniThumb
                                  src={aug.iconUrl}
                                  alt={aug.name}
                                  size={14}
                                  fallbackText="A"
                                />
                              </span>
                            )}
                            <span>{aug.name}</span>
                          </span>
                        </EntityTrigger>
                      ) : (
                        <span
                          key={`${aug.raw}-${idx}`}
                          className="text-[11px] font-semibold text-[var(--text-secondary)] bg-[var(--bg-slot)] border border-[var(--border-subtle)] px-2 py-0.5 rounded"
                        >
                          {aug.name}
                        </span>
                      )
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Localized Guide Notes (Early Game + Tactical Pro Tips) */}
          {(comp.guide_notes?.early_game ||
            (comp.guide_notes?.vietnamese_tips &&
              comp.guide_notes.vietnamese_tips.length > 0)) && (
            <div className="bg-[var(--bg-surface)] p-3 sm:p-4 rounded-lg border border-[var(--border-subtle)] space-y-2.5 flex-1">
              <span
                className="text-[10px] font-bold uppercase tracking-wider block"
                style={{ color: 'var(--tier-a)' }}
              >
                {t('pro_tips')}
              </span>

              {comp.guide_notes?.early_game && (
                <div className="bg-[var(--bg-slot)] p-2.5 rounded border border-[var(--border-subtle)]">
                  <span
                    className="text-[10px] font-bold uppercase tracking-wide block mb-0.5"
                    style={{ color: 'var(--tier-c)' }}
                  >
                    {t('early_game')}
                  </span>
                  <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                    {comp.guide_notes.early_game}
                  </p>
                </div>
              )}

              {/* Set 19 Step-by-Step Champion Unlock Progression Chain */}
              {comp.guide_notes?.unlock_chains && comp.guide_notes.unlock_chains.length > 0 && (
                <div className="bg-[var(--bg-slot)] p-2.5 rounded-[8px] border border-amber-500/30">
                  <div className="flex items-center gap-1.5 mb-2">
                    <Lock
                      className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                      {language === 'vi'
                        ? 'Lộ Trình Mở Khóa Tướng (Set 19 Unlock Chain)'
                        : 'Set 19 Champion Unlock Chain'}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {comp.guide_notes.unlock_chains.map((step, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-[11px] leading-relaxed">
                        <span className="w-4 h-4 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/40 text-[9px] font-bold flex items-center justify-center shrink-0 mt-0.5 leading-none">
                          {idx + 1}
                        </span>
                        <span className="text-[var(--text-secondary)]">
                          {typeof step === 'string' ? (
                            step
                          ) : (
                            <>
                              <span className="font-semibold text-[var(--text-primary)]">
                                {step.champion_name}:
                              </span>{' '}
                              {language === 'vi'
                                ? step.condition_vi
                                : step.condition_en || step.condition_vi}
                            </>
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {comp.guide_notes?.vietnamese_tips &&
                comp.guide_notes.vietnamese_tips.length > 0 && (
                  <ul className="space-y-1.5 text-[11px] text-[var(--text-secondary)]">
                    {comp.guide_notes.vietnamese_tips.map((tip, idx) => (
                      <li key={idx} className="flex items-start gap-2 leading-relaxed">
                        <span className="text-[var(--accent-primary)] font-bold shrink-0">
                          •
                        </span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CompExpandedPanel;
