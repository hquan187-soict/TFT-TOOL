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
    <footer className="relative z-10 w-full bg-[var(--header-bg)] border-t border-[var(--divider-hairline)] py-3.5 safe-area-footer text-[11px] text-[var(--text-muted)]">
      <div className="max-w-[1360px] mx-auto px-4 lg:px-6 flex flex-col gap-2">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-1.5">
          <div className="flex items-center gap-2">
            <BrandLogo size="sm" />
            <span className="font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
              {t('nav_set_patch', { set: setNumber, patch: cleanPatch })}
            </span>
          </div>
          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            Riot Games API · CommunityDragon
          </span>
        </div>
        <p className="text-[11px] leading-relaxed text-[var(--text-muted)] text-center sm:text-left">
          TFT.VN isn&apos;t endorsed by Riot Games and doesn&apos;t reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
        </p>
      </div>
    </footer>
  );
};
