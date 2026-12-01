'use client';

import React from 'react';
import { Coins, Music2, Users } from 'lucide-react';
import { isTwoSlotUnit } from '@/lib/adapters/set-mechanic';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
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
  const { t } = usePreferences();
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
    <div className="w-full flex flex-col gap-3">
      {/* Compact Telemetry Strip (Slots + Gold Value) */}
      <div className="grid grid-cols-2 gap-2 tabular-nums">
        <div className="px-2.5 py-2 bg-surface-low border border-hairline rounded-sm">
          <div className="flex items-center gap-1 font-mono text-[10px] font-semibold text-on-surface-subtle uppercase tracking-wider">
            <Users className="w-3 h-3 text-primary-text shrink-0" />
            <span className="truncate">{t('builder_slots')}</span>
          </div>
          <div className={`mt-0.5 font-mono text-sm font-bold ${totalSlotsUsed > maxSlots ? 'text-delta-bad' : 'text-on-surface'}`}>
            {String(totalSlotsUsed).padStart(2, '0')}
            <span className="text-on-surface-subtle font-normal">
              {' '}
              / {String(maxSlots).padStart(2, '0')}
            </span>
          </div>
          {(hasTwoSlot || tacticianBonus > 0 || objectSlots > 0) && (
            <div className="mt-0.5 flex flex-wrap gap-1">
              {hasTwoSlot && (
                <span className="font-mono text-[9px] font-semibold text-cost-7 leading-tight">
                  {t('builder_baron_slots')}
                </span>
              )}
              {tacticianBonus > 0 && (
                <span className="font-mono text-[9px] font-semibold text-primary-text leading-tight">
                  {t('builder_extra_slots', { count: tacticianBonus })}
                </span>
              )}
              {objectSlots > 0 && (
                <span className="font-mono text-[9px] font-semibold text-secondary leading-tight">
                  +{objectSlots} {t('builder_objects_slot')}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="px-2.5 py-2 bg-surface-low border border-hairline rounded-sm">
          <div className="flex items-center gap-1 font-mono text-[10px] font-semibold text-on-surface-subtle uppercase tracking-wider">
            <Coins className="w-3 h-3 text-secondary shrink-0" />
            <span className="truncate">{t('builder_board_value')}</span>
          </div>
          <div className="mt-0.5 font-mono text-sm font-bold text-secondary">
            {totalGoldValue}{' '}
            <span className="text-[11px] text-on-surface-muted font-normal">
              {t('builder_gold')}
            </span>
          </div>
          {hasFourStar && (
            <div className="mt-0.5 font-mono text-[9px] font-semibold text-cost-7 leading-tight">
              {t('builder_four_star')}
            </div>
          )}
        </div>
      </div>

      {/* Active Traits Section */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between border-b border-hairline pb-1.5">
          <span className="font-mono text-[11px] font-semibold text-on-surface-muted uppercase tracking-wider tabular-nums">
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
          <div className="py-4 px-2 bg-surface-low border border-hairline rounded-sm text-on-surface-subtle text-xs text-center">
            {t('builder_no_active_traits')}
          </div>
        )}

        {/* Inactive Traits */}
        {inactiveTraits.length > 0 && (
          <div className="pt-2 border-t border-hairline flex flex-col gap-1.5">
            <span className="font-mono text-[10px] font-semibold text-on-surface-subtle uppercase tracking-wider tabular-nums">
              {t('builder_inactive_traits', { count: inactiveTraits.length })}
            </span>
            <div className="flex flex-wrap gap-1 max-h-[112px] overflow-y-auto pr-0.5">
              {inactiveTraits.map((tr) => {
                const isStars = tr.countingMode === 'stars';
                const suffix = isStars ? '★' : '';
                return (
                  <EntityTrigger
                    key={tr.traitName}
                    type="trait"
                    id={tr.traitId || tr.traitName}
                    activeCount={tr.count}
                  >
                    <div className="px-2 py-0.5 rounded-sm bg-surface-low border border-hairline hover:border-hairline-strong text-[11px] text-on-surface-muted font-medium inline-flex items-center gap-1.5 tabular-nums transition-colors duration-100">
                      {tr.iconUrl && (
                        <TraitIcon
                          iconUrl={tr.iconUrl}
                          name={tr.traitName}
                          size={16}
                          variant="bare"
                          tone="adaptive"
                          imgClassName="opacity-75"
                        />
                      )}
                      <span className="font-mono text-[10px] text-on-surface-subtle">
                        {tr.count}
                        {suffix}/{tr.tiers[0]}
                        {suffix}
                      </span>
                      <span className="truncate max-w-[110px]">{tr.traitName}</span>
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
  const suffix = isStars ? '★' : '';

  let borderClass = 'border-hairline-strong';
  let hexBadgeClass = 'bg-surface-high text-on-surface';
  let activeStepColor = 'text-on-surface';

  if (trait.style === 'prismatic') {
    borderClass = 'border-trait-prismatic';
    hexBadgeClass = 'bg-trait-prismatic text-on-trait-prismatic';
    activeStepColor = 'text-cost-7';
  } else if (trait.style === 'gold') {
    borderClass = 'border-trait-gold';
    hexBadgeClass = 'bg-trait-gold text-on-trait-gold';
    activeStepColor = 'text-secondary';
  } else if (trait.style === 'silver') {
    borderClass = 'border-trait-silver';
    hexBadgeClass = 'bg-trait-silver text-on-trait-silver';
    activeStepColor = 'text-on-surface';
  } else if (trait.style === 'bronze') {
    borderClass = 'border-trait-bronze';
    hexBadgeClass = 'bg-trait-bronze text-on-trait-bronze';
    activeStepColor = 'text-on-surface';
  }

  return (
    <EntityTrigger
      type="trait"
      id={trait.traitId || trait.traitName}
      activeCount={trait.count}
      className="w-full"
    >
      <div
        className={`w-full flex flex-col gap-1 px-2.5 py-1.5 rounded-sm bg-surface-container hover:bg-surface-high border ${borderClass} transition-colors duration-100`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`hex-cell w-6 h-7 font-mono text-[11px] font-bold tabular-nums inline-flex items-center justify-center shrink-0 ${hexBadgeClass}`}
            >
              {trait.count}
              {suffix}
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
            <span className="font-headline text-sm font-semibold text-on-surface truncate">
              {trait.traitName}
            </span>
            {Boolean(trait.emblemBonusCount && trait.emblemBonusCount > 0) && (
              <span className="font-mono text-[9px] font-semibold px-1 py-px rounded-sm bg-primary-container border border-primary text-primary-text shrink-0">
                {t('builder_emblem_bonus')}
              </span>
            )}
          </div>

          {/* Breakpoint steps */}
          <div className="flex items-center gap-0.5 font-mono text-[11px] tabular-nums shrink-0 flex-wrap justify-end">
            {trait.tiers.map((tierCount, idx) => {
              const isReached = trait.count >= tierCount;
              const isExactTier = idx === trait.activeTierIndex;
              return (
                <span
                  key={idx}
                  className={
                    isExactTier
                      ? `font-bold ${activeStepColor}`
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
          <div className="flex items-center gap-1 pl-0.5 font-mono text-[10px] text-primary-text">
            <Music2 className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span className="truncate font-semibold">{trait.activeSongLabel}</span>
          </div>
        )}
      </div>
    </EntityTrigger>
  );
};
