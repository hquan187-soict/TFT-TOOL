import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AppShell } from '@/components/layout/AppShell';
import { PreferencesProvider } from '@/context/PreferencesContext';
import { PinnedCompsProvider } from '@/contexts/PinnedCompsContext';
import { ACTIVE_SET_ID, getConfiguredPatch } from '@/lib/config/set';
import { OPTIONAL_FONT_LINK_ID, OPTIONAL_FONT_SPECS } from '@/lib/fonts';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://tft.vn'),
  title: 'TFT Tool — Phân tích meta ĐTCL',
  description:
    'Hệ thống phân tích meta Đấu Trường Chân Lý (TFT) từ rank Thách Đấu các máy chủ VN2, KR, NA1, EUW1. Gom cụm tự động, xếp bài chuẩn xác, cập nhật liên tục.',
  keywords: ['TFT', 'TFT Tool', 'Đấu Trường Chân Lý', 'Meta TFT', 'DTCL', 'Đội hình TFT'],
  icons: {
    icon: [
      { url: '/brand/logo-mark.png', type: 'image/png' },
      { url: '/icon.png', type: 'image/png' },
    ],
    shortcut: '/brand/logo-mark.png',
    apple: '/apple-icon.png',
  },
  openGraph: {
    title: 'TFT Tool — Phân tích meta ĐTCL',
    description:
      'Hệ thống phân tích meta Đấu Trường Chân Lý (TFT) từ rank Thách Đấu các máy chủ VN2, KR, NA1, EUW1. Gom cụm tự động, xếp bài chuẩn xác, cập nhật liên tục.',
    images: ['/brand/logo-mark.png'],
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const patchLabel = getConfiguredPatch(ACTIVE_SET_ID);

  return (
    <html
      lang="vi"
      className="dark"
      data-theme="dark"
      data-font-scale="md"
      data-font-family="tactical-hud"
      data-set={ACTIVE_SET_ID.toUpperCase()}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var saved = localStorage.getItem('tft_user_preferences');
                  if (saved) {
                    var p = JSON.parse(saved);
                    if (p && typeof p === 'object') {
                      if (p.theme === 'light') {
                        document.documentElement.setAttribute('data-theme', 'light');
                        document.documentElement.classList.add('light');
                        document.documentElement.classList.remove('dark');
                      } else {
                        document.documentElement.setAttribute('data-theme', 'dark');
                        document.documentElement.classList.add('dark');
                        document.documentElement.classList.remove('light');
                      }
                      if (p.fontScale === 'sm' || p.fontScale === 'md' || p.fontScale === 'lg') {
                        document.documentElement.setAttribute('data-font-scale', p.fontScale);
                      }
                      if (p.fontFamily === 'tactical-hud' || p.fontFamily === 'be-vietnam-pro' || p.fontFamily === 'plus-jakarta-sans' || p.fontFamily === 'jetbrains-mono') {
                        document.documentElement.setAttribute('data-font-family', p.fontFamily);
                        var fonts = ${JSON.stringify(OPTIONAL_FONT_SPECS)};
                        if (fonts[p.fontFamily]) {
                          var l = document.createElement('link');
                          l.id = '${OPTIONAL_FONT_LINK_ID}';
                          l.rel = 'stylesheet';
                          l.href = 'https://fonts.googleapis.com/css2?family=' + fonts[p.fontFamily] + '&display=swap';
                          document.head.appendChild(l);
                        }
                      }
                    }
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body
        className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)] antialiased selection:bg-[var(--season-accent)] selection:text-white transition-colors duration-150"
      >
        <PreferencesProvider>
          <PinnedCompsProvider>
            <AppShell patchLabel={patchLabel}>
              {children}
            </AppShell>
          </PinnedCompsProvider>
        </PreferencesProvider>
      </body>
    </html>
  );
}
