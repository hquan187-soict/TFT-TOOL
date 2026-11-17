'use client';

import React from 'react';
import Image from 'next/image';
import { ChampionCost, ChampionMechanic } from '@/types/tft';
import { getCostBorderColor } from '@/lib/utils';
import { parseMechanicBadge } from '@/lib/adapters/set-mechanic';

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
    md: 'w-14 h-14',
    lg: 'w-16 h-16',
  };

  const imageSizes = {
    sm: 40,
    md: 56,
    lg: 64,
  };

  return (
    <div className={`flex flex-col items-center group relative select-none ${className}`}>
      {/* Champion Container with Cost Border */}
      <div
        className={`relative rounded-md overflow-hidden bg-slate-900 shadow-md transition-transform duration-200 group-hover:scale-105 ${sizeClasses[size]}`}
        style={{
          border: `2px solid ${borderColor}`,
          boxShadow: `0 0 10px ${borderColor}22`,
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
          <div className="w-full h-full flex items-center justify-center bg-slate-800 text-xs font-bold text-slate-200">
            {name.slice(0, 3)}
          </div>
        )}

        {/* Carry / Tank Pill */}
        {isCarry && (
          <div className="absolute top-0 right-0 bg-rose-600 text-[9px] font-bold text-white px-1 rounded-bl leading-tight shadow">
            CARRY
          </div>
        )}
        {isMainTank && (
          <div className="absolute top-0 right-0 bg-blue-600 text-[9px] font-bold text-white px-1 rounded-bl leading-tight shadow">
            TANK
          </div>
        )}

        {/* Star Level Indicator */}
        {starLevel > 1 && (
          <div className="absolute top-0 left-0 bg-black/75 px-1 rounded-br flex items-center gap-0.5">
            {Array.from({ length: starLevel }).map((_, i) => (
              <span
                key={i}
                className={`text-[9px] leading-tight ${
                  starLevel === 3 ? 'text-amber-400 font-extrabold' : 'text-slate-300'
                }`}
              >
                ★
              </span>
            ))}
          </div>
        )}

        {/* Mechanic Badge (Set 19 Unlockable / Set 18 Charm) */}
        {activeBadge && (
          <div
            className="absolute bottom-0 left-0 right-0 text-[8px] font-bold text-center py-0.5 bg-amber-500/90 text-slate-950 uppercase tracking-tighter shadow backdrop-blur-sm"
            title={parsedMechanic?.tooltip}
          >
            {activeBadge}
          </div>
        )}
      </div>

      {/* BiS Items Row (Up to 3 items) */}
      {bisItems.length > 0 && (
        <div className="flex items-center gap-0.5 mt-1">
          {bisItems.slice(0, 3).map((itemUrl, idx) => (
            <div
              key={idx}
              className="w-4 h-4 rounded border border-slate-700 bg-slate-800 overflow-hidden shadow-sm"
            >
              <Image
                src={itemUrl}
                alt="Trang bị"
                width={16}
                height={16}
                className="w-full h-full object-cover"
                unoptimized
              />
            </div>
          ))}
        </div>
      )}

      {/* Champion Name */}
      {showName && (
        <span
          className="text-[11px] font-medium text-slate-300 truncate max-w-[58px] mt-0.5 group-hover:text-white"
          title={name}
        >
          {name}
        </span>
      )}
    </div>
  );
};
