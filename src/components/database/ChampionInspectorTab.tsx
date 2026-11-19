'use client';

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import Image from 'next/image';
import { StaticEntity, MetaComp, ChampionCost } from '@/types/tft';
import { getCostBorderColor } from '@/lib/utils';
import {
  parseMechanicBadge,
  isUnlockableChampion,
  getSet19UnlockConditions,
  getUnlockCategoryBadge,
  isTwoSlotUnit,
  ChampionUnlockConditionInfo,
} from '@/lib/adapters/set-mechanic';
import { parseChampionTelemetry } from '@/lib/adapters/champion-ability';
import { computeChampionConditionalBuilds } from '@/lib/adapters/champion-builds';
import { SET19_CHAMPIONS, SET19_TRAITS } from '@/lib/adapters/set19-ground-truth';
import { usePreferences } from '@/context/PreferencesContext';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import {
  Search,
  X,
  ChevronDown,
  ArrowUpRight,
  AlertTriangle,
  Lock,
  Users,
} from 'lucide-react';

interface ChampionInspectorTabProps {
  champions: StaticEntity[];
  metaComps: MetaComp[];
  staticItems: StaticEntity[];
  selectedChampionId: string | null;
  onSelectChampion: (championId: string | null) => void;
  initialTraitFilter?: string;
  initialSearch?: string;
  initialView?: 'encyclopedia' | 'unlockables';
}

const COST_FILTERS: Array<{ labelVi: string; labelEn: string; value: number }> = [
  { labelVi: 'Tất Cả', labelEn: 'All', value: 0 },
  { labelVi: '1 Vàng', labelEn: '1-Cost', value: 1 },
  { labelVi: '2 Vàng', labelEn: '2-Cost', value: 2 },
  { labelVi: '3 Vàng', labelEn: '3-Cost', value: 3 },
  { labelVi: '4 Vàng', labelEn: '4-Cost', value: 4 },
  { labelVi: '5 Vàng', labelEn: '5-Cost', value: 5 },
  { labelVi: '7 Vàng', labelEn: '7-Cost', value: 7 },
];

type TabSubView = 'encyclopedia' | 'unlockables';
type UnlockFilter = 'all' | 'unlockable' | 'standard';
type StrategicTierFilter = 'all' | 'flexible' | 'capstone' | 'chase';

const SET19_NAME_EN_BY_ID = new Map<string, string>(
  SET19_CHAMPIONS.map((c) => [c.id.toLowerCase(), c.nameEn])
);

const SET19_TRAITS_EN_BY_ID = new Map<string, string[]>(
  SET19_CHAMPIONS.map((c) => [c.id.toLowerCase(), c.traitsEn])
);

const TRAIT_EN_BY_VI = new Map<string, string>(
  SET19_TRAITS.map((tr) => [tr.name.trim().toLowerCase(), tr.nameEn])
);

const STRATEGIC_TIER_META: Array<{
  id: 'flexible' | 'capstone' | 'chase';
  titleVi: string;
  titleEn: string;
  subtitleVi: string;
  subtitleEn: string;
}> = [
  {
    id: 'flexible',
    titleVi: '1. Tùy Chọn Linh Hoạt',
    titleEn: '1. Flexible Early/Mid Unlocks',
    subtitleVi: 'Mở khóa sớm/giữa trận qua điều kiện ghép đồ, vị trí hoặc nâng sao đầu trận',
    subtitleEn: 'Early/mid-game unlocks via item equips, board positioning, or star-up conditions',
  },
  {
    id: 'capstone',
    titleVi: '2. Mốc Đỉnh Cao 5 Vàng & Chủ Lực',
    titleEn: '2. 5-Cost Capstones & Carries',
    subtitleVi: 'Tướng 4–5 Vàng chủ lực cuối trận mở khóa khi đạt mốc sao, vàng hoặc chỉ số tộc',
    subtitleEn: 'Late-game 4–5 cost carries unlocked via star totals, gold thresholds, or trait quests',
  },
  {
    id: 'chase',
    titleVi: '3. Mục Tiêu Săn Đuổi 7 Vàng',
    titleEn: '3. 7-Cost Chase Exodia',
    subtitleVi: '4 Tướng Exodia 7 Vàng tối thượng (Baron Nashor [2 Ô], Rakan, Smeech, Sona)',
    subtitleEn: '4 ultimate 7-Cost Exodia units (Baron Nashor [2 Slots], Rakan, Smeech, Sona)',
  },
];

function resolveChampionNameEn(champion: StaticEntity): string | undefined {
  if (typeof champion.name_en === 'string' && champion.name_en.trim()) {
    return champion.name_en.trim();
  }
  const mech = champion.mechanics as unknown as Record<string, unknown> | undefined;
  if (typeof mech?.name_en === 'string' && mech.name_en.trim()) {
    return mech.name_en.trim();
  }
  return SET19_NAME_EN_BY_ID.get(champion.id.toLowerCase()) || champion.name;
}

function resolveChampionTraitsEn(champion: StaticEntity): string[] {
  const fromMech = champion.mechanics?.traits_en;
  if (Array.isArray(fromMech) && fromMech.length > 0) return fromMech;
  const fromGt = SET19_TRAITS_EN_BY_ID.get(champion.id.toLowerCase());
  if (fromGt && fromGt.length > 0) return fromGt;
  return (champion.traits || []).map(
    (tr) => TRAIT_EN_BY_VI.get(tr.trim().toLowerCase()) || tr
  );
}

function AkaliPairCallout({
  championsById,
  onSelectChampion,
}: {
  championsById: Map<string, StaticEntity>;
  onSelectChampion: (id: string) => void;
}) {
  const { language, t } = usePreferences();
  const isEn = language === 'en';
  const akaliKda =
    championsById.get('tft19_akalikda') ??
    SET19_CHAMPIONS.find((c) => c.id === 'TFT19_AkaliKDA');
  const akaliTd =
    championsById.get('tft19_akalitd') ??
    SET19_CHAMPIONS.find((c) => c.id === 'TFT19_AkaliTD');

  const kdaId = akaliKda?.id || 'TFT19_AkaliKDA';
  const tdId = akaliTd?.id || 'TFT19_AkaliTD';
  const kdaIcon =
    akaliKda && 'icon_url' in akaliKda ? akaliKda.icon_url : akaliKda?.icon || '';
  const tdIcon =
    akaliTd && 'icon_url' in akaliTd ? akaliTd.icon_url : akaliTd?.icon || '';
  const goldBorder = getCostBorderColor(5);

  return (
    <div
      className="rounded-[14px] border p-3.5 space-y-3"
      style={{
        backgroundColor: 'var(--tier-s-bg)',
        borderColor: 'color-mix(in srgb, var(--tier-s) 38%, transparent)',
      }}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div
            className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide"
            style={{ color: 'var(--tier-s)' }}
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{t('db_champ_akali_title')}</span>
          </div>
          {isEn ? (
            <p className="text-xs text-[var(--text-primary)] leading-relaxed">
              Each Set 19 match allows <strong className="font-bold">only ONE Akali variant to be unlocked</strong>. As soon as you complete the quest for{' '}
              <strong>Akali K/DA</strong> (12 unique K/DA star levels), <strong>Akali True Damage</strong> becomes{' '}
              <strong style={{ color: 'var(--tier-s)' }}>permanently locked</strong> for the rest of the match — and vice versa (stacking True Damage Bling permanently locks Akali K/DA).
            </p>
          ) : (
            <p className="text-xs text-[var(--text-primary)] leading-relaxed">
              Trong mỗi trận đấu Mùa 19, <strong className="font-bold">chỉ có thể mở khóa duy nhất một phiên bản Akali</strong>. Ngay khi bạn hoàn thành điều kiện mở khóa của{' '}
              <strong>Akali K/DA</strong> (12 cấp sao K/DA khác nhau), phiên bản <strong>Akali True Damage</strong> sẽ bị{' '}
              <strong style={{ color: 'var(--tier-s)' }}>khóa vĩnh viễn</strong> trong suốt ván đấu đó — và ngược lại (tích đủ Bling True Damage sẽ khóa vĩnh viễn Akali K/DA).
            </p>
          )}
        </div>

        {/* Both Akali Portraits + Name Pills wrapped in EntityTrigger */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <div
            role="button"
            tabIndex={0}
            onClick={() => onSelectChampion(kdaId)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectChampion(kdaId);
              }
            }}
            className="rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-strong)] hover:border-[var(--accent-primary)] surface-interactive text-left cursor-pointer"
          >
            <EntityTrigger
              type="unit"
              id={kdaId}
              focusable={false}
              className="flex items-center gap-2 px-2.5 py-1.5"
            >
              <div
                className="relative w-10 h-10 rounded-[6px] overflow-hidden bg-[var(--bg-slot)] shrink-0 champion-cost-border"
                style={{ border: `2px solid ${goldBorder}` }}
              >
                {kdaIcon ? (
                  <Image
                    src={kdaIcon}
                    alt="Akali K/DA"
                    width={40}
                    height={40}
                    className="w-full h-full object-cover"
                    unoptimized
                  />
                ) : (
                  <span className="w-full h-full flex items-center justify-center text-[10px] font-bold">
                    AK
                  </span>
                )}
              </div>
              <div className="leading-tight">
                <div className="inline-flex items-center gap-1 text-xs font-bold text-[var(--text-primary)]">
                  <Lock className="w-3 h-3 shrink-0 text-[var(--tier-a)]" strokeWidth={2.2} aria-hidden="true" />
                  <span>Akali K/DA</span>
                </div>
                <div className="text-[10px] font-mono text-[var(--text-muted)]">
                  {isEn ? '5g · K/DA · Slayer' : '5g · K/DA · Đồ Tể'}
                </div>
              </div>
            </EntityTrigger>
          </div>

          <span
            className="text-[11px] font-mono font-black px-1.5 py-0.5 rounded-[6px] bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
            style={{ color: 'var(--tier-s)' }}
          >
            VS
          </span>

          <div
            role="button"
            tabIndex={0}
            onClick={() => onSelectChampion(tdId)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectChampion(tdId);
              }
            }}
            className="rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-strong)] hover:border-[var(--accent-primary)] surface-interactive text-left cursor-pointer"
          >
            <EntityTrigger
              type="unit"
              id={tdId}
              focusable={false}
              className="flex items-center gap-2 px-2.5 py-1.5"
            >
              <div
                className="relative w-10 h-10 rounded-[6px] overflow-hidden bg-[var(--bg-slot)] shrink-0 champion-cost-border"
                style={{ border: `2px solid ${goldBorder}` }}
              >
                {tdIcon ? (
                  <Image
                    src={tdIcon}
                    alt="Akali True Damage"
                    width={40}
                    height={40}
                    className="w-full h-full object-cover"
                    unoptimized
                  />
                ) : (
                  <span className="w-full h-full flex items-center justify-center text-[10px] font-bold">
                    AT
                  </span>
                )}
              </div>
              <div className="leading-tight">
                <div className="inline-flex items-center gap-1 text-xs font-bold text-[var(--text-primary)]">
                  <Lock className="w-3 h-3 shrink-0 text-[var(--tier-a)]" strokeWidth={2.2} aria-hidden="true" />
                  <span>Akali True Damage</span>
                </div>
                <div className="text-[10px] font-mono text-[var(--text-muted)]">
                  {isEn ? '5g · True Damage · Freestyle' : '5g · True Damage · Tự Do'}
                </div>
              </div>
            </EntityTrigger>
          </div>
        </div>
      </div>
    </div>
  );
}

function UnlockableGuideCard({
  item,
  isSelected,
  onSelect,
}: {
  item: ChampionUnlockConditionInfo;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const { language, t } = usePreferences();
  const isEn = language === 'en';
  const [imgErr, setImgErr] = useState(false);
  const borderColor = getCostBorderColor(item.cost);
  const isCost7 = item.cost === 7;
  const badge = getUnlockCategoryBadge(item.category, language);
  const isAkali = item.championId.toLowerCase().includes('akali');
  const displayName = isEn ? item.nameEn || item.name : item.name;
  const displayTraits = isEn ? item.traitsEn : item.traits;
  const displayCondition = isEn ? item.conditionEn : item.conditionVi;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`w-full text-left p-3 surface-card surface-interactive flex flex-col justify-between gap-2.5 group cursor-pointer ${
        isSelected
          ? 'bg-[var(--bg-elevated)] border-[var(--accent-primary)]'
          : 'hover:bg-[var(--bg-elevated)]'
      }`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0">
          <EntityTrigger type="unit" id={item.championId} focusable={false}>
            <div
              className={`relative w-11 h-11 rounded-[8px] overflow-hidden bg-[var(--bg-slot)] shrink-0 champion-cost-border group-hover:scale-105 transition-transform ${
                isCost7 ? 'cost-7-prismatic' : ''
              }`}
              style={{ border: `2px solid ${borderColor}` }}
            >
              {!imgErr && item.iconUrl ? (
                <Image
                  src={item.iconUrl}
                  alt={displayName}
                  width={44}
                  height={44}
                  className="w-full h-full object-cover"
                  unoptimized
                  onError={() => setImgErr(true)}
                />
              ) : (
                <div
                  className="w-full h-full flex items-center justify-center text-xs font-black bg-[var(--bg-slot)]"
                  style={{ color: borderColor }}
                >
                  {displayName.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>
          </EntityTrigger>

          <div className="min-w-0">
            <EntityTrigger
              type="unit"
              id={item.championId}
              focusable={false}
              className="flex items-center gap-1.5 flex-wrap"
            >
              <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors min-w-0">
                <Lock className="w-3 h-3 shrink-0 text-[var(--tier-a)]" strokeWidth={2.2} aria-hidden="true" />
                <span className="truncate">{displayName}</span>
              </span>
              <span
                className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-[6px] border tabular-nums shrink-0"
                style={{
                  color: borderColor,
                  borderColor: `${borderColor}55`,
                  backgroundColor: `${borderColor}18`,
                }}
              >
                {item.cost}g
              </span>
              {item.slotsRequired === 2 && (
                <span
                  className="text-[9px] font-mono font-black px-1.5 py-0.5 rounded-[6px] border shrink-0"
                  style={{
                    color: 'var(--cost-7)',
                    borderColor: 'color-mix(in srgb, var(--cost-7) 45%, transparent)',
                    backgroundColor: 'var(--cost-7-bg)',
                  }}
                >
                  [{t('db_champ_2slots')}]
                </span>
              )}
            </EntityTrigger>

            <div className="flex items-center gap-1 flex-wrap mt-1">
              {displayTraits.map((tr, idx) => (
                <EntityTrigger key={`${tr}-${idx}`} type="trait" id={item.traits[idx] || tr} focusable={false}>
                  <span className="text-[10px] font-medium text-[var(--text-secondary)] bg-[var(--bg-slot)] border border-[var(--border-subtle)] px-1.5 py-0.5 rounded-[6px]">
                    {tr}
                  </span>
                </EntityTrigger>
              ))}
            </div>
          </div>
        </div>

        <span
          className={`shrink-0 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-[6px] border ${badge.badgeClass}`}
        >
          {badge.label}
        </span>
      </div>

      <div
        className={`px-2.5 py-2 rounded-[8px] border text-[11px] leading-snug ${
          isAkali
            ? 'bg-[var(--tier-s-bg)] border-[var(--tier-s)]/30 text-[var(--text-primary)]'
            : 'bg-[var(--bg-slot)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
        }`}
      >
        <span className="font-semibold text-[var(--text-primary)]">{t('db_champ_condition_label')} </span>
        {displayCondition}
      </div>
    </div>
  );
}

function ChampionGridTile({
  champion,
  previewItems,
  isSelected,
  onSelect,
}: {
  champion: StaticEntity;
  previewItems: string[];
  isSelected: boolean;
  onSelect: () => void;
}) {
  const { language, t } = usePreferences();
  const isEn = language === 'en';
  const [imgErr, setImgErr] = useState(false);
  const borderColor = getCostBorderColor(champion.cost);
  const isCost7 = champion.cost === 7;
  const mechanic = parseMechanicBadge(champion.mechanics, language);
  const unlockable = isUnlockableChampion(champion.mechanics);
  const twoSlot = isTwoSlotUnit({
    slotsRequired:
      champion.mechanics && 'slotsRequired' in champion.mechanics
        ? champion.mechanics.slotsRequired
        : undefined,
    champion_id: champion.id,
    name: champion.name,
  });
  const telemetry = useMemo(
    () => parseChampionTelemetry(champion, language),
    [champion, language]
  );
  const nameEn = resolveChampionNameEn(champion);
  const displayName = isEn ? nameEn || champion.name : champion.name;
  const displayTraits = isEn
    ? resolveChampionTraitsEn(champion)
    : champion.traits || [];
  const rawTraits = champion.traits || [];

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`w-full text-left p-3 surface-card surface-interactive group flex flex-col justify-between gap-2.5 cursor-pointer ${
        isSelected
          ? 'bg-[var(--bg-elevated)] border-[var(--accent-primary)] shadow-sm'
          : 'hover:bg-[var(--bg-elevated)]'
      }`}
    >
      {/* Top Row: Avatar + Name + Cost + Open Indicator */}
      <div className="flex items-start gap-3">
        <EntityTrigger type="unit" id={champion.id} focusable={false}>
          <div
            className={`relative w-12 h-12 rounded-[8px] overflow-hidden bg-[var(--bg-slot)] shrink-0 champion-cost-border group-hover:scale-105 transition-transform ${
              isCost7 ? 'cost-7-prismatic' : ''
            }`}
            style={
              isCost7
                ? { border: `2px solid ${borderColor}` }
                : {
                    border: `2px solid ${borderColor}`,
                    boxShadow: `0 0 8px ${borderColor}22`,
                  }
            }
          >
            {!imgErr && champion.icon_url ? (
              <Image
                src={champion.icon_url}
                alt={displayName}
                width={48}
                height={48}
                className="w-full h-full object-cover"
                unoptimized
                onError={() => setImgErr(true)}
              />
            ) : (
              <div
                className="w-full h-full flex items-center justify-center text-xs font-black bg-[var(--bg-slot)]"
                style={{ color: borderColor }}
              >
                {displayName.slice(0, 2).toUpperCase()}
              </div>
            )}

            {unlockable && (
              <div className="absolute bottom-0 inset-x-0 bg-amber-500/95 text-neutral-950 text-[7px] font-black uppercase tracking-tight py-0.5 flex items-center justify-center gap-0.5">
                <Lock className="w-2.5 h-2.5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                <span>{t('db_champ_locked_badge')}</span>
              </div>
            )}
          </div>
        </EntityTrigger>

        <div className="flex-1 min-w-0">
          <EntityTrigger
            type="unit"
            id={champion.id}
            focusable={false}
            className="flex items-center justify-between gap-1.5 w-full"
          >
            <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
              <span className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors truncate">
                {displayName}
              </span>
              {!isEn && nameEn && nameEn !== champion.name && (
                <span className="text-[10px] font-mono text-[var(--text-muted)] truncate">
                  ({nameEn})
                </span>
              )}
              <span
                className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-[6px] border tabular-nums shrink-0"
                style={{
                  color: borderColor,
                  borderColor: `${borderColor}55`,
                  backgroundColor: `${borderColor}18`,
                }}
              >
                {champion.cost}g
              </span>
              {twoSlot && (
                <span
                  className="text-[9px] font-mono font-black px-1 py-0.5 rounded-[6px] border shrink-0"
                  style={{
                    color: 'var(--cost-7)',
                    borderColor: 'color-mix(in srgb, var(--cost-7) 45%, transparent)',
                    backgroundColor: 'var(--cost-7-bg)',
                  }}
                >
                  {t('db_champ_2slots')}
                </span>
              )}
              {mechanic && mechanic.type === 'unlockable' && !unlockable && (
                <span
                  className={`text-[8px] font-bold px-1 py-0.5 rounded-[6px] border shrink-0 ${mechanic.badgeClass}`}
                >
                  {mechanic.label}
                </span>
              )}
            </div>

            <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] shrink-0 transition-colors" />
          </EntityTrigger>

          {/* Traits wrapped in EntityTrigger */}
          <div className="flex items-center gap-1 flex-wrap mt-1">
            {displayTraits.slice(0, 3).map((traitLabel, tIdx) => {
              const rawTrait = rawTraits[tIdx] || traitLabel;
              return (
                <EntityTrigger
                  key={`${rawTrait}-${tIdx}`}
                  type="trait"
                  id={rawTrait}
                  focusable={false}
                >
                  <span className="text-[10px] font-medium text-[var(--text-secondary)] bg-[var(--bg-slot)] border border-[var(--border-subtle)] px-1.5 py-0.5 rounded-[6px]">
                    {traitLabel}
                  </span>
                </EntityTrigger>
              );
            })}
          </div>
        </div>
      </div>

      {/* Ability or Unlock Condition Snippet */}
      <div className="px-2 py-1.5 rounded-[8px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] space-y-0.5">
        <div className="text-[11px] font-semibold text-[var(--text-primary)] truncate">
          {telemetry.ability.name}
        </div>
        <p className="text-[10px] text-[var(--text-muted)] line-clamp-1">
          {unlockable && mechanic?.tooltip ? (
            <span className="inline-flex items-center gap-1 max-w-full align-bottom">
              <Lock className="w-2.5 h-2.5 shrink-0 text-[var(--tier-a)]" strokeWidth={2.2} aria-hidden="true" />
              <span className="truncate">{mechanic.tooltip}</span>
            </span>
          ) : (
            telemetry.ability.description
          )}
        </p>
      </div>

      {/* Bottom Strip: Base Telemetry + Top 3 BiS Items */}
      <div className="flex items-center justify-between gap-2 pt-0.5 border-t border-[var(--border-subtle)]">
        <div className="flex items-center gap-2 text-[10px] font-mono text-[var(--text-muted)] tabular-nums">
          <span title={isEn ? '1-Star Health' : 'Máu 1 Sao'}>
            {telemetry.hpByStar[0]} {t('db_champ_hp_short')}
          </span>
          <span>•</span>
          <span
            title={isEn ? 'Starting / Max Mana' : 'Năng lượng khởi đầu / tối đa'}
            className="text-[var(--accent-primary)]"
          >
            {telemetry.manaStart}/{telemetry.manaMax} {t('db_champ_mana_short')}
          </span>
          <span>•</span>
          <span title={isEn ? 'Attack Range' : 'Tầm đánh'}>
            {telemetry.range} {t('db_champ_range_unit')}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
          {previewItems.slice(0, 3).map((itemId, idx) => (
            <EntityTrigger
              key={`${itemId}-${idx}`}
              type="item"
              id={itemId}
              focusable={false}
            >
              <ItemIcon item={itemId} size={18} showTooltip={false} />
            </EntityTrigger>
          ))}
        </div>
      </div>
    </div>
  );
}

export const ChampionInspectorTab: React.FC<ChampionInspectorTabProps> = ({
  champions,
  metaComps,
  staticItems,
  selectedChampionId,
  onSelectChampion,
  initialTraitFilter = '',
  initialSearch = '',
  initialView,
}) => {
  const { language, t } = usePreferences();
  const isEn = language === 'en';
  const [subView, setSubView] = useState<TabSubView>(
    initialView ?? 'encyclopedia'
  );
  const [search, setSearch] = useState(initialSearch);
  const [costFilter, setCostFilter] = useState<number>(0);
  const [traitFilter, setTraitFilter] = useState<string>(initialTraitFilter);
  const [unlockFilter, setUnlockFilter] = useState<UnlockFilter>('all');
  const [strategicTierFilter, setStrategicTierFilter] =
    useState<StrategicTierFilter>('all');

  useEffect(() => {
    if (initialTraitFilter !== undefined) {
      setTraitFilter(initialTraitFilter);
    }
  }, [initialTraitFilter]);

  useEffect(() => {
    if (initialSearch) {
      setSearch(initialSearch);
      setSubView('encyclopedia');
    }
  }, [initialSearch]);

  // Playable 1–7g units sorted by cost ascending then localized name
  const playableChampions = useMemo(() => {
    return [...champions]
      .filter((c) => c.cost >= 1 && c.cost <= 7)
      .sort((a, b) => {
        if (a.cost !== b.cost) return a.cost - b.cost;
        if (isEn) {
          const aEn = resolveChampionNameEn(a) || a.name;
          const bEn = resolveChampionNameEn(b) || b.name;
          return aEn.localeCompare(bEn, 'en');
        }
        return a.name.localeCompare(b.name, 'vi');
      });
  }, [champions, isEn]);

  const championsById = useMemo(() => {
    const map = new Map<string, StaticEntity>();
    for (const c of playableChampions) {
      map.set(c.id.toLowerCase(), c);
    }
    return map;
  }, [playableChampions]);

  const unlockConditions = useMemo(
    () => getSet19UnlockConditions({ entities: playableChampions, lang: language }),
    [playableChampions, language]
  );

  const allTraitOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of playableChampions) {
      const viList = c.traits || [];
      const enList = resolveChampionTraitsEn(c);
      viList.forEach((rawT, idx) => {
        const viName = rawT.trim();
        if (!viName) return;
        const enName = enList[idx] || TRAIT_EN_BY_VI.get(viName.toLowerCase()) || viName;
        if (!map.has(viName)) {
          map.set(viName, enName);
        }
      });
    }
    return Array.from(map.entries())
      .map(([value, nameEn]) => ({
        value,
        label: isEn ? nameEn : value,
      }))
      .sort((a, b) => a.label.localeCompare(b.label, isEn ? 'en' : 'vi'));
  }, [playableChampions, isEn]);

  // Precompute top 3 BiS items per champion for ultra-fast card preview
  const previewItemMap = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const c of playableChampions) {
      const b = computeChampionConditionalBuilds(c, metaComps, staticItems);
      map.set(
        c.id,
        b.standard.threeItems.items.map((i) => i.id)
      );
    }
    return map;
  }, [playableChampions, metaComps, staticItems]);

  const filteredChampions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return playableChampions.filter((champ) => {
      if (costFilter > 0 && champ.cost !== costFilter) return false;
      if (traitFilter && !(champ.traits || []).includes(traitFilter)) return false;

      const isLocked = isUnlockableChampion(champ.mechanics);
      if (unlockFilter === 'unlockable' && !isLocked) return false;
      if (unlockFilter === 'standard' && isLocked) return false;

      if (q) {
        const telemetry = parseChampionTelemetry(champ, language);
        const nameEn = (resolveChampionNameEn(champ) || '').toLowerCase();
        const traitsEn = resolveChampionTraitsEn(champ);
        const matchesName =
          champ.name.toLowerCase().includes(q) || nameEn.includes(q);
        const matchesId = champ.id.toLowerCase().includes(q);
        const matchesTrait =
          (champ.traits || []).some((tName) => tName.toLowerCase().includes(q)) ||
          traitsEn.some((tName) => tName.toLowerCase().includes(q));
        const matchesAbility =
          telemetry.ability.name.toLowerCase().includes(q) ||
          telemetry.ability.description.toLowerCase().includes(q);
        return matchesName || matchesId || matchesTrait || matchesAbility;
      }

      return true;
    });
  }, [playableChampions, costFilter, traitFilter, unlockFilter, search, language]);

  const filteredUnlockables = useMemo(() => {
    const q = search.trim().toLowerCase();
    return unlockConditions.filter((u) => {
      if (costFilter > 0 && u.cost !== costFilter) return false;
      if (traitFilter && !u.traits.includes(traitFilter)) return false;
      if (strategicTierFilter !== 'all' && u.category !== strategicTierFilter) {
        return false;
      }
      if (q) {
        return (
          u.name.toLowerCase().includes(q) ||
          u.nameEn.toLowerCase().includes(q) ||
          u.conditionVi.toLowerCase().includes(q) ||
          u.conditionEn.toLowerCase().includes(q) ||
          u.traits.some((tr) => tr.toLowerCase().includes(q)) ||
          u.traitsEn.some((tr) => tr.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [unlockConditions, costFilter, traitFilter, strategicTierFilter, search]);

  const clearFilters = useCallback(() => {
    setSearch('');
    setCostFilter(0);
    setTraitFilter('');
    setUnlockFilter('all');
    setStrategicTierFilter('all');
  }, []);

  const hasActiveFilter =
    Boolean(search) ||
    costFilter > 0 ||
    Boolean(traitFilter) ||
    unlockFilter !== 'all' ||
    strategicTierFilter !== 'all';

  return (
    <div className="space-y-4">
      {/* ── Seamless Sub-View Switcher (94 Champions Grid vs 36 Unlockables Guide) ── */}
      <div className="surface-card p-3.5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setSubView('encyclopedia')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-[8px] text-xs font-bold border transition-colors ${
                subView === 'encyclopedia'
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                  : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>{t('db_champ_subview_grid')}</span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-[var(--bg-surface)] tabular-nums">
                {playableChampions.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSubView('unlockables')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-bold border transition-colors ${
                subView === 'unlockables'
                  ? 'bg-[var(--tier-a-bg)] text-[var(--tier-a)] border-[var(--tier-a)]/45'
                  : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{t('db_champ_subview_unlocks')}</span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-[var(--bg-surface)] tabular-nums">
                {unlockConditions.length}
              </span>
            </button>
          </div>

          <span className="font-mono font-bold text-xs text-[var(--text-primary)] tabular-nums px-2.5 py-1 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] self-start sm:self-auto">
            {subView === 'unlockables'
              ? t('db_champ_unlock_count', {
                  filtered: filteredUnlockables.length,
                  total: unlockConditions.length,
                })
              : t('db_champ_count', {
                  filtered: filteredChampions.length,
                  total: playableChampions.length,
                })}
          </span>
        </div>

        {/* Search + Trait Select + Unlock Quick Filter */}
        <div className="flex flex-col md:flex-row md:items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                subView === 'unlockables'
                  ? t('db_champ_search_unlocks')
                  : t('db_champ_search_grid')
              }
              className="w-full h-8 pl-8 pr-8 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-md text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Trait Select */}
          <div className="relative shrink-0">
            <select
              value={traitFilter}
              onChange={(e) => setTraitFilter(e.target.value)}
              className="appearance-none h-8 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-md pl-3 pr-8 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] cursor-pointer"
            >
              <option value="">{t('db_champ_all_traits')}</option>
              {allTraitOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
          </div>

          {/* Unlockable / Strategic Tier Pills */}
          {subView === 'encyclopedia' ? (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setUnlockFilter((prev) =>
                    prev === 'unlockable' ? 'all' : 'unlockable'
                  )
                }
                className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-semibold border transition-colors ${
                  unlockFilter === 'unlockable'
                    ? 'bg-[var(--tier-a-bg)] text-[var(--tier-a)] border-[var(--tier-a)]/40'
                    : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Lock className="w-3 h-3 shrink-0" strokeWidth={2.2} aria-hidden="true" />
                <span>{t('db_champ_filter_unlockable', { count: unlockConditions.length })}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setUnlockFilter((prev) =>
                    prev === 'standard' ? 'all' : 'standard'
                  )
                }
                className={`h-8 px-2.5 rounded-md text-xs font-semibold border transition-colors ${
                  unlockFilter === 'standard'
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                    : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t('db_champ_filter_standard', {
                  count: playableChampions.length - unlockConditions.length,
                })}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1 shrink-0 flex-wrap">
              {(
                [
                  { id: 'all', label: t('db_champ_tier_all') },
                  { id: 'flexible', label: t('db_champ_tier_flexible') },
                  { id: 'capstone', label: t('db_champ_tier_capstone') },
                  { id: 'chase', label: t('db_champ_tier_chase') },
                ] as const
              ).map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => setStrategicTierFilter(tier.id)}
                  className={`h-8 px-2.5 rounded-md text-[11px] font-semibold border transition-colors ${
                    strategicTierFilter === tier.id
                      ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                      : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tier.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Bottom Row: Cost Pills 1g–7g */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            {COST_FILTERS.map(({ labelVi, labelEn, value }) => {
              const isSelected = costFilter === value;
              const dotColor =
                value > 0 ? getCostBorderColor(value as ChampionCost) : undefined;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setCostFilter(value)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors ${
                    isSelected
                      ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/45'
                      : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {dotColor && (
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: dotColor }}
                    />
                  )}
                  <span>{isEn ? labelEn : labelVi}</span>
                </button>
              );
            })}

            {hasActiveFilter && (
              <button
                type="button"
                onClick={clearFilters}
                className="px-2 py-1 rounded text-[11px] font-semibold text-rose-700 dark:text-rose-400 hover:underline transition-colors"
              >
                {t('db_champ_reset_filters')}
              </button>
            )}
          </div>

          <span className="hidden sm:inline text-[11px] text-[var(--text-muted)]">
            {t('db_champ_click_hint')}
          </span>
        </div>
      </div>

      {/* ── VIEW 1: CẨM NANG 36 TƯỚNG MỞ KHÓA (3 STRATEGIC TIERS + AKALI CALLOUT) ── */}
      {subView === 'unlockables' ? (
        <div className="space-y-5">
          {/* Unmistakable Mutually-Exclusive Akali Warning Callout */}
          <AkaliPairCallout
            championsById={championsById}
            onSelectChampion={(id) => onSelectChampion(id)}
          />

          {filteredUnlockables.length === 0 ? (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg py-14 text-center space-y-2">
              <p className="text-sm font-semibold text-[var(--text-secondary)]">
                {t('db_champ_empty_unlocks')}
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="px-3 py-1.5 rounded-md bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/35 text-xs font-semibold"
              >
                {t('db_champ_show_all_unlocks')}
              </button>
            </div>
          ) : (
            STRATEGIC_TIER_META.map((tier) => {
              const itemsInTier = filteredUnlockables.filter(
                (u) => u.category === tier.id
              );
              if (itemsInTier.length === 0) return null;

              const badge = getUnlockCategoryBadge(tier.id, language);

              return (
                <section key={tier.id} className="space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 px-1">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                          {isEn ? tier.titleEn : tier.titleVi}
                        </h2>
                        <span
                          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border tabular-nums ${badge.badgeClass}`}
                        >
                          {t('db_champ_units_count', { count: itemsInTier.length })}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        {isEn ? tier.subtitleEn : tier.subtitleVi}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                    {itemsInTier.map((item) => (
                      <UnlockableGuideCard
                        key={item.championId}
                        item={item}
                        isSelected={selectedChampionId === item.championId}
                        onSelect={() => onSelectChampion(item.championId)}
                      />
                    ))}
                  </div>
                </section>
              );
            })
          )}
        </div>
      ) : (
        /* ── VIEW 2: FULL 94-CHAMPION ENCYCLOPEDIA GRID ── */
        <>
          {/* Compact Unlockables Reminder & Akali Quick Strip when viewing encyclopedia */}
          {(!hasActiveFilter || search.toLowerCase().includes('akali')) && (
            <AkaliPairCallout
              championsById={championsById}
              onSelectChampion={(id) => onSelectChampion(id)}
            />
          )}

          {filteredChampions.length === 0 ? (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg py-16 text-center space-y-2">
              <p className="text-sm font-semibold text-[var(--text-secondary)]">
                {t('db_champ_empty_grid')}
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="px-3 py-1.5 rounded-md bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/35 text-xs font-semibold hover:opacity-90 transition-opacity"
              >
                {t('db_champ_show_all_grid')}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredChampions.map((champ) => (
                <ChampionGridTile
                  key={champ.id}
                  champion={champ}
                  previewItems={previewItemMap.get(champ.id) || []}
                  isSelected={selectedChampionId === champ.id}
                  onSelect={() => onSelectChampion(champ.id)}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
