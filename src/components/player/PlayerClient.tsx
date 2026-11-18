'use client';

import React, { useEffect, useState, useTransition } from 'react';
import { RegionCode } from '@/types/tft';
import { PlayerProfileData } from '@/lib/riot/types';
import { searchPlayerAction } from '@/lib/riot/actions';
import {
  savePlayerSummaryToCache,
  usePinnedComps,
} from '@/contexts/PinnedCompsContext';
import { PlayerSearchForm } from './PlayerSearchForm';
import { PlayerSummary } from './PlayerSummary';
import { MatchHistoryCard } from './MatchHistoryCard';
import { AlertCircle, Search } from 'lucide-react';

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
  const [profile, setProfile] = useState<PlayerProfileData | null>(initialProfile);
  const [error, setError] = useState<string | null>(initialError);
  const [isPending, startTransition] = useTransition();
  const { updateFriendSummary } = usePinnedComps();

  // Persist player rank & avg-placement summary into localStorage whenever profile loads/updates
  useEffect(() => {
    if (!profile) return;
    const summaryPayload = {
      tier: profile.ranked?.tier,
      tierVi: profile.ranked?.tierVi,
      rank: profile.ranked?.rank,
      leaguePoints: profile.ranked?.leaguePoints,
      avgPlacement: profile.stats.avgPlacement,
      top4Rate: profile.stats.top4Rate,
      updatedAt: profile.cachedAt || Date.now(),
    };
    savePlayerSummaryToCache({
      gameName: profile.gameName,
      tagLine: profile.tagLine,
      region: profile.region,
      ...summaryPayload,
    });
    updateFriendSummary(
      profile.gameName,
      profile.tagLine,
      profile.region,
      summaryPayload
    );
  }, [profile, updateFriendSummary]);

  const handleSearch = (region: RegionCode, query: string) => {
    setError(null);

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
    <div className="w-full space-y-5">
      {/* Search Header Form */}
      <PlayerSearchForm
        initialRegion={initialRegion}
        initialQuery={initialQuery}
        isLoading={isPending}
        onSearch={handleSearch}
      />

      {/* Error Feedback State */}
      {error && (
        <div
          className="w-full max-w-4xl mx-auto p-4 rounded-lg border flex items-start gap-3"
          style={{
            backgroundColor: 'var(--tier-s-bg)',
            borderColor: 'color-mix(in srgb, var(--tier-s) 35%, transparent)',
            color: 'var(--tier-s)',
          }}
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="text-xs">
            <div className="font-bold">Không thể tra cứu:</div>
            <div className="mt-0.5 text-[var(--text-primary)]">{error}</div>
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
              <h2 className="text-sm font-bold text-[var(--text-primary)] uppercase tracking-wider tabular-nums">
                Lịch Sử Đấu Gần Nhất ({profile.matches.length} Trận)
              </h2>
              <span className="text-[11px] text-[var(--text-muted)]">
                Vòng dừng chân, cấp độ, đội hình cuối &amp; trang bị
              </span>
            </div>

            {profile.matches.length === 0 ? (
              <div className="p-8 text-center bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg text-[var(--text-muted)] text-xs">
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
        <div className="w-full max-w-4xl mx-auto p-8 sm:p-10 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg text-center space-y-3">
          <div className="w-11 h-11 rounded-md bg-[var(--bg-slot)] border border-[var(--border-strong)] flex items-center justify-center mx-auto text-[var(--accent-primary)]">
            <Search className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-[var(--text-primary)]">
            Tra Cứu Bậc Rank &amp; 20 Trận Đấu TFT Gần Nhất
          </h3>
          <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
            Nhập Riot ID kèm Tag (ví dụ: <span className="text-[var(--text-primary)] font-mono">TênBạn#VN2</span>) để xem ngay bậc xếp hạng hiện tại, điểm ĐNG (LP), xu hướng 20 trận gần nhất, vòng dừng chân và trang bị thực tế.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2 text-[11px] text-[var(--text-muted)]">
            <span className="px-2 py-1 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)]">
              Hỗ trợ 4 cụm máy chủ: VN2, KR, NA1, EUW1
            </span>
            <span className="px-2 py-1 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)]">
              Bảo vệ 5 phút chống chạm giới hạn Riot API
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
