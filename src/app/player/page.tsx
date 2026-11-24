import React, { Suspense } from 'react';
import { Metadata } from 'next';
import { RegionCode } from '@/types/tft';
import { PlayerClient, PlayerErrorInfo } from '@/components/player/PlayerClient';
import { PlayerPageHeader } from '@/components/player/PlayerPageHeader';
import { searchPlayerAction } from '@/lib/riot/actions';
import { PlayerProfileData } from '@/lib/riot/types';
import PlayerLoading from './loading';

export const metadata: Metadata = {
  title: 'Tra Cứu Lịch Sử Đấu, Lối Chơi & Cao Thủ TFT | TFT Tool',
  description:
    'Tra cứu hồ sơ xếp hạng TFT, biểu đồ radar lối chơi 5 trục, Bảng Xếp Hạng Cao Thủ Top 25 và lịch sử 20 trận gần nhất trên cụm máy chủ VN2, KR, NA1, EUW1.',
};

interface PlayerPageProps {
  searchParams: Promise<{
    region?: string;
    q?: string;
    gameName?: string;
    tagLine?: string;
    name?: string;
    tag?: string;
    view?: string;
  }>;
}

export default async function PlayerPage({ searchParams }: PlayerPageProps) {
  const resolvedParams = await searchParams;
  const rawRegion = (resolvedParams.region || 'vn2').toLowerCase();
  const validRegion: RegionCode = ['vn2', 'kr', 'na1', 'euw1'].includes(rawRegion)
    ? (rawRegion as RegionCode)
    : 'vn2';

  let query = resolvedParams.q || '';
  const explicitName = resolvedParams.gameName || resolvedParams.name;
  const explicitTag = resolvedParams.tagLine || resolvedParams.tag;
  if (!query && explicitName) {
    query = explicitTag ? `${explicitName}#${explicitTag}` : explicitName;
  }

  const initialShowLeaderboard =
    resolvedParams.view?.toLowerCase() === 'leaderboard';

  let initialProfile: PlayerProfileData | null = null;
  let initialError: PlayerErrorInfo | null = null;

  if (query.trim()) {
    const res = await searchPlayerAction(validRegion, query.trim());
    if (res.success && res.data) {
      initialProfile = res.data;
    } else {
      initialError = {
        status: res.status ?? 500,
        code: res.code,
        message: res.error || '',
        retryAfterSeconds: res.retryAfterSeconds,
      };
    }
  }

  return (
    <div className="space-y-4">
      {/* Single-Row Header (py-3) */}
      <PlayerPageHeader />

      {/* Suspense boundary required for client useSearchParams() */}
      <Suspense fallback={<PlayerLoading />}>
        <PlayerClient
          initialRegion={validRegion}
          initialQuery={query}
          initialProfile={initialProfile}
          initialError={initialError}
          initialShowLeaderboard={initialShowLeaderboard}
        />
      </Suspense>
    </div>
  );
}
