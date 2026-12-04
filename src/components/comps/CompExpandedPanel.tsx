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
import { TraitBadge } from '@/components/ui/TraitBadge';
import { CompLiveDetails } from '@/components/comps/CompLiveDetails';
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
    <span className="w-full h-full flex items-center justify-center bg-surface-lowest tabular-nums text-caption font-bold text-on-surface-muted">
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
  const reference = comp.guide_notes?.reference;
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
    // Unresolvable IDs (e.g. a raw `DA_…`) are hidden rather than printed.
    return rawAugs.flatMap((raw) => {
      const resolved = resolveAugment(raw, { index: resolverIndex, lang: language });
      return resolved ? [{ id: resolved.id, name: resolved.name, iconUrl: resolved.iconUrl }] : [];
    });
  }, [comp.guide_notes?.recommended_augments, resolverIndex, language]);

  return (
    <div className="border-t border-hairline bg-surface-lowest px-3.5 py-4 sm:px-5 sm:py-5 flex flex-col gap-4">
      {/* Full Active Synergies Row */}
      {visibleTraits.length > 0 && (
        <div className="flex flex-col gap-2 pb-3.5 border-b border-hairline">
          <span className="text-label font-semibold text-on-surface-muted">
            {isEn ? 'Traits' : 'Tộc / Hệ'}
          </span>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-1.5">
          {visibleTraits.map((trait) => (
            <TraitBadge
              key={trait.trait_id || trait.name}
              trait={trait}
              activeCount={trait.count}
              size="md"
            />
          ))}
          </div>
        </div>
      )}

      {/* Ranked telemetry from the Meta AI pipeline (absent on curated guides) */}
      {comp.guide_notes?.live && (comp.games_count > 0 || comp.guide_notes.live.peak) && (
        <CompLiveDetails
          live={comp.guide_notes.live}
          index={resolverIndex}
          language={language}
          units={comp.core_units}
          gamesCount={comp.games_count}
          className="pb-3.5 border-b border-hairline"
        />
      )}

      {/* Two-Column Split Tactical Grid with Hairline Divider */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-0">
        {/* ── LEFT COLUMN: Phase Switcher + 28-Hex Board + Carousel Priority ── */}
        <div className="lg:col-span-6 lg:pr-5 flex flex-col gap-3.5">
          {stageBoards.length > 0 && activeStage && (
            <StageBoardSwitcher
              stages={stageBoards}
              activeStageId={activeStage.id}
              onChangeStage={setActiveStageId}
              language={language}
            />
          )}

          <CompHexBoard
            boardPositioning={activeStage?.positions ?? comp.board_positioning ?? []}
            coreUnits={activeStage?.units ?? comp.core_units ?? []}
            resolverIndex={resolverIndex}
            language={language}
            resolveByIconUrl={resolveByIconUrl}
            headerTitle={
              activeStage
                ? isEn
                  ? `${activeStage.labelEn} · ${activeStage.levelRangeEn}`
                  : `${activeStage.labelVi} · ${activeStage.levelRangeVi}`
                : undefined
            }
            headerSubtitle={
              activeStage?.id === 'late'
                ? isEn
                  ? 'Challenger Positioning'
                  : 'Đội hình chuẩn Thách Đấu'
                : isEn
                  ? 'Transition Board'
                  : 'Khung xoay bài'
            }
          />

          {/* Carousel Component Priority */}
          {carouselComponents.length > 0 && (
            <div className="pt-3 border-t border-hairline flex flex-col gap-2">
              <span className="font-label text-xs font-semibold text-on-surface-muted">
                {isEn
                  ? 'Carousel component priority'
                  : 'Ưu tiên mảnh đồ Vòng Đi Chợ'}
              </span>

              <div className="flex flex-wrap items-center gap-1.5">
                {carouselComponents.map((compItem, idx) => (
                  <React.Fragment key={compItem.id}>
                    <EntityTrigger
                      type="item"
                      id={compItem.id}
                      ariaLabel={compItem.name}
                    >
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-surface-low hover:bg-surface-container border border-hairline-strong transition-colors duration-100">
                        <span className="tabular-nums text-caption font-semibold text-on-surface-muted">
                          {idx + 1}.
                        </span>
                        <span className="w-4 h-4 rounded-sm overflow-hidden bg-surface-lowest border border-hairline shrink-0">
                          <MiniThumb
                            src={compItem.iconUrl}
                            alt={compItem.name}
                            size={16}
                            fallbackText={compItem.name.slice(0, 1).toUpperCase()}
                          />
                        </span>
                        <span className="text-xs font-semibold text-on-surface whitespace-nowrap">
                          {compItem.name}
                        </span>
                      </span>
                    </EntityTrigger>
                    {idx < carouselComponents.length - 1 && (
                      <ChevronRight
                        className="w-3.5 h-3.5 text-on-surface-subtle shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── RIGHT COLUMN: Roll Timeline, Flex/Emblems/Augments & Guide Notes ── */}
        <div className="lg:col-span-6 lg:pl-5 lg:border-l lg:border-hairline flex flex-col divide-y divide-hairline">
          {/* 1. Stage-by-Stage Leveling & Roll Timeline */}
          <div className="py-3.5 first:pt-0 last:pb-0 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-xs font-semibold text-on-surface-muted">
                {t('roll_timing')}
              </span>
              {comp.guide_notes?.playstyle && (
                <span className="text-caption font-semibold px-1.5 py-0.5 rounded-sm border border-hairline text-on-surface-muted">
                  {comp.guide_notes.playstyle}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {rollSteps.map((step, idx) => {
                const isPowerSpike = idx === rollSteps.length - 1;
                return (
                  <div
                    key={step.stage}
                    className={cn(
                      'p-2.5 rounded-md border flex flex-col gap-0.5',
                      isPowerSpike
                        ? 'bg-surface-container border-hairline-strong'
                        : 'bg-surface-low border-hairline'
                    )}
                  >
                    <span
                      className={cn(
                        'tabular-nums text-caption font-bold',
                        isPowerSpike
                          ? 'text-on-surface'
                          : 'text-on-surface-muted'
                      )}
                    >
                      {step.stage}
                    </span>
                    <span className="tabular-nums text-xs font-bold text-on-surface leading-tight">
                      {step.levelLabel}
                    </span>
                    <span
                      className={cn(
                        'text-xs leading-snug',
                        isPowerSpike
                          ? 'text-on-surface'
                          : 'text-on-surface-muted'
                      )}
                    >
                      {step.note}
                    </span>
                  </div>
                );
              })}
            </div>

            {comp.guide_notes?.roll_timing && (
              <p className="text-xs text-on-surface-muted leading-relaxed">
                {comp.guide_notes.roll_timing}
              </p>
            )}
          </div>

          {/* 2. Flex / Early Bridge Units, Emblems & Recommended Augments */}
          {(flexUnits.length > 0 ||
            emblemOptions.length > 0 ||
            resolvedAugments.length > 0) && (
            <div className="py-3.5 first:pt-0 last:pb-0 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(flexUnits.length > 0 || emblemOptions.length > 0) && (
                <div className="flex flex-col gap-2">
                  <span className="font-label text-xs font-semibold text-on-surface-muted">
                    {isEn
                      ? 'Early holders & emblems'
                      : 'Tướng giữ máu & Ấn tộc/hệ'}
                  </span>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {flexUnits.map((unit, idx) => {
                      const isCost7 = unit.cost === 7;
                      return (
                        <EntityTrigger
                          key={`${unit.id}-${idx}`}
                          type="unit"
                          id={unit.id}
                          ariaLabel={unit.name}
                        >
                          <span className="inline-flex items-center gap-1.5 pr-2 rounded-sm bg-surface-low hover:bg-surface-container border border-hairline transition-colors duration-100">
                            <span
                              className={cn(
                                'w-6 h-6 rounded-sm overflow-hidden shrink-0',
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
                                size={24}
                                fallbackText={unit.name.slice(0, 2).toUpperCase()}
                              />
                            </span>
                            <span className="text-xs font-semibold text-on-surface whitespace-nowrap">
                              {unit.name}
                            </span>
                          </span>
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
                        <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-sm bg-surface-low border border-hairline-strong text-xs font-semibold text-on-surface">
                          {resolveEmblemCrestVisual(emblem.id, emblem.name) ? (
                            <EmblemCompositeIcon
                              emblemIdOrName={emblem.id}
                              fallbackName={emblem.name}
                              iconUrl={emblem.iconUrl}
                              size={16}
                              roundedClassName="rounded-sm"
                              showCraftPip={false}
                            />
                          ) : (
                            <span className="w-4 h-4 rounded-sm overflow-hidden shrink-0 bg-surface-lowest">
                              <MiniThumb
                                src={emblem.iconUrl}
                                alt={emblem.name}
                                size={16}
                                fallbackText="E"
                              />
                            </span>
                          )}
                          <span className="whitespace-nowrap">{emblem.name}</span>
                        </span>
                      </EntityTrigger>
                    ))}
                  </div>
                </div>
              )}

              {resolvedAugments.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span className="font-label text-xs font-semibold text-on-surface-muted">
                    {t('recommended_augments')}
                  </span>
                  <div className="flex flex-col gap-1.5">
                    {resolvedAugments.map((aug, idx) => (
                      <EntityTrigger
                        key={`${aug.id}-${idx}`}
                        type="augment"
                        id={aug.id}
                        ariaLabel={aug.name}
                      >
                        <span className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-surface-low hover:bg-surface-container border border-hairline text-body-sm font-medium text-on-surface transition-colors duration-100">
                          {aug.iconUrl ? (
                            <span className="w-5 h-5 rounded-sm overflow-hidden shrink-0">
                              <MiniThumb src={aug.iconUrl} alt={aug.name} size={20} fallbackText="A" />
                            </span>
                          ) : (
                            <Hexagon className="w-4 h-4 text-on-surface-muted shrink-0" strokeWidth={1.75} aria-hidden="true" />
                          )}
                          <span className="truncate">{aug.name}</span>
                        </span>
                      </EntityTrigger>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3. Set 19 Unlock Chain & Tactical Pro Tips */}
          {(comp.guide_notes?.early_game ||
            (comp.guide_notes?.unlock_chains &&
              comp.guide_notes.unlock_chains.length > 0) ||
            (comp.guide_notes?.vietnamese_tips &&
              comp.guide_notes.vietnamese_tips.length > 0)) && (
            <div className="py-3.5 first:pt-0 last:pb-0 flex flex-col gap-3 flex-1">
              {comp.guide_notes?.unlock_chains &&
                comp.guide_notes.unlock_chains.length > 0 && (
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <Lock
                        className="w-3.5 h-3.5 text-on-surface-muted shrink-0"
                        aria-hidden="true"
                      />
                      <span className="font-label text-xs font-semibold text-on-surface-muted">
                        {language === 'vi' ? 'Chuỗi mở khóa tướng' : 'Unlock progression'}
                      </span>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      {comp.guide_notes.unlock_chains.map((step, idx) => (
                        <div
                          key={idx}
                          className="flex items-start gap-2 px-2.5 py-1.5 bg-surface-low border border-hairline rounded-sm text-xs leading-relaxed"
                        >
                          <span className="tabular-nums text-caption font-semibold text-on-surface-muted shrink-0">
                            {idx + 1}.
                          </span>
                          <span className="text-on-surface-muted">
                            {typeof step === 'string' ? (
                              step
                            ) : (
                              <>
                                <strong className="font-semibold text-on-surface">
                                  {step.champion_name}:
                                </strong>{' '}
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

              {(comp.guide_notes?.early_game ||
                (comp.guide_notes?.vietnamese_tips &&
                  comp.guide_notes.vietnamese_tips.length > 0)) && (
                <div className="flex flex-col gap-1.5">
                  <span className="font-label text-xs font-semibold text-on-surface-muted">
                    {t('pro_tips')}
                  </span>

                  {comp.guide_notes?.early_game && (
                    <p className="text-xs text-on-surface-muted leading-relaxed">
                      <strong className="font-semibold text-on-surface">
                        {t('early_game')}:
                      </strong>{' '}
                      {comp.guide_notes.early_game}
                    </p>
                  )}

                  {comp.guide_notes?.vietnamese_tips &&
                    comp.guide_notes.vietnamese_tips.length > 0 && (
                      <ul className="flex flex-col gap-1.5 text-xs text-on-surface-muted">
                        {comp.guide_notes.vietnamese_tips.map((tip, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2 leading-relaxed"
                          >
                            <span
                              className="w-1 h-1 bg-[var(--text-muted)] rounded-full shrink-0 mt-2"
                              aria-hidden="true"
                            />
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                </div>
              )}
              {reference?.source && (
                <p className="text-caption text-on-surface-muted">
                  {isEn ? 'Guide source: ' : 'Nguồn giáo án: '}
                  {reference.source_url?.startsWith('https://') ? (
                    <a
                      href={reference.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-2 hover:text-on-surface"
                    >
                      {reference.source_title ? `${reference.source_title} · ${reference.source}` : reference.source}
                    </a>
                  ) : (
                    reference.source
                  )}
                  {reference.source_patch_label ? ` (${reference.source_patch_label})` : ''}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CompExpandedPanel;
