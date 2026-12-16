'use client';

import React from 'react';
import { usePreferences } from '@/context/PreferencesContext';
import { BrandLogo } from '@/components/ui/BrandLogo';

export interface FooterProps {
  setNumber: string;
  cleanPatch: string;
}

export const Footer: React.FC<FooterProps> = ({ setNumber, cleanPatch }) => {
  const { t, language } = usePreferences();

  return (
    <footer className="relative z-10 w-full border-t border-[var(--border-subtle)] pt-4 pb-4 lg:pb-[max(1rem,env(safe-area-inset-bottom,0px))] text-caption text-[var(--text-muted)]">
      <div className="max-w-[1440px] mx-auto px-4 lg:px-6 flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <div className="flex items-center gap-2">
            <BrandLogo size="sm" />
            <span className="tabular-nums text-[var(--text-secondary)]">
              {t('nav_set_patch', { set: setNumber, patch: cleanPatch })}
            </span>
          </div>
          <span>Riot Games API · CommunityDragon</span>
        </div>
        <p className="max-w-[58ch] leading-relaxed">
          {language === 'vi'
            ? 'TFT Tool không được Riot Games bảo trợ và không phản ánh quan điểm của Riot Games hay bất kỳ ai chính thức tham gia sản xuất hoặc quản lý các sản phẩm của Riot Games. Riot Games và các sản phẩm liên quan là nhãn hiệu hoặc nhãn hiệu đã đăng ký của Riot Games, Inc.'
            : "TFT Tool isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc."}
        </p>
      </div>
    </footer>
  );
};
