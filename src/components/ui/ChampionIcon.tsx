'use client';

import React from 'react';
import Image from 'next/image';
import { ChampionCost, ChampionMechanic } from '@/types/tft';
import { getCostBorderColor } from '@/lib/utils';
import { parseMechanicBadge } from '@/lib/adapters/set-mechanic';
import { ItemIcon } from './ItemIcon';

export interface ChampionIconProps {
  name: string;
  cost: ChampionCost | number;
  iconUrl: string;
  starLevel?: 1 | 2 | 3;
  size?: 'sm' | 'md' | 'lg';
  isCarry?: boolean;
  isMainTank?: boolean;
  bisItems?: string[];
  mechanics?: ChampionMechanic;
  mechanicBadge?: string;
  showName?: boolean;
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
  bisItems = [],
  mechanics,
  mechanicBadge,
  showName = true,
  className = '',
}) => {
  const borderColor = getCostBorderColor(cost);
  const parsedMechanic = parseMechanicBadge(mechanics);
  const activeBadge = mechanicBadge || parsedMechanic?.label;

  const [imgError, setImgError] = React.useState(false);

  React.useEffect(() => {
    setImgError(false);
  }, [iconUrl]);

  const sizeClasses = {
    sm: 'w-10 h-10',
    md: 'w-12 h-12',
    lg: 'w-14 h-14',
  };

  const imageSizes = {
    sm: 40,
    md: 48,
    lg: 56,
  };

  return (
    <div className={`flex flex-col items-center group relative select-none ${className}`}>
      {/* ── Role Micro-Pill (Cleanly Centered Above Avatar, Zero Clipping) ── */}
      <div className="h-4 flex items-center justify-center mb-0.5">
        {isCarry && (
          <span className="text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/40 leading-none shadow-sm">
            CARRY
          </span>
        )}
        {isMainTank && !isCarry && (
          <span className="text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-800 dark:text-cyan-300 border border-cyan-500/40 leading-none shadow-sm">
            TANK
          </span>
        )}
      </div>

      {/* ── Champion Container with Cost Border ── */}
      <div
        className={`relative rounded-md overflow-hidden bg-[var(--bg-slot)] shadow-sm transition-transform duration-200 group-hover:scale-105 champion-cost-border ${sizeClasses[size]}`}
        style={{
          border: `2px solid ${borderColor}`,
          boxShadow: `0 0 8px ${borderColor}25`,
        }}
        title={`${name} (${cost} Vàng)`}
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
          <div className="w-full h-full flex items-center justify-center bg-[var(--bg-slot)] text-[11px] font-bold text-[var(--text-primary)]">
            {name.slice(0, 3)}
          </div>
        )}

        {/* Star Level Indicator (Top Left) */}
        {starLevel > 1 && (
          <div
            className="absolute top-0.5 left-0.5 px-1 py-0.5 rounded flex items-center gap-0.5 leading-none"
            style={{ backgroundColor: 'rgba(19, 21, 25, 0.82)' }}
          >
            {Array.from({ length: starLevel }).map((_, i) => (
              <span
                key={i}
                className={`text-[8px] ${
                  starLevel === 3 ? 'text-amber-400 font-extrabold' : 'text-neutral-200'
                }`}
              >
                ★
              </span>
            ))}
          </div>
        )}

        {/* Mechanic Badge (e.g. Set 18 Charm / Set 19 Unlockable) */}
        {activeBadge && (
          <div
            className="absolute bottom-0 left-0 right-0 text-[8px] font-bold text-center py-0.5 bg-amber-500/90 text-neutral-950 uppercase tracking-tighter shadow"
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
          className="text-[11px] font-semibold text-[var(--text-secondary)] truncate max-w-[54px] mt-0.5 group-hover:text-[var(--text-primary)] transition-colors text-center"
          title={name}
        >
          {name}
        </span>
      )}
    </div>
  );
};
