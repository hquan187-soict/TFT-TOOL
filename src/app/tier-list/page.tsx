import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { loadTierListHubData } from '@/lib/tier-list/tier-data';
import { TierListClientHub } from '@/components/tier-list/TierListClientHub';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Bảng Xếp Hạng Mùa 19 | TFT Tool',
  description:
    'Bảng xếp hạng Meta ĐTCL Mùa 19 (Đội Hình, Tướng, Trang Bị & Ấn, Tộc Hệ, Lõi Nâng Cấp) theo dữ liệu Thách Đấu đa khu vực & đánh giá PBE.',
};

function TierListHubSkeleton() {
  return (
    <div className="space-y-3 animate-pulse select-none">
      {/* Compact single-row header skeleton */}
      <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3.5 py-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="h-5 w-48 rounded bg-[var(--bg-slot)]" />
          <div className="h-5 w-16 rounded bg-[var(--bg-slot)]" />
          <div className="h-5 w-20 rounded bg-[var(--bg-slot)]" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-4 w-12 rounded bg-[var(--bg-slot)]" />
          <div className="h-7 w-7 rounded-md bg-[var(--bg-slot)]" />
        </div>
      </div>

      {/* Control strip + sub-filters skeleton */}
      <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-7 w-24 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)]"
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <div className="h-7 w-36 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)]" />
            <div className="h-7 w-44 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)]" />
          </div>
        </div>
        <div className="flex items-center gap-1.5 pt-1 border-t border-[var(--border-subtle)]">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-6 w-20 rounded-md bg-[var(--bg-slot)]"
            />
          ))}
        </div>
      </div>

      {/* 5 S-D Swimlane Skeletons */}
      <div className="space-y-2">
        {['S', 'A', 'B', 'C', 'D'].map((tier) => (
          <div
            key={tier}
            className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden flex items-stretch min-h-[76px]"
          >
            <div className="w-14 sm:w-16 shrink-0 bg-[var(--bg-slot)] border-r border-[var(--border-subtle)] flex items-center justify-center">
              <div className="h-5 w-5 rounded bg-[var(--bg-elevated)]" />
            </div>
            <div className="flex-1 p-2.5 flex flex-wrap gap-2 items-center">
              {[1, 2, 3, 4, 5, 6].map((slot) => (
                <div
                  key={slot}
                  className="w-16 h-14 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)]"
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default async function TierListPage() {
  const activeSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19';
  const payload = await loadTierListHubData(activeSetId);

  return (
    <Suspense fallback={<TierListHubSkeleton />}>
      <TierListClientHub initialData={payload} />
    </Suspense>
  );
}
