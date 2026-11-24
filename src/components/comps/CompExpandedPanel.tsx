'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import { ChevronRight, Hexagon, Lock } from 'lucide-react';
import {
  CompTraitInfo,
  CompUnit,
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
import {
  EmblemCompositeIcon,
  resolveEmblemCrestVisual,
} from '@/components/ui/EmblemCompositeIcon';
import { CompHexBoard } from '@/components/comps/CompHexBoard';
import { StageBoardSwitcher } from '@/components/comps/StageBoardSwitcher';
import { TraitBadgeHex } from '@/components/comps/TraitBadgeHex';
import {
  CompStageId,
  resolveCompStageBoards,
} from '@/lib/comps/stage-boards';

export interface CompExpandedPanelProps {
  comp: MetaComp;
}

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
  const psLower = (playstyle || '').trim().toLowerCase();

  if (psLower.includes('roll 5') || psLower.includes('lvl 5') || psLower.includes('1g')) {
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
  }

  if (psLower.includes('roll 6') || psLower.includes('lvl 6') || psLower.includes('2g')) {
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
  }

  if (psLower.includes('roll 7') || psLower.includes('lvl 7') || psLower.includes('3g')) {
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
  }

  if (psLower.includes('hyper roll')) {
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
  }

  if (
    psLower.includes('fast 10') ||
    psLower.includes('fast 11') ||
    psLower.includes('10 / 11') ||
    psLower.includes('cấp 10') ||
    psLower.includes('cap 10')
  ) {
    return [
      {
        stage: 'Stage 2',
        levelLabel: '2-1 Lv4 · 2-5 Lv5',
        note: isEn ? 'Win-streak & stack econ augments' : 'Giữ chuỗi thắng & chọn lõi kinh tế',
      },
      {
        stage: '3-2 / 4-2',
        levelLabel: 'Lv6 → Lv8–9',
        note: isEn ? 'Hold HP with flex carry, skip deep Lv8 roll' : 'Giữ máu bằng khung flex, hạn chế xả vàng Lv8',
      },
      {
        stage: '5-2+',
        levelLabel: 'Lv10–11 Exodia',
        note: isEn ? 'Push Lv10–11 to unlock 7-cost & 5-cost 2★' : 'Đẩy thẳng Cấp 10–11 mở khóa 7g & 5g 2★',
      },
    ];
  }

  if (
    psLower.includes('lên 9') ||
    psLower.includes('fast 9') ||
    psLower.includes('exodia')
  ) {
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
  }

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

// ─── Sub-components for Clean Chip Rendering ─────────────────────────────────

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
  const [activeStageId, setActiveStageId] = useState<CompStageId>('late');

  const stageBoards = useMemo(
    () => resolveCompStageBoards(comp, resolverIndex, language),
    [comp, resolverIndex, language]
  );

  const activeStage = useMemo(
    () =>
      stageBoards.find((stage) => stage.id === activeStageId) ??
      stageBoards[stageBoards.length - 1],
    [stageBoards, activeStageId]
  );

  // Full deduplicated & localized traits list (reflects active stage)
  const visibleTraits: CompTraitInfo[] = useMemo(() => {
    if (activeStage && activeStage.traits.length > 0) {
      return activeStage.traits;
    }
    return enrichResolvedTraits(comp.core_traits || [], {
      index: resolverIndex,
      lang: language,
    });
  }, [activeStage, comp.core_traits, resolverIndex, language]);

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
    <div className="bg-[var(--bg-surface)] border-t border-[var(--divider-hairline)] rounded-b-[11px] p-4 sm:p-5 space-y-4 animate-in fade-in duration-150">
      {/* Full Active Traits Row */}
      {visibleTraits.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pb-3 border-b border-[var(--divider-hairline)]">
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

      {/* Two-Zone Tactical Grid (1-Layer Layout w/ Hairline Dividers) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-0">
        {/* ── LEFT ZONE: Multi-Stage Switcher + 28-Hex Board + Carousel Priority ──────── */}
        <div className="lg:col-span-7 lg:pr-5 flex flex-col gap-3.5">
          {/* Multi-Stage Board Switcher (Đầu trận | Giữa trận | Cuối trận) */}
          {stageBoards.length > 0 && activeStage && (
            <StageBoardSwitcher
              stages={stageBoards}
              activeStageId={activeStage.id}
              onChangeStage={setActiveStageId}
              language={language}
            />
          )}

          {/* 28-Hex Positioning Board (Vertical Frontline / Backline + Bespoke SVG Hexes) */}
          <CompHexBoard
            boardPositioning={activeStage?.positions ?? comp.board_positioning ?? []}
            coreUnits={activeStage?.units ?? comp.core_units ?? []}
            resolverIndex={resolverIndex}
            language={language}
            resolveByIconUrl={resolveByIconUrl}
            headerTitle={
              activeStage
                ? isEn
                  ? `28-Hex Board (${activeStage.labelEn} · ${activeStage.levelRangeEn})`
                  : `Trận Địa 28 Ô (${activeStage.labelVi} · ${activeStage.levelRangeVi})`
                : undefined
            }
            headerSubtitle={
              activeStage?.id === 'late'
                ? isEn
                  ? 'Challenger Positioning'
                  : 'Đội Hình Chuẩn Thách Đấu'
                : isEn
                ? 'Transition Guide'
                : 'Khung Xoay Bài'
            }
          />

          {/* Carousel Component Priority (Comp 1 > Comp 2 > Comp 3) */}
          {carouselComponents.length > 0 && (
            <div className="pt-3 border-t border-[var(--divider-hairline)]">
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
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px] bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] transition-colors">
                        <span className="text-[10px] font-bold text-[var(--accent-primary)] tabular-nums">
                          {idx + 1}.
                        </span>
                        <span className="w-5 h-5 rounded overflow-hidden bg-[var(--bg-elevated)] border border-[var(--border-subtle)] shrink-0">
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
        <div className="lg:col-span-5 lg:pl-5 lg:border-l lg:border-[var(--divider-hairline)] flex flex-col hairline-divide-y">
          {/* Leveling & Roll Timing (Recessed 3-Step Strip + Roll Note) */}
          <div className="py-3.5 first:pt-0 last:pb-0 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                {t('roll_timing')}
              </span>
              {comp.guide_notes?.playstyle && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-[6px] bg-[var(--bg-slot)] text-[var(--text-secondary)]">
                  {comp.guide_notes.playstyle}
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 rounded-[8px] bg-[var(--bg-slot)] hairline-divide-x overflow-hidden">
              {rollSteps.map((step) => (
                <div
                  key={step.stage}
                  className="p-2.5 flex flex-col gap-0.5"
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
              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed bg-[var(--bg-slot)] rounded-[8px] px-3 py-2">
                {comp.guide_notes.roll_timing}
              </p>
            )}
          </div>

          {/* Emblem / Flex Unit Options & Recommended Augments */}
          {(flexUnits.length > 0 ||
            emblemOptions.length > 0 ||
            resolvedAugments.length > 0) && (
            <div className="py-3.5 first:pt-0 last:pb-0 space-y-3">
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
                          <div className="flex items-center gap-1.5 pr-2 rounded-[6px] bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] transition-colors">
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
                        <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-[6px] bg-[var(--accent-subtle)] text-[11px] font-semibold text-[var(--accent-primary)]">
                          {resolveEmblemCrestVisual(emblem.id, emblem.name) ? (
                            <EmblemCompositeIcon
                              emblemIdOrName={emblem.id}
                              fallbackName={emblem.name}
                              iconUrl={emblem.iconUrl}
                              size={18}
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
                      ? 'pt-3 border-t border-[var(--divider-hairline)]'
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
                          <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-[6px] bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] text-[11px] font-semibold text-[var(--text-secondary)] transition-colors">
                            {aug.iconUrl ? (
                              <span className="w-3.5 h-3.5 rounded-sm overflow-hidden shrink-0">
                                <MiniThumb
                                  src={aug.iconUrl}
                                  alt={aug.name}
                                  size={14}
                                  fallbackText="A"
                                />
                              </span>
                            ) : (
                              <Hexagon
                                className="w-3.5 h-3.5 text-[var(--accent-primary)]/75 shrink-0"
                                strokeWidth={1.75}
                                aria-hidden="true"
                              />
                            )}
                            <span>{aug.name}</span>
                          </span>
                        </EntityTrigger>
                      ) : (
                        <span
                          key={`${aug.raw}-${idx}`}
                          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)] bg-[var(--bg-slot)] px-2 py-1 rounded-[6px]"
                        >
                          <Hexagon
                            className="w-3.5 h-3.5 text-[var(--accent-primary)]/75 shrink-0"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          <span>{aug.name}</span>
                        </span>
                      )
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Localized Guide Notes (Early Game + Unlock Chain + Tactical Pro Tips) */}
          {(comp.guide_notes?.early_game ||
            (comp.guide_notes?.unlock_chains && comp.guide_notes.unlock_chains.length > 0) ||
            (comp.guide_notes?.vietnamese_tips &&
              comp.guide_notes.vietnamese_tips.length > 0)) && (
            <div className="py-3.5 first:pt-0 last:pb-0 space-y-2.5 flex-1">
              <span
                className="text-[10px] font-bold uppercase tracking-wider block"
                style={{ color: 'var(--tier-a)' }}
              >
                {t('pro_tips')}
              </span>

              {comp.guide_notes?.early_game && (
                <div className="bg-[var(--bg-slot)] px-3 py-2.5 rounded-[8px]">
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
                <div className="bg-[var(--bg-slot)] px-3 py-2.5 rounded-[8px] border border-[var(--border-subtle)]">
                  <div className="flex items-center gap-1.5 mb-2">
                    <Lock
                      className="w-3.5 h-3.5 text-[var(--tier-a)] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--tier-a)]">
                      {language === 'vi'
                        ? 'Lộ Trình Mở Khóa Tướng (Set 19 Unlock Chain)'
                        : 'Set 19 Champion Unlock Chain'}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {comp.guide_notes.unlock_chains.map((step, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-[11px] leading-relaxed">
                        <span className="w-4 h-4 rounded-full bg-[var(--tier-a-bg)] text-[var(--tier-a)] text-[9px] font-bold flex items-center justify-center shrink-0 mt-0.5 leading-none tabular-nums">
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
