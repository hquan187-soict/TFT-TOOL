'use client';

import React from 'react';
import { PanelLeftClose } from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';
import { cn } from '@/lib/utils';
import { PinnedCompsWidget } from './PinnedCompsWidget';
import { FriendsWatchlistWidget } from './FriendsWatchlistWidget';
import { UnlockGuideWidget } from './UnlockGuideWidget';

export interface LeftWingProps {
  className?: string;
  onCollapse?: () => void;
  showCollapseButton?: boolean;
}

export const LeftWing: React.FC<LeftWingProps> = ({
  className,
  onCollapse,
  showCollapseButton = true,
}) => {
  const { t, toggleLeftWing } = usePreferences();

  const handleCollapse = () => {
    if (onCollapse) {
      onCollapse();
    } else {
      toggleLeftWing();
    }
  };

  return (
    <aside
      aria-label={t('wing_left_title')}
      className={cn(
        'w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3 flex flex-col gap-3',
        className
      )}
    >
      {showCollapseButton && (
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
          <span className="text-[11px] font-bold tracking-tight text-[var(--text-secondary)] truncate">
            {t('wing_left_title')}
          </span>
          <button
            type="button"
            onClick={handleCollapse}
            title={t('wing_collapse')}
            aria-label={t('wing_collapse')}
            className="w-6 h-6 rounded-md inline-flex items-center justify-center shrink-0 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-transparent hover:border-[var(--border-subtle)] transition-colors"
          >
            <PanelLeftClose className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
        </div>
      )}

      <PinnedCompsWidget />

      <div className="h-px bg-[var(--border-subtle)]" role="separator" />

      <UnlockGuideWidget />

      <div className="h-px bg-[var(--border-subtle)]" role="separator" />

      <FriendsWatchlistWidget />
    </aside>
  );
};
