'use client';

import { useEffect, useState } from 'react';
import { Cat } from '@/components/ui/StationArt';
import { translations } from '@/lib/i18n';

export interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  const [language, setLanguage] = useState<'vi' | 'en'>('vi');
  const [dark, setDark] = useState(false);
  useEffect(() => {
    console.error('[TFT Tool] Critical global error:', error);
    try {
      const saved = JSON.parse(localStorage.getItem('tft_user_preferences') || '{}');
      setLanguage(saved?.language === 'en' ? 'en' : 'vi');
      setDark(saved?.theme === 'dark');
    } catch { /* Storage may be unavailable during recovery. */ }
  }, [error]);

  const t = translations[language];
  return (
    <html lang={language}>
      <body style={{
        margin: 0, display: 'grid', minHeight: '100vh', placeItems: 'center', textAlign: 'center',
        fontFamily: 'system-ui, sans-serif', background: dark ? '#1d1a20' : '#f3ead8',
        color: dark ? '#f5ecdd' : '#2c211a', colorScheme: dark ? 'dark' : 'light',
      }}>
        <main style={{ padding: 16 }}>
          <Cat />
          <h1 style={{ fontSize: 24, margin: 16 }}>{t.app_failed}</h1>
          {error.digest && <p>{t.error_reference} · {error.digest}</p>}
          <button type="button" onClick={reset} style={{
            border: '2px solid #a87a17', background: '#f0c24b', color: '#2c211a',
            borderRadius: 14, minHeight: 44, padding: '6px 16px', margin: 8,
            fontWeight: 800, boxShadow: '0 4px 0 #a87a17', cursor: 'pointer',
          }}>{t.retry_action}</button>
          <button type="button" onClick={() => window.location.assign('/')} style={{
            minHeight: 44, padding: '6px 16px', borderRadius: 14, cursor: 'pointer',
            color: 'inherit', border: '2px solid currentColor', background: 'transparent',
          }}>{t.nav_home}</button>
        </main>
      </body>
    </html>
  );
}
