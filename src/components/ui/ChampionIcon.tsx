'use client';

import React from 'react';
import Image from 'next/image';
import { Lock } from 'lucide-react';
import { ChampionCost, ChampionMechanic } from '@/types/tft';
import { getCostBorderColor } from '@/lib/utils';
import { parseMechanicBadge } from '@/lib/adapters/set-mechanic';
import { usePreferences } from '@/context/PreferencesContext';
import { ItemIcon } from './ItemIcon';
import { UnitStars } from './UnitStars';

export interface ChampionIconProps {
  name: string;
  cost: ChampionCost | number;
  iconUrl: string;
  starLevel?: 1 | 2 | 3 | 4;
  size?: 'sm' | 'md' | 'lg';
  isCarry?: boolean;
  isMainTank?: boolean;
  isLocked?: boolean;
  slotsRequired?: number;
  bisItems?: string[];
  mechanics?: ChampionMechanic;
  mechanicBadge?: string;
  showMechanicBadge?: boolean;
  showName?: boolean;
  compact?: boolean;
  className?: string;
}

export const ChampionIcon: React.FC<ChampionIconProps> = ({
  name,
  cost,
  iconUrl,
  starLevel = 2,
  size = 'md',
  isCarry = false,
  isMainTank = false,
  isLocked = false,
  slotsRequired = 1,
  bisItems = [],
  mechanics,
  mechanicBadge,
  showMechanicBadge = true,
  showName = true,
  compact = false,
  className = '',
}) => {
  const { language } = usePreferences();
  const borderColor = getCostBorderColor(cost);
  const parsedMechanic = parseMechanicBadge(mechanics, language);
  const activeBadge = mechanicBadge || parsedMechanic?.label;

  const isActuallyLocked =
    isLocked ||
    Boolean(
      mechanics &&
        'isLocked' in mechanics &&
        mechanics.isLocked
    );

  const unitSlots =
    slotsRequired > 1
      ? slotsRequired
      : mechanics && 'slotsRequired' in mechanics && typeof mechanics.slotsRequired === 'number'
      ? mechanics.slotsRequired
      : 1;

  const [imgError, setImgError] = React.useState(false);

  React.useEffect(() => {
    setImgError(false);
  }, [iconUrl]);

  const sizeClasses = {
    sm: compact ? 'w-8 h-8' : 'w-10 h-10',
    md: 'w-12 h-12',
    lg: 'w-14 h-14',
  };

  const imageSizes = {
    sm: compact ? 32 : 40,
    md: 48,
    lg: 56,
  };

  const isCost7 = cost === 7;

  return (
    <div className={`flex flex-col items-center group relative select-none ${className}`}>
      {/* ── Role Micro-Pill (Cleanly Centered Above Avatar, Zero Clipping) ── */}
      {!compact && <div className="h-5 flex items-center justify-center mb-0.5">
        {isCarry && (
          <span className="text-micro font-semibold px-1 py-0.5 rounded-xs bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)] leading-none">
            {language === 'en' ? 'Carry' : 'Chủ lực'}
          </span>
        )}
        {isMainTank && !isCarry && (
          <span className="text-micro font-semibold px-1 py-0.5 rounded-xs bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] leading-none">
            {language === 'en' ? 'Tank' : 'Đỡ đòn'}
          </span>
        )}
      </div>}

      {/* ── Champion Container with Cost Border ── */}
      <div
        className={`relative ${size === 'sm' && compact ? 'rounded-[8px]' : 'rounded-sm'} overflow-hidden bg-[var(--bg-slot)] transition-transform duration-100 group-hover:scale-[1.03] champion-cost-border ${
          isCost7 ? 'cost-7-prismatic champion-cost-7' : ''
        } ${sizeClasses[size]}`}
        style={{
          border: isCost7 ? '2px solid var(--cost-7)' : `2px solid ${borderColor}`,
        }}
        title={`${name} (${cost} Vàng)${isActuallyLocked ? ' · [Mở Khóa]' : ''}${unitSlots === 2 ? ' · [2 Ô]' : ''}`}
      >
        {/* Champion Avatar */}
        {!imgError && iconUrl ? (
          <Image
            src={iconUrl}
            alt={name}
            width={imageSizes[size]}
            height={imageSizes[size]}
            className="w-full h-full object-cover"
            unoptimized
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-[var(--bg-slot)] text-caption font-bold text-[var(--text-primary)]">
            {name.slice(0, 3)}
          </div>
        )}

        {/* Star Level Indicator (Top Left) */}
        {!compact && starLevel > 1 && (
          <div className="absolute top-0.5 left-0.5 px-0.5 py-px rounded-xs bg-[var(--board)] leading-none z-10">
            <UnitStars
              level={starLevel}
              label={language === 'en' ? `${starLevel}-star unit` : `Tướng ${starLevel} sao`}
            />
          </div>
        )}

        {/* Lock Badge (Top Right) */}
        {isActuallyLocked && (
          <div
            className="absolute top-0.5 right-0.5 w-3.5 h-3.5 rounded-xs bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)] flex items-center justify-center z-10"
            title="Tướng yêu cầu điều kiện mở khóa trong trận"
          >
            <Lock className="w-2.5 h-2.5" strokeWidth={2.5} aria-hidden="true" />
          </div>
        )}

        {/* 2-Slot Unit Badge */}
        {unitSlots === 2 && (
          <div
            className={`absolute right-0.5 ${isActuallyLocked ? 'bottom-0.5' : 'top-0.5'} whitespace-nowrap px-1 rounded-xs bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)] font-semibold text-caption leading-tight z-10`}
            title="Tướng chiếm 2 ô bàn cờ"
          >
            2Ô
          </div>
        )}

        {/* Mechanic Badge (e.g. Set 18 Charm / Set 19 Unlockable) */}
        {activeBadge && showMechanicBadge && (
          <div
            className="absolute bottom-0 left-0 right-0 text-micro font-semibold text-center py-0.5 bg-[var(--board)] text-[var(--board-head)] truncate z-10"
            title={parsedMechanic?.tooltip}
          >
            {activeBadge}
          </div>
        )}
      </div>

      {/* ── BiS Items Row (Underneath Champion) ── */}
      {bisItems.length > 0 && (
        <div className="flex items-center gap-1 mt-1">
          {bisItems.slice(0, 3).map((item, idx) => (
            <ItemIcon
              key={idx}
              item={item}
              size={16}
            />
          ))}
        </div>
      )}

      {/* ── Champion Name ── */}
      {showName && (
        <span
          className="text-caption font-semibold text-[var(--text-secondary)] truncate max-w-[54px] mt-0.5 group-hover:text-[var(--text-primary)] transition-colors text-center"
          title={name}
        >
          {name}
        </span>
      )}
    </div>
  );
};
