'use client';

import React, { useId, useState } from 'react';
import { cn } from '@/lib/utils';

export type BrandLogoSize = 'sm' | 'md';

export interface BrandLogoProps {
  /** 'md' = 32×32px Pengu mark (Navbar), 'sm' = 22×22px Pengu mark (Footer) */
  size?: BrandLogoSize;
  className?: string;
  /** Whether to render the TFT Tool wordmark beside the Pengu mark */
  showWordmark?: boolean;
}

const MARK_SIZE_PX: Record<BrandLogoSize, number> = {
  sm: 22,
  md: 32,
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  className,
  showWordmark = true,
}) => {
  const [imgError, setImgError] = useState(false);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const px = MARK_SIZE_PX[size];
  const isSm = size === 'sm';

  const crownGradId = `bl-crown-${uid}`;
  const bodyGradId = `bl-body-${uid}`;

  return (
    <span
      className={cn(
        'group/brand inline-flex items-center shrink-0 select-none align-middle',
        isSm ? 'gap-1.5' : 'gap-2',
        className
      )}
      aria-label={showWordmark ? undefined : 'TFT Tool'}
    >
      <span
        className="relative inline-flex items-center justify-center shrink-0"
        style={{ width: px, height: px }}
        aria-hidden="true"
      >
        {!imgError ? (
          <img
            src="/brand/logo-mark.png"
            alt=""
            width={px}
            height={px}
            draggable={false}
            decoding="async"
            onError={() => setImgError(true)}
            className={cn(
              'w-full h-full object-contain select-none block',
              'transition-[filter,transform] duration-200 ease-out',
              'drop-shadow-[0_1px_2px_rgba(24,24,27,0.18)] dark:drop-shadow-[0_1px_3px_rgba(0,0,0,0.45)]',
              'group-hover:drop-shadow-[0_0_8px_rgba(245,196,81,0.42)] group-hover/brand:drop-shadow-[0_0_8px_rgba(245,196,81,0.42)]',
              'dark:group-hover:drop-shadow-[0_0_10px_rgba(245,196,81,0.48)] dark:group-hover/brand:drop-shadow-[0_0_10px_rgba(245,196,81,0.48)]'
            )}
          />
        ) : (
          <svg
            viewBox="0 0 32 32"
            width={px}
            height={px}
            className="w-full h-full block shrink-0"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={crownGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FEF3C7" />
                <stop offset="50%" stopColor="#F5C451" />
                <stop offset="100%" stopColor="#B47D12" />
              </linearGradient>
              <linearGradient id={bodyGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#262C3A" />
                <stop offset="100%" stopColor="#13161E" />
              </linearGradient>
            </defs>
            {/* Pengu silhouette */}
            <circle
              cx="16"
              cy="18"
              r="11"
              fill={`url(#${bodyGradId})`}
              stroke="#B47D12"
              strokeWidth="1.2"
            />
            <ellipse cx="16" cy="20.5" rx="7.2" ry="7.4" fill="#ECEEF2" />
            {/* Eyes */}
            <circle cx="12.8" cy="17.2" r="1.25" fill="#13161E" />
            <circle cx="19.2" cy="17.2" r="1.25" fill="#13161E" />
            {/* Beak */}
            <polygon points="14.2,19.4 17.8,19.4 16,21.6" fill="#F59E0B" />
            {/* Golden 3-point crown */}
            <polygon
              points="9.5,10 11.4,4.2 14.3,7.6 16,3 17.7,7.6 20.6,4.2 22.5,10"
              fill={`url(#${crownGradId})`}
              stroke="#784E07"
              strokeWidth="0.7"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </span>

      {showWordmark && (
        <span
          className={cn(
            'inline-flex items-baseline font-black tracking-tight leading-none whitespace-nowrap',
            isSm ? 'text-xs' : 'text-base'
          )}
        >
          <span className="text-[var(--text-primary)] transition-colors">TFT</span>
          <span className="text-[#B47D12] dark:text-[#F5C451] transition-colors ml-0.5">Tool</span>
        </span>
      )}
    </span>
  );
};

export default BrandLogo;
