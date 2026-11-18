'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, Users, X, ArrowUpRight } from 'lucide-react';
import {
  buildPlayerSummaryCacheKey,
  FriendCachedSummary,
  PlayerSummaryCachePayload,
  readPlayerSummaryCache,
  usePinnedComps,
  Vn2FriendEntry,
} from '@/contexts/PinnedCompsContext';
import { usePreferences } from '@/context/PreferencesContext';

function formatCachedSummary(
  summary: FriendCachedSummary | undefined,
  language: 'vi' | 'en'
): string | null {
  if (!summary) return null;

  const tierLabel =
    language === 'vi'
      ? summary.tierVi || summary.tier
      : summary.tier || summary.tierVi;

  const rankPart = [tierLabel, summary.rank].filter(Boolean).join(' ').trim();
  const avgPart =
    typeof summary.avgPlacement === 'number' && Number.isFinite(summary.avgPlacement)
      ? `#${summary.avgPlacement.toFixed(1)}`
      : null;

  if (rankPart && avgPart) return `${rankPart} · ${avgPart}`;
  if (rankPart) return rankPart;
  if (avgPart) return avgPart;
  return null;
}

export const FriendsWatchlistWidget: React.FC = () => {
  const { friends, addFriend, removeFriend, maxFriends, isMounted } =
    usePinnedComps();
  const { t, language } = usePreferences();

  const [riotIdInput, setRiotIdInput] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [summaryCache, setSummaryCache] = useState<
    Record<string, PlayerSummaryCachePayload>
  >({});

  useEffect(() => {
    if (!isMounted) return;

    const syncCacheFromStorage = () => {
      setSummaryCache(readPlayerSummaryCache());
    };

    syncCacheFromStorage();
    window.addEventListener('storage', syncCacheFromStorage);
    window.addEventListener('focus', syncCacheFromStorage);
    return () => {
      window.removeEventListener('storage', syncCacheFromStorage);
      window.removeEventListener('focus', syncCacheFromStorage);
    };
  }, [isMounted, friends]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const res = addFriend(riotIdInput);
    if (res.ok) {
      setRiotIdInput('');
      setErrorMsg(null);
      return;
    }

    if (res.error === 'duplicate') {
      setErrorMsg(t('wing_friends_duplicate'));
    } else if (res.error === 'limit_reached') {
      setErrorMsg(t('wing_friends_limit'));
    } else {
      setErrorMsg(null);
    }
  };

  const resolveEntrySummary = (
    friend: Vn2FriendEntry
  ): FriendCachedSummary | undefined => {
    const key = buildPlayerSummaryCacheKey(
      friend.region,
      friend.gameName,
      friend.tagLine
    );
    const cacheEntry = summaryCache[key];
    if (
      cacheEntry &&
      (!friend.cachedSummary ||
        cacheEntry.updatedAt >= friend.cachedSummary.updatedAt)
    ) {
      return cacheEntry;
    }
    return friend.cachedSummary;
  };

  const displayedFriends = isMounted ? friends : [];

  return (
    <section aria-label={t('wing_friends_title')} className="space-y-2.5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Users
            className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0"
            strokeWidth={1.75}
          />
          <h3 className="text-xs font-bold tracking-tight text-[var(--text-primary)] truncate">
            {t('wing_friends_title')}
          </h3>
        </div>
        <span className="text-[11px] font-semibold text-[var(--text-muted)] tabular-nums shrink-0 min-w-[40px] text-right">
          {displayedFriends.length}/{maxFriends}
        </span>
      </div>

      {/* Inline Add Friend Form */}
      <form onSubmit={handleSubmit} className="space-y-1.5">
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={riotIdInput}
            onChange={(e) => {
              setRiotIdInput(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder={t('wing_friends_placeholder')}
            aria-label={t('wing_friends_placeholder')}
            className="min-w-0 flex-1 h-8 px-2.5 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] focus:outline-none text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors"
          />
          <button
            type="submit"
            disabled={!isMounted}
            className="h-8 px-2.5 min-w-[54px] shrink-0 rounded-md bg-[var(--bg-elevated)] hover:bg-[var(--accent-subtle)] text-[var(--text-primary)] hover:text-[var(--accent-primary)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span>{t('wing_friends_add')}</span>
          </button>
        </div>

        {errorMsg && (
          <p
            role="alert"
            className="text-[11px] font-medium leading-snug"
            style={{ color: 'var(--tier-s)' }}
          >
            {errorMsg}
          </p>
        )}
      </form>

      {/* Scrollable Friends List */}
      {displayedFriends.length === 0 ? (
        <div className="rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] p-3 text-center">
          <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
            {t('wing_friends_empty')}
          </p>
        </div>
      ) : (
        <ul className="max-h-[260px] overflow-y-auto space-y-1 pr-0.5">
          {displayedFriends.map((friend) => {
            const summary = resolveEntrySummary(friend);
            const summaryLabel = formatCachedSummary(summary, language);
            const fullRiotId = `${friend.gameName}#${friend.tagLine}`;
            const href = `/player?q=${encodeURIComponent(fullRiotId)}&region=${encodeURIComponent(friend.region)}`;

            return (
              <li
                key={friend.id}
                className="group flex items-center justify-between gap-1.5 rounded-md bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] px-2 py-1.5 transition-colors"
              >
                <Link
                  href={href}
                  title={`${t('wing_friends_view')}: ${fullRiotId}`}
                  className="min-w-0 flex-1 block"
                >
                  <div className="flex items-center gap-1 min-w-0 text-xs">
                    <span className="font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] truncate transition-colors">
                      {friend.gameName}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)] shrink-0">
                      #{friend.tagLine}
                    </span>
                    <ArrowUpRight
                      className="w-3 h-3 text-[var(--text-muted)] opacity-0 group-hover:opacity-100 shrink-0 transition-opacity"
                      strokeWidth={1.75}
                    />
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 min-w-0">
                    {summaryLabel ? (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[10px] font-semibold text-[var(--text-secondary)] tabular-nums truncate max-w-full">
                        {summaryLabel}
                      </span>
                    ) : (
                      <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)] tabular-nums">
                        {friend.region}
                      </span>
                    )}
                  </div>
                </Link>

                <button
                  type="button"
                  onClick={() => removeFriend(friend.id)}
                  title={t('wing_friends_remove')}
                  aria-label={`${t('wing_friends_remove')} ${fullRiotId}`}
                  className="w-6 h-6 rounded-md inline-flex items-center justify-center shrink-0 text-[var(--text-muted)] hover:text-[var(--tier-s)] hover:bg-[var(--bg-surface)] transition-colors"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
