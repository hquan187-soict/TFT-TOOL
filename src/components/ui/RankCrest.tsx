'use client';

import React, { useId } from 'react';
import { cn } from '@/lib/utils';

export type RankTier =
  | 'CHALLENGER'
  | 'GRANDMASTER'
  | 'MASTER'
  | 'DIAMOND'
  | 'EMERALD'
  | 'PLATINUM'
  | 'GOLD'
  | 'SILVER'
  | 'BRONZE'
  | 'IRON'
  | 'UNRANKED';

export type RankCrestSize = 'xs' | 'sm' | 'md' | 'lg';

export interface RankCrestProps {
  /** Riot ranked tier string (case-insensitive; e.g. 'CHALLENGER', 'Diamond', 'UNRANKED') */
  tier?: RankTier | string | null;
  /** Alias for `tier` for seamless integration across components */
  rank?: RankTier | string | null;
  /** Preset size ('xs'=18px, 'sm'=24px, 'md'=32px, 'lg'=44px) or explicit px number */
  size?: RankCrestSize | number;
  className?: string;
  title?: string;
  'aria-label'?: string;
}

const SIZE_PX: Record<RankCrestSize, number> = {
  xs: 18,
  sm: 24,
  md: 32,
  lg: 44,
};

const RANK_LABELS: Record<RankTier, string> = {
  CHALLENGER: 'Challenger',
  GRANDMASTER: 'Grandmaster',
  MASTER: 'Master',
  DIAMOND: 'Diamond',
  EMERALD: 'Emerald',
  PLATINUM: 'Platinum',
  GOLD: 'Gold',
  SILVER: 'Silver',
  BRONZE: 'Bronze',
  IRON: 'Iron',
  UNRANKED: 'Unranked',
};

export function normalizeRankTier(raw?: string | null): RankTier {
  const clean = (raw ?? '').trim().toUpperCase();
  if (!clean) return 'UNRANKED';

  if (clean.includes('CHALLENGER') || clean.includes('THÁCH ĐẤU') || clean.includes('THACH DAU')) {
    return 'CHALLENGER';
  }
  if (clean.includes('GRANDMASTER') || clean.includes('ĐẠI CAO THỦ') || clean.includes('DAI CAO THU')) {
    return 'GRANDMASTER';
  }
  if (clean.includes('MASTER') || clean.includes('CAO THỦ') || clean.includes('CAO THU')) {
    return 'MASTER';
  }
  if (clean.includes('DIAMOND') || clean.includes('KIM CƯƠNG') || clean.includes('KIM CUONG')) {
    return 'DIAMOND';
  }
  if (clean.includes('EMERALD') || clean.includes('LỤC BẢO') || clean.includes('LUC BAO')) {
    return 'EMERALD';
  }
  if (clean.includes('PLATINUM') || clean.includes('BẠCH KIM') || clean.includes('BACH KIM')) {
    return 'PLATINUM';
  }
  if (clean.includes('GOLD') || clean === 'VÀNG' || clean === 'VANG') {
    return 'GOLD';
  }
  if (clean.includes('SILVER') || clean === 'BẠC' || clean === 'BAC') {
    return 'SILVER';
  }
  if (clean.includes('BRONZE') || clean === 'ĐỒNG' || clean === 'DONG') {
    return 'BRONZE';
  }
  if (clean.includes('IRON') || clean === 'SẮT' || clean === 'SAT') {
    return 'IRON';
  }
  return 'UNRANKED';
}

function resolvePixelSize(size: RankCrestSize | number | undefined): number {
  if (typeof size === 'number') {
    return Number.isFinite(size) ? Math.max(14, Math.round(size)) : SIZE_PX.md;
  }
  if (size && size in SIZE_PX) {
    return SIZE_PX[size];
  }
  return SIZE_PX.md;
}

export const RankCrest: React.FC<RankCrestProps> = ({
  tier,
  rank,
  size = 'md',
  className,
  title,
  'aria-label': ariaLabel,
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const resolvedRank = normalizeRankTier(tier ?? rank);
  const px = resolvePixelSize(size);
  const defaultLabel = RANK_LABELS[resolvedRank];
  const resolvedAriaLabel = ariaLabel ?? defaultLabel;
  const resolvedTitle = title ?? resolvedAriaLabel;

  const metalId = `rc-metal-${uid}`;
  const wingId = `rc-wing-${uid}`;
  const gemId = `rc-gem-${uid}`;
  const facetId = `rc-facet-${uid}`;

  return (
    <span
      className={cn('inline-flex items-center justify-center shrink-0 select-none', className)}
      role="img"
      aria-label={resolvedAriaLabel}
      title={resolvedTitle}
      data-rank-crest={resolvedRank}
    >
      <svg
        viewBox="0 0 40 40"
        width={px}
        height={px}
        className="block shrink-0"
        aria-hidden="true"
      >
        {resolvedRank === 'CHALLENGER' && (
          <>
            <defs>
              <linearGradient id={metalId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FEF3C7" />
                <stop offset="35%" stopColor="#F5C518" />
                <stop offset="75%" stopColor="#B45309" />
                <stop offset="100%" stopColor="#451A03" />
              </linearGradient>
              <linearGradient id={wingId} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FDE68A" />
                <stop offset="55%" stopColor="#D97706" />
                <stop offset="100%" stopColor="#78350F" />
              </linearGradient>
              <linearGradient id={gemId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#CCFBF1" />
                <stop offset="40%" stopColor="#2DD4BF" />
                <stop offset="100%" stopColor="#0F766E" />
              </linearGradient>
            </defs>
            {/* Dark outer contour for crispness on Light & Dark */}
            <path
              d="M20 3.2 L23.4 9.5 L26.8 6.4 L27.6 13.8 L37.8 10.6 L33.8 18.6 L36.6 21.8 L29.4 25.8 L26.8 33.4 L20 37.8 L13.2 33.4 L10.6 25.8 L3.4 21.8 L6.2 18.6 L2.2 10.6 L12.4 13.8 L13.2 6.4 L16.6 9.5 Z"
              fill="#2B1605"
            />
            {/* Sweeping twin gold wings */}
            <polygon points="13.2,16.5 3.4,11.6 7.4,18.2 4.6,21.2 12.6,24.4" fill={`url(#${wingId})`} />
            <polygon points="26.8,16.5 36.6,11.6 32.6,18.2 35.4,21.2 27.4,24.4" fill={`url(#${wingId})`} />
            {/* 3-Point celestial crown */}
            <polygon
              points="13.4,14.5 13.8,7.6 17.5,11.4 20,4.6 22.5,11.4 26.2,7.6 26.6,14.5"
              fill={`url(#${metalId})`}
            />
            {/* Central hexagonal shield bezel */}
            <polygon
              points="20,11.5 29.2,16.8 27.6,29.5 20,36.6 12.4,29.5 10.8,16.8"
              fill={`url(#${metalId})`}
            />
            {/* Dark enamel recess */}
            <polygon
              points="20,14.2 26.8,18.2 25.5,27.8 20,33.6 14.5,27.8 13.2,18.2"
              fill="#0A2220"
            />
            {/* Faceted teal-aqua core diamond */}
            <polygon points="20,16 25.4,22 20,30.8 14.6,22" fill={`url(#${gemId})`} />
            {/* Light/shadow crystal facets */}
            <polygon points="20,16 25.4,22 20,22.4" fill="#E6FFFA" fillOpacity="0.45" />
            <polygon points="20,22.4 25.4,22 20,30.8" fill="#064E3B" fillOpacity="0.45" />
            {/* Crown top specular pip */}
            <polygon points="20,4.6 21.4,7.4 20,9.4 18.6,7.4" fill="#FFFBEB" />
          </>
        )}

        {resolvedRank === 'GRANDMASTER' && (
          <>
            <defs>
              <linearGradient id={metalId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FDE68A" />
                <stop offset="40%" stopColor="#D97706" />
                <stop offset="80%" stopColor="#991B1B" />
                <stop offset="100%" stopColor="#3B0712" />
              </linearGradient>
              <linearGradient id={wingId} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FDA4AF" />
                <stop offset="45%" stopColor="#E11D48" />
                <stop offset="100%" stopColor="#6B0F24" />
              </linearGradient>
              <linearGradient id={gemId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFE4E6" />
                <stop offset="42%" stopColor="#F43F5E" />
                <stop offset="100%" stopColor="#881337" />
              </linearGradient>
            </defs>
            {/* Outer dark backing */}
            <path
              d="M20 3.5 L23.2 9.6 L27.6 5.2 L28.2 14 L37.2 8.2 L33.6 18.8 L35.6 23.2 L28.8 27.2 L26.4 33.4 L20 37.6 L13.6 33.4 L11.2 27.2 L4.4 23.2 L6.4 18.8 L2.8 8.2 L11.8 14 L12.4 5.2 L16.8 9.6 Z"
              fill="#28070F"
            />
            {/* Horned vanguard side blades */}
            <polygon points="12.5,15.6 4.2,9.6 7.8,19 5.4,22.8 12.2,26" fill={`url(#${wingId})`} />
            <polygon points="27.5,15.6 35.8,9.6 32.2,19 34.6,22.8 27.8,26" fill={`url(#${wingId})`} />
            {/* Horned vanguard crown */}
            <polygon
              points="13.2,14.8 13,6.6 17.6,11.2 20,4.8 22.4,11.2 27,6.6 26.8,14.8"
              fill={`url(#${metalId})`}
            />
            {/* Crimson-gold shield body */}
            <polygon
              points="20,12 29.2,17.2 27,29.6 20,36.2 13,29.6 10.8,17.2"
              fill={`url(#${metalId})`}
            />
            <polygon
              points="20,14.6 26.4,18.4 24.8,27.8 20,33.2 15.2,27.8 13.6,18.4"
              fill="#2B0610"
            />
            {/* Faceted ruby core */}
            <polygon points="20,16.4 24.8,22.2 20,30.2 15.2,22.2" fill={`url(#${gemId})`} />
            <polygon points="20,16.4 24.8,22.2 20,22.6" fill="#FFF1F2" fillOpacity="0.4" />
            <polygon points="20,22.6 24.8,22.2 20,30.2" fill="#4C0519" fillOpacity="0.48" />
          </>
        )}

        {resolvedRank === 'MASTER' && (
          <>
            <defs>
              <linearGradient id={metalId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F5D0FE" />
                <stop offset="35%" stopColor="#C084FC" />
                <stop offset="75%" stopColor="#7E22CE" />
                <stop offset="100%" stopColor="#2E1065" />
              </linearGradient>
              <linearGradient id={wingId} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FDE68A" />
                <stop offset="60%" stopColor="#D97706" />
                <stop offset="100%" stopColor="#581C87" />
              </linearGradient>
              <linearGradient id={gemId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FAE8FF" />
                <stop offset="45%" stopColor="#A855F7" />
                <stop offset="100%" stopColor="#4C1D95" />
              </linearGradient>
            </defs>
            {/* Outer dark backing */}
            <path
              d="M20 3.8 L24.2 11.4 L35.6 9.8 L32.2 20.6 L33.8 25 L27.6 29.8 L20 37.2 L12.4 29.8 L6.2 25 L7.8 20.6 L4.4 9.8 L15.8 11.4 Z"
              fill="#1E083D"
            />
            {/* Twin royal upward prongs */}
            <polygon points="13.4,15 5.6,11.2 8.8,20.2 6.8,24.4 13,27" fill={`url(#${wingId})`} />
            <polygon points="26.6,15 34.4,11.2 31.2,20.2 33.2,24.4 27,27" fill={`url(#${wingId})`} />
            {/* Central amethyst crest */}
            <polygon
              points="20,5 28.4,15.6 26.8,29 20,36 13.2,29 11.6,15.6"
              fill={`url(#${metalId})`}
            />
            <polygon
              points="20,8.2 25.8,16.4 24.4,27.2 20,32.6 15.6,27.2 14.2,16.4"
              fill="#1E0938"
            />
            <polygon points="20,11 24.4,19.4 20,29.6 15.6,19.4" fill={`url(#${gemId})`} />
            <polygon points="20,11 24.4,19.4 20,19.8" fill="#FAF5FF" fillOpacity="0.48" />
          </>
        )}

        {resolvedRank === 'DIAMOND' && (
          <>
            <defs>
              <linearGradient id={metalId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F8FAFC" />
                <stop offset="38%" stopColor="#93C5FD" />
                <stop offset="78%" stopColor="#2563EB" />
                <stop offset="100%" stopColor="#172554" />
              </linearGradient>
              <linearGradient id={gemId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#E0F2FE" />
                <stop offset="45%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#1D4ED8" />
              </linearGradient>
            </defs>
            {/* Outer sapphire-ice diamond shield */}
            <polygon
              points="20,2.8 34.4,13.6 29.2,28.8 20,37.2 10.8,28.8 5.6,13.6"
              fill="#0F172A"
            />
            <polygon
              points="20,3.8 33.4,14 28.4,28.2 20,36.2 11.6,28.2 6.6,14"
              fill={`url(#${metalId})`}
            />
            <polygon
              points="20,7.2 29.8,15.2 25.8,26.6 20,32.8 14.2,26.6 10.2,15.2"
              fill="#0D1E45"
            />
            {/* Faceted diamond jewel */}
            <polygon
              points="20,9.2 27.8,16 24.4,25.4 20,30.6 15.6,25.4 12.2,16"
              fill={`url(#${gemId})`}
            />
            {/* Crisp internal crystal facet planes */}
            <polygon points="20,9.2 27.8,16 20,18.2 12.2,16" fill="#F0F9FF" fillOpacity="0.48" />
            <polygon points="20,18.2 27.8,16 24.4,25.4 20,30.6" fill="#1E40AF" fillOpacity="0.34" />
            <polyline
              points="12.6,16.2 20,18.2 27.4,16.2"
              fill="none"
              stroke="#E0F2FE"
              strokeOpacity="0.65"
              strokeWidth="0.85"
            />
          </>
        )}

        {resolvedRank === 'EMERALD' && (
          <>
            <defs>
              <linearGradient id={metalId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FEF3C7" />
                <stop offset="35%" stopColor="#34D399" />
                <stop offset="78%" stopColor="#047857" />
                <stop offset="100%" stopColor="#022C22" />
              </linearGradient>
              <linearGradient id={gemId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#D1FAE5" />
                <stop offset="45%" stopColor="#10B981" />
                <stop offset="100%" stopColor="#065F46" />
              </linearGradient>
            </defs>
            {/* Octagonal emerald-crown shield */}
            <polygon
              points="13.5,4.2 20,2.5 26.5,4.2 35,12.8 33.4,26.8 20,37.4 6.6,26.8 5,12.8"
              fill="#04241B"
            />
            <polygon
              points="13.8,5.2 20,3.6 26.2,5.2 34,13.2 32.4,26.2 20,36.2 7.6,26.2 6,13.2"
              fill={`url(#${metalId})`}
            />
            <polygon
              points="14.8,8.2 25.2,8.2 30.8,14.2 29.6,24.6 20,32.6 10.4,24.6 9.2,14.2"
              fill="#04241C"
            />
            {/* Emerald-cut inner table gem */}
            <polygon
              points="15.6,10.2 24.4,10.2 28.8,14.8 27.8,23.6 20,30.2 12.2,23.6 11.2,14.8"
              fill={`url(#${gemId})`}
            />
            <polygon
              points="16.8,13 23.2,13 25.4,15.6 24.8,21.8 20,26 15.2,21.8 14.6,15.6"
              fill="#A7F3D0"
              fillOpacity="0.28"
              stroke="#D1FAE5"
              strokeOpacity="0.6"
              strokeWidth="0.8"
            />
          </>
        )}

        {resolvedRank === 'PLATINUM' && (
          <>
            <defs>
              <linearGradient id={metalId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F0FDFA" />
                <stop offset="40%" stopColor="#5EEAD4" />
                <stop offset="78%" stopColor="#0D9488" />
                <stop offset="100%" stopColor="#134E4A" />
              </linearGradient>
              <linearGradient id={gemId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#CCFBF1" />
                <stop offset="50%" stopColor="#14B8A6" />
                <stop offset="100%" stopColor="#115E59" />
              </linearGradient>
            </defs>
            {/* Sleek winged platinum chevron shield */}
            <polygon
              points="6,9.2 15,12.6 20,5 25,12.6 34,9.2 32.4,25.4 20,36.6 7.6,25.4"
              fill="#0A2926"
            />
            <polygon
              points="7.2,10.6 15.4,13.6 20,6.6 24.6,13.6 32.8,10.6 31.4,24.8 20,35.4 8.6,24.8"
              fill={`url(#${metalId})`}
            />
            <polygon
              points="10.4,13.4 16.4,15.4 20,10.2 23.6,15.4 29.6,13.4 28.4,23.6 20,31.6 11.6,23.6"
              fill="#0B2725"
            />
            <polygon
              points="13.4,16 20,12.8 26.6,16 25.8,22.8 20,28.8 14.2,22.8"
              fill={`url(#${gemId})`}
            />
            <polyline
              points="14.2,22.4 20,27.2 25.8,22.4"
              fill="none"
              stroke="#CCFBF1"
              strokeOpacity="0.6"
              strokeWidth="0.9"
            />
          </>
        )}

        {resolvedRank === 'GOLD' && (
          <>
            <defs>
              <linearGradient id={metalId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FEF9C3" />
                <stop offset="42%" stopColor="#F5C518" />
                <stop offset="80%" stopColor="#B45309" />
                <stop offset="100%" stopColor="#451A03" />
              </linearGradient>
            </defs>
            <polygon
              points="20,4 32.5,9.8 31.2,25.2 20,36.2 8.8,25.2 7.5,9.8"
              fill="#331703"
            />
            <polygon
              points="20,5.2 31.4,10.4 30.2,24.6 20,35 9.8,24.6 8.6,10.4"
              fill={`url(#${metalId})`}
            />
            <polygon
              points="20,8.2 28.4,12.2 27.4,23.2 20,31.2 12.6,23.2 11.6,12.2"
              fill="#2E1B05"
            />
            <polygon points="20,10.5 26,14 25.2,22.2 20,28.6" fill="#D97706" fillOpacity="0.85" />
            <polygon points="20,10.5 14,14 14.8,22.2 20,28.6" fill="#FDE047" fillOpacity="0.9" />
          </>
        )}

        {resolvedRank === 'SILVER' && (
          <>
            <defs>
              <linearGradient id={metalId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F8FAFC" />
                <stop offset="45%" stopColor="#CBD5E1" />
                <stop offset="85%" stopColor="#64748B" />
                <stop offset="100%" stopColor="#1E293B" />
              </linearGradient>
            </defs>
            <polygon
              points="8.5,7.2 31.5,7.2 32.4,24.2 20,35.6 7.6,24.2"
              fill="#1E293B"
            />
            <polygon
              points="9.6,8.2 30.4,8.2 31.2,23.6 20,34.4 8.8,23.6"
              fill={`url(#${metalId})`}
            />
            <polygon
              points="12.2,11 27.8,11 28.4,22.4 20,30.8 11.6,22.4"
              fill="#273244"
            />
            <polygon points="20,13 25.4,13 25.8,21.4 20,27.8" fill="#64748B" />
            <polygon points="20,13 14.6,13 14.2,21.4 20,27.8" fill="#E2E8F0" />
          </>
        )}

        {resolvedRank === 'BRONZE' && (
          <>
            <defs>
              <linearGradient id={metalId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFEDD5" />
                <stop offset="42%" stopColor="#D97706" />
                <stop offset="82%" stopColor="#92400E" />
                <stop offset="100%" stopColor="#451A03" />
              </linearGradient>
            </defs>
            <polygon
              points="8.5,8 31.5,8 31.8,24.2 20,35.2 8.2,24.2"
              fill="#2E1103"
            />
            <polygon
              points="9.5,9 30.5,9 30.8,23.6 20,34 9.2,23.6"
              fill={`url(#${metalId})`}
            />
            <polygon
              points="12.2,11.8 27.8,11.8 28,22.4 20,30.4 12,22.4"
              fill="#291206"
            />
            <polygon points="20,14 25,14 25.2,21.4 20,27.4" fill="#92400E" />
            <polygon points="20,14 15,14 14.8,21.4 20,27.4" fill="#F59E0B" />
          </>
        )}

        {resolvedRank === 'IRON' && (
          <>
            <defs>
              <linearGradient id={metalId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#CBD5E1" />
                <stop offset="45%" stopColor="#64748B" />
                <stop offset="85%" stopColor="#334155" />
                <stop offset="100%" stopColor="#0F172A" />
              </linearGradient>
            </defs>
            <polygon
              points="10,7.5 30,7.5 32.5,24 20,34.8 7.5,24"
              fill="#0F172A"
            />
            <polygon
              points="11,8.5 29,8.5 31.4,23.4 20,33.6 8.6,23.4"
              fill={`url(#${metalId})`}
            />
            <polygon
              points="13.5,11.4 26.5,11.4 28.4,22.2 20,30 11.6,22.2"
              fill="#1E293B"
            />
            <line
              x1="20"
              y1="13"
              x2="20"
              y2="28"
              stroke="#94A3B8"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </>
        )}

        {resolvedRank === 'UNRANKED' && (
          <>
            <defs>
              <linearGradient id={metalId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#CBD5E1" />
                <stop offset="48%" stopColor="#64748B" />
                <stop offset="100%" stopColor="#334155" />
              </linearGradient>
              <linearGradient id={facetId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#475569" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#0F172A" stopOpacity="0.65" />
              </linearGradient>
            </defs>
            {/* Brushed slate / iron ring + recessed hex core */}
            <circle cx="20" cy="20" r="14.5" fill="#1E293B" />
            <circle cx="20" cy="20" r="13.6" fill={`url(#${metalId})`} />
            <circle cx="20" cy="20" r="10.2" fill="#171C26" />
            <circle cx="20" cy="20" r="10.2" fill={`url(#${facetId})`} />
            <polygon
              points="20,12.8 26.2,16.4 26.2,23.6 20,27.2 13.8,23.6 13.8,16.4"
              fill="none"
              stroke="#94A3B8"
              strokeOpacity="0.55"
              strokeWidth="1.2"
            />
            <circle cx="20" cy="20" r="2.2" fill="#94A3B8" fillOpacity="0.7" />
          </>
        )}
      </svg>
    </span>
  );
};

export default RankCrest;
