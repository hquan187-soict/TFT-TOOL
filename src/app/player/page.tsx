import React, { Suspense } from 'react';
import { Metadata } from 'next';
import { RegionCode } from '@/types/tft';
import { PlayerClient, PlayerErrorInfo } from '@/components/player/PlayerClient';
import { searchPlayerAction } from '@/lib/riot/actions';
import { PlayerProfileData } from '@/lib/riot/types';
import PlayerLoading from './loading';

export const metadata: Metadata = {
  title: 'Tra Cứu Lịch Sử Đấu, Lối Chơi & Cao Thủ TFT | TFT.VN',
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
        message: res.error || 'Không tìm thấy dữ liệu người chơi.',
        retryAfterSeconds: res.retryAfterSeconds,
      };
    }
  }

  return (
    <div className="space-y-4">
      {/* Single-Row Header (py-3) */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight truncate">
            Tra Cứu Hồ Sơ, Lối Chơi &amp; Bảng Xếp Hạng TFT
          </h1>
          <p className="text-xs text-[var(--text-secondary)] truncate">
            Phân tích 5 trục lối chơi, top 25 Thách Đấu theo khu vực và lịch sử 20 trận gần nhất.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="px-2.5 py-1 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums">
            VN2 · KR · NA1 · EUW1
          </span>
        </div>
      </div>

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
