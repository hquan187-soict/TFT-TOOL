'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export interface DeltaBadgeProps {
  delta: number | null | undefined;
  size?: 'sm' | 'md';
  className?: string;
}

interface DeltaVisualConfig {
  label: string;
  style: React.CSSProperties;
}

function resolveDeltaVisual(delta: number | null | undefined): DeltaVisualConfig {
  if (delta === null || delta === undefined || !Number.isFinite(delta)) {
    return {
      label: '—',
      style: {
        color: 'var(--text-muted)',
        backgroundColor: 'var(--bg-slot)',
        borderColor: 'var(--border-subtle)',
      },
    };
  }

  const normalized = Math.abs(delta) < 0.005 ? 0 : delta;
  const label =
    normalized > 0
      ? `+${normalized.toFixed(2)}`
      : normalized === 0
      ? '0.00'
      : normalized.toFixed(2);

  if (delta <= -0.02) {
    return {
      label,
      style: {
        color: 'var(--delta-good)',
        backgroundColor: 'color-mix(in srgb, var(--delta-good) 12%, transparent)',
        borderColor: 'color-mix(in srgb, var(--delta-good) 32%, transparent)',
      },
    };
  }

  if (delta > 0.02) {
    return {
      label,
      style: {
        color: 'var(--delta-bad)',
        backgroundColor: 'color-mix(in srgb, var(--delta-bad) 12%, transparent)',
        borderColor: 'color-mix(in srgb, var(--delta-bad) 32%, transparent)',
      },
    };
  }

  return {
    label,
    style: {
      color: 'var(--text-secondary)',
      backgroundColor: 'var(--bg-slot)',
      borderColor: 'var(--border-subtle)',
    },
  };
}

/**
 * Compact monospace placement-delta badge (negative = better than lobby mean).
 */
export const DeltaBadge: React.FC<DeltaBadgeProps> = ({
  delta,
  size = 'sm',
  className,
}) => {
  const { label, style } = resolveDeltaVisual(delta);

  return (
    <span
      className={cn(
        'inline-flex items-center justify-center min-w-[56px] rounded-[2px] border font-mono font-semibold tabular-nums leading-none tracking-tight select-none whitespace-nowrap',
        size === 'md' ? 'px-2 py-1 text-xs' : 'px-1.5 py-0.5 text-[11px]',
        className
      )}
      style={style}
      title={`Delta: ${label}`}
      aria-label={`Delta ${label}`}
    >
      {label}
    </span>
  );
};

export default DeltaBadge;
