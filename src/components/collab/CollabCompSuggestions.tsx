'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpRight,
  ChevronDown,
  Sparkles,
} from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';
import { ChampionIcon } from '@/components/ui/ChampionIcon';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { TierCrest } from '@/components/ui/TierCrest';
import { TraitBadgeHex } from '@/components/comps/TraitBadgeHex';
import {
  CollabMetaMatchPartition,
  CollabMetaMatchResult,
} from '@/lib/collab-meta-matcher';
import {
  COLLAB_RULES,
  CollabCompBadgeType,
  CollabCompSuggestion,
  normalizeCollabChampionKey,
} from '@/lib/collab/types';
import { TranslationKey } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export interface CollabCompSuggestionsProps {
  suggestions: CollabCompSuggestion[];
  metaMatches?: CollabMetaMatchPartition | null;
  prioritizeSonaUnlock?: boolean;
  onTogglePrioritizeSonaUnlock?: (next: boolean) => void;
}

const BADGE_KEYS: Record<CollabCompBadgeType, TranslationKey> = {
  meta_flex: 'collab_badge_meta_flex',
  tempo_3_collab: 'collab_badge_tempo_3',
  cap_5_collab_sona: 'collab_badge_cap_5',
};

export const CollabCompSuggestions: React.FC<CollabCompSuggestionsProps> = ({
  suggestions,
  metaMatches = null,
  prioritizeSonaUnlock = true,
  onTogglePrioritizeSonaUnlock,
}) => {
  const { language, t } = usePreferences();
  const isEn = language === 'en';
  const [showLowSonaDrawer, setShowLowSonaDrawer] = useState(false);

  const flexSuggestionBySig = useMemo(() => {
    const map = new Map<string, CollabCompSuggestion>();
    for (const s of suggestions) {
      if (s.sourceType === 'matched_meta' && s.id.startsWith('meta-flex-')) {
        map.set(s.id.slice('meta-flex-'.length), s);
      }
    }
    return map;
  }, [suggestions]);

  const autoBuiltSuggestions = useMemo(
    () => suggestions.filter((s) => s.sourceType === 'auto_built'),
    [suggestions]
  );

  const recommendedMeta = metaMatches ? metaMatches.recommended.slice(0, 8) : [];
  const collapsedLowSona = metaMatches?.collapsedLowSona ?? [];

  const hasDynamicMeta = metaMatches !== null;
  const totalCount = hasDynamicMeta
    ? recommendedMeta.length + autoBuiltSuggestions.length
    : suggestions.length;

  if (
    !hasDynamicMeta &&
    suggestions.length === 0
  ) {
    return null;
  }

  if (
    hasDynamicMeta &&
    recommendedMeta.length === 0 &&
    collapsedLowSona.length === 0 &&
    autoBuiltSuggestions.length === 0
  ) {
    return null;
  }

  const renderMetaMatchCard = (match: CollabMetaMatchResult) => {
    const { comp } = match;
    const flexBoard = flexSuggestionBySig.get(comp.comp_signature);
    const compTitle = isEn
      ? comp.guide_notes?.custom_name_en || comp.custom_name || comp.comp_signature
      : comp.custom_name || comp.comp_signature;
    const matchedIdSet = new Set(
      match.matchedUnitIds.map((id) => id.toLowerCase())
    );
    const matchedSlugSet = new Set(
      match.matchedUnitIds.map((id) => normalizeCollabChampionKey(id))
    );
    const sonaLower = COLLAB_RULES.SONA_CHAMPION_ID.toLowerCase();
    const displayOverlap = isEn
      ? match.matchedUnitNamesEn
      : match.matchedUnitNames;
    const tipText = isEn
      ? comp.guide_notes?.playstyle || ''
      : comp.guide_notes?.early_game ||
        comp.guide_notes?.vietnamese_tips?.[0] ||
        '';

    return (
      <article
        key={`meta-match-${comp.comp_signature}`}
        className="surface-card hairline-divide-y hover:border-[var(--accent-border)] transition-colors"
      >
        {/* Card Header */}
        <div className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="min-w-0 flex items-start gap-2.5">
            <TierCrest
              tier={match.tier}
              size="sm"
              className="shrink-0 mt-0.5"
              aria-label={`Tier ${match.tier}`}
            />

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="text-[13px] sm:text-sm font-bold text-[var(--text-primary)] tracking-tight leading-snug">
                  {compTitle}
                </h3>

                {/* Compatibility Score Pill */}
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-[6px] text-[10px] font-bold bg-[var(--bg-slot)] text-[var(--text-primary)] border border-[var(--border-subtle)] leading-none tabular-nums whitespace-nowrap">
                  {t('collab_match_score')} {match.score}
                  {isEn ? 'pt' : 'đ'}
                </span>

                {/* Play Mode Label (Direct Collab Frame vs Sona Tax -> Fast 10) */}
                <span
                  className={cn(
                    'inline-flex items-center px-1.5 py-0.5 rounded-[6px] text-[10px] font-bold border leading-none whitespace-nowrap',
                    match.playMode === 'direct_collab_frame'
                      ? 'bg-[var(--tier-c-bg)] text-[var(--tier-c)] border-[var(--tier-c)]/35'
                      : 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)]'
                  )}
                >
                  {match.playModeLabel[language]}
                </span>

                {/* Producer Band Hint */}
                {match.producerBandHint && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[6px] text-[10px] font-bold bg-[var(--cost-7-bg)] text-[var(--cost-7)] border border-[var(--cost-7)]/35 leading-none whitespace-nowrap">
                    {t('collab_producer_label')} → {match.producerBandHint}
                  </span>
                )}

                {/* Avg Placement */}
                {typeof comp.avg_placement === 'number' && comp.avg_placement > 0 && (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-[6px] text-[10px] font-semibold bg-[var(--bg-slot)] text-[var(--text-secondary)] border border-[var(--border-subtle)] leading-none tabular-nums whitespace-nowrap">
                    {isEn ? 'Avg' : 'Hạng TB'} {comp.avg_placement.toFixed(2)}
                  </span>
                )}

                {/* Warning badge when Sona toggle is OFF */}
                {match.isLowSonaViability && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[6px] text-[10px] font-bold bg-[var(--tier-s-bg)] text-[var(--tier-s)] border border-[var(--tier-s)]/35 leading-none whitespace-nowrap">
                    <AlertTriangle className="w-2.5 h-2.5" strokeWidth={2.25} aria-hidden="true" />
                    {isEn ? 'Low Lv10 Odds' : 'Khó lên 10'}
                  </span>
                )}
              </div>
            </div>
          </div>

          {flexBoard && (
            <Link
              href={flexBoard.builderUrl}
              className="btn-gold-solid inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <span>{t('collab_open_builder')}</span>
              <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2.25} aria-hidden="true" />
            </Link>
          )}
        </div>

        {/* Card Body: Traits + Champion Lineup */}
        <div className="px-4 py-3 space-y-2.5">
          {comp.core_traits && comp.core_traits.length > 0 && (
            <div className="flex items-center gap-1 flex-wrap">
              {comp.core_traits.map((trait) => (
                <TraitBadgeHex
                  key={`${comp.comp_signature}-${trait.trait_id || trait.name}`}
                  trait={trait}
                  activeCount={trait.count}
                  compact
                />
              ))}
            </div>
          )}

          <div className="w-full overflow-x-auto md:overflow-visible py-0.5 scrollbar-none">
            <div className="flex flex-nowrap md:flex-wrap items-start gap-2">
              {(comp.core_units || []).map((cu, idx) => {
                const cuLower = cu.champion_id.toLowerCase();
                const cuSlug = normalizeCollabChampionKey(cu.champion_id);
                const isSona = cuLower === sonaLower || cuSlug === 'sona';
                const isMatchedCollab =
                  matchedIdSet.has(cuLower) || matchedSlugSet.has(cuSlug);
                const sanitizedBisItems = isSona
                  ? (cu.bis_items || []).filter(
                      (item) => !item.toLowerCase().includes('spearofshojin')
                    )
                  : cu.bis_items;

                return (
                  <EntityTrigger
                    key={`${comp.comp_signature}-${cu.champion_id}-${idx}`}
                    type="unit"
                    id={cu.champion_id}
                    className="shrink-0"
                  >
                    <div
                      className={cn(
                        'flex flex-col items-center rounded-[10px] p-0.5 transition-colors',
                        isSona
                          ? 'bg-[var(--cost-7-bg)] ring-2 ring-[var(--cost-7)] shadow-[0_0_12px_rgba(45,212,191,0.3)] pb-1'
                          : isMatchedCollab
                          ? 'bg-[#F5C451]/10 ring-2 ring-[#F5C451] shadow-[0_0_12px_rgba(245,196,81,0.35)] pb-1'
                          : ''
                      )}
                    >
                      <ChampionIcon
                        name={cu.name}
                        cost={cu.cost}
                        iconUrl={cu.icon_url}
                        starLevel={cu.star_level || 2}
                        size="sm"
                        isCarry={cu.is_carry}
                        isMainTank={cu.is_main_tank}
                        isLocked={isSona}
                        bisItems={sanitizedBisItems}
                        showName={true}
                      />

                      {(isMatchedCollab || isSona) && (
                        <span
                          aria-label={
                            isSona
                              ? 'Sona 7V'
                              : t('collab_unit_badge')
                          }
                          className={cn(
                            'mt-0.5 px-1.5 py-[1px] rounded text-[8px] font-black uppercase tracking-tight leading-none whitespace-nowrap shadow-xs',
                            isSona
                              ? 'bg-[var(--cost-7)] text-white dark:text-[#090B10]'
                              : 'bg-[#F5C451] text-[#111317]'
                          )}
                        >
                          {isSona ? 'Sona' : t('collab_unit_badge')}
                        </span>
                      )}
                    </div>
                  </EntityTrigger>
                );
              })}
            </div>
          </div>
        </div>

        {/* Card Footer */}
        <div className="px-4 py-2.5 space-y-1 text-[11px] text-[var(--text-secondary)] leading-relaxed">
          {displayOverlap.length > 0 && (
            <div className="flex flex-wrap items-baseline gap-1.5">
              <span className="font-semibold text-[var(--text-primary)]">
                {t('collab_overlap_label')}
              </span>
              <span className="text-[var(--accent-primary)] font-semibold">
                {displayOverlap.join(', ')}
              </span>
              {flexBoard?.flexSwapNote && (
                <span className="text-[var(--text-secondary)]">
                  — {flexBoard.flexSwapNote[language]}
                </span>
              )}
            </div>
          )}

          {tipText && (
            <div className="flex items-start gap-1.5 text-[var(--text-secondary)]">
              <Sparkles
                className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0 mt-0.5"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>{tipText}</span>
            </div>
          )}

          {match.isLowSonaViability && (match.lowSonaReasonVi || match.lowSonaReasonEn) && (
            <div className="flex items-start gap-1.5 text-[var(--tier-s)] font-medium">
              <AlertTriangle
                className="w-3.5 h-3.5 shrink-0 mt-0.5"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>
                {isEn
                  ? match.lowSonaReasonEn || match.lowSonaReasonVi
                  : match.lowSonaReasonVi}
              </span>
            </div>
          )}
        </div>
      </article>
    );
  };

  const renderAutoBoardCard = (comp: CollabCompSuggestion) => {
    const badgeKey = BADGE_KEYS[comp.badgeType];
    const isCapSona = comp.badgeType === 'cap_5_collab_sona';
    const isMetaFlex = comp.sourceType === 'matched_meta';
    const displayOverlap = isEn
      ? comp.overlapChampionsEn ?? comp.overlapChampions
      : comp.overlapChampions;
    const displayCarries = isEn
      ? comp.carryUnitsEn ?? comp.carryUnits
      : comp.carryUnits;

    return (
      <article
        key={comp.id}
        className="surface-card hairline-divide-y hover:border-[var(--accent-border)] transition-colors"
      >
        <div className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {comp.compatibilityTier && (
                <TierCrest
                  tier={comp.compatibilityTier}
                  size="xs"
                  className="shrink-0"
                />
              )}
              <h3 className="text-[13px] sm:text-sm font-bold text-[var(--text-primary)] tracking-tight leading-snug">
                {comp.title[language]}
              </h3>

              <span
                className={cn(
                  'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[6px] text-[10px] font-bold border leading-none whitespace-nowrap',
                  isCapSona
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)]'
                    : isMetaFlex
                    ? 'bg-[var(--tier-c-bg)] text-[var(--tier-c)] border-[var(--tier-c)]/35'
                    : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                )}
              >
                {t(badgeKey)}
              </span>

              <span className="inline-flex items-center px-1.5 py-0.5 rounded-[6px] text-[10px] font-bold bg-[var(--bg-slot)] text-[var(--text-primary)] border border-[var(--border-subtle)] leading-none tabular-nums whitespace-nowrap">
                Lv {comp.targetLevel}
              </span>

              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[6px] text-[10px] font-bold bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)] leading-none tabular-nums whitespace-nowrap">
                ({comp.collabCount}) {isEn ? 'Collab' : 'Hợp Tác'}
              </span>

              {comp.producerBand && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[6px] text-[10px] font-bold bg-[var(--cost-7-bg)] text-[var(--cost-7)] border border-[var(--cost-7)]/35 leading-none whitespace-nowrap">
                  {t('collab_producer_label')} → {comp.producerBand}
                </span>
              )}
            </div>
          </div>

          <Link
            href={comp.builderUrl}
            className="btn-gold-solid inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <span>{t('collab_open_builder')}</span>
            <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2.25} aria-hidden="true" />
          </Link>
        </div>

        <div className="px-4 py-3 space-y-2.5">
          {comp.activeTraits.length > 0 && (
            <div className="flex items-center gap-1 flex-wrap">
              {comp.activeTraits.map((trait) => (
                <TraitBadgeHex
                  key={`${comp.id}-${trait.id}`}
                  trait={trait}
                  activeCount={trait.count}
                  compact
                />
              ))}
            </div>
          )}

          <div className="w-full overflow-x-auto md:overflow-visible py-0.5 scrollbar-none">
            <div className="flex flex-nowrap md:flex-wrap items-start gap-2">
              {comp.units.map((u, idx) => {
                const unitName = isEn ? u.nameEn : u.name;
                return (
                  <EntityTrigger
                    key={`${comp.id}-${u.championId}-${idx}`}
                    type="unit"
                    id={u.championId}
                    className="shrink-0"
                  >
                    <div
                      className={cn(
                        'flex flex-col items-center rounded-[10px] p-0.5 transition-colors',
                        u.isSona
                          ? 'bg-[var(--cost-7-bg)] ring-2 ring-[var(--cost-7)] shadow-[0_0_12px_rgba(45,212,191,0.3)] pb-1'
                          : u.isCollab
                          ? 'bg-[#F5C451]/10 ring-2 ring-[#F5C451] shadow-[0_0_10px_rgba(245,196,81,0.3)] pb-1'
                          : ''
                      )}
                    >
                      <ChampionIcon
                        name={unitName}
                        cost={u.cost}
                        iconUrl={u.iconUrl}
                        starLevel={u.starLevel}
                        size="sm"
                        isCarry={u.isCarry}
                        isMainTank={u.isTank}
                        isLocked={u.isSona}
                        slotsRequired={u.slotsRequired}
                        bisItems={u.bisItems}
                        showName={true}
                      />

                      {u.isCollab && (
                        <span
                          aria-label={u.isSona ? 'Sona' : t('collab_unit_badge')}
                          className={cn(
                            'mt-0.5 px-1.5 py-[1px] rounded text-[8px] font-black uppercase tracking-tight leading-none whitespace-nowrap shadow-xs',
                            u.isSona
                              ? 'bg-[var(--cost-7)] text-white dark:text-[#090B10]'
                              : 'bg-[#F5C451] text-[#111317]'
                          )}
                        >
                          {u.isSona ? 'Sona' : t('collab_unit_badge')}
                        </span>
                      )}
                    </div>
                  </EntityTrigger>
                );
              })}
            </div>
          </div>
        </div>

        <div className="px-4 py-2.5 space-y-1 text-[11px] text-[var(--text-secondary)] leading-relaxed">
          {isMetaFlex &&
            displayOverlap &&
            displayOverlap.length > 0 && (
              <div className="flex flex-wrap items-baseline gap-1.5">
                <span className="font-semibold text-[var(--text-primary)]">
                  {t('collab_overlap_label')}
                </span>
                <span className="text-[var(--accent-primary)] font-semibold">
                  {displayOverlap.join(', ')}
                </span>
                {comp.flexSwapNote && (
                  <span className="text-[var(--text-secondary)]">
                    — {comp.flexSwapNote[language]}
                  </span>
                )}
              </div>
            )}

          {displayCarries.length > 0 && (
            <div className="flex flex-wrap items-baseline gap-1.5">
              <span className="font-semibold text-[var(--text-primary)]">
                {t('collab_carry_label')}
              </span>
              <span className="text-[var(--text-primary)] font-medium">
                {displayCarries.join(', ')}
              </span>
            </div>
          )}

          <div className="flex items-start gap-1.5 text-[var(--text-secondary)]">
            <Sparkles
              className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0 mt-0.5"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>{comp.gameplayTip[language]}</span>
          </div>

          {comp.tacticalNote && (
            <div className="flex items-start gap-1.5 text-[var(--accent-primary)] font-medium">
              <span aria-hidden="true" className="font-bold">•</span>
              <span>{comp.tacticalNote[language]}</span>
            </div>
          )}
        </div>
      </article>
    );
  };

  return (
    <section
      aria-label={t('collab_suggestions_title')}
      className="space-y-3"
    >
      {/* Section Header + Sona Lv10 Filter Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-sm font-bold tracking-tight text-[var(--text-primary)] truncate">
            {t('collab_suggestions_title')}
          </h2>
          <span className="px-2 py-0.5 rounded-[6px] text-[11px] font-bold tabular-nums bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
            {totalCount}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {onTogglePrioritizeSonaUnlock && (
            <button
              type="button"
              role="switch"
              aria-checked={prioritizeSonaUnlock}
              onClick={() => onTogglePrioritizeSonaUnlock(!prioritizeSonaUnlock)}
              className={cn(
                'h-7 px-2.5 rounded-[6px] border text-[11px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap',
                prioritizeSonaUnlock
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)]'
                  : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'w-6 h-3.5 rounded-full p-0.5 transition-colors flex items-center',
                  prioritizeSonaUnlock
                    ? 'bg-[#F5C451] justify-end'
                    : 'bg-[var(--border-strong)] justify-start'
                )}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-[#090B10]" />
              </span>
              <span>{t('collab_sona_filter_label')}</span>
            </button>
          )}

          {/* Warm Gold Collab unit legend */}
          <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] whitespace-nowrap">
            <span
              aria-hidden="true"
              className="w-2 h-2 rounded-full bg-[#F5C451] ring-2 ring-[#F5C451]/30"
            />
            {isEn ? 'Collab Unit' : 'Tướng Collab'}
          </span>
        </div>
      </div>

      {/* Main Recommended Cards */}
      <div className="space-y-3">
        {hasDynamicMeta ? (
          <>
            {recommendedMeta.map(renderMetaMatchCard)}
            {autoBuiltSuggestions.map(renderAutoBoardCard)}
          </>
        ) : (
          suggestions.slice(0, 4).map(renderAutoBoardCard)
        )}
      </div>

      {/* Collapsed Expandable Drawer for Low-Sona-Viability Comps */}
      {prioritizeSonaUnlock && collapsedLowSona.length > 0 && (
        <div className="surface-card hairline-divide-y">
          <button
            type="button"
            onClick={() => setShowLowSonaDrawer((prev) => !prev)}
            aria-expanded={showLowSonaDrawer}
            className="w-full px-4 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle
                className="w-4 h-4 text-[var(--tier-s)] shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                {t('collab_low_sona_collapse_title')}
              </span>
              <span className="px-1.5 py-0.5 rounded-[6px] text-[10.5px] font-bold tabular-nums bg-[var(--tier-s-bg)] text-[var(--tier-s)] border border-[var(--tier-s)]/35 shrink-0">
                {collapsedLowSona.length}
              </span>
            </div>

            <ChevronDown
              className={cn(
                'w-4 h-4 text-[var(--text-muted)] shrink-0 transition-transform',
                showLowSonaDrawer && 'rotate-180'
              )}
              aria-hidden="true"
            />
          </button>

          {showLowSonaDrawer && (
            <div className="p-3 space-y-2.5 bg-[var(--bg-slot)]/35">
              {collapsedLowSona.map((match) => {
                const { comp } = match;
                const compTitle = isEn
                  ? comp.guide_notes?.custom_name_en ||
                    comp.custom_name ||
                    comp.comp_signature
                  : comp.custom_name || comp.comp_signature;
                const reasonText = isEn
                  ? match.lowSonaReasonEn || match.lowSonaReasonVi
                  : match.lowSonaReasonVi;

                return (
                  <div
                    key={`low-sona-${comp.comp_signature}`}
                    className="rounded-[8px] p-3 bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                        <TierCrest tier={match.tier} size="xs" className="shrink-0" />
                        <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                          {compTitle}
                        </span>
                        {comp.guide_notes?.playstyle && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[var(--bg-slot)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                            {comp.guide_notes.playstyle}
                          </span>
                        )}
                      </div>

                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-[var(--tier-s-bg)] text-[var(--tier-s)] border border-[var(--tier-s)]/35 whitespace-nowrap">
                        <AlertTriangle className="w-2.5 h-2.5" strokeWidth={2.25} aria-hidden="true" />
                        {isEn ? 'Low Sona Lv10 Odds' : 'Xác suất Sona Lv10 thấp'}
                      </span>
                    </div>

                    {match.matchedUnitNames.length > 0 && (
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        <span className="font-semibold text-[var(--text-primary)]">
                          {t('collab_overlap_label')}{' '}
                        </span>
                        {(isEn ? match.matchedUnitNamesEn : match.matchedUnitNames).join(', ')}
                      </p>
                    )}

                    {reasonText && (
                      <p className="text-[11px] text-[var(--tier-s)] leading-snug">
                        {reasonText}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
