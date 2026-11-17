import React from 'react';
import { Metadata } from 'next';
import { RegionCode } from '@/types/tft';
import { PlayerClient } from '@/components/player/PlayerClient';
import { searchPlayerAction } from '@/lib/riot/actions';
import { PlayerProfileData } from '@/lib/riot/types';

export const metadata: Metadata = {
  title: 'Tra Cứu Lịch Sử Đấu & Đội Hình TFT | TFT.VN',
  description:
    'Tra cứu thông tin người chơi TFT, lịch sử 10 trận gần nhất, tỉ lệ Top 4, đội hình và trang bị hoàn chỉnh trên cụm máy chủ VN2, KR, NA1, EUW1.',
};

interface PlayerPageProps {
  searchParams: Promise<{
    region?: string;
    q?: string;
    name?: string;
    tag?: string;
  }>;
}

export default async function PlayerPage({ searchParams }: PlayerPageProps) {
  const resolvedParams = await searchParams;
  const rawRegion = (resolvedParams.region || 'vn2').toLowerCase();
  const validRegion: RegionCode = ['vn2', 'kr', 'na1', 'euw1'].includes(rawRegion)
    ? (rawRegion as RegionCode)
    : 'vn2';

  // Support both `?q=Name#Tag` and `?name=Name&tag=Tag`
  let query = resolvedParams.q || '';
  if (!query && resolvedParams.name) {
    query = resolvedParams.tag
      ? `${resolvedParams.name}#${resolvedParams.tag}`
      : resolvedParams.name;
  }

  let initialProfile: PlayerProfileData | null = null;
  let initialError: string | null = null;

  if (query.trim()) {
    const res = await searchPlayerAction(validRegion, query.trim());
    if (res.success && res.data) {
      initialProfile = res.data;
    } else {
      initialError = res.error || 'Không tìm thấy dữ liệu người chơi.';
    }
  }

  return (
    <main className="min-h-screen bg-[#090B10] text-slate-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Page Title & Breadcrumb Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/[0.08] pb-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
              <span>Tra Cứu Lịch Sử Đấu</span>
              <span className="text-xs font-mono font-bold text-sky-400 px-2 py-0.5 rounded bg-sky-500/10 border border-sky-500/20">
                RIOT API
              </span>
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Theo dõi phong độ leo rank, tỉ lệ thắng và đội hình thi đấu thực tế
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Máy chủ: VN2, KR, NA1, EUW1</span>
          </div>
        </div>

        {/* Client Interactive Workspace */}
        <PlayerClient
          initialRegion={validRegion}
          initialQuery={query}
          initialProfile={initialProfile}
          initialError={initialError}
        />
      </div>
    </main>
  );
}
