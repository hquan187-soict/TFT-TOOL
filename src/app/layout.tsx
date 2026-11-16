import type { Metadata } from 'next';
import './globals.css';
import { Navbar } from '@/components/layout/Navbar';

export const metadata: Metadata = {
  title: 'TFT Tool — Phân Tích Meta & Hướng Dẫn Đội Hình ĐTCL',
  description:
    'Nền tảng phân tích meta Đấu Trường Chân Lý (TFT) thời gian thực từ rank Thách Đấu các khu vực Việt Nam, Hàn Quốc, Bắc Mỹ. Tự động gom cụm đội hình, gợi ý xoay bài theo trang bị.',
  keywords: ['TFT', 'Đấu Trường Chân Lý', 'Meta TFT', 'DTCL', 'Đội hình TFT', 'TFT Tool'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" className="dark">
      <body className="min-h-screen bg-[#0B0F19] text-slate-100 flex flex-col antialiased">
        <Navbar />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>
        <footer className="w-full border-t border-[#1E293B] py-6 text-center text-xs text-slate-500">
          <p>
            TFT Tool © {new Date().getFullYear()} — Dữ liệu meta tổng hợp từ Riot Games API & CommunityDragon.
          </p>
          <p className="mt-1">
            Thiết kế phục vụ cộng đồng ĐTCL Việt Nam với chi phí hạ tầng $0/tháng.
          </p>
        </footer>
      </body>
    </html>
  );
}
