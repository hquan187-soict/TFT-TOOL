'use client';

import React from 'react';
import { usePreferences } from '@/context/PreferencesContext';
import { getPlayerText } from './player-i18n';

export const PlayerPageHeader: React.FC = () => {
  const { language } = usePreferences();

  return (
    <div className="tactical-hatch border-b border-hairline px-2 py-3 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <div className="min-w-0">
        <h1 className="font-headline text-[28px] font-bold leading-none text-on-surface sm:text-4xl">
          {getPlayerText(language, 'page_title')}
        </h1>
        <p className="mt-1 text-sm text-on-surface-muted">
          {getPlayerText(language, 'page_subtitle')}
        </p>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <span className="px-2.5 py-1 rounded-sm bg-[var(--bg-slot)] text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums">
          VN2 · KR · NA1 · EUW1
        </span>
      </div>
    </div>
  );
};
