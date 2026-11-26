'use client';

import React from 'react';
import { usePreferences } from '@/context/PreferencesContext';
import { BrandLogo } from '@/components/ui/BrandLogo';

export interface FooterProps {
  setNumber: string;
  cleanPatch: string;
}

export const Footer: React.FC<FooterProps> = ({ setNumber, cleanPatch }) => {
  const { t } = usePreferences();

  return (
    <footer className="relative z-10 w-full bg-[var(--header-bg)] backdrop-blur-md border-t border-[var(--divider-hairline)] py-3 safe-area-footer text-[11px] text-[var(--text-muted)]">
      <div className="max-w-[1720px] mx-auto px-4 sm:px-6 flex flex-col gap-1.5">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-1.5">
          <span className="font-medium tabular-nums">
            TFT Tool — {t('nav_set_patch', { set: setNumber, patch: cleanPatch })}
          </span>
          <span>Riot Games API &amp; CommunityDragon</span>
        </div>
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-2 sm:gap-3">
          <BrandLogo
            size="sm"
            className="shrink-0 opacity-90 hover:opacity-100 transition-opacity sm:mt-0.5"
          />
          <p className="text-[11px] leading-relaxed text-[var(--text-muted)] text-center sm:text-left">
            TFT Tool isn&apos;t endorsed by Riot Games and doesn&apos;t reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
          </p>
        </div>
      </div>
    </footer>
  );
};
