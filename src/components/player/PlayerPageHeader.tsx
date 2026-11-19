'use client';

import React from 'react';
import { usePreferences } from '@/context/PreferencesContext';
import { getPlayerText } from './player-i18n';

export const PlayerPageHeader: React.FC = () => {
  const { language } = usePreferences();

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <div className="min-w-0">
        <h1 className="text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight truncate">
          {getPlayerText(language, 'page_title')}
        </h1>
        <p className="text-xs text-[var(--text-secondary)] truncate">
          {getPlayerText(language, 'page_subtitle')}
        </p>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <span className="px-2.5 py-1 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums">
          VN2 · KR · NA1 · EUW1
        </span>
      </div>
    </div>
  );
};
