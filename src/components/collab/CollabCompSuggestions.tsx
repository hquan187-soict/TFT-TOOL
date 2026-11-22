'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';
import { ChampionIcon } from '@/components/ui/ChampionIcon';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { TraitBadgeHex } from '@/components/comps/TraitBadgeHex';
import {
  CollabCompBadgeType,
  CollabCompSuggestion,
} from '@/lib/collab/types';
import { TranslationKey } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export interface CollabCompSuggestionsProps {
  suggestions: CollabCompSuggestion[];
}

const BADGE_KEYS: Record<CollabCompBadgeType, TranslationKey> = {
  meta_flex: 'collab_badge_meta_flex',
  tempo_3_collab: 'collab_badge_tempo_3',
  cap_5_collab_sona: 'collab_badge_cap_5',
};

export const CollabCompSuggestions: React.FC<CollabCompSuggestionsProps> = ({
  suggestions,
}) => {
  const { language, t } = usePreferences();
  const isEn = language === 'en';

  if (suggestions.length === 0) {
    return null;
  }

  return (
    <section
      aria-label={t('collab_suggestions_title')}
      className="space-y-3"
    >
      {/* Section Header */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-sm font-bold tracking-tight text-[var(--text-primary)] truncate">
            {t('collab_suggestions_title')}
          </h2>
          <span className="px-2 py-0.5 rounded-[6px] text-[11px] font-bold tabular-nums bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
            {suggestions.length}
          </span>
        </div>

        {/* Warm Gold Collab unit legend */}
        <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] whitespace-nowrap">
          <span
            aria-hidden="true"
            className="w-2 h-2 rounded-full bg-[#F5C451] ring-2 ring-[#F5C451]/30"
          />
          {isEn ? 'Collab Unit' : 'Tướng Collab'}
        </span>
      </div>

      {/* Up to 4 Suggestion Cards (1-Layer Anti-Carditis Rule) */}
      <div className="space-y-3">
        {suggestions.slice(0, 4).map((comp) => {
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
              {/* Card Header */}
              <div className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="text-[13px] sm:text-sm font-bold text-[var(--text-primary)] tracking-tight leading-snug">
                      {comp.title[language]}
                    </h3>

                    {/* Source / Type Badge */}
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

                    {/* Target Level Badge */}
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-[6px] text-[10px] font-bold bg-[var(--bg-slot)] text-[var(--text-primary)] border border-[var(--border-subtle)] leading-none tabular-nums whitespace-nowrap">
                      Lv {comp.targetLevel}
                    </span>

                    {/* Collab Breakpoint Badge */}
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[6px] text-[10px] font-bold bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)] leading-none tabular-nums whitespace-nowrap">
                      ({comp.collabCount}) {isEn ? 'Collab' : 'Hợp Tác'}
                    </span>

                    {/* Recommended Producer Band Pill on Lv 9/10 Sona Comps */}
                    {comp.producerBand && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[6px] text-[10px] font-bold bg-[var(--cost-7-bg)] text-[var(--cost-7)] border border-[var(--cost-7)]/35 leading-none whitespace-nowrap">
                        {t('collab_producer_label')} → {comp.producerBand}
                      </span>
                    )}

                    {/* Optional Meta Avg Placement */}
                    {isMetaFlex &&
                      typeof comp.metaAvgPlacement === 'number' &&
                      comp.metaAvgPlacement > 0 && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded-[6px] text-[10px] font-semibold bg-[var(--bg-slot)] text-[var(--text-secondary)] border border-[var(--border-subtle)] leading-none tabular-nums whitespace-nowrap">
                          {isEn ? 'Avg' : 'Hạng TB'}{' '}
                          {comp.metaAvgPlacement.toFixed(2)}
                        </span>
                      )}
                  </div>
                </div>

                {/* Primary CTA: Open in Builder */}
                <Link
                  href={comp.builderUrl}
                  className="btn-gold-solid inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs whitespace-nowrap shrink-0 self-start sm:self-auto"
                >
                  <span>{t('collab_open_builder')}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2.25} aria-hidden="true" />
                </Link>
              </div>

              {/* Card Body: Traits + Champion Lineup */}
              <div className="px-4 py-3 space-y-2.5">
                {/* Active Trait Pills */}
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

                {/* Champion Lineup Row */}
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
                              'relative rounded-[10px] p-0.5 transition-colors',
                              u.isSona
                                ? 'bg-[var(--cost-7-bg)] ring-1 ring-[var(--cost-7)]'
                                : u.isCollab
                                ? 'bg-[var(--accent-subtle)] ring-1 ring-[#B47D12]/65 dark:ring-[#F5C451]/75'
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

                            {/* Warm Gold Collab Dot / Prismatic Sona Indicator */}
                            {u.isCollab && (
                              <span
                                title={
                                  u.isSona
                                    ? isEn
                                      ? 'Sona 7g Collab Anchor'
                                      : 'Sona 7g Mỏ Neo Collab'
                                    : isEn
                                    ? 'Collab Pool Unit'
                                    : 'Tướng Pool Collab'
                                }
                                aria-hidden="true"
                                className={cn(
                                  'absolute top-3.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-[var(--bg-surface)] z-20',
                                  u.isSona
                                    ? 'bg-[var(--cost-7)]'
                                    : 'bg-[#F5C451]'
                                )}
                              />
                            )}
                          </div>
                        </EntityTrigger>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Card Footer: Overlap, Flex Swap, Carries & Gameplay Tip */}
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
        })}
      </div>
    </section>
  );
};
