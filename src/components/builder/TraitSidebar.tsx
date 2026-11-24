'use client';

import React from 'react';
import { Coins, Users } from 'lucide-react';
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
  const tacticianBonus = getMaxBoardSlots(units) - 10;

  // 4★-aware gold value: 1★ = 1x, 2★ = 3x, 3★ = 9x, 4★ = 27x
  const totalGoldValue = units.reduce((acc, u) => {
    const starMult =
      u.star_level === 4 ? 27 : u.star_level === 3 ? 9 : u.star_level === 2 ? 3 : 1;
    return acc + (u.cost || 1) * starMult;
  }, 0);

  return (
    <div className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-3 sm:p-4 space-y-4">
      {/* Board Summary Telemetry */}
      <div className="grid grid-cols-2 gap-2 tabular-nums">
        <div className="p-2.5 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-md">
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
            <Users className="w-3 h-3 text-[var(--accent-primary)]" />
            <span>{t('builder_slots')}</span>
          </div>
          <div className="mt-1 text-lg font-black font-mono text-[var(--text-primary)]">
            {totalSlotsUsed}{' '}
            <span className="text-xs text-[var(--text-muted)] font-normal">
              / {maxSlots}
            </span>
          </div>
          {(hasTwoSlot || tacticianBonus > 0 || objectSlots > 0) && (
            <div className="mt-0.5 flex flex-wrap gap-1">
              {hasTwoSlot && (
                <span className="text-[9px] font-semibold text-[var(--cost-7)] leading-tight">
                  {t('builder_baron_slots')}
                </span>
              )}
              {tacticianBonus > 0 && (
                <span className="text-[9px] font-semibold text-[var(--accent-primary)] leading-tight">
                  {t('builder_extra_slots', { count: tacticianBonus })}
                </span>
              )}
              {objectSlots > 0 && <span className="text-[9px] font-semibold text-[var(--accent-primary)] leading-tight">+{objectSlots} {t('builder_objects_slot')}</span>}
            </div>
          )}
        </div>

        <div className="p-2.5 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-md">
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
            <Coins className="w-3 h-3" style={{ color: 'var(--tier-b)' }} />
            <span>{t('builder_board_value')}</span>
          </div>
          <div
            className="mt-1 text-lg font-black font-mono"
            style={{ color: 'var(--tier-b)' }}
          >
            {totalGoldValue}{' '}
            <span className="text-xs opacity-80 font-normal">{t('builder_gold')}</span>
          </div>
          {units.some((u) => u.star_level === 4) && (
            <div className="mt-0.5 text-[9px] font-semibold text-[var(--accent-primary)]">
              {t('builder_four_star')}
            </div>
          )}
        </div>
      </div>

      {/* Trait Breakpoints Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider border-b border-[var(--border-subtle)] pb-1.5 tabular-nums">
          <span>{t('builder_active_traits', { count: activeTraits.length })}</span>
        </div>

        {/* Active Traits */}
        {activeTraits.length > 0 ? (
          <div className="space-y-1.5">
            {activeTraits.map((t) => (
              <ActiveTraitRow key={t.traitName} trait={t} />
            ))}
          </div>
        ) : (
          <div className="text-[var(--text-muted)] text-xs py-2 text-center">
            {t('builder_no_active_traits')}
          </div>
        )}

        {/* Inactive Traits */}
        {inactiveTraits.length > 0 && (
          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
            <div className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider tabular-nums">
              {t('builder_inactive_traits', { count: inactiveTraits.length })}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {inactiveTraits.map((t) => {
                const isStars = t.countingMode === 'stars';
                const suffix = isStars ? '★' : '';
                return (
                  <EntityTrigger
                    key={t.traitName}
                    type="trait"
                    id={t.traitId || t.traitName}
                    activeCount={t.count}
                  >
                    <div className="px-2 py-0.5 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[11px] text-[var(--text-secondary)] font-medium flex items-center gap-1.5 tabular-nums transition-colors">
                      {t.iconUrl && (
                        <TraitIcon
                          iconUrl={t.iconUrl}
                          name={t.traitName}
                          size={22}
                          variant="bare"
                          tone="adaptive"
                          imgClassName="opacity-80"
                        />
                      )}
                      <span className="font-mono text-[var(--text-muted)]">
                        {t.count}
                        {suffix}/{t.tiers[0]}
                        {suffix}
                      </span>
                      <span>{t.traitName}</span>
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

  let styleClasses =
    'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)]';
  if (trait.style === 'prismatic') {
    styleClasses =
      'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/35 font-bold';
  } else if (trait.style === 'gold') {
    styleClasses =
      'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/35 font-bold';
  } else if (trait.style === 'silver') {
    styleClasses =
      'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)] font-semibold';
  } else if (trait.style === 'bronze') {
    styleClasses =
      'bg-orange-500/15 text-orange-800 dark:text-amber-200 border-orange-500/30 font-semibold';
  }

  return (
    <EntityTrigger
      type="trait"
      id={trait.traitId || trait.traitName}
      activeCount={trait.count}
      className="w-full"
    >
      <div
        className={`w-full flex flex-col gap-1 p-1.5 rounded text-xs border ${styleClasses} transition-all`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            {trait.iconUrl && (
              <TraitIcon
                iconUrl={trait.iconUrl}
                name={trait.traitName}
                size={28}
                style={trait.style ?? undefined}
                variant="bare"
                tone="adaptive"
              />
            )}
            <div className="px-1.5 h-5 min-w-[22px] rounded flex items-center justify-center font-mono text-[11px] font-black bg-[var(--bg-surface)] border border-[var(--border-subtle)] tabular-nums shrink-0">
              {trait.count}
              {suffix}
            </div>
            <span className="font-bold text-[11px] truncate">
              {trait.traitName}
            </span>
            {Boolean(trait.emblemBonusCount && trait.emblemBonusCount > 0) && (
              <span className="text-[9px] font-mono px-1 rounded bg-[var(--accent-subtle)] text-[var(--accent-primary)] shrink-0">
                {t('builder_emblem_bonus')}
              </span>
            )}
          </div>

          {/* Breakpoint steps */}
          <div className="flex items-center gap-0.5 font-mono text-[10px] text-[var(--text-muted)] tabular-nums shrink-0 flex-wrap justify-end">
            {trait.tiers.map((tierCount, idx) => (
              <span
                key={idx}
                className={
                  trait.count >= tierCount
                    ? 'font-bold text-[var(--text-primary)] underline decoration-[var(--accent-primary)]'
                    : 'text-[var(--text-muted)] opacity-60'
                }
              >
                {tierCount}
                {suffix}
                {idx < trait.tiers.length - 1 ? '·' : ''}
              </span>
            ))}
          </div>
        </div>

        {/* K/DA Active Hit Song Pill */}
        {trait.activeSongLabel && (
          <div className="flex items-center justify-between pl-1 text-[10px] font-mono text-[var(--accent-primary)]">
            <span className="truncate font-semibold">
              ♪ {trait.activeSongLabel}
            </span>
          </div>
        )}
      </div>
    </EntityTrigger>
  );
};
