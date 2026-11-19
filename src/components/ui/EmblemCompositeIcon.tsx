'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import {
  getSet19EmblemVisual,
  isAuthenticSet19EmblemPng,
  Set19EmblemVisual,
} from '@/lib/adapters/item-resolver';
import { cn } from '@/lib/utils';

const SPATULA_PIP_URL =
  'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_spatula.png';
const FRYING_PAN_PIP_URL =
  'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_fryingpan.png';

export interface EmblemCompositeIconProps {
  emblemIdOrName: string;
  fallbackName?: string;
  iconUrl?: string;
  size?: number;
  className?: string;
  roundedClassName?: string;
  showCraftPip?: boolean;
}

export const EmblemCompositeIcon: React.FC<EmblemCompositeIconProps> = ({
  emblemIdOrName,
  fallbackName,
  iconUrl,
  size = 28,
  className,
  roundedClassName,
  showCraftPip = true,
}) => {
  const visual: Set19EmblemVisual | null = getSet19EmblemVisual(
    emblemIdOrName,
    fallbackName
  );
  const authenticStandalone = isAuthenticSet19EmblemPng(iconUrl)
    ? iconUrl
    : visual && isAuthenticSet19EmblemPng(visual.iconUrl)
    ? visual.iconUrl
    : null;

  const [standaloneError, setStandaloneError] = useState(false);
  const [traitError, setTraitError] = useState(false);
  const [pipError, setPipError] = useState(false);

  useEffect(() => {
    setStandaloneError(false);
    setTraitError(false);
  }, [emblemIdOrName, fallbackName, iconUrl]);

  const radiusClass =
    roundedClassName ?? (size <= 20 ? 'rounded-[3px]' : 'rounded-md');

  if (authenticStandalone && !standaloneError) {
    return (
      <div
        className={cn(
          'relative inline-flex items-center justify-center shrink-0 select-none overflow-hidden bg-[var(--bg-slot)] border border-[var(--border-strong)]',
          radiusClass,
          className
        )}
        style={{ width: size, height: size }}
      >
        <Image
          src={authenticStandalone}
          alt={visual?.nameVi || fallbackName || emblemIdOrName}
          width={size}
          height={size}
          className="w-full h-full object-cover"
          unoptimized
          onError={() => setStandaloneError(true)}
        />
      </div>
    );
  }

  const traitSrc = visual?.traitIconUrl || '';
  const monogram =
    visual?.monogram ||
    (fallbackName || emblemIdOrName).slice(0, 2).toUpperCase();
  const isBand = visual ? visual.accentType === 'band' : true;
  const traitSize = Math.max(11, Math.round(size * 0.64));
  const pipSize = Math.max(9, Math.min(15, Math.round(size * 0.38)));
  const shouldShowPip = showCraftPip && size >= 18 && Boolean(visual);
  const pipUrl =
    visual?.baseComponentId === 'FryingPan'
      ? FRYING_PAN_PIP_URL
      : SPATULA_PIP_URL;

  return (
    <div
      className={cn(
        'relative inline-flex items-center justify-center shrink-0 select-none',
        className
      )}
      style={{ width: size, height: size }}
      title={visual?.nameVi || fallbackName}
    >
      <div
        className={cn(
          'w-full h-full flex items-center justify-center overflow-hidden bg-[var(--bg-slot)]',
          radiusClass,
          isBand
            ? 'border border-[var(--accent-primary)]/60'
            : 'border border-[var(--tier-a)]/65'
        )}
      >
        {traitSrc && !traitError ? (
          <Image
            src={traitSrc}
            alt={visual?.nameVi || fallbackName || emblemIdOrName}
            width={traitSize}
            height={traitSize}
            className="object-contain invert dark:invert-0"
            style={{ width: traitSize, height: traitSize }}
            unoptimized
            onError={() => setTraitError(true)}
          />
        ) : (
          <span
            className="font-black uppercase tracking-tight leading-none text-[var(--text-primary)]"
            style={{ fontSize: Math.max(8, Math.round(size * 0.34)) }}
          >
            {monogram}
          </span>
        )}
      </div>

      {shouldShowPip && (
        <span
          className="absolute -bottom-0.5 -right-0.5 z-10 rounded-[2px] overflow-hidden bg-[var(--bg-elevated)] border border-[var(--border-strong)] flex items-center justify-center shadow-xs pointer-events-none"
          style={{ width: pipSize, height: pipSize }}
          aria-hidden="true"
        >
          {!pipError ? (
            <Image
              src={pipUrl}
              alt=""
              width={pipSize}
              height={pipSize}
              className="w-full h-full object-cover"
              unoptimized
              onError={() => setPipError(true)}
            />
          ) : (
            <span className="text-[7px] font-black leading-none text-[var(--text-primary)]">
              {visual?.baseComponentId === 'FryingPan' ? 'P' : 'S'}
            </span>
          )}
        </span>
      )}
    </div>
  );
};

export default EmblemCompositeIcon;
