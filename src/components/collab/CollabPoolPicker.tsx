'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  Check,
  ChevronDown,
  EyeOff,
  Lock,
  Plus,
  RotateCcw,
  Search,
  Target,
  X,
} from 'lucide-react';
import { StaticEntity } from '@/types/tft';
import { usePreferences } from '@/context/PreferencesContext';
import { CustomTooltipInfoPayload } from '@/contexts/EntityTooltipContext';
import { ChampionIcon } from '@/components/ui/ChampionIcon';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { SET19_TRAITS } from '@/lib/adapters/set19-ground-truth';
import {
  COLLAB_GROUPS,
  isCanonicalCollabEligibleId,
} from '@/data/tft19-collab-groups';
import {
  COLLAB_RULES,
  isCollabUnlockable,
  isEligibleCollabCandidate,
} from '@/lib/collab/types';
import { narrowCollabPresetGroups } from '@/lib/collab/preset-groups';
import { cn, getCostBorderColor } from '@/lib/utils';

export interface CollabPoolPickerProps {
  champions: StaticEntity[];
  sonaChampion: StaticEntity;
  selectedIds: string[];
  onToggleUnit: (championId: string) => void;
  onRemoveUnit: (championId: string) => void;
  onApplyPreset: (unitIds: string[]) => void;
  onReset?: () => void;
  onJumpToMeta?: () => void;
}

type CostFilter = 'all' | 1 | 2 | 3 | 4 | 5;

export function foldChampionSearch(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/['’]/g, '')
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
  onReset,
  onJumpToMeta,
}) => {
  const { language, t } = usePreferences();
  const isEn = language === 'en';
  const [searchQuery, setSearchQuery] = useState('');
  const [costFilter, setCostFilter] = useState<CostFilter>('all');
  const [traitFilter, setTraitFilter] = useState('');
  const [hideNonMatching, setHideNonMatching] = useState(false);
  const [showAllPresets, setShowAllPresets] = useState(false);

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

  // Strictly the 55 eligible champions sorted 1V -> 5V
  const selectableChampions = useMemo(
    () =>
      champions
        .filter(
          (champ) =>
            isCanonicalCollabEligibleId(champ.id) &&
            isEligibleCollabCandidate(champ)
        )
        .sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name, 'vi')),
    [champions]
  );

  const narrowing = useMemo(
    () => narrowCollabPresetGroups(selectedChampions, champions),
    [selectedChampions, champions]
  );

  const matchingGroups = narrowing.matchingGroups;
  const exactGroup = narrowing.exactGroup;
  const isLockedGroup = Boolean(exactGroup && exactGroup.isExactFullMatch);
  const hasSelection = selectedIds.length > 0;
  const traitChoices = useMemo(() => SET19_TRAITS.filter((trait) =>
    selectableChampions.some((champ) => [...(champ.traits ?? []), ...(champ.mechanics?.traits_en ?? [])]
      .some((name) => name === trait.id || name === trait.name || name === trait.nameEn))),
  [selectableChampions]);

  const filteredChampions = useMemo(() => {
    const q = foldChampionSearch(searchQuery);
    const selectedTrait = traitChoices.find((trait) => trait.id === traitFilter);
    return selectableChampions.filter((champ) => {
      const lowerId = champ.id.toLowerCase();
      const isSelected = selectedSet.has(lowerId);
      const isValidNext = !hasSelection || narrowing.validNextUnitIds.has(lowerId);

      if (hideNonMatching && hasSelection && !isValidNext && !isSelected) {
        return false;
      }
      if (costFilter !== 'all' && champ.cost !== costFilter) {
        return false;
      }
      if (selectedTrait && ![...(champ.traits ?? []), ...(champ.mechanics?.traits_en ?? [])]
        .some((name) => name === selectedTrait.id || name === selectedTrait.name || name === selectedTrait.nameEn)) return false;
      if (!q) return true;
      const nameVi = foldChampionSearch(champ.name || '');
      const nameEn = foldChampionSearch(
        champ.name_en || champ.mechanics?.name_en || ''
      );
      const traitsVi = (champ.traits || []).map(foldChampionSearch).join(' ');
      const traitsEn = (champ.mechanics?.traits_en || [])
        .map(foldChampionSearch)
        .join(' ');
      return (
        nameVi.includes(q) ||
        nameEn.includes(q) ||
        traitsVi.includes(q) ||
        traitsEn.includes(q)
      );
    });
  }, [
    selectableChampions,
    costFilter,
    traitFilter,
    traitChoices,
    searchQuery,
    hideNonMatching,
    hasSelection,
    narrowing.validNextUnitIds,
    selectedSet,
  ]);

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

  const statusCounterLabel =
    isLockedGroup && exactGroup
      ? t('collab_locked_group_counter', { id: exactGroup.group.id })
      : t('collab_match_counter', {
          matched: matchingGroups.length,
          total: COLLAB_GROUPS.length,
        });

  const renderGroupNameList = (unitIds: readonly string[]) => {
    return unitIds
      .map((id) => {
        const c = champByLowerId.get(id.toLowerCase());
        if (!c) return id.replace(/^TFT19_/, '');
        return isEn ? c.name_en || c.mechanics?.name_en || c.name : c.name;
      })
      .join(', ');
  };

  return (
    <section
      aria-label={t('collab_pool_title')}
      className="surface-card hairline-divide-y"
    >
      {/* 1. Section Header, Group Counter & Inline Reset */}
      <div className="px-4 py-3 flex items-center justify-between gap-2">
        <div className="min-w-0 flex flex-wrap items-center gap-2">
          <h2 className="font-headline text-lg font-bold text-on-surface">
            {t('collab_pool_title')}
          </h2>
          <span
            data-testid="collab-match-counter"
            className={cn(
              'px-2 py-0.5 rounded-sm text-[10.5px] font-bold tabular-nums border whitespace-nowrap',
              isLockedGroup
                ? 'bg-[var(--tier-c-bg)] text-[var(--tier-c)] border-[var(--tier-c)]/40'
                : matchingGroups.length === 1 && hasSelection
                ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)]'
                : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
            )}
          >
            {statusCounterLabel}
          </span>
        </div>

        {hasSelection && onReset && (
          <button
            type="button"
            onClick={onReset}
            aria-label={t('collab_btn_reset')}
            className="h-6 px-2 rounded-sm bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[10.5px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
            <span>{t('collab_btn_reset')}</span>
          </button>
        )}
      </div>

      {/* 2. Locked Sona 7g Anchor + Interactive Slots + Smart Group Narrowing */}
      <div className="p-3.5 space-y-3">
        {/* Sona 7g Fixed Anchor */}
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 sm:gap-3 rounded-sm px-2.5 py-2 bg-[var(--bg-slot)] border border-[var(--accent-border)]">
          <div className="flex items-center gap-2.5 min-w-[220px] sm:min-w-0 flex-1">
            <EntityTrigger type="unit" id={sonaChampion.id} className="shrink-0" showOnTouch>
              <ChampionIcon
                name={sonaName}
                cost={7}
                iconUrl={sonaChampion.icon_url}
                size="sm"
                starLevel={1}
                isLocked
                showName={false}
                mechanics={sonaChampion.mechanics}
                showMechanicBadge={false}
                className="[&>div:first-child]:hidden"
              />
            </EntityTrigger>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-bold text-[var(--text-primary)] sm:truncate">
                  {t('collab_sona_fixed_card')}
                </span>
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm text-[9.5px] font-bold bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)] leading-none whitespace-nowrap">
                  <Lock className="w-2.5 h-2.5" strokeWidth={2.25} aria-hidden="true" />
                  {isEn ? '7g' : '7V'}
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] sm:truncate mt-0.5">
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
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-sm text-[10px] font-semibold bg-[var(--bg-surface)] text-[var(--accent-primary)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] transition-colors cursor-help whitespace-nowrap">
              {t('collab_sona_unlock_short', { level: COLLAB_RULES.SONA_UNLOCK.level, count: COLLAB_RULES.SONA_UNLOCK.inspirations })}
            </span>
          </EntityTrigger>
        </div>

        {/* 6 Interactive Random Collab Slots */}
        <div className="flex flex-wrap gap-1.5" aria-label={isEn ? 'Selected Collab units' : 'Tướng Collab đã chọn'}>
          {Array.from({ length: COLLAB_RULES.MAX_RANDOM_SLOTS }).map((_, idx) => {
            const champ = selectedChampions[idx];
            if (!champ) {
              const isUnusedFiveGroupSlot =
                isLockedGroup && exactGroup?.group.size === 5 && idx === 5;
              return (
                <div
                  key={`empty-slot-${idx}`}
                  aria-label={
                    isUnusedFiveGroupSlot
                      ? isEn
                        ? '5-unit group'
                        : 'Bộ 5 tướng'
                      : isEn
                      ? `Empty slot ${idx + 1}`
                      : `Ô trống ${idx + 1}`
                  }
                  className={cn(
                    'h-[62px] w-[49px] rounded-sm border border-dashed border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-muted)]',
                    isUnusedFiveGroupSlot
                      ? 'bg-[var(--bg-slot)]/25 opacity-55'
                      : 'bg-[var(--bg-slot)]/55'
                  )}
                >
                  {isUnusedFiveGroupSlot ? (
                    <span className="text-[9.5px] font-semibold text-center px-1 leading-tight">
                      {isEn ? '5-unit' : 'Bộ 5'}
                    </span>
                  ) : (
                    <Plus className="w-3.5 h-3.5 opacity-60" strokeWidth={1.75} aria-hidden="true" />
                  )}
                </div>
              );
            }

            const displayName = isEn
              ? champ.name_en || champ.mechanics?.name_en || champ.name
              : champ.name;

            return (
              <EntityTrigger key={`filled-slot-${champ.id}`} type="unit" id={champ.id} focusable={false} showOnTouch>
              <button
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
                className="group relative h-[62px] w-[49px] rounded-sm bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--accent-border)] flex flex-col items-center justify-center p-0.5 transition-colors cursor-pointer focus-visible:outline"
              >
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-0 w-3.5 h-3.5 rounded-sm bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-muted)] group-hover:text-[var(--tier-s)] flex items-center justify-center z-20"
                >
                  <X className="w-2.5 h-2.5" strokeWidth={2.5} />
                </span>
                  <ChampionIcon
                    name={displayName}
                    cost={champ.cost}
                    iconUrl={champ.icon_url}
                    size="sm"
                    starLevel={1}
                    showName={true}
                    mechanics={champ.mechanics}
                    showMechanicBadge={false}
                    className="[&>div:first-child]:hidden [&>span:last-child]:max-w-[43px]"
                  />
              </button>
              </EntityTrigger>
            );
          })}
        </div>

        {/* Prominent 1-Group Banner when narrowed to exactly 1 group */}
        {exactGroup && (
          <div className="rounded-sm p-2.5 bg-[var(--accent-subtle)] border border-[var(--accent-border)] space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <Target
                    className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-bold text-[var(--text-primary)] tabular-nums">
                    {exactGroup.isExactFullMatch
                      ? `${t('collab_locked_group_counter', {
                          id: exactGroup.group.id,
                        })} (${exactGroup.group.size}${isEn ? 'u' : 'T'})`
                      : isEn
                      ? `Group #${exactGroup.group.id} · Missing ${exactGroup.missingCount}`
                      : `Bộ #${exactGroup.group.id} · Còn thiếu ${exactGroup.missingCount} tướng`}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
                  {renderGroupNameList(exactGroup.resolvedIds)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!exactGroup.isExactFullMatch && (
                <button
                  type="button"
                  onClick={() => onApplyPreset(exactGroup.resolvedIds)}
                  className="chamfer-sm min-h-9 bg-primary px-3 py-1.5 text-on-primary text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>
                    {t('collab_one_group_banner', { id: exactGroup.group.id })}
                  </span>
                </button>
              )}

              {onJumpToMeta && (
                <button
                  type="button"
                  onClick={onJumpToMeta}
                  className="h-7 px-2.5 rounded-sm bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <span>{t('collab_jump_to_meta')}</span>
                  <ArrowDown className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* 2-3 Column Matching Group Cards (>= 2 matching groups when user picked >= 1 unit) */}
        {hasSelection && matchingGroups.length >= 2 && (
          <div className="space-y-1.5">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-[210px] overflow-y-auto pr-0.5">
              {matchingGroups.map((match) => (
                <div
                  key={`preset-${match.group.id}`}
                  className="rounded-sm p-2 bg-[var(--bg-slot)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] flex flex-col justify-between gap-1.5 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-bold text-[var(--accent-primary)] tabular-nums">
                        {isEn ? `Grp #${match.group.id}` : `Bộ #${match.group.id}`}
                      </span>
                      <span className="text-[10px] font-semibold text-[var(--text-muted)] tabular-nums">
                        {match.group.size}
                        {isEn ? 'u' : 'T'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-0.5">
                      {match.resolvedIds.map((uid) => {
                        const unit = champByLowerId.get(uid.toLowerCase());
                        const isPicked = selectedSet.has(uid.toLowerCase());
                        const shortName = unit
                          ? isEn
                            ? unit.name_en || unit.name
                            : unit.name
                          : uid.replace(/^TFT19_/, '');
                        return (
                          <span
                            key={`${match.group.id}-${uid}`}
                            className={cn(
                              'px-1 py-[1px] rounded text-[9.5px] leading-tight truncate max-w-full',
                              isPicked
                                ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] font-bold'
                                : 'text-[var(--text-secondary)]'
                            )}
                          >
                            {shortName}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onApplyPreset(match.resolvedIds)}
                    className="w-full h-6 px-1.5 rounded-sm bg-[var(--bg-surface)] hover:bg-[var(--accent-subtle)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] text-[10px] font-bold text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer truncate tabular-nums"
                  >
                    {t('collab_add_remaining', { count: match.missingCount })}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Zero-match warning if user manually combined units outside the 40 groups */}
        {hasSelection && matchingGroups.length === 0 && (
          <div className="rounded-sm px-2.5 py-2 bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)] flex items-center justify-between gap-2">
            <span>
              {isEn
                ? 'Custom pool outside the 40 reference groups.'
                : 'Tổ hợp tùy chọn ngoài 40 nhóm tham khảo.'}
            </span>
          </div>
        )}

        {/* Optional collapsible 40-preset browser when nothing is selected */}
        {!hasSelection && (
          <div>
            <button
              type="button"
              onClick={() => setShowAllPresets((prev) => !prev)}
              aria-expanded={showAllPresets}
              className="w-full h-7 px-2.5 rounded-sm bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)] flex items-center justify-between transition-colors cursor-pointer"
            >
              <span>
                {isEn
                  ? `Browse all ${COLLAB_GROUPS.length} Collab presets`
                  : `Xem nhanh ${COLLAB_GROUPS.length} bộ Collab chuẩn`}
              </span>
              <ChevronDown
                className={cn(
                  'w-3.5 h-3.5 transition-transform',
                  showAllPresets && 'rotate-180'
                )}
                aria-hidden="true"
              />
            </button>

            {showAllPresets && (
              <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-[210px] overflow-y-auto pr-0.5">
                {matchingGroups.map((match) => (
                  <button
                    key={`all-preset-${match.group.id}`}
                    type="button"
                    onClick={() => onApplyPreset(match.resolvedIds)}
                    className="rounded-sm p-2 bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] text-left flex flex-col justify-between gap-1 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-bold text-[var(--accent-primary)] tabular-nums">
                        #{match.group.id}
                      </span>
                      <span className="text-[10px] font-semibold text-[var(--text-muted)] tabular-nums">
                        {match.group.size}
                        {isEn ? 'u' : 'T'}
                      </span>
                    </div>
                    <p className="text-[10px] text-[var(--text-secondary)] line-clamp-2 leading-tight">
                      {renderGroupNameList(match.resolvedIds)}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3. Search + Cost Filters + Hide Non-Matching Toggle + 55-Unit Champion Grid */}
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
            className="w-full h-9 pl-8 pr-8 rounded-sm bg-[var(--bg-slot)] border border-[var(--border-subtle)] focus:border-[var(--accent-border)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors"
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

        {/* Cost Filter Pills + Hide Non-Matching Toggle */}
        <div className="flex items-center justify-between gap-1.5 flex-wrap">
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
                  : `${filter.value}${isEn ? 'g' : 'V'}`;

              return (
                <button
                  key={String(filter.value)}
                  type="button"
                  onClick={() => setCostFilter(filter.value)}
                  aria-pressed={active}
                  className={cn(
                    'h-7 px-2 rounded-sm text-[11px] font-semibold inline-flex items-center gap-1 border transition-colors cursor-pointer tabular-nums whitespace-nowrap',
                    active
                      ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)]'
                      : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                  )}
                >
                  {filter.costColor && (
                    <span
                      className="w-2 h-2 rounded-sm shrink-0"
                      style={{ backgroundColor: filter.costColor }}
                      aria-hidden="true"
                    />
                  )}
                  {label}
                </button>
              );
            })}
          </div>
          <CustomSelect
            ariaLabel={isEn ? 'Filter Collab by trait' : 'Lọc Collab theo tộc/hệ'}
            size="sm"
            fixedWidthClass="w-40"
            value={traitFilter}
            onChange={setTraitFilter}
            options={[
              { value: '', label: isEn ? 'All traits' : 'Mọi tộc/hệ' },
              ...traitChoices.map((trait) => ({ value: trait.id, label: isEn ? trait.nameEn : trait.name })),
            ]}
          />

          <div className="flex items-center gap-1.5 ml-auto">
            <button
              type="button"
              onClick={() => setHideNonMatching((prev) => !prev)}
              aria-pressed={hideNonMatching}
              className={cn(
                'h-7 px-2 rounded-sm text-[10.5px] font-semibold inline-flex items-center gap-1 border transition-colors cursor-pointer whitespace-nowrap',
                hideNonMatching
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)]'
                  : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
              )}
            >
              <EyeOff className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
              <span>{t('collab_hide_non_matching')}</span>
            </button>

            <span className="text-[10px] font-semibold text-[var(--text-muted)] tabular-nums">
              {filteredChampions.length}
            </span>
          </div>
        </div>

        {/* 55-Unit Champion Picker Grid (sorted 1V -> 5V) */}
        {filteredChampions.length === 0 ? (
          <div className="py-8 text-center text-xs text-[var(--text-muted)]">
            {t('no_results')}
          </div>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,49px)] gap-1.5 max-h-[400px] overflow-y-auto p-0.5">
            {filteredChampions.map((champ) => {
              const lowerId = champ.id.toLowerCase();
              const isSelected = selectedSet.has(lowerId);
              const isValidNext =
                !hasSelection || narrowing.validNextUnitIds.has(lowerId);
              const isNarrowedOut = hasSelection && !isValidNext && !isSelected;
              const isDisabled = isNarrowedOut || (!isSelected && isPoolFull);
              const isFlexibleUnlockable = isCollabUnlockable(champ);
              const displayName = isEn
                ? champ.name_en || champ.mechanics?.name_en || champ.name
                : champ.name;

              return (
                <EntityTrigger key={champ.id} type="unit" id={champ.id} focusable={false} showOnTouch>
                <button
                  type="button"
                  onClick={() => onToggleUnit(champ.id)}
                  disabled={isDisabled}
                  tabIndex={isNarrowedOut ? -1 : undefined}
                  aria-pressed={isSelected}
                  aria-label={`${displayName} (${champ.cost}${isEn ? 'g' : 'V'})${
                    isFlexibleUnlockable ? ` — ${t('collab_unlockable_badge')}` : ''
                  }`}
                  title={
                    isFlexibleUnlockable
                      ? `${displayName} · ${t('collab_unlockable_badge')}`
                      : displayName
                  }
                  className={cn(
                    'relative flex h-[58px] w-full min-w-0 flex-col items-center justify-center rounded-sm p-0.5 border transition-colors focus-visible:outline',
                    isSelected
                      ? 'bg-[var(--accent-subtle)] border-secondary cursor-pointer'
                      : isNarrowedOut
                      ? 'bg-transparent border-transparent opacity-20 grayscale pointer-events-none'
                      : isDisabled
                      ? 'bg-transparent border-transparent opacity-40 cursor-not-allowed'
                      : 'bg-transparent border-transparent hover:bg-[var(--bg-elevated)] hover:border-[var(--border-subtle)] cursor-pointer'
                  )}
                >
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0.5 left-0.5 w-3.5 h-3.5 rounded-sm bg-secondary text-on-secondary flex items-center justify-center z-20"
                    >
                      <Check className="w-2.5 h-2.5" strokeWidth={3} />
                    </span>
                  )}
                    <ChampionIcon
                      name={displayName}
                      cost={champ.cost}
                      iconUrl={champ.icon_url}
                      size="sm"
                      starLevel={1}
                      showName={true}
                      mechanics={champ.mechanics}
                      showMechanicBadge={false}
                      className="[&>div:first-child]:hidden [&>span:last-child]:max-w-[43px]"
                    />
                </button>
                </EntityTrigger>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
