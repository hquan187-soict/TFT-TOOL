'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { Cat } from '@/components/ui/StationArt';
import { buttonClass } from '@/components/ui/Button';
import { usePreferences } from '@/context/PreferencesContext';

export interface RootErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function RootError({ error, reset }: RootErrorProps) {
  const { t } = usePreferences();

  useEffect(() => {
    console.error('[TFT Tool] Unhandled route error:', error);
  }, [error]);

  return (
    <div className="mx-auto my-12 max-w-lg space-y-5 text-center">
      <Cat />
      <h1 className="text-h2 font-extrabold">{t('page_failed')}</h1>
      {error.digest && <p className="break-all text-label text-text-muted">{t('error_reference')} · {error.digest}</p>}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button type="button" onClick={reset} className={buttonClass({ variant: 'primary', size: 'lg' })}>
          {t('retry_action')}
        </button>
        <Link href="/" className={buttonClass({ variant: 'secondary', size: 'lg' })}>
          {t('nav_home')}
        </Link>
      </div>
    </div>
  );
}
