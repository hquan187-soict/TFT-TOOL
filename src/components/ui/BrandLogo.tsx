'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export type BrandLogoSize = 'sm' | 'md';

export interface BrandLogoProps {
  /** 'md' = 28x28px geometric mark (Navbar), 'sm' = 20x20px geometric mark (Footer) */
  size?: BrandLogoSize;
  className?: string;
  /** Whether to render the TFT.VN wordmark beside the geometric emblem */
  showWordmark?: boolean;
}

const MARK_SIZE_PX: Record<BrandLogoSize, number> = {
  sm: 20,
  md: 28,
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  className,
  showWordmark = true,
}) => {
  const px = MARK_SIZE_PX[size];
  const isSm = size === 'sm';

  return (
    <span
      className={cn(
        'group/brand inline-flex items-center shrink-0 select-none align-middle',
        isSm ? 'gap-1.5' : 'gap-2',
        className
      )}
      aria-label={showWordmark ? undefined : 'TFT.VN'}
    >
      <svg
        width={px}
        height={px}
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <polygon
          points="4,2 26,2 26,22 22,26 2,26 2,6"
          fill="#1E1B18"
          stroke="#4A4642"
          strokeWidth="1.5"
        />
        <polygon
          points="7,7 21,7 21,11 16,11 16,21 12,21 12,11 7,11"
          fill="#C93224"
        />
        <rect x="19" y="18" width="3" height="3" fill="#D9A441" />
      </svg>

      {showWordmark && (
        <span
          className={cn(
            'inline-flex items-baseline font-headline font-bold tracking-tight leading-none whitespace-nowrap text-[var(--text-primary)]',
            isSm ? 'text-xs' : 'text-[18px]'
          )}
        >
          <span>TFT</span>
          <span className="text-[var(--accent-primary)]">.VN</span>
        </span>
      )}
    </span>
  );
};

export default BrandLogo;
