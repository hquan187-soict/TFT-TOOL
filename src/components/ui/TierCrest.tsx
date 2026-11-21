'use client';

import React, { useId, useState } from 'react';
import { cn } from '@/lib/utils';

export type TierCrestTier = 'S' | 'A' | 'B' | 'C' | 'D';
export type NormalizedTierCrestTier = TierCrestTier | 'SPECIAL';
export type TierCrestSize = 'xs' | 'sm' | 'md' | 'lg';

export interface TierCrestProps {
  /** Tier grade ('S' | 'A' | 'B' | 'C' | 'D' | 'SPECIAL' or 'Spicy'/'PEAK'/'NEW'/'DI'/'DỊ'; case-insensitive) */
  tier: TierCrestTier | 'SPECIAL' | 'Spicy' | 'PEAK' | 'NEW' | 'DI' | 'DỊ' | string;
  /** Preset size ('xs'=22px, 'sm'=28px, 'md'=40px, 'lg'=54px) or explicit px number */
  size?: TierCrestSize | number;
  className?: string;
  /** Optional inline text label rendered beside the crest */
  showLabel?: boolean;
  /** Custom label override when showLabel is true */
  label?: string;
  /** Optional curated indicator pip (e.g., admin-curated tier in telemetry table) */
  isCurated?: boolean;
  'aria-label'?: string;
  title?: string;
}

const SIZE_PX: Record<TierCrestSize, number> = {
  xs: 22,
  sm: 28,
  md: 40,
  lg: 54,
};

const TIER_IMAGE_SRC: Record<NormalizedTierCrestTier, string> = {
  S: '/brand/tier-s.png',
  A: '/brand/tier-a.png',
  B: '/brand/tier-b.png',
  C: '/brand/tier-c.png',
  D: '/brand/tier-d.png',
  SPECIAL: '/brand/tier-special.png',
};

interface TierMetallicSpec {
  glyph: string;
  bevelStops: [string, string, string, string];
  coreStops: [string, string, string];
  innerStroke: string;
  specular: string;
  glyphFill: string;
  glyphStroke: string;
  labelColor: string;
}

const TIER_SPECS: Record<NormalizedTierCrestTier, TierMetallicSpec> = {
  S: {
    glyph: 'S',
    // Warm crimson-gold metallic bevel
    bevelStops: ['#FEF3C7', '#F59E0B', '#B91C1C', '#450A0A'],
    coreStops: ['#5C111B', '#2B080F', '#140407'],
    innerStroke: '#FDE68A',
    specular: '#FFFBEB',
    glyphFill: '#FFFBEB',
    glyphStroke: '#2A060B',
    labelColor: 'var(--tier-s)',
  },
  A: {
    glyph: 'A',
    // Faceted amber-bronze shield
    bevelStops: ['#FFEDD5', '#EA8C38', '#9A3412', '#3F1405'],
    coreStops: ['#471D0A', '#260F05', '#130702'],
    innerStroke: '#FDBA74',
    specular: '#FFF7ED',
    glyphFill: '#FEF3C7',
    glyphStroke: '#240D04',
    labelColor: 'var(--tier-a)',
  },
  B: {
    glyph: 'B',
    // Warm-gold / sandstone chevron plate
    bevelStops: ['#FEF9C3', '#D4AF37', '#856414', '#3B2B07'],
    coreStops: ['#382C12', '#20190A', '#110D05'],
    innerStroke: '#FDE047',
    specular: '#FEFCE8',
    glyphFill: '#FEF9C3',
    glyphStroke: '#1D1606',
    labelColor: 'var(--tier-b)',
  },
  C: {
    glyph: 'C',
    // Geometric muted-sage / jade shield
    bevelStops: ['#CCFBF1', '#4FA886', '#0F766E', '#08332E'],
    coreStops: ['#13352D', '#0B201C', '#061210'],
    innerStroke: '#6EE7B7',
    specular: '#ECFDF5',
    glyphFill: '#ECFDF5',
    glyphStroke: '#051512',
    labelColor: 'var(--tier-c)',
  },
  D: {
    glyph: 'D',
    // Matte smoked-basalt iron plate
    bevelStops: ['#CBD5E1', '#78808C', '#475569', '#1E242E'],
    coreStops: ['#252A34', '#181B22', '#0F1116'],
    innerStroke: '#94A3B8',
    specular: '#E2E8F0',
    glyphFill: '#E2E8F0',
    glyphStroke: '#0B0D11',
    labelColor: 'var(--tier-d)',
  },
  SPECIAL: {
    glyph: 'PEAK',
    // Off-meta warm gold & jade maverick crest
    bevelStops: ['#FEF3C7', '#F5C518', '#0F766E', '#062E2A'],
    coreStops: ['#143531', '#0C211E', '#071312'],
    innerStroke: '#FDE047',
    specular: '#FEFCE8',
    glyphFill: '#FEF3C7',
    glyphStroke: '#061816',
    labelColor: 'var(--accent-primary)',
  },
};

export function normalizeTierCrestTier(raw?: string | null): NormalizedTierCrestTier {
  const clean = (raw ?? '').trim().toUpperCase();
  if (clean === 'S') return 'S';
  if (clean === 'A') return 'A';
  if (clean === 'B') return 'B';
  if (clean === 'C') return 'C';
  if (clean === 'D') return 'D';
  if (
    clean === 'SPECIAL' ||
    clean === 'SPICY' ||
    clean === 'DỊ' ||
    clean === 'DI' ||
    clean === 'PEAK' ||
    clean === 'NEW'
  ) {
    return 'SPECIAL';
  }
  return 'B';
}

function resolvePixelSize(size: TierCrestSize | number | undefined): number {
  if (typeof size === 'number') {
    return Number.isFinite(size) ? Math.max(16, Math.round(size)) : SIZE_PX.md;
  }
  if (size && size in SIZE_PX) {
    return SIZE_PX[size];
  }
  return SIZE_PX.md;
}

export const TierCrest: React.FC<TierCrestProps> = ({
  tier,
  size = 'md',
  className,
  showLabel = false,
  label,
  isCurated = false,
  'aria-label': ariaLabel,
  title,
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const normalized = normalizeTierCrestTier(tier);
  const spec = TIER_SPECS[normalized];
  const imgSrc = TIER_IMAGE_SRC[normalized];
  const px = resolvePixelSize(size);

  // Track which imgSrc failed so changing `tier` cleanly retries the new asset without stale error state
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imgError = failedSrc === imgSrc;

  const bevelGradId = `tc-bevel-${uid}`;
  const coreGradId = `tc-core-${uid}`;
  const sheenGradId = `tc-sheen-${uid}`;

  const defaultLabel =
    normalized === 'SPECIAL'
      ? 'PEAK Crest'
      : `Tier ${spec.glyph}`;
  const resolvedAriaLabel =
    ariaLabel ??
    (isCurated ? `${defaultLabel} (Curated)` : defaultLabel);
  const resolvedTitle = title ?? resolvedAriaLabel;

  const glyphFontSize =
    normalized === 'SPECIAL'
      ? 5.8
      : normalized === 'S'
      ? 19
      : 18;

  return (
    <span
      className={cn(
        'relative inline-flex items-center gap-1.5 shrink-0 select-none align-middle',
        className
      )}
      role="img"
      aria-label={resolvedAriaLabel}
      title={resolvedTitle}
      data-tier-crest={normalized}
    >
      <span
        className="relative inline-flex items-center justify-center shrink-0"
        style={{ width: px, height: px }}
        aria-hidden="true"
      >
        {!imgError ? (
          <img
            key={imgSrc}
            src={imgSrc}
            width={px}
            height={px}
            alt=""
            draggable={false}
            decoding="async"
            onError={() => setFailedSrc(imgSrc)}
            className={cn(
              'w-full h-full object-contain select-none block',
              'drop-shadow-[0_1px_2px_rgba(24,24,27,0.28)] contrast-[1.04] saturate-[1.04]',
              'dark:drop-shadow-[0_2px_6px_rgba(0,0,0,0.55)] dark:contrast-100 dark:saturate-100'
            )}
          />
        ) : (
          <svg
            viewBox="0 0 40 40"
            width={px}
            height={px}
            className="w-full h-full shrink-0 block"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={bevelGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={spec.bevelStops[0]} />
                <stop offset="35%" stopColor={spec.bevelStops[1]} />
                <stop offset="72%" stopColor={spec.bevelStops[2]} />
                <stop offset="100%" stopColor={spec.bevelStops[3]} />
              </linearGradient>

              <radialGradient id={coreGradId} cx="44%" cy="32%" r="72%">
                <stop offset="0%" stopColor={spec.coreStops[0]} />
                <stop offset="58%" stopColor={spec.coreStops[1]} />
                <stop offset="100%" stopColor={spec.coreStops[2]} />
              </radialGradient>

              <linearGradient id={sheenGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
                <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.03" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0.28" />
              </linearGradient>
            </defs>

            {normalized === 'S' && (
              <>
                <polygon
                  points="20,1.6 34.8,9.2 37,20 34.8,30.8 20,38.4 5.2,30.8 3,20 5.2,9.2"
                  fill={spec.bevelStops[3]}
                />
                <polygon
                  points="20,2.5 34,9.8 36,20 34,30.2 20,37.5 6,30.2 4,20 6,9.8"
                  fill={`url(#${bevelGradId})`}
                />
                <polygon
                  points="20,5.4 31.2,11.4 33,20 31.2,28.6 20,34.6 8.8,28.6 7,20 8.8,11.4"
                  fill={`url(#${coreGradId})`}
                />
                <polygon
                  points="20,5.4 31.2,11.4 33,20 31.2,28.6 20,34.6 8.8,28.6 7,20 8.8,11.4"
                  fill={`url(#${sheenGradId})`}
                  stroke={spec.innerStroke}
                  strokeOpacity="0.58"
                  strokeWidth="0.9"
                />
                <polyline
                  points="7.2,10.6 20,3.8 32.8,10.6"
                  fill="none"
                  stroke={spec.specular}
                  strokeOpacity="0.82"
                  strokeWidth="1.15"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polygon
                  points="20,1.8 22.3,4.5 20,6.8 17.7,4.5"
                  fill={spec.specular}
                  stroke={spec.bevelStops[3]}
                  strokeWidth="0.6"
                />
                <g stroke={spec.innerStroke} strokeOpacity="0.72" strokeWidth="1" strokeLinecap="round">
                  <path d="M9.8 13.8 L12.2 12.5" />
                  <path d="M30.2 13.8 L27.8 12.5" />
                  <path d="M9.8 26.2 L12.2 27.5" />
                  <path d="M30.2 26.2 L27.8 27.5" />
                </g>
              </>
            )}

            {normalized === 'A' && (
              <>
                <polygon
                  points="12.2,2.6 27.8,2.6 36.8,11.6 36.8,26.6 27.8,37.4 12.2,37.4 3.2,26.6 3.2,11.6"
                  fill={spec.bevelStops[3]}
                />
                <polygon
                  points="12.6,3.4 27.4,3.4 36,12 36,26.2 27.4,36.6 12.6,36.6 4,26.2 4,12"
                  fill={`url(#${bevelGradId})`}
                />
                <polygon
                  points="13.8,6.2 26.2,6.2 33.2,13.2 33.2,25 26.2,33.8 13.8,33.8 6.8,25 6.8,13.2"
                  fill={`url(#${coreGradId})`}
                />
                <polygon
                  points="13.8,6.2 26.2,6.2 33.2,13.2 33.2,25 26.2,33.8 13.8,33.8 6.8,25 6.8,13.2"
                  fill={`url(#${sheenGradId})`}
                  stroke={spec.innerStroke}
                  strokeOpacity="0.52"
                  strokeWidth="0.95"
                />
                <line
                  x1="13.2"
                  y1="4.4"
                  x2="26.8"
                  y2="4.4"
                  stroke={spec.specular}
                  strokeOpacity="0.72"
                  strokeWidth="1.05"
                  strokeLinecap="round"
                />
                <circle cx="5.4" cy="19.1" r="1.05" fill={spec.specular} fillOpacity="0.82" />
                <circle cx="34.6" cy="19.1" r="1.05" fill={spec.specular} fillOpacity="0.82" />
              </>
            )}

            {normalized === 'B' && (
              <>
                <polygon
                  points="5.5,4.2 34.5,4.2 36.2,10.4 33.8,27.5 20,37.4 6.2,27.5 3.8,10.4"
                  fill={spec.bevelStops[3]}
                />
                <polygon
                  points="6.2,5 33.8,5 35.4,10.6 33,26.8 20,36.4 7,26.8 4.6,10.6"
                  fill={`url(#${bevelGradId})`}
                />
                <polygon
                  points="8.4,7.6 31.6,7.6 32.8,11.6 30.6,25.2 20,33.2 9.4,25.2 7.2,11.6"
                  fill={`url(#${coreGradId})`}
                />
                <polygon
                  points="8.4,7.6 31.6,7.6 32.8,11.6 30.6,25.2 20,33.2 9.4,25.2 7.2,11.6"
                  fill={`url(#${sheenGradId})`}
                  stroke={spec.innerStroke}
                  strokeOpacity="0.48"
                  strokeWidth="0.9"
                />
                <polyline
                  points="12.2,27.6 20,32.8 27.8,27.6"
                  fill="none"
                  stroke={spec.specular}
                  strokeOpacity="0.55"
                  strokeWidth="0.95"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <line
                  x1="9.2"
                  y1="5.8"
                  x2="30.8"
                  y2="5.8"
                  stroke={spec.specular}
                  strokeOpacity="0.65"
                  strokeWidth="0.95"
                  strokeLinecap="round"
                />
              </>
            )}

            {normalized === 'C' && (
              <>
                <path
                  d="M7.2 4.6 L32.8 4.6 L34.8 7.4 L34.4 21.8 C34.1 28.8 28 34.2 20 37.2 C12 34.2 5.9 28.8 5.6 21.8 L5.2 7.4 Z"
                  fill={spec.bevelStops[3]}
                />
                <path
                  d="M8 5.4 L32 5.4 L33.8 7.8 L33.4 21.6 C33.1 28.2 27.4 33.2 20 36 C12.6 33.2 6.9 28.2 6.6 21.6 L6.2 7.8 Z"
                  fill={`url(#${bevelGradId})`}
                />
                <path
                  d="M10 8 L30 8 L31.2 9.6 L30.8 21.4 C30.5 26.8 25.8 31 20 33.4 C14.2 31 9.5 26.8 9.2 21.4 L8.8 9.6 Z"
                  fill={`url(#${coreGradId})`}
                />
                <path
                  d="M10 8 L30 8 L31.2 9.6 L30.8 21.4 C30.5 26.8 25.8 31 20 33.4 C14.2 31 9.5 26.8 9.2 21.4 L8.8 9.6 Z"
                  fill={`url(#${sheenGradId})`}
                  stroke={spec.innerStroke}
                  strokeOpacity="0.42"
                  strokeWidth="0.85"
                />
              </>
            )}

            {normalized === 'D' && (
              <>
                <polygon
                  points="9,4.2 31,4.2 35.8,9 35.8,31 31,35.8 9,35.8 4.2,31 4.2,9"
                  fill={spec.bevelStops[3]}
                />
                <polygon
                  points="9.6,5 30.4,5 35,9.6 35,30.4 30.4,35 9.6,35 5,30.4 5,9.6"
                  fill={`url(#${bevelGradId})`}
                />
                <polygon
                  points="11.2,7.5 28.8,7.5 32.5,11.2 32.5,28.8 28.8,32.5 11.2,32.5 7.5,28.8 7.5,11.2"
                  fill={`url(#${coreGradId})`}
                />
                <polygon
                  points="11.2,7.5 28.8,7.5 32.5,11.2 32.5,28.8 28.8,32.5 11.2,32.5 7.5,28.8 7.5,11.2"
                  fill={`url(#${sheenGradId})`}
                  stroke={spec.innerStroke}
                  strokeOpacity="0.34"
                  strokeWidth="0.85"
                />
              </>
            )}

            {normalized === 'SPECIAL' && (
              <>
                <polygon
                  points="20,2 37.5,20 20,38 2.5,20"
                  fill={spec.bevelStops[3]}
                />
                <polygon
                  points="20,3.2 36.2,20 20,36.8 3.8,20"
                  fill={`url(#${bevelGradId})`}
                />
                <polygon
                  points="20,6.2 33.2,20 20,33.8 6.8,20"
                  fill={`url(#${coreGradId})`}
                />
                <polygon
                  points="20,6.2 33.2,20 20,33.8 6.8,20"
                  fill={`url(#${sheenGradId})`}
                  stroke={spec.innerStroke}
                  strokeOpacity="0.55"
                  strokeWidth="0.9"
                />
              </>
            )}

            <text
              x="20"
              y={normalized === 'SPECIAL' ? '20' : '20.6'}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={glyphFontSize}
              fontWeight="900"
              letterSpacing={normalized === 'SPECIAL' ? '-0.02em' : '-0.03em'}
              fill={spec.glyphFill}
              stroke={spec.glyphStroke}
              strokeWidth={normalized === 'SPECIAL' ? '1' : '1.6'}
              paintOrder="stroke fill"
            >
              {spec.glyph}
            </text>
          </svg>
        )}
      </span>

      {isCurated && (
        <span
          className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[var(--accent-primary)] ring-1 ring-[var(--bg-surface)] pointer-events-none"
          aria-hidden="true"
        />
      )}

      {showLabel && (
        <span
          className="text-xs font-extrabold tracking-tight leading-none whitespace-nowrap"
          style={{ color: spec.labelColor }}
        >
          {label ?? defaultLabel}
        </span>
      )}
    </span>
  );
};

export default TierCrest;
