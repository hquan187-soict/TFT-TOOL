import type { Metadata } from 'next';
import { Be_Vietnam_Pro, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { Navbar } from '@/components/layout/Navbar';
import { PreferencesProvider } from '@/context/PreferencesContext';

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800', '900'],
  variable: '--font-be-vietnam-pro',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-plus-jakarta-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'TFT.VN — Phân Tích Meta & Telemetry ĐTCL',
  description:
    'Hệ thống phân tích meta Đấu Trường Chân Lý (TFT) từ rank Thách Đấu các máy chủ VN2, KR, NA1, EUW1. Gom cụm tự động, xếp bài chuẩn xác, cập nhật liên tục.',
  keywords: ['TFT', 'Đấu Trường Chân Lý', 'Meta TFT', 'DTCL', 'Đội hình TFT', 'TFT.VN'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="vi"
      className="dark"
      data-theme="dark"
      data-font-scale="md"
      data-font-family="be-vietnam-pro"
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
                    if (p.theme === 'light') {
                      document.documentElement.setAttribute('data-theme', 'light');
                      document.documentElement.classList.add('light');
                      document.documentElement.classList.remove('dark');
                    } else {
                      document.documentElement.setAttribute('data-theme', 'dark');
                      document.documentElement.classList.add('dark');
                      document.documentElement.classList.remove('light');
                    }
                    if (p.fontScale) document.documentElement.setAttribute('data-font-scale', p.fontScale);
                    if (p.fontFamily) document.documentElement.setAttribute('data-font-family', p.fontFamily);
                    if (p.language) document.documentElement.setAttribute('lang', p.language);
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body
        className={`${beVietnamPro.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable} min-h-screen bg-canvas text-primary flex flex-col antialiased selection:bg-sky-500/20 selection:text-sky-300 transition-colors duration-150`}
      >
        <PreferencesProvider>
          <Navbar />
          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5">
            {children}
          </main>
          <footer className="w-full border-t border-border-subtle py-5 text-center text-xs text-text-muted bg-canvas">
            <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
              <span>TFT.VN — Hệ thống Telemetry &amp; Meta ĐTCL Mùa 18</span>
              <span className="text-[11px] text-text-muted">
                Dữ liệu Riot Games API &amp; CommunityDragon • Hạ tầng $0/tháng
              </span>
            </div>
          </footer>
        </PreferencesProvider>
      </body>
    </html>
  );
}
