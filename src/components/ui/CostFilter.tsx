'use client';

import React from 'react';
import { cn, getCostBorderColor } from '@/lib/utils';

export type CostFilterValue = 'all' | number;

export interface CostFilterProps {
  value: CostFilterValue;
  onChange: (value: CostFilterValue) => void;
  costs?: readonly number[];
  language: 'vi' | 'en';
  className?: string;
}

/** Chip class shared by the page's other filter toggles, so cost chips sit flush with them. */
export function filterChipClass(active: boolean, className?: string): string {
  return cn(
    'station-button inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border-2 px-2 text-label font-bold transition-colors duration-[120ms]',
    active
      ? 'station-active'
      : 'station-secondary',
    className
  );
}

/** One way to filter by cost everywhere: "All" plus a cost-coloured dot and number per cost. */
export function CostFilter({
  value,
  onChange,
  costs = [1, 2, 3, 4, 5, 7],
  language,
  className,
}: CostFilterProps) {
  const en = language === 'en';
  return (
    <div role="group" aria-label={en ? 'Filter by cost' : 'Lọc theo giá'} className={cn('station-segment flex max-w-full overflow-x-auto scrollbar-none', className)}>
      <button type="button" aria-pressed={value === 'all'} onClick={() => onChange('all')} className={filterChipClass(value === 'all')}>
        {en ? 'All' : 'Tất cả'}
      </button>
      {costs.map((cost) => {
        const label = en ? `${cost} gold` : `${cost} vàng`;
        return (
          <button
            key={cost}
            type="button"
            aria-pressed={value === cost}
            aria-label={label}
            title={label}
            onClick={() => onChange(cost)}
            className={filterChipClass(value === cost, 'min-w-9 tabular-nums')}
          >
            <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: getCostBorderColor(cost) }} />
            {cost}
          </button>
        );
      })}
    </div>
  );
}
