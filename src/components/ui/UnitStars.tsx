import React from 'react';
import { cn } from '@/lib/utils';

// Star tint follows the in-game convention: silver 2★, gold 3★, prismatic 4★.
const STAR_TONE: Record<number, string> = {
  2: 'text-[var(--trait-silver)]',
  3: 'text-[var(--trait-gold)]',
  4: 'text-[var(--trait-prism)]',
};

export interface UnitStarsProps {
  level: number;
  /** Accessible label, e.g. "Tướng 3 sao". */
  label: string;
  className?: string;
}

export const UnitStars: React.FC<UnitStarsProps> = ({ level, label, className }) => (
  <span
    role="img"
    aria-label={label}
    className={cn('inline-flex items-center gap-px', STAR_TONE[level] ?? 'text-[var(--text-muted)]', className)}
  >
    {Array.from({ length: level }, (_, i) => (
      <svg key={i} viewBox="0 0 12 12" fill="currentColor" className="w-2.5 h-2.5 shrink-0" aria-hidden="true">
        <path d="M6 0.8L7.55 3.94L11.02 4.45L8.51 6.89L9.1 10.35L6 8.72L2.9 10.35L3.49 6.89L0.98 4.45L4.45 3.94L6 0.8Z" />
      </svg>
    ))}
  </span>
);

export default UnitStars;
