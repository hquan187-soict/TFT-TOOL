'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Layers } from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';
import { getCostBorderColor } from '@/lib/utils';

export type TierBucketKey = 'S' | 'A' | 'B' | 'C' | 'D';

export interface TierListUnitItem {
  championId: string;
  nameVi: string;
  nameEn: string;
  iconUrl: string;
  cost: number;
}

export interface TierListCompItem {
  signature: string;
  bucket: TierBucketKey;
  nameVi: string;
  nameEn: string;
  isSpicy: boolean;
  avgPlacement: number;
  top4Rate: number;
  units: TierListUnitItem[];
}

export interface TierListClientProps {
  comps: TierListCompItem[];
  setNumber: string;
}

const TIER_BUCKETS: Array<{
  tier: TierBucketKey;
  colorVar: string;
  bgVar: string;
}> = [
  { tier: 'S', colorVar: 'var(--tier-s)', bgVar: 'var(--tier-s-bg)' },
  { tier: 'A', colorVar: 'var(--tier-a)', bgVar: 'var(--tier-a-bg)' },
  { tier: 'B', colorVar: 'var(--tier-b)', bgVar: 'var(--tier-b-bg)' },
  { tier: 'C', colorVar: 'var(--tier-c)', bgVar: 'var(--tier-c-bg)' },
  { tier: 'D', colorVar: 'var(--tier-d)', bgVar: 'var(--tier-d-bg)' },
];

export const TierListClient: React.FC<TierListClientProps> = ({
  comps,
  setNumber,
}) => {
  const { t, language } = usePreferences();

  const grouped = new Map<TierBucketKey, TierListCompItem[]>([
    ['S', []],
    ['A', []],
    ['B', []],
    ['C', []],
    ['D', []],
  ]);

  for (const comp of comps) {
    grouped.get(comp.bucket)?.push(comp);
  }

  return (
    <div className="space-y-4">
      {/* Single-Row Header (py-3) */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold tracking-tight text-[var(--text-primary)] truncate">
            {t('tier_list_title')}
          </h1>
          <p className="text-xs text-[var(--text-secondary)] truncate">
            {t('tier_list_subtitle')}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="px-2 py-1 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums">
            {language === 'vi'
              ? `Mùa ${setNumber} · ${comps.length} đội hình`
              : `Set ${setNumber} · ${comps.length} comps`}
          </span>
          <Link
            href="/"
            prefetch={true}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[var(--bg-elevated)] hover:bg-[var(--bg-slot)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--text-primary)] transition-colors"
          >
            <span>{t('nav_comps')}</span>
            <ArrowRight
              className="w-3.5 h-3.5 text-[var(--accent-primary)]"
              strokeWidth={1.75}
            />
          </Link>
        </div>
      </div>

      {/* S - D Tier Rows */}
      <div className="space-y-2.5">
        {TIER_BUCKETS.map((bucket) => {
          const bucketComps = grouped.get(bucket.tier) ?? [];
          return (
            <section
              key={bucket.tier}
              className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg overflow-hidden flex flex-col md:flex-row"
            >
              {/* Tier Badge Column */}
              <div
                className="md:w-20 shrink-0 px-4 py-3 flex md:flex-col items-center justify-between md:justify-center gap-1 border-b md:border-b-0 md:border-r border-[var(--border-subtle)]"
                style={{ backgroundColor: bucket.bgVar }}
              >
                <span
                  className="text-xl font-black tracking-tight leading-none"
                  style={{ color: bucket.colorVar }}
                >
                  {bucket.tier}
                </span>
                <span className="text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums">
                  {language === 'vi'
                    ? `${bucketComps.length} bài`
                    : `${bucketComps.length} comps`}
                </span>
              </div>

              {/* Comps Grid */}
              <div className="flex-1 p-3">
                {bucketComps.length === 0 ? (
                  <div className="h-full min-h-[52px] flex items-center text-xs text-[var(--text-muted)] px-2">
                    {language === 'vi'
                      ? `Chưa có đội hình ở hạng ${bucket.tier} trong mẫu dữ liệu hiện tại.`
                      : `No compositions in Tier ${bucket.tier} for the current sample.`}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
                    {bucketComps.map((comp) => (
                      <Link
                        key={comp.signature}
                        href="/"
                        prefetch={true}
                        className="group flex items-center justify-between gap-3 p-2.5 rounded-md bg-[var(--bg-elevated)] hover:bg-[var(--bg-slot)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors"
                      >
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                              {language === 'en' ? comp.nameEn : comp.nameVi}
                            </span>
                            {comp.isSpicy && (
                              <span
                                className="px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0"
                                style={{
                                  color: 'var(--accent-primary)',
                                  backgroundColor: 'var(--accent-subtle)',
                                }}
                              >
                                {language === 'en' ? 'SPICY' : 'DỊ'}
                              </span>
                            )}
                          </div>

                          {/* Core Lineup Cost-Bordered Icons */}
                          <div className="flex items-center gap-1 flex-wrap">
                            {comp.units.map((unit, idx) => {
                              const unitName =
                                language === 'en' ? unit.nameEn : unit.nameVi;
                              return (
                                <div
                                  key={`${unit.championId}-${idx}`}
                                  className="w-7 h-7 rounded overflow-hidden bg-[var(--bg-slot)] shrink-0 champion-cost-border"
                                  style={{
                                    border: `2px solid ${getCostBorderColor(unit.cost)}`,
                                  }}
                                  title={`${unitName} (${unit.cost}g)`}
                                >
                                  {unit.iconUrl ? (
                                    <Image
                                      src={unit.iconUrl}
                                      alt={unitName}
                                      width={28}
                                      height={28}
                                      className="w-full h-full object-cover"
                                      unoptimized
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-[9px] font-bold text-[var(--text-secondary)]">
                                      {unitName.slice(0, 2)}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Tabular Telemetry */}
                        <div className="flex items-center gap-3 shrink-0 tabular-nums text-right">
                          <div className="min-w-[52px]">
                            <div className="text-[10px] text-[var(--text-muted)] truncate">
                              {t('avg_place')}
                            </div>
                            <div className="text-xs font-bold text-[var(--text-primary)]">
                              #{comp.avgPlacement.toFixed(2)}
                            </div>
                          </div>
                          <div className="min-w-[48px]">
                            <div className="text-[10px] text-[var(--text-muted)] truncate">
                              {t('top4_rate')}
                            </div>
                            <div className="text-xs font-semibold text-[var(--text-secondary)]">
                              {comp.top4Rate.toFixed(1)}%
                            </div>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Phase 4 Notice Footer */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-4 py-3 flex items-center gap-2.5 text-xs text-[var(--text-secondary)]">
        <Layers
          className="w-4 h-4 shrink-0 text-[var(--accent-primary)]"
          strokeWidth={1.75}
        />
        <span>{t('tier_list_coming_soon')}</span>
      </div>
    </div>
  );
};
