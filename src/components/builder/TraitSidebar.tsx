'use client';

import React from 'react';
import { Coins, Music2, Users } from 'lucide-react';
import { isTwoSlotUnit } from '@/lib/adapters/set-mechanic';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { StarText, UnitStars } from '@/components/ui/UnitStars';
import { TraitIcon } from '@/components/ui/TraitIcon';
import { usePreferences } from '@/context/PreferencesContext';
import {
  ExtendedBuilderUnit,
  ExtendedTraitSynergy,
  countBoardSlots,
  getMaxBoardSlots,
} from './builder-utils';

interface TraitSidebarProps {
  activeTraits: ExtendedTraitSynergy[];
  inactiveTraits: ExtendedTraitSynergy[];
  units: ExtendedBuilderUnit[];
  objectSlots?: number;
}

export const TraitSidebar: React.FC<TraitSidebarProps> = ({
  activeTraits,
  inactiveTraits,
  units,
  objectSlots = 0,
}) => {
  const { t, language } = usePreferences();
  const totalSlotsUsed = countBoardSlots(units) + objectSlots;
  const maxSlots = getMaxBoardSlots(units);
  const hasTwoSlot = units.some((u) => isTwoSlotUnit(u));
  const tacticianBonus = maxSlots - 10;
  const hasFourStar = units.some((u) => u.star_level === 4);

  // 4★-aware gold value: 1★ = 1x, 2★ = 3x, 3★ = 9x, 4★ = 27x
  const totalGoldValue = units.reduce((acc, u) => {
    const starMult =
      u.star_level === 4 ? 27 : u.star_level === 3 ? 9 : u.star_level === 2 ? 3 : 1;
    return acc + (u.cost || 1) * starMult;
  }, 0);

  return (
    <div className="station-paper flex flex-col gap-3 p-4">
      {/* Compact Telemetry Strip (Slots + Gold Value) */}
      <div className="flex flex-wrap justify-between gap-2 tabular-nums border-b border-dashed border-hairline-strong pb-2">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <div className="flex items-center gap-1 text-label font-bold">
            <Users className="w-4 h-4 text-[var(--route-text)] shrink-0" />
            <span>{t('builder_slots')}</span>
          </div>
          <div className={`mt-0.5 tabular-nums text-sm font-bold ${totalSlotsUsed > maxSlots ? 'text-delta-bad' : 'text-on-surface'}`}>
            {totalSlotsUsed}
            <span className="text-on-surface-subtle font-normal">
              {' '}
              / {maxSlots}
            </span>
          </div>
          {(hasTwoSlot || tacticianBonus > 0 || objectSlots > 0) && (
            <div className="mt-0.5 flex flex-wrap gap-1">
              {hasTwoSlot && (
                <span className="tabular-nums text-caption font-semibold text-on-surface leading-tight">
                  {t('builder_baron_slots')}
                </span>
              )}
              {tacticianBonus > 0 && (
                <span className="tabular-nums text-caption font-semibold text-on-surface leading-tight">
                  {t('builder_extra_slots', { count: tacticianBonus })}
                </span>
              )}
              {objectSlots > 0 && (
                <span className="tabular-nums text-caption font-semibold text-on-surface leading-tight">
                  +{objectSlots} {t('builder_objects_slot')}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-baseline gap-x-2">
          <div className="flex items-center gap-1 text-label font-bold">
            <Coins className="w-4 h-4 text-[var(--route-text)] shrink-0" />
            <span>{t('builder_board_value')}</span>
          </div>
          <div className="mt-0.5 tabular-nums text-sm font-bold text-on-surface">
            {totalGoldValue}{' '}
            <span className="text-caption text-on-surface-muted font-normal">
              {t('builder_gold')}
            </span>
          </div>
          {hasFourStar && (
            <div className="mt-0.5 tabular-nums text-caption font-semibold text-on-surface leading-tight">
              <StarText text={t('builder_four_star')} language={language} />
            </div>
          )}
        </div>
      </div>

      {/* Active Traits Section */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-label font-semibold text-on-surface">
            {t('builder_active_traits', { count: activeTraits.length })}
          </span>
        </div>

        {activeTraits.length > 0 ? (
          <div className="flex flex-col gap-1.5 max-h-[250px] overflow-y-auto pr-0.5">
            {activeTraits.map((trait) => (
              <ActiveTraitRow key={trait.traitName} trait={trait} />
            ))}
          </div>
        ) : (
          <div className="text-on-surface-muted text-sm">
            {t('builder_no_active_traits')}
          </div>
        )}

        {/* Inactive Traits */}
        {inactiveTraits.length > 0 && (
          <div className="pt-2 border-t border-hairline flex flex-col gap-1.5">
            <span className="text-caption font-semibold text-on-surface-subtle">
              {t('builder_inactive_traits', { count: inactiveTraits.length })}
            </span>
            <div className="flex flex-wrap gap-1 max-h-[112px] overflow-y-auto pr-0.5">
              {inactiveTraits.map((tr) => {
                const isStars = tr.countingMode === 'stars';
                const suffix = isStars ? <UnitStars level={1} label={t('station_star')} /> : null;
                return (
                  <EntityTrigger
                    key={tr.traitName}
                    type="trait"
                    id={tr.traitId || tr.traitName}
                    activeCount={tr.count}
                  >
                    <div className="px-2 py-0.5 rounded-xs bg-surface-low border border-hairline hover:border-hairline-strong text-caption text-on-surface-muted font-medium inline-flex items-center gap-1.5 tabular-nums transition-colors duration-100">
                      {tr.iconUrl && (
                        <TraitIcon
                          iconUrl={tr.iconUrl}
                          name={tr.traitName}
                          size={16}
                          variant="bare"
                          tone="adaptive"
                        />
                      )}
                      <span className="tabular-nums text-caption text-on-surface-subtle">
                        {tr.count}
                        {suffix}/{tr.tiers[0]}
                        {suffix}
                      </span>
                      <span className="break-words">{tr.traitName}</span>
                    </div>
                  </EntityTrigger>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ── Active Trait Row Component ──────────────────────────────────────────────

const ActiveTraitRow: React.FC<{ trait: ExtendedTraitSynergy }> = ({ trait }) => {
  const { t } = usePreferences();
  const isStars = trait.countingMode === 'stars';
  const suffix = isStars ? <UnitStars level={1} label={t('station_star')} /> : null;

  let hexClass = 'bg-trait-inactive';

  if (trait.style === 'prismatic') {
    hexClass = 'bg-trait-prismatic';
  } else if (trait.style === 'gold') {
    hexClass = 'bg-trait-gold';
  } else if (trait.style === 'silver') {
    hexClass = 'bg-trait-silver';
  } else if (trait.style === 'bronze') {
    hexClass = 'bg-trait-bronze';
  }

  return (
    <EntityTrigger
      type="trait"
      id={trait.traitId || trait.traitName}
      activeCount={trait.count}
      className="w-full"
    >
      <div
        className="w-full border-t border-hairline py-1.5 hover:bg-[var(--route-tint)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`hex-cell inline-grid shrink-0 p-[3px] ${hexClass}`}>
              <span className="hex-cell flex h-8 min-w-7 items-center justify-center bg-surface px-1 text-caption font-bold tabular-nums">
                {trait.count}{suffix}
              </span>
            </span>
            {trait.iconUrl && (
              <TraitIcon
                iconUrl={trait.iconUrl}
                name={trait.traitName}
                size={18}
                style={trait.style ?? undefined}
                variant="bare"
                tone="adaptive"
              />
            )}
            <span className="font-headline text-sm font-semibold text-on-surface">
              {trait.traitName}
            </span>
            {Boolean(trait.emblemBonusCount && trait.emblemBonusCount > 0) && (
              <span className="tabular-nums text-caption font-semibold px-1 py-px rounded-xs bg-[var(--bg-elevated)] border border-[var(--text-muted)] text-on-surface shrink-0">
                {t('builder_emblem_bonus')}
              </span>
            )}
          </div>

          {/* Breakpoint steps */}
          <div className="flex items-center gap-0.5 tabular-nums text-caption shrink-0 flex-wrap justify-end">
            {trait.tiers.map((tierCount, idx) => {
              const isReached = trait.count >= tierCount;
              const isExactTier = idx === trait.activeTierIndex;
              return (
                <span
                  key={idx}
                  className={
                    isExactTier
                      ? 'font-bold text-on-surface underline decoration-2 underline-offset-4'
                      : isReached
                        ? 'font-semibold text-on-surface-muted'
                        : 'text-on-surface-subtle'
                  }
                >
                  {tierCount}
                  {suffix}
                  {idx < trait.tiers.length - 1 ? '·' : ''}
                </span>
              );
            })}
          </div>
        </div>

        {/* K/DA Active Hit Song Pill */}
        {trait.activeSongLabel && (
          <div className="flex items-center gap-1 pl-0.5 tabular-nums text-caption text-on-surface">
            <Music2 className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span className="font-semibold">{trait.activeSongLabel}</span>
          </div>
        )}
      </div>
    </EntityTrigger>
  );
};
