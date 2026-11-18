'use client';

import React from 'react';
import Image from 'next/image';
import { ChampionIcon } from '@/components/ui/ChampionIcon';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { CompMatchScore } from './ItemFlexClient';
import { Crosshair, Zap, Compass, CheckCircle2 } from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';
import { resolveUnit } from '@/lib/adapters/entity-resolver';

interface CompMatcherProps {
  topComps: CompMatchScore[];
  benchLength: number;
}

function ScoreBadge({ score }: { score: number }) {
  const color =
    score >= 70
      ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30'
      : score >= 40
      ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30'
      : 'bg-sky-500/15 text-sky-800 dark:text-sky-300 border-sky-500/30';

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-bold font-mono tabular-nums ${color}`}
    >
      {score}% Khớp Đồ
    </span>
  );
}

export function CompMatcher({ topComps, benchLength }: CompMatcherProps) {
  const { language } = usePreferences();
  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-4 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Crosshair size={14} style={{ color: 'var(--tier-a)' }} />
          <span className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-widest tabular-nums">
            Đội Hình Phù Hợp ({topComps.length})
          </span>
        </div>
        {topComps.length > 0 && (
          <span className="text-[10px] text-[var(--text-muted)] font-medium">
            Xếp hạng theo tỉ lệ khớp trang bị
          </span>
        )}
      </div>

      {/* Content */}
      {benchLength === 0 ? (
        <div className="flex flex-col items-center justify-center h-28 text-center">
          <Crosshair size={22} className="text-[var(--text-muted)] opacity-50 mb-2" />
          <p className="text-[11px] text-[var(--text-muted)]">
            Chọn các mảnh đồ trên băng ghế để hệ thống đề xuất đội hình tối ưu
          </p>
        </div>
      ) : topComps.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-28 text-center">
          <p className="text-[11px] text-[var(--text-secondary)] font-medium">
            Chưa tìm thấy đội hình khớp với mảnh đồ hiện tại
          </p>
          <p className="text-[10px] text-[var(--text-muted)] mt-1">
            Thêm hoặc thay đổi các mảnh đồ trên băng ghế
          </p>
        </div>
      ) : (
        <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
          {topComps.map(({ comp, score, matchedItems, slamItem, carouselPriority }, rank) => {
            const compName =
              comp.custom_name ??
              (() => {
                const topTrait = comp.core_traits?.[0]?.name ?? '';
                const carry = comp.core_units?.find((u) => u.is_carry)?.name ?? '';
                return `${topTrait} ${carry}`.trim() || comp.comp_signature;
              })();

            return (
              <div
                key={comp.comp_signature}
                className="border border-[var(--border-subtle)] bg-[var(--bg-slot)] rounded-md p-3 hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] transition-colors duration-150 space-y-2.5"
              >
                {/* Row 1: Rank + Name + Tier + Score */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[11px] font-black text-[var(--text-muted)] tabular-nums w-4 shrink-0">
                      #{rank + 1}
                    </span>
                    <span className="text-[13px] font-bold text-[var(--text-primary)] truncate">
                      {compName}
                    </span>
                    {comp.tier_override && (
                      <span
                        className="text-[9px] font-black px-1.5 py-0.5 rounded border shrink-0"
                        style={
                          comp.tier_override === 'S'
                            ? { color: 'var(--tier-s)', backgroundColor: 'var(--tier-s-bg)', borderColor: 'color-mix(in srgb, var(--tier-s) 32%, transparent)' }
                            : comp.tier_override === 'A'
                            ? { color: 'var(--tier-a)', backgroundColor: 'var(--tier-a-bg)', borderColor: 'color-mix(in srgb, var(--tier-a) 32%, transparent)' }
                            : { color: 'var(--accent-primary)', backgroundColor: 'var(--accent-subtle)', borderColor: 'color-mix(in srgb, var(--accent-primary) 32%, transparent)' }
                        }
                      >
                        {comp.tier_override === 'Spicy' ? (language === 'vi' ? 'Bài Dị' : 'Spicy') : comp.tier_override}
                      </span>
                    )}
                    {comp.guide_notes?.playstyle && (
                      <span className="hidden sm:inline-block text-[9px] font-semibold px-1.5 py-0.5 rounded bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                        {comp.guide_notes.playstyle}
                      </span>
                    )}
                  </div>
                  <ScoreBadge score={score} />
                </div>

                {/* Row 2: Core Units with Star, Carry Indicator & BiS Items */}
                <div className="flex items-start gap-1.5 flex-wrap">
                  {comp.core_units.slice(0, 8).map((unit) => {
                    const resolved =
                      resolveUnit(unit.champion_id, { lang: language }) ??
                      (unit.name ? resolveUnit(unit.name, { lang: language }) : null);
                    const finalIcon = resolved?.iconUrl || unit.icon_url;
                    const finalName = resolved?.name || unit.name;
                    const finalCost = resolved?.cost ?? unit.cost;

                    return (
                      <ChampionIcon
                        key={unit.champion_id}
                        name={finalName}
                        cost={finalCost}
                        iconUrl={finalIcon}
                        size="sm"
                        isCarry={unit.is_carry}
                        isMainTank={unit.is_main_tank}
                        bisItems={unit.bis_items}
                        showName={false}
                        className="shrink-0"
                      />
                    );
                  })}
                </div>

                {/* Row 3: Actionable Insights (Slam Ngay & Ưu Tiên Đi Chợ) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[var(--border-subtle)] text-[11px]">
                  {/* Slam Item */}
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Zap size={12} style={{ color: 'var(--tier-a)' }} className="shrink-0" />
                    <span className="font-semibold shrink-0" style={{ color: 'var(--tier-a)' }}>
                      Slam ngay:
                    </span>
                    {slamItem ? (
                      <div className="flex items-center gap-1 min-w-0 truncate">
                        <ItemIcon item={slamItem} size={18} showTooltip />
                        <span className="text-[var(--text-primary)] font-medium truncate">
                          {slamItem}
                        </span>
                      </div>
                    ) : (
                      <span className="text-[var(--text-muted)] italic">Chưa đủ mảnh ghép</span>
                    )}
                  </div>

                  {/* Carousel Priority */}
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Compass size={12} className="text-[var(--accent-primary)] shrink-0" />
                    <span className="text-[var(--accent-primary)] font-semibold shrink-0">
                      Ưu tiên Đi Chợ:
                    </span>
                    {carouselPriority ? (
                      <div className="flex items-center gap-1 min-w-0 truncate" title={`Lấy ${carouselPriority.componentName} để hoàn thành ${carouselPriority.targetItemName}`}>
                        <div className="w-4 h-4 rounded overflow-hidden shrink-0 border border-[var(--accent-primary)]/40">
                          <Image
                            src={carouselPriority.iconUrl}
                            alt={carouselPriority.componentName}
                            width={16}
                            height={16}
                            className="w-full h-full object-cover"
                            unoptimized
                          />
                        </div>
                        <span className="text-[var(--text-primary)] font-bold truncate">
                          {carouselPriority.componentName}
                        </span>
                        <span className="text-[var(--text-muted)] text-[10px] shrink-0">
                          → {carouselPriority.targetItemName}
                        </span>
                      </div>
                    ) : (
                      <span className="text-[var(--text-muted)] italic">Đủ đồ chuẩn</span>
                    )}
                  </div>
                </div>

                {/* Row 4: Matched Items Pills */}
                {matchedItems.length > 0 && (
                  <div className="flex items-center gap-1.5 pt-1 text-[10px]">
                    <span className="text-[var(--text-muted)] flex items-center gap-1 tabular-nums">
                      <CheckCircle2 size={10} style={{ color: 'var(--tier-c)' }} />
                      Đồ khớp ({matchedItems.length}):
                    </span>
                    <div className="flex items-center gap-1 flex-wrap">
                      {matchedItems.map((item, i) => (
                        <div key={i} className="flex items-center gap-1 bg-[var(--bg-surface)] px-1 py-0.5 rounded border border-[var(--border-subtle)]">
                          <ItemIcon item={item} size={14} showTooltip />
                          <span className="text-[var(--text-secondary)] text-[9px]">{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
