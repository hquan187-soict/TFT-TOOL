'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { RegionCode } from '@/types/tft';
import { PlayerProfileData } from '@/lib/riot/types';
import { searchPlayerAction } from '@/lib/riot/actions';
import { PlayerSearchForm } from './PlayerSearchForm';
import { PlayerSummary } from './PlayerSummary';
import { MatchHistoryCard } from './MatchHistoryCard';
import { AlertCircle, Search, Sparkles } from 'lucide-react';

interface PlayerClientProps {
  initialRegion: RegionCode;
  initialQuery?: string;
  initialProfile?: PlayerProfileData | null;
  initialError?: string | null;
}

export const PlayerClient: React.FC<PlayerClientProps> = ({
  initialRegion,
  initialQuery = '',
  initialProfile = null,
  initialError = null,
}) => {
  const router = useRouter();
  const [profile, setProfile] = useState<PlayerProfileData | null>(initialProfile);
  const [error, setError] = useState<string | null>(initialError);
  const [isPending, startTransition] = useTransition();

  const handleSearch = (region: RegionCode, query: string) => {
    setError(null);

    // Update browser URL query params
    const params = new URLSearchParams();
    params.set('region', region);
    params.set('q', query);
    window.history.pushState(null, '', `/player?${params.toString()}`);

    startTransition(async () => {
      const res = await searchPlayerAction(region, query);
      if (res.success && res.data) {
        setProfile(res.data);
        setError(null);
      } else {
        setProfile(null);
        setError(res.error || 'Không tìm thấy dữ liệu người chơi.');
      }
    });
  };

  const handleRefreshSuccess = (updated: PlayerProfileData) => {
    setProfile(updated);
    setError(null);
  };

  return (
    <div className="w-full space-y-6">
      {/* Search Header Form */}
      <PlayerSearchForm
        initialRegion={initialRegion}
        initialQuery={initialQuery}
        isLoading={isPending}
        onSearch={handleSearch}
      />

      {/* Error Feedback State */}
      {error && (
        <div className="w-full max-w-4xl mx-auto p-4 bg-rose-950/40 border border-rose-500/30 rounded-lg text-rose-200 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="text-xs">
            <div className="font-bold">Không thể tra cứu:</div>
            <div className="mt-0.5 text-rose-300">{error}</div>
          </div>
        </div>
      )}

      {/* Profile Overview & Stats */}
      {profile && (
        <>
          <PlayerSummary
            profile={profile}
            onRefreshSuccess={handleRefreshSuccess}
          />

          {/* Match History List */}
          <div className="w-full max-w-4xl mx-auto space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm font-bold text-slate-200 uppercase tracking-wider">
                Lịch Sử Đấu Gần Nhất ({profile.matches.length} Trận)
              </h2>
              <span className="text-[11px] text-slate-500">
                Hiển thị đội hình cuối cùng & trang bị
              </span>
            </div>

            {profile.matches.length === 0 ? (
              <div className="p-8 text-center bg-[#11141D] border border-white/[0.08] rounded-lg text-slate-400 text-xs">
                Không tìm thấy trận đấu TFT nào gần đây cho người chơi này.
              </div>
            ) : (
              <div className="space-y-2.5">
                {profile.matches.map((match) => (
                  <MatchHistoryCard key={match.matchId} match={match} />
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Empty / Intro Guidance State */}
      {!profile && !error && !isPending && (
        <div className="w-full max-w-4xl mx-auto p-8 sm:p-12 bg-[#11141D]/60 border border-white/[0.08] rounded-lg text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-white/[0.05] border border-white/[0.1] flex items-center justify-center mx-auto text-sky-400">
            <Search className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-200">
            Tra Cứu Lịch Sử Đấu & Đội Hình TFT
          </h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
            Nhập Riot ID kèm Tag (ví dụ: <span className="text-slate-200 font-mono">TênBạn#VN2</span>) để xem ngay xu hướng thứ hạng 10 trận gần nhất, tỉ lệ Top 4, đội hình hoàn chỉnh và trang bị tối ưu.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2 text-[11px] text-slate-500">
            <span className="px-2 py-1 rounded bg-[#090B10] border border-white/[0.08]">
              Hỗ trợ 4 cụm máy chủ: VN2, KR, NA1, EUW1
            </span>
            <span className="px-2 py-1 rounded bg-[#090B10] border border-white/[0.08]">
              Bảo vệ 5 phút chống chạm giới hạn Riot API
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
