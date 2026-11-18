import React from 'react';
import { Metadata } from 'next';
import { RegionCode } from '@/types/tft';
import { PlayerClient } from '@/components/player/PlayerClient';
import { searchPlayerAction } from '@/lib/riot/actions';
import { PlayerProfileData } from '@/lib/riot/types';

export const metadata: Metadata = {
  title: 'Tra Cứu Lịch Sử Đấu & Bậc Xếp Hạng TFT | TFT.VN',
  description:
    'Tra cứu hồ sơ xếp hạng TFT (Bậc Rank, ĐNG, Thắng/Thua), lịch sử 20 trận gần nhất, vòng dừng chân, đội hình và trang bị trên cụm máy chủ VN2, KR, NA1, EUW1.',
};

interface PlayerPageProps {
  searchParams: Promise<{
    region?: string;
    q?: string;
    gameName?: string;
    tagLine?: string;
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

  // Support `?q=Name#Tag`, `?gameName=Name&tagLine=Tag`, and `?name=Name&tag=Tag`
  let query = resolvedParams.q || '';
  const explicitName = resolvedParams.gameName || resolvedParams.name;
  const explicitTag = resolvedParams.tagLine || resolvedParams.tag;
  if (!query && explicitName) {
    query = explicitTag ? `${explicitName}#${explicitTag}` : explicitName;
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
    <div className="space-y-6">
      {/* Page Title & Breadcrumb Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border-subtle pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-primary tracking-tight flex items-center gap-2">
            <span>Tra Cứu Hồ Sơ & Lịch Sử Đấu</span>
            <span className="text-xs font-mono font-bold text-sky-400 px-2 py-0.5 rounded bg-sky-500/10 border border-sky-500/20">
              RIOT API
            </span>
          </h1>
          <p className="text-xs text-text-secondary mt-1">
            Theo dõi bậc xếp hạng thực tế, điểm ĐNG (LP) và phân tích 20 trận gần nhất
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-text-muted">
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
  );
}
