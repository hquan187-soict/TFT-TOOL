'use client';

import React from 'react';
import { usePreferences } from '@/context/PreferencesContext';
import { PageHeader } from '@/components/ui/PageHeader';
import { getPlayerText } from './player-i18n';

export const PlayerPageHeader: React.FC = () => {
  const { language } = usePreferences();

  return (
    <PageHeader
      title={getPlayerText(language, 'page_title')}
      meta={`${getPlayerText(language, 'page_subtitle')} · VN2 · KR · NA1 · EUW1`}
    />
  );
};
