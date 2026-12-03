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
    'inline-flex h-10 md:h-8 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 text-label font-semibold transition-colors duration-[120ms]',
    active
      ? 'border-[var(--text-muted)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
      : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-container)] hover:text-[var(--text-primary)]',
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
    <div role="group" aria-label={en ? 'Filter by cost' : 'Lọc theo giá'} className={cn('flex flex-wrap items-center gap-1', className)}>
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
