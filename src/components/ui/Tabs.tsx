'use client';

import React, { useRef } from 'react';
import { cn } from '@/lib/utils';

export interface TabItem<T extends string> {
  value: T;
  label: React.ReactNode;
  /** Secondary figure after the label, e.g. an item count or level range. */
  meta?: React.ReactNode;
  /** Native tooltip, e.g. the full name behind a short label. */
  title?: string;
}

export interface TabsProps<T extends string> {
  items: readonly TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  /** `underline` for page/section tabs, `segmented` for small view switches. */
  variant?: 'underline' | 'segmented';
  /** Stretch tabs to equal widths across the container. */
  fill?: boolean;
  className?: string;
}

/**
 * The one tab style: a 2px season-accent underline, or a segmented control.
 * Arrow keys, Home and End move between tabs (roving tabindex, automatic activation).
 */
export function Tabs<T extends string>({
  items,
  value,
  onChange,
  ariaLabel,
  variant = 'underline',
  fill = false,
  className,
}: TabsProps<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const isUnderline = variant === 'underline';

  const handleKeyDown = (event: React.KeyboardEvent, index: number) => {
    const last = items.length - 1;
    const next =
      event.key === 'ArrowRight' ? (index === last ? 0 : index + 1)
      : event.key === 'ArrowLeft' ? (index === 0 ? last : index - 1)
      : event.key === 'Home' ? 0
      : event.key === 'End' ? last
      : -1;
    if (next < 0) return;
    event.preventDefault();
    refs.current[next]?.focus();
    onChange(items[next].value);
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        fill ? 'grid grid-flow-col auto-cols-fr' : 'flex items-center',
        isUnderline
          ? cn('overflow-x-auto scrollbar-none', !fill && 'gap-5 sm:gap-6')
          : 'inline-flex gap-0.5 p-0.5 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)]',
        className
      )}
    >
      {items.map((item, index) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            ref={(el) => {
              refs.current[index] = el;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            title={item.title}
            onClick={() => onChange(item.value)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 whitespace-nowrap font-semibold transition-colors duration-[120ms] cursor-pointer',
              isUnderline
                ? cn(
                    'h-10 rounded-none border-b-2 text-body-sm',
                    fill ? 'px-2' : 'px-0.5',
                    active
                      ? 'border-[var(--season-accent)] text-[var(--text-primary)]'
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  )
                : cn(
                    'h-10 md:h-7 px-2.5 rounded-sm text-label',
                    active
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  )
            )}
          >
            {item.label}
            {item.meta !== undefined && (
              <span
                className={cn(
                  'text-caption font-medium tabular-nums',
                  active ? 'text-[var(--text-secondary)]' : 'text-[var(--text-muted)]'
                )}
              >
                {item.meta}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default Tabs;
