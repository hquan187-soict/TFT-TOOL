'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowLeft,
  BookOpen,
  Coins,
  Crosshair,
  Layers,
  Shield,
  Sparkles,
  Sword,
  Wrench,
  Zap,
} from 'lucide-react';
import type { EntityTelemetry, MetaComp, StaticEntity } from '@/types/tft';
import { usePreferences } from '@/context/PreferencesContext';
import { useOptionalEntityTooltip } from '@/contexts/EntityTooltipContext';
import {
  createEntityResolverIndex,
  resolveItem,
  type ResolvedUnit,
} from '@/lib/adapters/entity-resolver';
import { parseChampionTelemetry } from '@/lib/adapters/champion-ability';
import {
  computeChampionConditionalBuilds,
  type RecommendedBuildRow,
} from '@/lib/adapters/champion-builds';
import { normalizeItemKey } from '@/lib/adapters/item-resolver';
import {
  getUnlockCategory,
  getUnlockCategoryBadge,
  isTwoSlotUnit,
  isUnlockableChampion,
  parseMechanicBadge,
} from '@/lib/adapters/set-mechanic';
import {
  getTierColorVars,
  getTierFrameClasses,
  type TierUnitRow,
} from '@/lib/tier-list/tier-data';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { cn, getCostBorderColor } from '@/lib/utils';

export interface ResolvedUnitTraitPill {
  id: string;
  nameVi: string;
  nameEn: string;
  iconUrl: string;
}

export interface UnitDetailClientProps {
  unit: ResolvedUnit;
  tierRow: TierUnitRow | null;
  unitTelemetry: EntityTelemetry | null;
  resolvedTraits: ResolvedUnitTraitPill[];
  metaComps: MetaComp[];
  staticItems: StaticEntity[];
  staticEntities: StaticEntity[];
  entityTelemetry: EntityTelemetry[];
  activeSetId: string;
  setNumber: string;
  patchLabel: string;
}

type BuildSectionKey = 'standard' | 'artifact' | 'emblem' | 'special' | 'all';

function isUsableImageUrl(url?: string): url is string {
  return Boolean(
    url && !url.includes('placeholder') && !/\.(tex|dds)$/i.test(url)
  );
}

function getAvgPlacementClass(avg: number): string {
  if (avg <= 4.1) return 'text-emerald-700 dark:text-emerald-400';
  if (avg <= 4.55) return 'text-amber-700 dark:text-amber-300';
  return 'text-rose-700 dark:text-rose-400';
}

function formatDelta(delta: number): { label: string; className: string } {
  const sign = delta > 0 ? '+' : '';
  if (delta <= -0.15) {
    return {
      label: `${sign}${delta.toFixed(2)}`,
      className: 'text-emerald-700 dark:text-emerald-400',
    };
  }
  if (delta >= 0.15) {
    return {
      label: `${sign}${delta.toFixed(2)}`,
      className: 'text-rose-700 dark:text-rose-400',
    };
  }
  return {
    label: `${sign}${delta.toFixed(2)}`,
    className: 'text-[var(--text-secondary)]',
  };
}

function DamageTypeBadge({
  type,
  label,
}: {
  type?: 'physical' | 'magic' | 'true' | 'utility';
  label: string;
}) {
  switch (type) {
    case 'physical':
      return (
        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-[6px] bg-orange-500/15 text-orange-800 dark:text-orange-300 border border-orange-500/30 whitespace-nowrap">
          {label}
        </span>
      );
    case 'true':
      return (
        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-[6px] bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)] whitespace-nowrap">
          {label}
        </span>
      );
    case 'utility':
      return (
        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-[6px] bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 whitespace-nowrap">
          {label}
        </span>
      );
    case 'magic':
    default:
      return (
        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-[6px] bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30 whitespace-nowrap">
          {label}
        </span>
      );
  }
}

function BuildRowCard({ row }: { row: RecommendedBuildRow }) {
  return (
    <div className="p-3 rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)] space-y-2">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-[6px] bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--border-strong)] shrink-0">
            {row.stageTagVi}
          </span>
          <span className="text-xs font-bold text-[var(--text-primary)] truncate">
            {row.labelVi}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {row.subBadgeVi && (
            <span
              className="text-[10px] font-mono font-semibold bg-[var(--tier-a-bg)] border border-[var(--border-strong)] px-1.5 py-0.5 rounded-[6px] tabular-nums"
              style={{ color: 'var(--tier-a)' }}
            >
              {row.subBadgeVi}
            </span>
          )}
          {row.avgPlacement !== undefined &&
            !row.subBadgeVi?.includes('Hạng TB') &&
            !row.subBadgeVi?.includes('Avg #') && (
              <span
                className="text-[10px] font-mono font-bold bg-[var(--tier-c-bg)] border border-[var(--border-strong)] px-1.5 py-0.5 rounded-[6px] tabular-nums"
                style={{ color: 'var(--tier-c)' }}
              >
                #{row.avgPlacement.toFixed(2)}
              </span>
            )}
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {row.items.map((item, idx) => (
          <EntityTrigger key={`${item.id}-${idx}`} type="item" id={item.id}>
            <div className="flex items-center gap-1.5 px-2 py-1 rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors">
              <ItemIcon
                item={item.id}
                name={item.name}
                size={24}
                showTooltip={false}
              />
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-[var(--text-primary)] leading-tight">
                  {item.name}
                </div>
                {item.recipe && (
                  <div className="text-[9px] text-[var(--text-muted)] leading-tight">
                    {item.recipe[0]} + {item.recipe[1]}
                  </div>
                )}
              </div>
            </div>
          </EntityTrigger>
        ))}
      </div>

      <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
        {row.noteVi}
      </p>
    </div>
  );
}

export const UnitDetailClient: React.FC<UnitDetailClientProps> = ({
  unit,
  tierRow,
  unitTelemetry,
  resolvedTraits,
  metaComps,
  staticItems,
  staticEntities,
  entityTelemetry,
  activeSetId,
  setNumber,
  patchLabel,
}) => {
  const { language, t } = usePreferences();
  const isEn = language === 'en';
  const tooltipCtx = useOptionalEntityTooltip();
  const syncStaticData = tooltipCtx?.syncStaticData;

  const [buildSection, setBuildSection] = useState<BuildSectionKey>('standard');
  const [avatarErr, setAvatarErr] = useState(false);
  const [abilityImgErr, setAbilityImgErr] = useState(false);

  useEffect(() => {
    syncStaticData?.(staticEntities, entityTelemetry, metaComps);
  }, [syncStaticData, staticEntities, entityTelemetry, metaComps]);

  useEffect(() => {
    setAvatarErr(false);
    setAbilityImgErr(false);
  }, [unit.id]);

  const resolverIndex = useMemo(
    () => createEntityResolverIndex(staticEntities, activeSetId),
    [staticEntities, activeSetId]
  );

  const telemetry = useMemo(
    () => parseChampionTelemetry(unit.entity, language),
    [unit.entity, language]
  );

  const builds = useMemo(
    () =>
      computeChampionConditionalBuilds(
        unit.entity,
        metaComps,
        staticItems,
        language
      ),
    [unit.entity, metaComps, staticItems, language]
  );

  const topBisItems = useMemo(() => {
    const result: Array<{ id: string; name: string; iconUrl: string }> = [];
    const seenKeys = new Set<string>();

    const pushItem = (id: string, name: string, iconUrl: string) => {
      const key = normalizeItemKey(id) || id.trim().toLowerCase();
      if (!key || seenKeys.has(key)) return;
      seenKeys.add(key);
      result.push({ id, name, iconUrl });
    };

    if (unitTelemetry?.top_relations && unitTelemetry.top_relations.length > 0) {
      for (const rel of unitTelemetry.top_relations) {
        if (result.length >= 3) break;
        const resolved = resolveItem(rel.id, {
          index: resolverIndex,
          lang: language,
        });
        const itemName =
          resolved?.name ||
          (isEn ? rel.name_en || rel.name : rel.name);
        if (itemName) {
          pushItem(
            resolved?.id || rel.id,
            itemName,
            resolved?.iconUrl || rel.icon_url || ''
          );
        }
      }
    }

    if (result.length < 3) {
      for (const item of builds.standard.threeItems.items) {
        if (result.length >= 3) break;
        const resolved = resolveItem(item.id, {
          index: resolverIndex,
          lang: language,
        });
        pushItem(
          resolved?.id || item.id,
          item.name || resolved?.name || item.id,
          resolved?.iconUrl || item.icon_url || ''
        );
      }
    }

    return result.slice(0, 3);
  }, [unitTelemetry, resolverIndex, language, isEn, builds]);

  const displayName = isEn ? unit.nameEn : unit.nameVi;
  const secondaryName = !isEn && unit.nameEn && unit.nameEn !== unit.nameVi
    ? unit.nameEn
    : isEn && unit.nameVi && unit.nameVi !== unit.nameEn
    ? unit.nameVi
    : null;

  const costBorderColor = getCostBorderColor(unit.cost);
  const isCost7 = unit.cost === 7;
  const mechanic = parseMechanicBadge(unit.entity.mechanics, language);
  const unlockable =
    isUnlockableChampion(unit.entity.mechanics) || Boolean(tierRow?.isLocked);
  const unlockCat = getUnlockCategory(unit.entity.mechanics);
  const unlockCatBadge = getUnlockCategoryBadge(unlockCat, language);
  const twoSlot = isTwoSlotUnit({
    slotsRequired:
      unit.entity.mechanics && 'slotsRequired' in unit.entity.mechanics
        ? unit.entity.mechanics.slotsRequired
        : undefined,
    champion_id: unit.id,
    name: unit.nameVi,
  });

  const unlockConditionText = isEn
    ? (unit.entity.mechanics &&
        'unlockCondition_en' in unit.entity.mechanics &&
        unit.entity.mechanics.unlockCondition_en) ||
      (unit.entity.mechanics &&
        'unlockCondition' in unit.entity.mechanics &&
        unit.entity.mechanics.unlockCondition) ||
      tierRow?.unlockConditionEn ||
      mechanic?.tooltip ||
      'In-game unlock requirement.'
    : (unit.entity.mechanics &&
        'unlockCondition_vi' in unit.entity.mechanics &&
        unit.entity.mechanics.unlockCondition_vi) ||
      (unit.entity.mechanics &&
        'unlockConditionVi' in unit.entity.mechanics &&
        unit.entity.mechanics.unlockConditionVi) ||
      tierRow?.unlockConditionVi ||
      mechanic?.tooltip ||
      'Yêu cầu mở khóa trong trận đấu.';

  const isAkaliPair = unit.id.toLowerCase().includes('akali');
  const manaPct =
    telemetry.manaMax > 0
      ? Math.min(100, Math.round((telemetry.manaStart / telemetry.manaMax) * 100))
      : 0;

  const dmgTypeLabel =
    telemetry.ability.damageType === 'physical'
      ? t('db_drawer_dmg_physical')
      : telemetry.ability.damageType === 'true'
      ? t('db_drawer_dmg_true')
      : telemetry.ability.damageType === 'utility'
      ? t('db_drawer_dmg_utility')
      : t('db_drawer_dmg_magic');

  const avgPlacement =
    unitTelemetry?.avg_placement ?? tierRow?.avgPlacement ?? null;
  const top4Rate = unitTelemetry?.top4_rate ?? tierRow?.top4Rate ?? null;
  const winRate = unitTelemetry?.win_rate ?? tierRow?.winRate ?? null;
  const gamesCount = unitTelemetry?.games_count ?? tierRow?.gamesCount ?? 0;
  const deltaInfo =
    tierRow && typeof tierRow.delta === 'number'
      ? formatDelta(tierRow.delta)
      : null;

  const tierFrame = tierRow ? getTierFrameClasses(tierRow.tier) : null;

  const BUILD_TABS: Array<{
    id: BuildSectionKey;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'standard',
      label: t('db_drawer_build_tab_standard'),
      icon: <Sword className="w-3 h-3 text-sky-700 dark:text-sky-400" />,
    },
    {
      id: 'artifact',
      label: t('db_drawer_build_tab_artifact'),
      icon: <Wrench className="w-3 h-3 text-emerald-800 dark:text-emerald-400" />,
    },
    {
      id: 'emblem',
      label: t('db_drawer_build_tab_emblem'),
      icon: <Shield className="w-3 h-3 text-amber-800 dark:text-amber-400" />,
    },
    {
      id: 'special',
      label: t('db_drawer_build_tab_special'),
      icon: <Sparkles className="w-3 h-3 text-purple-700 dark:text-purple-400" />,
    },
    {
      id: 'all',
      label: t('db_drawer_build_tab_all'),
      icon: <Layers className="w-3 h-3 text-[var(--text-secondary)]" />,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Compact Top Navigation Bar */}
      <nav
        aria-label={isEn ? 'Unit page navigation' : 'Điều hướng chi tiết tướng'}
        className="flex flex-wrap items-center justify-between gap-2"
      >
        <Link
          href="/tier-list?tab=units"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          <span>
            {isEn ? 'Back to Unit Tier List' : 'Quay lại Bảng Xếp Hạng Tướng'}
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <span className="px-2 py-1 rounded-[6px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
            {isEn ? `Set ${setNumber}` : `Mùa ${setNumber}`} · {patchLabel}
          </span>
          <Link
            href="/database?tab=champions"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>{isEn ? 'Champion Codex' : 'Bách Khoa Tướng'}</span>
          </Link>
        </div>
      </nav>

      {/* Hero Header Card */}
      <header className="surface-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            {/* 72x72px Avatar with Mandatory Cost Border + Unclipped 7g Pip */}
            <div className="relative w-[72px] h-[72px] shrink-0">
              <div
                className={cn(
                  'w-full h-full rounded-xl overflow-hidden bg-[var(--bg-slot)] flex items-center justify-center border-2',
                  isCost7 && 'cost-7-prismatic champion-cost-7'
                )}
                style={
                  isCost7
                    ? undefined
                    : {
                        borderColor: costBorderColor,
                        boxShadow: `0 0 14px ${costBorderColor}35`,
                      }
                }
              >
                {!avatarErr && unit.iconUrl ? (
                  <Image
                    src={unit.iconUrl}
                    alt={displayName}
                    width={72}
                    height={72}
                    className="w-full h-full object-cover"
                    unoptimized
                    onError={() => setAvatarErr(true)}
                  />
                ) : (
                  <span
                    className="text-base font-black uppercase select-none"
                    style={{ color: costBorderColor }}
                  >
                    {displayName.slice(0, 2).toUpperCase()}
                  </span>
                )}
              </div>

              {isCost7 && (
                <span
                  className="absolute -top-1.5 -right-1.5 z-10 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-[6px] bg-[var(--bg-elevated)] border border-[var(--cost-7)] text-[9px] font-black leading-none text-[var(--cost-7)] tabular-nums shadow-sm pointer-events-none"
                  aria-label="7g"
                >
                  <span
                    className="w-1 h-1 rotate-45 bg-[var(--cost-7)] inline-block shrink-0"
                    aria-hidden="true"
                  />
                  7g
                </span>
              )}
            </div>

            {/* Identity + Tier + Cost + Traits */}
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                {tierRow && tierFrame && (
                  <span
                    className={cn(
                      'w-6 h-6 rounded-full inline-flex items-center justify-center text-xs font-black shrink-0',
                      tierFrame.badgeClass
                    )}
                    title={
                      isEn ? `Tier ${tierRow.tier}` : `Hạng ${tierRow.tier}`
                    }
                  >
                    {tierRow.tier}
                  </span>
                )}

                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] truncate">
                  {displayName}
                </h1>

                {secondaryName && (
                  <span className="text-xs font-mono text-[var(--text-muted)]">
                    ({secondaryName})
                  </span>
                )}

                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] text-[11px] font-mono font-bold border tabular-nums shrink-0"
                  style={
                    isCost7
                      ? {
                          color: 'var(--cost-7)',
                          borderColor: 'var(--cost-7)',
                          backgroundColor: 'var(--cost-7-bg)',
                        }
                      : {
                          color: costBorderColor,
                          borderColor: `${costBorderColor}66`,
                          backgroundColor: `${costBorderColor}18`,
                        }
                  }
                >
                  <Coins className="w-3 h-3 shrink-0" strokeWidth={2} />
                  {t('db_champ_cost_suffix', { cost: unit.cost })}
                </span>

                {twoSlot && (
                  <span
                    className="text-[10px] font-mono font-black px-2 py-0.5 rounded-[6px] border whitespace-nowrap"
                    style={{
                      color: 'var(--cost-7)',
                      borderColor:
                        'color-mix(in srgb, var(--cost-7) 45%, transparent)',
                      backgroundColor: 'var(--cost-7-bg)',
                    }}
                  >
                    {t('db_champ_2slots_full')}
                  </span>
                )}

                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-[6px] bg-[var(--bg-slot)] text-[var(--text-secondary)] border border-[var(--border-subtle)] whitespace-nowrap">
                  {isEn ? builds.archetypeLabelEn : builds.archetypeLabelVi}
                </span>
              </div>

              {/* Trait Pills wrapped in EntityTrigger */}
              {resolvedTraits.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {resolvedTraits.map((tr) => {
                    const traitName = isEn ? tr.nameEn : tr.nameVi;
                    return (
                      <EntityTrigger
                        key={tr.id}
                        type="trait"
                        id={tr.id}
                        ariaLabel={traitName}
                      >
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] text-xs font-semibold text-[var(--text-primary)] transition-colors cursor-default">
                          {isUsableImageUrl(tr.iconUrl) && (
                            <Image
                              src={tr.iconUrl}
                              alt={traitName}
                              width={14}
                              height={14}
                              className="w-3.5 h-3.5 object-contain invert dark:invert-0 shrink-0"
                              unoptimized
                            />
                          )}
                          <span>{traitName}</span>
                        </span>
                      </EntityTrigger>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right-Side Compact Telemetry Summary Strip */}
          {avgPlacement !== null && (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-2 xl:grid-cols-4 gap-2 shrink-0">
              <div className="px-3 py-2 rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)] min-w-[84px]">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] whitespace-nowrap">
                  {isEn ? 'Avg Place' : 'Hạng TB'}
                </div>
                <div
                  className={cn(
                    'text-sm font-black font-mono tabular-nums mt-0.5',
                    getAvgPlacementClass(avgPlacement)
                  )}
                >
                  #{avgPlacement.toFixed(2)}
                </div>
              </div>

              {deltaInfo && (
                <div className="px-3 py-2 rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)] min-w-[78px]">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] whitespace-nowrap">
                    Delta
                  </div>
                  <div
                    className={cn(
                      'text-sm font-bold font-mono tabular-nums mt-0.5',
                      deltaInfo.className
                    )}
                  >
                    {deltaInfo.label}
                  </div>
                </div>
              )}

              {top4Rate !== null && (
                <div className="px-3 py-2 rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)] min-w-[78px]">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] whitespace-nowrap">
                    Top 4%
                  </div>
                  <div className="text-sm font-bold font-mono tabular-nums text-[var(--text-primary)] mt-0.5">
                    {top4Rate.toFixed(1)}%
                  </div>
                </div>
              )}

              <div className="px-3 py-2 rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)] min-w-[84px]">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] whitespace-nowrap">
                  {gamesCount > 0
                    ? isEn
                      ? 'Win / Games'
                      : 'Top 1 / Trận'
                    : isEn
                    ? 'Source'
                    : 'Nguồn'}
                </div>
                {gamesCount > 0 && winRate !== null ? (
                  <div className="text-xs font-bold font-mono tabular-nums text-[var(--text-primary)] mt-1 whitespace-nowrap">
                    {winRate.toFixed(1)}% · {gamesCount.toLocaleString()}
                  </div>
                ) : (
                  <div className="text-[11px] font-bold text-[var(--accent-primary)] mt-1 whitespace-nowrap">
                    {isEn ? 'PBE Curated' : 'Đánh giá PBE'}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Set 19 Unlock Condition Callout */}
      {unlockable && (
        <section
          aria-label={isEn ? 'Unlock Condition' : 'Điều Kiện Mở Khóa'}
          className="rounded-2xl bg-amber-500/10 border border-amber-500/40 p-4 space-y-2"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              <span aria-hidden="true">🔒</span>
              <span>
                {isEn ? 'Unlock Condition' : 'Điều Kiện Mở Khóa'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {unlockCat && (
                <span
                  className={cn(
                    'text-[10px] font-bold px-2 py-0.5 rounded-[6px] border',
                    unlockCatBadge.badgeClass
                  )}
                >
                  {unlockCatBadge.label}
                </span>
              )}
            </div>
          </div>

          <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
            {unlockConditionText}
          </p>

          {twoSlot && (
            <div className="text-xs font-semibold text-teal-800 dark:text-teal-300">
              {isEn
                ? 'Requires 2 Board Hex Slots when fielded.'
                : 'Chiếm 2 ô bàn cờ khi ra sân (Đơn vị 2 ô).'}
            </div>
          )}

          {isAkaliPair && (
            <p
              className="text-xs font-semibold leading-snug pt-2 border-t border-amber-500/25"
              style={{ color: 'var(--tier-s)' }}
            >
              {isEn
                ? `Exclusive lock: Unlocking ${displayName} permanently locks the other Akali variant for the rest of the match.`
                : `Lưu ý độc quyền: Mở khóa ${displayName} sẽ vĩnh viễn khóa phiên bản Akali còn lại trong ván đấu này.`}
            </p>
          )}
        </section>
      )}

      {/* Main 2-Column Telemetry Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column: Base Stats + Ability */}
        <div className="lg:col-span-5 space-y-4">
          {/* Non-truncated Base Telemetry Card */}
          <section className="surface-card rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {t('db_drawer_stats_title')}
              </h2>
              <span className="text-[10px] font-mono text-[var(--text-muted)] tabular-nums">
                {t('db_drawer_hp_scale')}
              </span>
            </div>

            {/* HP & AD Star Scaling */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="p-2.5 rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)] min-w-0">
                <div
                  className="text-[10px] font-bold uppercase tracking-wider mb-1 leading-tight"
                  style={{ color: 'var(--tier-c)' }}
                >
                  {t('db_drawer_max_hp')}
                </div>
                <div className="flex items-baseline gap-1 font-mono tabular-nums whitespace-nowrap">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    {telemetry.hpByStar[0].toLocaleString()}
                  </span>
                  <span className="text-[var(--text-muted)]">/</span>
                  <span className="text-sm font-bold text-[var(--text-primary)]">
                    {telemetry.hpByStar[1].toLocaleString()}
                  </span>
                  <span className="text-[var(--text-muted)]">/</span>
                  <span
                    className="text-sm font-black"
                    style={{ color: 'var(--tier-b)' }}
                  >
                    {telemetry.hpByStar[2].toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)] min-w-0">
                <div
                  className="text-[10px] font-bold uppercase tracking-wider mb-1 leading-tight"
                  style={{ color: 'var(--tier-a)' }}
                >
                  {t('db_drawer_ad')}
                </div>
                <div className="flex items-baseline gap-1 font-mono tabular-nums whitespace-nowrap">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    {telemetry.adByStar[0]}
                  </span>
                  <span className="text-[var(--text-muted)]">/</span>
                  <span className="text-sm font-bold text-[var(--text-primary)]">
                    {telemetry.adByStar[1]}
                  </span>
                  <span className="text-[var(--text-muted)]">/</span>
                  <span
                    className="text-sm font-black"
                    style={{ color: 'var(--tier-b)' }}
                  >
                    {telemetry.adByStar[2]}
                  </span>
                </div>
              </div>
            </div>

            {/* Secondary Combat Telemetry Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <div className="p-2 rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)] min-w-0">
                <div className="flex items-center justify-between gap-1 text-[9px] uppercase tracking-wider text-[var(--accent-primary)] font-bold">
                  <span className="truncate">{t('db_drawer_mana')}</span>
                  <Zap className="w-2.5 h-2.5 shrink-0" />
                </div>
                <div className="text-xs font-mono font-bold text-[var(--text-primary)] tabular-nums mt-0.5 whitespace-nowrap">
                  {telemetry.manaStart} / {telemetry.manaMax}
                </div>
                <div className="w-full h-1 rounded-full bg-[var(--bg-surface)] mt-1 overflow-hidden">
                  <div
                    className="h-full bg-[var(--accent-primary)] rounded-full"
                    style={{ width: `${manaPct}%` }}
                  />
                </div>
              </div>

              <div className="p-2 rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)] min-w-0">
                <div className="text-[9px] uppercase tracking-wider text-[var(--text-muted)] font-bold truncate">
                  {t('db_drawer_as')}
                </div>
                <div className="text-xs font-mono font-bold text-[var(--text-primary)] tabular-nums mt-0.5 whitespace-nowrap">
                  {telemetry.attackSpeed.toFixed(2)}
                </div>
              </div>

              <div className="p-2 rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)] min-w-0">
                <div className="text-[9px] uppercase tracking-wider text-[var(--text-muted)] font-bold truncate">
                  {t('db_drawer_armor')}
                </div>
                <div className="text-xs font-mono font-bold text-[var(--text-primary)] tabular-nums mt-0.5 whitespace-nowrap">
                  {telemetry.armor}
                </div>
              </div>

              <div className="p-2 rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)] min-w-0">
                <div className="text-[9px] uppercase tracking-wider text-[var(--text-muted)] font-bold truncate">
                  {t('db_drawer_mr')}
                </div>
                <div className="text-xs font-mono font-bold text-[var(--text-primary)] tabular-nums mt-0.5 whitespace-nowrap">
                  {telemetry.magicResist}
                </div>
              </div>

              <div className="p-2 rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)] col-span-2 sm:col-span-2 min-w-0">
                <div className="flex items-center justify-between gap-1 text-[9px] uppercase tracking-wider text-[var(--text-muted)] font-bold">
                  <span className="truncate">{t('db_drawer_range')}</span>
                  <Crosshair className="w-2.5 h-2.5 shrink-0" />
                </div>
                <div className="flex items-center gap-1.5 mt-0.5 whitespace-nowrap">
                  <span className="text-xs font-mono font-bold text-[var(--text-primary)] tabular-nums">
                    {telemetry.range} {t('db_champ_range_unit')}
                  </span>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4].map((cell) => (
                      <span
                        key={cell}
                        className={cn(
                          'w-1.5 h-2 rounded-[1px]',
                          cell <= telemetry.range
                            ? 'bg-[var(--accent-primary)]'
                            : 'bg-[var(--border-strong)]'
                        )}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Ability Card */}
          <section className="surface-card rounded-2xl overflow-hidden">
            <div className="px-4 py-3 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-lg overflow-hidden bg-[var(--bg-slot)] border border-[var(--border-strong)] shrink-0">
                  {!abilityImgErr && telemetry.ability.icon_url ? (
                    <Image
                      src={telemetry.ability.icon_url}
                      alt={telemetry.ability.name}
                      width={40}
                      height={40}
                      className="w-full h-full object-cover"
                      unoptimized
                      onError={() => setAbilityImgErr(true)}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs font-black text-[var(--accent-primary)] bg-[var(--bg-slot)]">
                      {telemetry.ability.name.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                </div>

                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    {t('db_drawer_ability')}
                  </div>
                  <h2 className="text-sm font-bold text-[var(--text-primary)] truncate">
                    {telemetry.ability.name}
                  </h2>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <DamageTypeBadge
                  type={telemetry.ability.damageType}
                  label={dmgTypeLabel}
                />
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-[6px] bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--border-strong)] tabular-nums whitespace-nowrap">
                  {telemetry.manaStart}/{telemetry.manaMax}{' '}
                  {t('db_champ_mana_short')}
                </span>
              </div>
            </div>

            <div className="p-4 space-y-3">
              <p className="text-xs sm:text-[13px] text-[var(--text-primary)] leading-relaxed">
                {telemetry.ability.description}
              </p>

              {telemetry.ability.scaling &&
                telemetry.ability.scaling.length > 0 && (
                  <div className="rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)]">
                    {telemetry.ability.scaling.map((row, idx) => (
                      <div
                        key={idx}
                        className="px-3 py-2 flex items-center justify-between gap-3 text-xs"
                      >
                        <span className="text-[var(--text-secondary)] font-medium">
                          {row.label}
                        </span>
                        <span
                          className="font-mono font-bold tabular-nums text-right"
                          style={{ color: 'var(--tier-b)' }}
                        >
                          {row.values}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
            </div>
          </section>
        </div>

        {/* Right Column: Top-3 BiS + Conditional Builds + Featured Meta Comps */}
        <div className="lg:col-span-7 space-y-4">
          {/* Top-3 Recommended BiS Box (matching UnitTooltipCard parity) */}
          {topBisItems.length > 0 && (
            <section className="rounded-2xl border border-amber-400/40 bg-gradient-to-b from-amber-500/[0.08] to-amber-500/[0.02] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  {isEn ? 'Recommended BiS' : 'Trang Bị Khuyên Dùng'}
                </h2>
                <span className="text-[10px] font-medium text-[var(--text-muted)]">
                  {isEn ? 'Top 3 Core Items' : 'Top 3 Đồ Chuẩn'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {topBisItems.map((item) => (
                  <EntityTrigger
                    key={item.id}
                    type="item"
                    id={item.id}
                    ariaLabel={item.name}
                    className="w-full"
                  >
                    <div className="w-full rounded-xl bg-[var(--bg-surface)]/95 border border-amber-400/30 hover:border-amber-400/60 px-2.5 py-2 flex items-center gap-2.5 min-w-0 transition-colors cursor-default">
                      <ItemIcon
                        item={item.id}
                        name={item.name}
                        size={32}
                        showTooltip={false}
                      />
                      <span className="text-xs font-semibold leading-snug text-[var(--text-primary)] line-clamp-2 min-w-0">
                        {item.name}
                      </span>
                    </div>
                  </EntityTrigger>
                ))}
              </div>
            </section>
          )}

          {/* Conditional Recommended Builds Tabs */}
          <section className="surface-card rounded-2xl p-4 space-y-3">
            <div>
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {t('db_drawer_builds_title')}
              </h2>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                {t('db_drawer_builds_subtitle')}
              </p>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {BUILD_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setBuildSection(tab.id)}
                  className={cn(
                    'flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px] text-[11px] font-semibold border transition-colors cursor-pointer',
                    buildSection === tab.id
                      ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                      : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                  )}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              {(buildSection === 'standard' || buildSection === 'all') && (
                <div className="space-y-2">
                  {buildSection === 'all' && (
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-primary)] pt-1">
                      1. {t('db_drawer_build_tab_standard')}
                    </div>
                  )}
                  <BuildRowCard row={builds.standard.oneItem} />
                  <BuildRowCard row={builds.standard.twoItems} />
                  <BuildRowCard row={builds.standard.threeItems} />
                  <BuildRowCard row={builds.standard.threeItemsFlex} />
                </div>
              )}

              {(buildSection === 'artifact' || buildSection === 'all') && (
                <div className="space-y-2">
                  {buildSection === 'all' && (
                    <div
                      className="text-[10px] font-bold uppercase tracking-wider pt-2"
                      style={{ color: 'var(--tier-c)' }}
                    >
                      2. {t('db_drawer_build_tab_artifact')} (Ornn Artifacts)
                    </div>
                  )}
                  {builds.withArtifact.map((row) => (
                    <BuildRowCard key={row.id} row={row} />
                  ))}
                </div>
              )}

              {(buildSection === 'emblem' || buildSection === 'all') && (
                <div className="space-y-2">
                  {buildSection === 'all' && (
                    <div
                      className="text-[10px] font-bold uppercase tracking-wider pt-2"
                      style={{ color: 'var(--tier-a)' }}
                    >
                      3. {t('db_drawer_build_tab_emblem')} (Emblem Holder)
                    </div>
                  )}
                  {builds.withEmblem.map((row) => (
                    <BuildRowCard key={row.id} row={row} />
                  ))}
                </div>
              )}

              {(buildSection === 'special' || buildSection === 'all') && (
                <div className="space-y-2">
                  {buildSection === 'all' && (
                    <div className="text-[10px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-400 pt-2">
                      4. {t('db_drawer_build_tab_special')}
                    </div>
                  )}
                  {builds.withSpecial.map((row) => (
                    <BuildRowCard key={row.id} row={row} />
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Featured Meta Comps */}
          {builds.featuredComps.length > 0 && (
            <section className="surface-card rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {t('db_drawer_featured_title', { name: displayName })}
                </h2>
                <Link
                  href="/tier-list?tab=comps"
                  className="text-[11px] font-semibold text-[var(--accent-primary)] hover:underline transition-colors shrink-0"
                >
                  {t('db_drawer_view_meta')}
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {builds.featuredComps.map((fc) => {
                  const tierKey =
                    fc.tier === 'S' ||
                    fc.tier === 'A' ||
                    fc.tier === 'B' ||
                    fc.tier === 'C' ||
                    fc.tier === 'D'
                      ? fc.tier
                      : null;
                  const fcColors = tierKey ? getTierColorVars(tierKey) : null;

                  return (
                    <Link
                      key={fc.comp_signature}
                      href={`/?search=${encodeURIComponent(fc.name)}`}
                      className="p-3 rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] flex items-center justify-between gap-2.5 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-6 h-6 rounded-[6px] flex items-center justify-center text-[11px] font-black border shrink-0"
                          style={
                            fcColors
                              ? {
                                  color: fcColors.color,
                                  backgroundColor: fcColors.bg,
                                  borderColor: `color-mix(in srgb, ${fcColors.color} 36%, transparent)`,
                                }
                              : {
                                  color: 'var(--accent-primary)',
                                  backgroundColor: 'var(--accent-subtle)',
                                  borderColor:
                                    'color-mix(in srgb, var(--accent-primary) 36%, transparent)',
                                }
                          }
                        >
                          {fc.tier === 'Spicy' ? (isEn ? 'SP' : 'DỊ') : fc.tier}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                            {fc.name}
                          </div>
                          <div className="text-[10px] text-[var(--text-muted)] truncate">
                            {fc.playstyle}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0 font-mono tabular-nums">
                        <div className="text-xs font-bold text-[var(--text-primary)]">
                          #{fc.avg_placement.toFixed(2)}
                        </div>
                        <div
                          className="text-[10px]"
                          style={{ color: 'var(--tier-c)' }}
                        >
                          {fc.top4_rate.toFixed(1)}% Top 4
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export default UnitDetailClient;
