'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { resolveItem, ItemMeta } from '@/lib/items';
import {
  isAuthenticSet19EmblemPng,
  isProxySet18EmblemUrl,
} from '@/lib/adapters/item-resolver';
import {
  EmblemCompositeIcon,
  resolveEmblemCrestVisual,
} from './EmblemCompositeIcon';

export interface ItemIconProps {
  item: string;
  name?: string;
  iconUrl?: string;
  size?: number; // default 18
  className?: string;
  showTooltip?: boolean;
}

export const ItemIcon: React.FC<ItemIconProps> = ({
  item,
  name,
  iconUrl,
  size = 18,
  className = '',
  showTooltip = true,
}) => {
  const [imgError, setImgError] = useState(false);
  const resolved: ItemMeta = resolveItem(item);
  const displayName = name || resolved.name;
  const emblemCrest = isAuthenticSet19EmblemPng(iconUrl ?? resolved.icon_url)
    ? null
    : resolveEmblemCrestVisual(item, name) ??
      resolveEmblemCrestVisual(resolved.id, resolved.name);
  const safeIconUrl = iconUrl !== undefined ? iconUrl :
    resolved.icon_url && !isProxySet18EmblemUrl(resolved.icon_url)
      ? resolved.icon_url
      : '';

  React.useEffect(() => {
    setImgError(false);
  }, [item, iconUrl]);

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 group select-none ${className}`}
      style={{ width: size, height: size }}
    >
      {emblemCrest ? (
        <EmblemCompositeIcon
          emblemIdOrName={emblemCrest.id}
          fallbackName={displayName}
          iconUrl={safeIconUrl}
          size={size}
          roundedClassName={size < 32 ? 'rounded-xs' : 'rounded-sm'}
          showCraftPip={size >= 22}
          className="transition-transform duration-100 group-hover:scale-105"
        />
      ) : (
        <div
          className="w-full h-full rounded-[20%] overflow-hidden bg-[var(--bg-slot)] border border-[var(--border-strong)] transition-transform duration-100 group-hover:scale-105"
        >
          {!imgError && safeIconUrl ? (
            <Image
              src={safeIconUrl}
              alt={displayName}
              width={size}
              height={size}
              className="w-full h-full object-cover"
              unoptimized
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-[var(--bg-slot)] text-micro font-bold text-[var(--text-secondary)]">
              {displayName.slice(0, 1).toUpperCase()}
            </div>
          )}
        </div>
      )}

      {/* Hover Tooltip with Vietnamese Name & Recipe */}
      {showTooltip && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover:flex flex-col items-center z-50 pointer-events-none min-w-[130px]">
          <div className="bg-[var(--bg-elevated)] border-2 border-[var(--border-strong)] rounded-md px-2 py-1 text-center">
            <div className="text-caption font-bold text-[var(--text-primary)] whitespace-nowrap">
              {displayName}
            </div>
            {resolved.recipe && (
              <div className="text-caption text-[var(--text-secondary)] whitespace-nowrap mt-0.5 font-medium">
                {resolved.recipe[0]} + {resolved.recipe[1]}
              </div>
            )}
            {resolved.description && (
              <div className="text-caption text-[var(--text-secondary)] max-w-[160px] line-clamp-2 mt-0.5 leading-tight text-left">
                {resolved.description}
              </div>
            )}
          </div>
          <div className="w-1.5 h-1.5 bg-[var(--bg-elevated)] border-r border-b border-[var(--border-strong)] rotate-45 -mt-0.5" />
        </div>
      )}
    </div>
  );
};
