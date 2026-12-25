'use client';

import React from 'react';
import Link from 'next/link';
import { Cat } from '@/components/ui/StationArt';
import { buttonClass } from '@/components/ui/Button';
import { usePreferences } from '@/context/PreferencesContext';

export default function NotFoundPage() {
  const { t } = usePreferences();

  return (
    <div className="mx-auto my-12 max-w-lg space-y-5 text-center">
      <Cat />
      <h1 className="text-h2 font-extrabold">{t('page_missing')}</h1>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link href="/" className={buttonClass({ variant: 'primary', size: 'lg' })}>
          {t('nav_home')}
        </Link>
        <Link href="/tier-list" className={buttonClass({ variant: 'secondary', size: 'lg' })}>
          {t('nav_tier_list')}
        </Link>
      </div>
    </div>
  );
}
