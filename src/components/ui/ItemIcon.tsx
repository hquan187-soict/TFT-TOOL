'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { resolveItem, ItemMeta } from '@/lib/items';

export interface ItemIconProps {
  item: string;
  name?: string;
  size?: number; // default 18
  className?: string;
  showTooltip?: boolean;
}

export const ItemIcon: React.FC<ItemIconProps> = ({
  item,
  name,
  size = 18,
  className = '',
  showTooltip = true,
}) => {
  const [imgError, setImgError] = useState(false);
  const resolved: ItemMeta = resolveItem(item);
  const displayName = name || resolved.name;

  React.useEffect(() => {
    setImgError(false);
  }, [item]);

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 group select-none ${className}`}
      style={{ width: size, height: size }}
    >
      <div
        className="w-full h-full rounded-[3px] overflow-hidden bg-slate-900 border border-slate-700/80 shadow-sm transition-transform duration-150 group-hover:scale-110 group-hover:border-slate-500"
      >
        {!imgError && resolved.icon_url ? (
          <Image
            src={resolved.icon_url}
            alt={displayName}
            width={size}
            height={size}
            className="w-full h-full object-cover"
            unoptimized
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-slate-800 text-[9px] font-black text-slate-300">
            {displayName.slice(0, 1).toUpperCase()}
          </div>
        )}
      </div>

      {/* Hover Tooltip with Vietnamese Name & Recipe */}
      {showTooltip && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover:flex flex-col items-center z-50 pointer-events-none min-w-[130px] animate-in fade-in zoom-in-95 duration-100">
          <div className="bg-[#090C15] border border-slate-700/80 rounded px-2 py-1 shadow-2xl text-center">
            <div className="text-[11px] font-bold text-slate-100 whitespace-nowrap">
              {displayName}
            </div>
            {resolved.recipe && (
              <div className="text-[9px] text-amber-300/90 whitespace-nowrap mt-0.5 font-medium">
                {resolved.recipe[0]} + {resolved.recipe[1]}
              </div>
            )}
            {resolved.description && (
              <div className="text-[9px] text-slate-400 max-w-[160px] line-clamp-2 mt-0.5 leading-tight text-left">
                {resolved.description}
              </div>
            )}
          </div>
          <div className="w-1.5 h-1.5 bg-[#090C15] border-r border-b border-slate-700/80 rotate-45 -mt-0.5" />
        </div>
      )}
    </div>
  );
};
