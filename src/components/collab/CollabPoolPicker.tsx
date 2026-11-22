'use client';

import React, { useMemo, useState } from 'react';
import { Check, Lock, Plus, Search, Sparkles, X } from 'lucide-react';
import { StaticEntity } from '@/types/tft';
import { usePreferences } from '@/context/PreferencesContext';
import { CustomTooltipInfoPayload } from '@/contexts/EntityTooltipContext';
import { ChampionIcon } from '@/components/ui/ChampionIcon';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import {
  COLLAB_RULES,
  isCollabUnlockable,
  isEligibleCollabCandidate,
} from '@/lib/collab/types';
import { matchPresetGroups } from '@/lib/collab/preset-groups';
import { cn, getCostBorderColor } from '@/lib/utils';

export interface CollabPoolPickerProps {
  champions: StaticEntity[];
  sonaChampion: StaticEntity;
  selectedIds: string[];
  onToggleUnit: (championId: string) => void;
  onRemoveUnit: (championId: string) => void;
  onApplyPreset: (unitIds: string[]) => void;
}

type CostFilter = 'all' | 1 | 2 | 3 | 4 | 5;

function foldForSearch(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

const COST_FILTERS: ReadonlyArray<{ value: CostFilter; costColor?: string }> = [
  { value: 'all' },
  { value: 1, costColor: getCostBorderColor(1) },
  { value: 2, costColor: getCostBorderColor(2) },
  { value: 3, costColor: getCostBorderColor(3) },
  { value: 4, costColor: getCostBorderColor(4) },
  { value: 5, costColor: getCostBorderColor(5) },
];

export const CollabPoolPicker: React.FC<CollabPoolPickerProps> = ({
  champions,
  sonaChampion,
  selectedIds,
  onToggleUnit,
  onRemoveUnit,
  onApplyPreset,
}) => {
  const { language, t } = usePreferences();
  const isEn = language === 'en';
  const [searchQuery, setSearchQuery] = useState('');
  const [costFilter, setCostFilter] = useState<CostFilter>('all');

  const selectedSet = useMemo(
    () => new Set(selectedIds.map((id) => id.toLowerCase())),
    [selectedIds]
  );

  const champByLowerId = useMemo(() => {
    const map = new Map<string, StaticEntity>();
    for (const champ of champions) {
      map.set(champ.id.toLowerCase(), champ);
    }
    return map;
  }, [champions]);

  const selectedChampions = useMemo(() => {
    const list: StaticEntity[] = [];
    for (const id of selectedIds) {
      const found = champByLowerId.get(id.toLowerCase());
      if (found) list.push(found);
    }
    return list;
  }, [selectedIds, champByLowerId]);

  const selectableChampions = useMemo(
    () => champions.filter(isEligibleCollabCandidate),
    [champions]
  );

  const presetMatches = useMemo(
    () => matchPresetGroups(selectedChampions, champions),
    [selectedChampions, champions]
  );

  const filteredChampions = useMemo(() => {
    const q = foldForSearch(searchQuery);
    return selectableChampions.filter((champ) => {
      if (costFilter !== 'all' && champ.cost !== costFilter) {
        return false;
      }
      if (!q) return true;
      const nameVi = foldForSearch(champ.name || '');
      const nameEn = foldForSearch(
        champ.name_en || champ.mechanics?.name_en || ''
      );
      const traitsVi = (champ.traits || []).map(foldForSearch).join(' ');
      const traitsEn = (champ.mechanics?.traits_en || [])
        .map(foldForSearch)
        .join(' ');
      return (
        nameVi.includes(q) ||
        nameEn.includes(q) ||
        traitsVi.includes(q) ||
        traitsEn.includes(q)
      );
    });
  }, [selectableChampions, costFilter, searchQuery]);

  const isPoolFull = selectedIds.length >= COLLAB_RULES.MAX_RANDOM_SLOTS;

  const sonaName = isEn
    ? sonaChampion.name_en || sonaChampion.mechanics?.name_en || sonaChampion.name
    : sonaChampion.name;

  const sonaInfoData: CustomTooltipInfoPayload = useMemo(
    () => ({
      id: 'collab-sona-anchor-info',
      title: isEn ? 'Sona — Collab Anchor (7-Cost)' : 'Sona — Mỏ Neo Hợp Tác (7 Vàng)',
      subtitle: isEn
        ? 'Fixed anchor unit for Set 19 Collab Flex'
        : 'Tướng mỏ neo cố định của cơ chế Xoay Bài Hợp Tác Mùa 19',
      badge: isEn ? '7G · PRISMATIC' : '7V · TỐI THƯỢNG',
      rows: [
        {
          label: isEn ? 'Unlock Condition' : 'Điều kiện mở khóa',
          value: isEn
            ? `Lv ${COLLAB_RULES.SONA_UNLOCK.level} + ${COLLAB_RULES.SONA_UNLOCK.inspirations} Inspirations`
            : `Cấp ${COLLAB_RULES.SONA_UNLOCK.level} + ${COLLAB_RULES.SONA_UNLOCK.inspirations} Cảm Hứng`,
        },
        {
          label: isEn ? 'Inspiration Trigger' : 'Tích Cảm Hứng',
          value: isEn
            ? `${COLLAB_RULES.INSPIRATION_DAMAGE_INSTANCES} damage instances dealt/taken`
            : `Gây hoặc nhận sát thương ${COLLAB_RULES.INSPIRATION_DAMAGE_INSTANCES} lần`,
        },
        {
          label: isEn ? 'Copy Reward' : 'Phần thưởng bản sao',
          value: isEn
            ? `Every ${COLLAB_RULES.COPY_REWARD_INTERVAL} Inspirations in PvP`
            : `Mỗi ${COLLAB_RULES.COPY_REWARD_INTERVAL} Cảm Hứng trong giao tranh`,
        },
        {
          label: isEn ? 'Collab Breakpoints' : 'Mốc kích hoạt Hợp Tác',
          value: `(3) +${COLLAB_RULES.BREAKPOINTS.three.bonusAdApPct}% · (5) +${COLLAB_RULES.BREAKPOINTS.five.bonusAdApPct}% AD/AP`,
        },
      ],
      note: isEn
        ? 'Producer lets Sona select 1 active Band trait and convert bonus AD/AS into AP.'
        : 'Nhà Sản Xuất giúp Sona chọn 1 Ban Nhạc kích mốc trực tiếp và chuyển SMCK/Tốc Đánh cộng thêm thành SMPT.',
    }),
    [isEn]
  );

  return (
    <section
      aria-label={t('collab_pool_title')}
      className="surface-card hairline-divide-y"
    >
      {/* 1. Section Header & Slot Counter */}
      <div className="px-4 py-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold tracking-tight text-[var(--text-primary)] truncate">
          {t('collab_pool_title')}
        </h2>
        <span
          className={cn(
            'px-2 py-0.5 rounded-[6px] text-[11px] font-bold tabular-nums border whitespace-nowrap',
            selectedIds.length >= COLLAB_RULES.MIN_RANDOM_SLOTS
              ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)]'
              : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
          )}
        >
          {t('collab_slots_progress', { count: selectedIds.length })}
        </span>
      </div>

      {/* 2. Locked Sona 7g Anchor + 6 Interactive Slots */}
      <div className="p-3.5 space-y-3">
        {/* Sona 7g Fixed Anchor */}
        <div className="flex items-center justify-between gap-3 rounded-[8px] px-2.5 py-2 bg-[var(--bg-slot)] border border-[var(--accent-border)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <EntityTrigger type="unit" id={sonaChampion.id} className="shrink-0">
              <ChampionIcon
                name={sonaName}
                cost={7}
                iconUrl={sonaChampion.icon_url}
                size="sm"
                starLevel={1}
                isLocked
                showName={false}
                mechanics={sonaChampion.mechanics}
                className="[&>div:first-child]:hidden"
              />
            </EntityTrigger>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                  {sonaName}
                </span>
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[6px] text-[9.5px] font-bold bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)] leading-none whitespace-nowrap">
                  <Lock className="w-2.5 h-2.5" strokeWidth={2.25} aria-hidden="true" />
                  7g
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
                {t('collab_sona_anchor_label')}
              </p>
            </div>
          </div>

          <EntityTrigger
            type="info"
            id="collab-sona-anchor-info"
            infoData={sonaInfoData}
            className="shrink-0"
          >
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-[6px] text-[10px] font-semibold bg-[var(--bg-surface)] text-[var(--accent-primary)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] transition-colors cursor-help whitespace-nowrap">
              {t('collab_sona_unlock_short')}
            </span>
          </EntityTrigger>
        </div>

        {/* 6 Interactive Random Collab Slots */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
          {Array.from({ length: COLLAB_RULES.MAX_RANDOM_SLOTS }).map((_, idx) => {
            const champ = selectedChampions[idx];
            if (!champ) {
              return (
                <div
                  key={`empty-slot-${idx}`}
                  aria-label={
                    isEn ? `Empty slot ${idx + 1}` : `Ô trống ${idx + 1}`
                  }
                  className="h-[74px] rounded-[8px] border border-dashed border-[var(--border-subtle)] bg-[var(--bg-slot)]/55 flex flex-col items-center justify-center gap-0.5 text-[var(--text-muted)]"
                >
                  <Plus className="w-3.5 h-3.5 opacity-60" strokeWidth={1.75} aria-hidden="true" />
                  <span className="text-[10px] font-semibold tabular-nums">
                    {idx + 1}
                  </span>
                </div>
              );
            }

            const displayName = isEn
              ? champ.name_en || champ.mechanics?.name_en || champ.name
              : champ.name;

            return (
              <button
                key={`filled-slot-${champ.id}`}
                type="button"
                onClick={() => onRemoveUnit(champ.id)}
                title={
                  isEn
                    ? `Remove ${displayName}`
                    : `Bỏ chọn ${displayName}`
                }
                aria-label={
                  isEn
                    ? `Remove ${displayName}`
                    : `Bỏ chọn ${displayName}`
                }
                className="group relative h-[74px] rounded-[8px] bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--accent-border)] flex flex-col items-center justify-center px-1 py-1 transition-colors cursor-pointer"
              >
                <span
                  aria-hidden="true"
                  className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-muted)] group-hover:text-[var(--tier-s)] group-hover:border-[var(--tier-s)] flex items-center justify-center z-20 transition-colors"
                >
                  <X className="w-2.5 h-2.5" strokeWidth={2.5} />
                </span>
                <EntityTrigger
                  type="unit"
                  id={champ.id}
                  focusable={false}
                  className="flex flex-col items-center"
                >
                  <ChampionIcon
                    name={displayName}
                    cost={champ.cost}
                    iconUrl={champ.icon_url}
                    size="sm"
                    starLevel={1}
                    showName={true}
                    mechanics={champ.mechanics}
                    className="[&>div:first-child]:hidden"
                  />
                </EntityTrigger>
              </button>
            );
          })}
        </div>

        {/* Sleek Single-Line PBE Preset Group Matcher (>=2 units selected) */}
        {presetMatches.length > 0 && (
          <div className="rounded-[8px] px-2.5 py-2 bg-[var(--bg-slot)] border border-[var(--accent-border)] flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Sparkles
                className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span className="text-[11px] font-semibold text-[var(--text-primary)] truncate tabular-nums">
                {t('collab_preset_match', {
                  id: presetMatches[0].group.id,
                  size: presetMatches[0].group.size,
                })}
              </span>
            </div>

            {!presetMatches[0].isExactFullMatch && (
              <button
                type="button"
                onClick={() => onApplyPreset(presetMatches[0].resolvedIds)}
                className="btn-gold-solid h-6 px-2.5 text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer whitespace-nowrap"
              >
                {t('collab_preset_fill')}
              </button>
            )}
          </div>
        )}
      </div>

      {/* 3. Search + Cost Filters + Selectable Champion Grid */}
      <div className="p-3.5 space-y-2.5">
        {/* Search Input */}
        <div className="relative">
          <Search
            className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('collab_search_placeholder')}
            aria-label={t('collab_search_placeholder')}
            className="w-full h-9 pl-8 pr-8 rounded-[8px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] focus:border-[var(--accent-border)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={isEn ? 'Clear search' : 'Xóa tìm kiếm'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" strokeWidth={2} />
            </button>
          )}
        </div>

        {/* Cost Filter Pills */}
        <div
          role="group"
          aria-label={isEn ? 'Filter by champion cost' : 'Lọc theo giá tướng'}
          className="flex items-center gap-1 flex-wrap"
        >
          {COST_FILTERS.map((filter) => {
            const active = costFilter === filter.value;
            const label =
              filter.value === 'all'
                ? t('collab_filter_all')
                : `${filter.value}g`;

            return (
              <button
                key={String(filter.value)}
                type="button"
                onClick={() => setCostFilter(filter.value)}
                aria-pressed={active}
                className={cn(
                  'h-7 px-2.5 rounded-[6px] text-[11px] font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer tabular-nums whitespace-nowrap',
                  active
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)]'
                    : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                )}
              >
                {filter.costColor && (
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: filter.costColor }}
                    aria-hidden="true"
                  />
                )}
                {label}
              </button>
            );
          })}
          <span className="ml-auto text-[10px] font-medium text-[var(--text-muted)] tabular-nums">
            {filteredChampions.length}
          </span>
        </div>

        {/* Champion Picker Grid (excludes Sona) */}
        {filteredChampions.length === 0 ? (
          <div className="py-8 text-center text-xs text-[var(--text-muted)]">
            {t('no_results')}
          </div>
        ) : (
          <div className="grid grid-cols-5 gap-1.5 max-h-[380px] overflow-y-auto pr-0.5 pt-0.5">
            {filteredChampions.map((champ) => {
              const isSelected = selectedSet.has(champ.id.toLowerCase());
              const isDisabled = !isSelected && isPoolFull;
              const isFlexibleUnlockable = isCollabUnlockable(champ);
              const displayName = isEn
                ? champ.name_en || champ.mechanics?.name_en || champ.name
                : champ.name;

              return (
                <button
                  key={champ.id}
                  type="button"
                  onClick={() => onToggleUnit(champ.id)}
                  disabled={isDisabled}
                  aria-pressed={isSelected}
                  aria-label={`${displayName} (${champ.cost}g)${
                    isFlexibleUnlockable ? ` — ${t('collab_unlockable_badge')}` : ''
                  }`}
                  title={
                    isFlexibleUnlockable
                      ? `${displayName} · ${t('collab_unlockable_badge')}`
                      : displayName
                  }
                  className={cn(
                    'relative flex flex-col items-center justify-start rounded-[8px] py-1.5 px-1 border transition-all',
                    isSelected
                      ? 'bg-[var(--accent-subtle)] border-[#B47D12] dark:border-[#F5C451] opacity-80 cursor-pointer'
                      : isDisabled
                      ? 'bg-transparent border-transparent opacity-40 cursor-not-allowed'
                      : 'bg-transparent border-transparent hover:bg-[var(--bg-elevated)] hover:border-[var(--border-subtle)] cursor-pointer'
                  )}
                >
                  {isFlexibleUnlockable && (
                    <span
                      title={t('collab_unlockable_badge')}
                      aria-hidden="true"
                      className="absolute top-1 left-1 w-3.5 h-3.5 rounded-full bg-[var(--bg-surface)]/95 border border-[var(--border-strong)] text-[var(--accent-primary)] flex items-center justify-center z-20"
                    >
                      <Lock className="w-2 h-2" strokeWidth={2.5} />
                    </span>
                  )}
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-[#F5C451] text-[#111317] flex items-center justify-center z-20 shadow-xs"
                    >
                      <Check className="w-2.5 h-2.5" strokeWidth={3} />
                    </span>
                  )}
                  <EntityTrigger
                    type="unit"
                    id={champ.id}
                    focusable={false}
                    className="flex flex-col items-center"
                  >
                    <ChampionIcon
                      name={displayName}
                      cost={champ.cost}
                      iconUrl={champ.icon_url}
                      size="sm"
                      starLevel={1}
                      showName={true}
                      mechanics={champ.mechanics}
                      className="[&>div:first-child]:hidden"
                    />
                  </EntityTrigger>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
