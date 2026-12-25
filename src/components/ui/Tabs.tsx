'use client';

import React, { useEffect, useRef } from 'react';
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
  variant?: 'underline' | 'segmented' | 'ticket';
  /** Stretch tabs to equal widths across the container. */
  fill?: boolean;
  className?: string;
}

/**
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
  const activeIndex = items.findIndex(item => item.value === value);
  useEffect(() => {
    const tab = refs.current[activeIndex];
    const strip = tab?.parentElement;
    if (!tab || !strip) return;
    // Only move the strip. Scrolling the page would hide the header on deep links.
    const observer = new ResizeObserver(() => {
      const offset = tab.getBoundingClientRect().left - strip.getBoundingClientRect().left;
      if (offset < 0 || offset + tab.offsetWidth > strip.clientWidth) {
        strip.scrollLeft += offset - (strip.clientWidth - tab.offsetWidth) / 2;
      }
    });
    observer.observe(strip);
    observer.observe(tab);
    return () => observer.disconnect();
  }, [activeIndex]);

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
        'flex max-w-full items-stretch overflow-x-auto scrollbar-none',
        fill && 'w-full',
        variant === 'ticket' ? 'stage-tickets' : isUnderline ? 'gap-1.5' : 'station-segment',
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
            className={variant === 'ticket' ? 'ticket font-bold' : cn(
              'station-tab inline-flex items-center justify-center gap-1.5 whitespace-nowrap font-bold px-2.5 hover:bg-[var(--bg-highest)]',
              fill ? 'flex-1 min-w-max' : 'shrink-0',
              isUnderline ? 'min-h-[44px] rounded-md border-2 border-[var(--edge)] bg-[var(--bg-surface)] text-body' : 'text-label rounded-none',
              !active && 'text-[var(--text-secondary)]'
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
