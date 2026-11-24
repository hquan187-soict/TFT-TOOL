'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { Hexagon } from 'lucide-react';
import { CompTraitInfo } from '@/types/tft';
import { cn } from '@/lib/utils';

export type TraitIconVariant = 'bare' | 'tile' | 'hex';
export type TraitIconTone = 'adaptive' | 'light';
export type TraitVisualStyle = CompTraitInfo['style'] | 'unique' | 'neutral';

export interface TraitIconProps {
  iconUrl?: string;
  name: string;
  size?: number;
  style?: TraitVisualStyle | null;
  variant?: TraitIconVariant;
  tone?: TraitIconTone;
  className?: string;
  imgClassName?: string;
}

const HEX_CLIP_PATH =
  'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)';

function isUsableTraitUrl(url?: string): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  return Boolean(
    trimmed &&
      /^(https?:\/\/|\/|data:image\/)/i.test(trimmed) &&
      !trimmed.includes('placeholder') &&
      !/\.(tex|dds)$/i.test(trimmed)
  );
}

function getHexSurfaceClasses(style?: TraitVisualStyle | null): string {
  switch (style) {
    case 'prismatic':
      return 'bg-sky-500/20 text-sky-900 dark:text-sky-100';
    case 'gold':
      return 'bg-amber-500/20 text-amber-950 dark:text-amber-100';
    case 'silver':
      return 'bg-[var(--bg-elevated)] text-[var(--text-primary)]';
    case 'bronze':
      return 'bg-orange-500/20 text-orange-950 dark:text-orange-100';
    case 'unique':
      return 'bg-purple-500/20 text-purple-950 dark:text-purple-100';
    case 'neutral':
    default:
      return 'bg-[var(--bg-slot)] text-[var(--text-primary)]';
  }
}

function getFallbackDotColor(style?: TraitVisualStyle | null): string {
  switch (style) {
    case 'prismatic':
      return 'bg-sky-400';
    case 'gold':
      return 'bg-amber-400';
    case 'silver':
      return 'bg-zinc-400';
    case 'bronze':
      return 'bg-amber-700';
    case 'unique':
      return 'bg-purple-400';
    case 'neutral':
    default:
      return 'bg-[var(--text-muted)]';
  }
}

/**
 * Shared trait glyph renderer backed by normalized 64x64 RGBA white silhouettes.
 * - `bare` (default): borderless, padding-free box for use inside pills/badges.
 * - `tile`: single-border `--bg-slot` square container for Codex/Tooltips/Lists.
 * - `hex`: standalone hexagonal clipPath surface (never nested inside a bordered pill).
 */
export const TraitIcon: React.FC<TraitIconProps> = ({
  iconUrl,
  name,
  size = 28,
  style,
  variant = 'bare',
  tone = 'adaptive',
  className,
  imgClassName,
}) => {
  const [imgErr, setImgErr] = useState(false);

  const cleanUrl = iconUrl?.trim();

  useEffect(() => {
    setImgErr(false);
  }, [cleanUrl]);

  const usable = isUsableTraitUrl(cleanUrl) && !imgErr;
  const toneClass = tone === 'adaptive' ? 'invert dark:invert-0' : '';

  const fallback =
    variant === 'tile' || variant === 'hex' ? (
      <Hexagon
        className="text-[var(--text-muted)] shrink-0"
        style={{
          width: Math.max(12, Math.round(size * 0.56)),
          height: Math.max(12, Math.round(size * 0.56)),
        }}
        strokeWidth={1.75}
        aria-hidden="true"
      />
    ) : (
      <span
        className={cn(
          'rounded-full shrink-0',
          getFallbackDotColor(style)
        )}
        style={{
          width: Math.max(6, Math.round(size * 0.28)),
          height: Math.max(6, Math.round(size * 0.28)),
        }}
        aria-hidden="true"
      />
    );

  const imgEl = usable && cleanUrl ? (
    <Image
      src={cleanUrl}
      alt={name}
      width={size}
      height={size}
      className={cn('w-full h-full object-contain', toneClass, imgClassName)}
      unoptimized
      onError={() => setImgErr(true)}
    />
  ) : (
    fallback
  );

  if (variant === 'tile') {
    return (
      <span
        className={cn(
          'inline-flex items-center justify-center shrink-0 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] p-[1px] overflow-hidden select-none',
          className
        )}
        style={{ width: size, height: size }}
      >
        {imgEl}
      </span>
    );
  }

  if (variant === 'hex') {
    return (
      <span
        className={cn(
          'inline-flex items-center justify-center shrink-0 p-[2px] overflow-hidden select-none',
          getHexSurfaceClasses(style),
          className
        )}
        style={{
          width: size,
          height: Math.round(size * 1.12),
          clipPath: HEX_CLIP_PATH,
        }}
      >
        {imgEl}
      </span>
    );
  }

  return (
    <span
      className={cn(
        'inline-flex items-center justify-center shrink-0 overflow-hidden select-none',
        className
      )}
      style={{ width: size, height: size }}
    >
      {imgEl}
    </span>
  );
};

export default TraitIcon;
