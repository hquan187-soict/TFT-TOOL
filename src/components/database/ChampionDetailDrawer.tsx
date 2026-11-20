'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { StaticEntity, MetaComp } from '@/types/tft';
import { getCostBorderColor } from '@/lib/utils';
import {
  parseMechanicBadge,
  isUnlockableChampion,
  isTwoSlotUnit,
  getUnlockCategoryBadge,
  getUnlockCategory,
} from '@/lib/adapters/set-mechanic';
import { parseChampionTelemetry } from '@/lib/adapters/champion-ability';
import { SET19_CHAMPIONS } from '@/lib/adapters/set19-ground-truth';
import {
  computeChampionConditionalBuilds,
  RecommendedBuildRow,
} from '@/lib/adapters/champion-builds';
import { normalizeEntitySlug } from '@/lib/adapters/entity-resolver';
import { usePreferences } from '@/context/PreferencesContext';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Sword,
  Wrench,
  Shield,
  Sparkles,
  Crosshair,
  Zap,
  Layers,
  Lock,
} from 'lucide-react';

interface ChampionDetailDrawerProps {
  champion: StaticEntity | null;
  metaComps: MetaComp[];
  staticItems: StaticEntity[];
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  onSelectTrait?: (traitName: string) => void;
}

type BuildSectionKey = 'standard' | 'artifact' | 'emblem' | 'special' | 'all';

const SET19_NAME_EN_BY_ID = new Map<string, string>(
  SET19_CHAMPIONS.map((c) => [c.id.toLowerCase(), c.nameEn])
);

const SET19_TRAITS_EN_BY_ID = new Map<string, string[]>(
  SET19_CHAMPIONS.map((c) => [c.id.toLowerCase(), c.traitsEn])
);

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
        <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-orange-500/15 text-orange-800 dark:text-orange-300 border border-orange-500/30">
          {label}
        </span>
      );
    case 'true':
      return (
        <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)]">
          {label}
        </span>
      );
    case 'utility':
      return (
        <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30">
          {label}
        </span>
      );
    case 'magic':
    default:
      return (
        <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30">
          {label}
        </span>
      );
  }
}

function BuildRowCard({ row }: { row: RecommendedBuildRow }) {
  return (
    <div className="p-3 rounded-[8px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] surface-interactive space-y-2">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--border-strong)] shrink-0">
            {row.stageTagVi}
          </span>
          <span className="text-xs font-bold text-[var(--text-primary)] truncate">
            {row.labelVi}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {row.subBadgeVi && (
            <span
              className="text-[10px] font-mono font-semibold bg-[var(--tier-a-bg)] border border-[var(--border-strong)] px-1.5 py-0.5 rounded tabular-nums"
              style={{ color: 'var(--tier-a)' }}
            >
              {row.subBadgeVi}
            </span>
          )}
          {row.avgPlacement !== undefined &&
            !row.subBadgeVi?.includes('Hạng TB') &&
            !row.subBadgeVi?.includes('Avg #') && (
              <span
                className="text-[10px] font-mono font-bold bg-[var(--tier-c-bg)] border border-[var(--border-strong)] px-1.5 py-0.5 rounded tabular-nums"
                style={{ color: 'var(--tier-c)' }}
              >
                #{row.avgPlacement.toFixed(2)}
              </span>
            )}
        </div>
      </div>

      {/* Item Icons + Names wrapped in EntityTrigger */}
      <div className="flex items-center gap-2 flex-wrap">
        {row.items.map((item, idx) => (
          <EntityTrigger key={`${item.id}-${idx}`} type="item" id={item.id}>
            <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors">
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

      <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">{row.noteVi}</p>
    </div>
  );
}

export const ChampionDetailDrawer: React.FC<ChampionDetailDrawerProps> = ({
  champion,
  metaComps,
  staticItems,
  onClose,
  onPrev,
  onNext,
  onSelectTrait,
}) => {
  const { language, t } = usePreferences();
  const isEn = language === 'en';
  const [buildSection, setBuildSection] = useState<BuildSectionKey>('standard');
  const [avatarErr, setAvatarErr] = useState(false);
  const [abilityImgErr, setAbilityImgErr] = useState(false);

  useEffect(() => {
    setAvatarErr(false);
    setAbilityImgErr(false);
  }, [champion?.id]);

  // Keyboard navigation (Escape, Left/Right arrows)
  useEffect(() => {
    if (!champion) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && onPrev) onPrev();
      if (e.key === 'ArrowRight' && onNext) onNext();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [champion, onClose, onPrev, onNext]);

  const telemetry = useMemo(() => {
    if (!champion) return null;
    return parseChampionTelemetry(champion, language);
  }, [champion, language]);

  const builds = useMemo(() => {
    if (!champion) return null;
    return computeChampionConditionalBuilds(champion, metaComps, staticItems, language);
  }, [champion, metaComps, staticItems, language]);

  if (!champion || !telemetry || !builds) return null;

  const borderColor = getCostBorderColor(champion.cost);
  const isCost7 = champion.cost === 7;
  const mechanic = parseMechanicBadge(champion.mechanics, language);
  const unlockable = isUnlockableChampion(champion.mechanics);
  const unlockCat = getUnlockCategory(champion.mechanics);
  const unlockCatBadge = getUnlockCategoryBadge(unlockCat, language);
  const twoSlot = isTwoSlotUnit({
    slotsRequired:
      champion.mechanics && 'slotsRequired' in champion.mechanics
        ? champion.mechanics.slotsRequired
        : undefined,
    champion_id: champion.id,
    name: champion.name,
  });

  const nameEn =
    champion.name_en ||
    champion.mechanics?.name_en ||
    SET19_NAME_EN_BY_ID.get(champion.id.toLowerCase());
  const displayName = isEn ? nameEn || champion.name : champion.name;
  const displayTraits = isEn
    ? champion.mechanics?.traits_en ||
      SET19_TRAITS_EN_BY_ID.get(champion.id.toLowerCase()) ||
      champion.traits ||
      []
    : champion.traits || [];
  const rawTraits = champion.traits || [];

  const manaPct =
    telemetry.manaMax > 0
      ? Math.min(100, Math.round((telemetry.manaStart / telemetry.manaMax) * 100))
      : 0;

  const isAkaliPair = champion.id.toLowerCase().includes('akali');
  const dmgTypeLabel =
    telemetry.ability.damageType === 'physical'
      ? t('db_drawer_dmg_physical')
      : telemetry.ability.damageType === 'true'
      ? t('db_drawer_dmg_true')
      : telemetry.ability.damageType === 'utility'
      ? t('db_drawer_dmg_utility')
      : t('db_drawer_dmg_magic');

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
    <div
      className="fixed inset-0 z-50 flex justify-end backdrop-blur-xs animate-in fade-in duration-150"
      style={{ backgroundColor: 'rgba(16, 18, 22, 0.62)' }}
      onClick={onClose}
    >
      <aside
        className="relative w-full max-w-2xl h-full bg-[var(--bg-surface)] border-l border-[var(--border-strong)] shadow-2xl overflow-y-auto flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Sticky Inspector Header ── */}
        <div className="sticky top-0 z-20 px-4 sm:px-5 py-3.5 bg-[var(--header-bg)] backdrop-blur-md border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {/* Avatar with Mandatory 2px Cost Border & EntityTrigger */}
            <EntityTrigger type="unit" id={champion.id}>
              <div
                className={`w-14 h-14 rounded-[8px] overflow-hidden bg-[var(--bg-slot)] shrink-0 champion-cost-border ${
                  isCost7 ? 'cost-7-prismatic' : ''
                }`}
                style={
                  isCost7
                    ? { border: `2px solid ${borderColor}` }
                    : {
                        border: `2px solid ${borderColor}`,
                        boxShadow: `0 0 10px ${borderColor}30`,
                      }
                }
              >
                {!avatarErr && champion.icon_url ? (
                  <Image
                    src={champion.icon_url}
                    alt={displayName}
                    width={56}
                    height={56}
                    className="w-full h-full object-cover"
                    unoptimized
                    onError={() => setAvatarErr(true)}
                  />
                ) : (
                  <div
                    className="w-full h-full flex items-center justify-center text-sm font-black bg-[var(--bg-slot)]"
                    style={{ color: borderColor }}
                  >
                    {displayName.slice(0, 2).toUpperCase()}
                  </div>
                )}
              </div>
            </EntityTrigger>

            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black text-[var(--text-primary)] tracking-tight inline-flex items-center gap-1.5 min-w-0 truncate">
                  {unlockable && (
                    <Lock className="w-3.5 h-3.5 shrink-0 text-[var(--tier-a)]" strokeWidth={2.2} aria-hidden="true" />
                  )}
                  <span className="truncate">{displayName}</span>
                </h2>
                {!isEn && nameEn && nameEn !== champion.name && (
                  <span className="text-xs font-mono text-[var(--text-muted)]">
                    ({nameEn})
                  </span>
                )}
                <span
                  className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border tabular-nums"
                  style={{
                    color: borderColor,
                    borderColor: `${borderColor}55`,
                    backgroundColor: `${borderColor}18`,
                  }}
                >
                  {t('db_champ_cost_suffix', { cost: champion.cost })}
                </span>
                {twoSlot && (
                  <span
                    className="text-[9px] font-mono font-black px-1.5 py-0.5 rounded border"
                    style={{
                      color: 'var(--cost-7)',
                      borderColor: 'color-mix(in srgb, var(--cost-7) 45%, transparent)',
                      backgroundColor: 'var(--cost-7-bg)',
                    }}
                  >
                    {t('db_champ_2slots_full')}
                  </span>
                )}
                <Link
                  prefetch
                  href={`/units/${normalizeEntitySlug(champion.id, 'unit') || encodeURIComponent(champion.id)}`}
                  className="text-[10px] font-semibold px-2 py-0.5 rounded border border-[var(--accent-gold)]/40 text-[var(--accent-gold)] hover:bg-[var(--accent-subtle)] transition-colors"
                >
                  {isEn ? 'View details' : 'Xem chi tiết'} →
                </Link>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[var(--bg-slot)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                  {isEn ? builds.archetypeLabelEn : builds.archetypeLabelVi}
                </span>
                {unlockable && (
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${unlockCatBadge.badgeClass}`}
                  >
                    {unlockCatBadge.label}
                  </span>
                )}
              </div>

              {/* Trait Pills wrapped in EntityTrigger */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {displayTraits.map((tLabel, tIdx) => {
                  const rawTrait = rawTraits[tIdx] || tLabel;
                  return (
                    <button
                      key={`${rawTrait}-${tIdx}`}
                      type="button"
                      onClick={() => onSelectTrait?.(rawTrait)}
                      aria-label={
                        isEn
                          ? `View ${tLabel} trait breakpoints`
                          : `Xem chi tiết mốc kích hoạt ${tLabel}`
                      }
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-[6px] bg-[var(--bg-elevated)] hover:bg-[var(--accent-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-primary)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)]/35 transition-colors"
                    >
                      <EntityTrigger type="trait" id={rawTrait} focusable={false}>
                        <span>{tLabel}</span>
                      </EntityTrigger>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Prev / Next / Close Controls */}
          <div className="flex items-center gap-1 shrink-0">
            {onPrev && (
              <button
                type="button"
                onClick={onPrev}
                className="p-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
                title={isEn ? 'Previous champion (←)' : 'Tướng trước (←)'}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}
            {onNext && (
              <button
                type="button"
                onClick={onNext}
                className="p-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
                title={isEn ? 'Next champion (→)' : 'Tướng tiếp theo (→)'}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-rose-700 dark:hover:text-rose-400 hover:border-rose-500/35 transition-colors ml-1"
              title={isEn ? 'Close (Esc)' : 'Đóng (Esc)'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ── Drawer Body ── */}
        <div className="p-4 sm:p-5 space-y-5 flex-1">
          {/* Unlockable Callout (Set 19 Unlock Units) */}
          {unlockable && mechanic && (
            <div className="p-3 rounded-md bg-[var(--tier-a-bg)] border border-[var(--border-strong)] space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div
                  className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider"
                  style={{ color: 'var(--tier-a)' }}
                >
                  <Lock className="w-3 h-3 shrink-0" strokeWidth={2.2} aria-hidden="true" />
                  <span>{t('db_drawer_unlock_title', { set: '19' })}</span>
                </div>
                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${unlockCatBadge.badgeClass}`}>
                  {unlockCatBadge.label}
                </span>
              </div>
              <p className="text-xs text-[var(--text-primary)] leading-relaxed">
                {mechanic.tooltip}
              </p>
              {isAkaliPair && (
                <p
                  className="text-[11px] font-semibold leading-snug pt-1 border-t border-[var(--border-subtle)]"
                  style={{ color: 'var(--tier-s)' }}
                >
                  {isEn
                    ? `Exclusive lock: Unlocking ${displayName} permanently locks the other Akali variant for the rest of the match!`
                    : `Lưu ý độc quyền: Mở khóa ${displayName} sẽ vĩnh viễn khóa phiên bản Akali còn lại trong ván đấu này!`}
                </p>
              )}
            </div>
          )}

          {/* ── 1. BASE STATS (HP 1★/2★/3★, Mana, Armor, MR, AD, AS, Range) ── */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {t('db_drawer_stats_title')}
              </h3>
              <span className="text-[10px] font-mono text-[var(--text-muted)] tabular-nums">
                {t('db_drawer_hp_scale')}
              </span>
            </div>

            {/* Star-Scaled HP & AD Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="p-2.5 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)]">
                <div
                  className="text-[10px] font-bold uppercase tracking-wider mb-1"
                  style={{ color: 'var(--tier-c)' }}
                >
                  {t('db_drawer_max_hp')}
                </div>
                <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    {telemetry.hpByStar[0].toLocaleString()}
                  </span>
                  <span className="text-[var(--text-muted)]">/</span>
                  <span className="text-sm font-bold text-[var(--text-primary)]">
                    {telemetry.hpByStar[1].toLocaleString()}
                  </span>
                  <span className="text-[var(--text-muted)]">/</span>
                  <span className="text-sm font-black" style={{ color: 'var(--tier-b)' }}>
                    {telemetry.hpByStar[2].toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="p-2.5 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)]">
                <div
                  className="text-[10px] font-bold uppercase tracking-wider mb-1"
                  style={{ color: 'var(--tier-a)' }}
                >
                  {t('db_drawer_ad')}
                </div>
                <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    {telemetry.adByStar[0]}
                  </span>
                  <span className="text-[var(--text-muted)]">/</span>
                  <span className="text-sm font-bold text-[var(--text-primary)]">
                    {telemetry.adByStar[1]}
                  </span>
                  <span className="text-[var(--text-muted)]">/</span>
                  <span className="text-sm font-black" style={{ color: 'var(--tier-b)' }}>
                    {telemetry.adByStar[2]}
                  </span>
                </div>
              </div>
            </div>

            {/* Secondary Combat Telemetry Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <div className="p-2 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)]">
                <div className="flex items-center justify-between text-[9px] uppercase tracking-wider text-[var(--accent-primary)] font-bold">
                  <span>{t('db_drawer_mana')}</span>
                  <Zap className="w-2.5 h-2.5" />
                </div>
                <div className="text-xs font-mono font-bold text-[var(--text-primary)] tabular-nums mt-0.5">
                  {telemetry.manaStart} / {telemetry.manaMax}
                </div>
                <div className="w-full h-1 rounded-full bg-[var(--bg-surface)] mt-1 overflow-hidden">
                  <div
                    className="h-full bg-[var(--accent-primary)] rounded-full"
                    style={{ width: `${manaPct}%` }}
                  />
                </div>
              </div>

              <div className="p-2 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)]">
                <div className="text-[9px] uppercase tracking-wider text-[var(--text-muted)] font-bold">
                  {t('db_drawer_armor')}
                </div>
                <div className="text-xs font-mono font-bold text-[var(--text-primary)] tabular-nums mt-0.5">
                  {telemetry.armor}
                </div>
              </div>

              <div className="p-2 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)]">
                <div className="text-[9px] uppercase tracking-wider text-[var(--text-muted)] font-bold">
                  {t('db_drawer_mr')}
                </div>
                <div className="text-xs font-mono font-bold text-[var(--text-primary)] tabular-nums mt-0.5">
                  {telemetry.magicResist}
                </div>
              </div>

              <div className="p-2 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)]">
                <div className="text-[9px] uppercase tracking-wider text-[var(--text-muted)] font-bold">
                  {t('db_drawer_as')}
                </div>
                <div className="text-xs font-mono font-bold text-[var(--text-primary)] tabular-nums mt-0.5">
                  {telemetry.attackSpeed.toFixed(2)}
                </div>
              </div>

              <div className="p-2 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] col-span-2 sm:col-span-1">
                <div className="flex items-center justify-between text-[9px] uppercase tracking-wider text-[var(--text-muted)] font-bold">
                  <span>{t('db_drawer_range')}</span>
                  <Crosshair className="w-2.5 h-2.5" />
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-xs font-mono font-bold text-[var(--text-primary)] tabular-nums">
                    {telemetry.range} {t('db_champ_range_unit')}
                  </span>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4].map((cell) => (
                      <span
                        key={cell}
                        className={`w-1.5 h-2 rounded-[1px] ${
                          cell <= telemetry.range
                            ? 'bg-[var(--accent-primary)]'
                            : 'bg-[var(--border-strong)]'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ── 2. LOCALIZED ABILITY ── */}
          <section className="rounded-lg bg-[var(--bg-slot)] border border-[var(--border-subtle)] overflow-hidden">
            <div className="px-3.5 py-2.5 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-md overflow-hidden bg-[var(--bg-slot)] border border-[var(--border-strong)] shrink-0">
                  {!abilityImgErr && telemetry.ability.icon_url ? (
                    <Image
                      src={telemetry.ability.icon_url}
                      alt={telemetry.ability.name}
                      width={36}
                      height={36}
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
                  <h4 className="text-sm font-bold text-[var(--text-primary)] truncate">
                    {telemetry.ability.name}
                  </h4>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <DamageTypeBadge type={telemetry.ability.damageType} label={dmgTypeLabel} />
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--border-strong)] tabular-nums">
                  {telemetry.manaStart}/{telemetry.manaMax} {t('db_champ_mana_short')}
                </span>
              </div>
            </div>

            <div className="p-3.5 space-y-3">
              <p className="text-xs text-[var(--text-primary)] leading-relaxed">
                {telemetry.ability.description}
              </p>

              {telemetry.ability.scaling && telemetry.ability.scaling.length > 0 && (
                <div className="rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)]">
                  {telemetry.ability.scaling.map((row, idx) => (
                    <div
                      key={idx}
                      className="px-3 py-1.5 flex items-center justify-between gap-3 text-xs"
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

          {/* ── 3. CONDITIONAL RECOMMENDED BUILDS ── */}
          <section className="space-y-3">
            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {t('db_drawer_builds_title')}
              </h3>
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
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-semibold border transition-colors ${
                    buildSection === tab.id
                      ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                      : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                  }`}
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

          {/* ── 4. FEATURED META COMPS ── */}
          {builds.featuredComps.length > 0 && (
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {t('db_drawer_featured_title', { name: displayName })}
                </h3>
                <Link
                  href="/"
                  className="text-[11px] font-semibold text-[var(--accent-primary)] hover:underline transition-colors"
                >
                  {t('db_drawer_view_meta')}
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {builds.featuredComps.map((fc) => (
                  <div
                    key={fc.comp_signature}
                    className="p-2.5 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-6 h-6 rounded flex items-center justify-center text-[11px] font-black border shrink-0"
                        style={
                          fc.tier === 'S'
                            ? {
                                color: 'var(--tier-s)',
                                backgroundColor: 'var(--tier-s-bg)',
                                borderColor:
                                  'color-mix(in srgb, var(--tier-s) 32%, transparent)',
                              }
                            : fc.tier === 'Spicy'
                            ? {
                                color: 'var(--accent-primary)',
                                backgroundColor: 'var(--accent-subtle)',
                                borderColor:
                                  'color-mix(in srgb, var(--accent-primary) 32%, transparent)',
                              }
                            : {
                                color: 'var(--tier-a)',
                                backgroundColor: 'var(--tier-a-bg)',
                                borderColor:
                                  'color-mix(in srgb, var(--tier-a) 32%, transparent)',
                              }
                        }
                      >
                        {fc.tier === 'Spicy' ? (isEn ? 'SP' : 'DỊ') : fc.tier}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                          {fc.name}
                        </div>
                        <div className="text-[10px] text-[var(--text-muted)]">
                          {fc.playstyle}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0 font-mono tabular-nums">
                      <div className="text-xs font-bold text-[var(--text-primary)]">
                        #{fc.avg_placement.toFixed(2)}
                      </div>
                      <div className="text-[10px]" style={{ color: 'var(--tier-c)' }}>
                        {fc.top4_rate.toFixed(1)}% Top 4
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </aside>
    </div>
  );
};
