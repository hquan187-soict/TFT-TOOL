import type { Metadata } from 'next';
import './globals.css';
import { Navbar } from '@/components/layout/Navbar';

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
    <html lang="vi" className="dark">
      <body className="min-h-screen bg-[#090B10] text-slate-100 flex flex-col antialiased selection:bg-sky-500/20 selection:text-white">
        <Navbar />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5">
          {children}
        </main>
        <footer className="w-full border-t border-white/[0.06] py-5 text-center text-xs text-slate-500">
          <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>TFT.VN — Hệ thống Telemetry &amp; Meta ĐTCL Mùa 18</span>
            <span className="text-[11px] text-slate-600">Dữ liệu Riot Games API &amp; CommunityDragon • Hạ tầng $0/tháng</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
