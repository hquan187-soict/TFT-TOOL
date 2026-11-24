'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Cpu,
  Database,
  RefreshCw,
} from 'lucide-react';
import { StaticEntity } from '@/types/tft';
import { ChampionIcon } from '@/components/ui/ChampionIcon';
import {
  fetchTftMetaRow,
  parseAndResolveTftMeta,
  ParsedTftMetaPayload,
  TftMetaRow,
} from '@/lib/meta/ai-meta-insights';

export interface AiMetaInsightsPanelProps {
  staticEntities?: StaticEntity[];
  activeSetId?: string;
  initialRow?: TftMetaRow | null;
  defaultLimit?: number;
  standalone?: boolean;
}

function formatIsoVi(iso: string | null): string {
  if (!iso) return 'Chưa rõ';
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return iso;
  const d = new Date(ms);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${hh}:${mm} · ${dd}/${mo}/${yyyy}`;
}

function formatImportance(val: number | null): string {
  if (val === null) return '--';
  if (Math.abs(val) >= 100) return val.toFixed(0);
  if (Math.abs(val) >= 10) return val.toFixed(1);
  if (Math.abs(val) >= 1) return val.toFixed(2);
  return val.toFixed(4);
}

export const AiMetaInsightsPanel: React.FC<AiMetaInsightsPanelProps> = ({
  staticEntities = [],
  activeSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19',
  initialRow = null,
  defaultLimit = 10,
  standalone = false,
}) => {
  const [row, setRow] = useState<TftMetaRow | null>(initialRow);
  const [isLoading, setIsLoading] = useState<boolean>(!initialRow);
  const [error, setError] = useState<string | null>(null);
  const [showAll, setShowAll] = useState<boolean>(standalone);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    const result = await fetchTftMetaRow();
    if (result.error) {
      setError(result.error);
    } else if (result.row) {
      setRow(result.row);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (!initialRow) {
      void loadData();
    }
  }, [initialRow, loadData]);

  const parsed: ParsedTftMetaPayload | null = useMemo(() => {
    if (!row) return null;
    return parseAndResolveTftMeta(row, staticEntities, activeSetId);
  }, [row, staticEntities, activeSetId]);

  const displayedUnits = useMemo(() => {
    if (!parsed) return [];
    return showAll ? parsed.units : parsed.units.slice(0, defaultLimit);
  }, [parsed, showAll, defaultLimit]);

  const hasExtraMetrics = useMemo(() => {
    if (!parsed) return { top4: false, win: false, avg: false, games: false };
    return {
      top4: parsed.units.some((u) => u.top4Rate !== null),
      win: parsed.units.some((u) => u.winRate !== null),
      avg: parsed.units.some((u) => u.avgPlacement !== null),
      games: parsed.units.some((u) => u.gamesCount !== null),
    };
  }, [parsed]);

  return (
    <section
      aria-label="Phân tích Meta AI từ Supabase"
      className="surface-card overflow-hidden"
    >
      {/* ── Compact Telemetry Header ── */}
      <div className="px-4 py-2.5 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded-[6px] bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center shrink-0">
            <Cpu className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          </div>
          <h2 className="text-sm font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
            AI Meta Insights · Top Tướng Leo Rank
          </h2>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[5px] bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-semibold text-emerald-400 whitespace-nowrap">
            <Database className="w-2.5 h-2.5" />
            Supabase Live · tft_meta #1
          </span>
          {parsed?.server && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-[5px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[10px] font-semibold text-[var(--text-secondary)] whitespace-nowrap">
              {parsed.server}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] tabular-nums shrink-0">
          {parsed?.updatedAt && (
            <span className="whitespace-nowrap">
              Cập nhật:{' '}
              <strong className="text-[var(--text-secondary)] font-semibold">
                {formatIsoVi(parsed.updatedAt)}
              </strong>
            </span>
          )}
          {!standalone && (
            <Link
              href="/ai-meta"
              className="px-2 py-1 rounded-[6px] bg-[var(--bg-slot)] hover:bg-[var(--accent-subtle)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors whitespace-nowrap"
            >
              Xem toàn trang
            </Link>
          )}
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={isLoading}
            title="Tải lại dữ liệu từ Supabase"
            className="h-7 px-2 rounded-[6px] bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline font-semibold">Làm mới</span>
          </button>
        </div>
      </div>

      {/* ── Body States ── */}
      {isLoading && !parsed ? (
        <div className="p-3 grid grid-cols-1 md:grid-cols-2 gap-2 animate-pulse">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-14 rounded-[8px] bg-[var(--bg-slot)] border border-[var(--border-subtle)]"
            />
          ))}
        </div>
      ) : error && !parsed ? (
        <div className="px-4 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-rose-400">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-[var(--text-primary)]">
                Không thể tải dữ liệu AI Meta từ Supabase
              </div>
              <div className="text-[var(--text-muted)] mt-0.5">{error}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadData()}
            className="px-3 py-1.5 rounded-[6px] bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)]"
          >
            Thử lại
          </button>
        </div>
      ) : parsed && parsed.units.length === 0 ? (
        <div className="px-4 py-6 text-xs text-[var(--text-muted)] text-center">
          Bảng <code className="text-[var(--text-primary)]">tft_meta</code> (id = 1) hiện chưa có danh sách tướng nào để hiển thị.
        </div>
      ) : parsed ? (
        <div className="p-3 space-y-2.5">
          {/* Sub-meta strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)] px-1 tabular-nums">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="inline-flex items-center gap-1">
                <Activity className="w-3 h-3 text-[var(--accent-primary)]" />
                <span>
                  Mô hình:{' '}
                  <strong className="text-[var(--text-secondary)]">
                    {parsed.modelName}
                  </strong>
                </span>
              </span>
              {parsed.patch && (
                <span>
                  Bản vá:{' '}
                  <strong className="text-[var(--text-secondary)]">
                    {parsed.patch}
                  </strong>
                </span>
              )}
              {parsed.sampleMatches !== null && (
                <span>
                  Mẫu huấn luyện:{' '}
                  <strong className="text-[var(--text-secondary)]">
                    {parsed.sampleMatches.toLocaleString('vi-VN')} trận
                  </strong>
                </span>
              )}
              <span>
                Hiển thị:{' '}
                <strong className="text-[var(--text-primary)]">
                  {displayedUnits.length}/{parsed.units.length}
                </strong>{' '}
                tướng
              </span>
            </div>

            {parsed.extraFeatures.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {parsed.extraFeatures.map((feat) => (
                  <span
                    key={feat.rawId}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[5px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[10px] font-medium text-[var(--text-secondary)]"
                  >
                    <span>{feat.nameVi}:</span>
                    <strong className="text-[var(--accent-primary)] font-mono">
                      {formatImportance(feat.importance)}
                    </strong>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* High-Density Pro Esports Telemetry Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
            {displayedUnits.map((unit) => (
              <div
                key={`${unit.rank}-${unit.rawId}`}
                className="flex items-center gap-3 px-3 py-2 rounded-[8px] bg-[var(--bg-slot)]/70 hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] transition-colors"
              >
                {/* Rank Badge */}
                <div
                  className={`w-7 h-7 rounded-[6px] flex items-center justify-center text-xs font-mono font-bold tabular-nums shrink-0 border ${
                    unit.rank <= 3
                      ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                  }`}
                >
                  #{unit.rank}
                </div>

                {/* Champion Portrait with Cost Border */}
                <div className="shrink-0 -mt-3">
                  <ChampionIcon
                    name={unit.nameVi}
                    cost={unit.cost}
                    iconUrl={unit.iconUrl}
                    starLevel={1}
                    size="sm"
                    showName={false}
                  />
                </div>

                {/* Name + Traits + Raw character_id + Progress Bar */}
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[13px] font-bold text-[var(--text-primary)] truncate">
                        {unit.nameVi}
                      </span>
                      <span className="hidden sm:inline text-[10px] font-mono text-[var(--text-muted)] truncate">
                        {unit.characterId}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums shrink-0">
                      {hasExtraMetrics.top4 && unit.top4Rate !== null && (
                        <span
                          className="text-emerald-400 font-semibold"
                          title="Tỷ lệ vào Top 4"
                        >
                          T4 {unit.top4Rate}%
                        </span>
                      )}
                      {hasExtraMetrics.avg && unit.avgPlacement !== null && (
                        <span
                          className="text-[var(--text-secondary)] font-semibold"
                          title="Hạng trung bình"
                        >
                          Avg {unit.avgPlacement}
                        </span>
                      )}
                      {hasExtraMetrics.win && unit.winRate !== null && (
                        <span
                          className="text-amber-400 font-semibold"
                          title="Tỷ lệ Top 1"
                        >
                          W {unit.winRate}%
                        </span>
                      )}
                      {unit.importance !== null && (
                        <span
                          className="px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--accent-primary)] font-bold"
                          title={parsed.metricLabel}
                        >
                          {formatImportance(unit.importance)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Impact Bar + Traits */}
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-[var(--bg-surface)] overflow-hidden border border-[var(--border-subtle)]">
                      <div
                        className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                        style={{ width: `${unit.normalizedScore}%` }}
                      />
                    </div>
                    {unit.traitsVi.length > 0 && (
                      <span className="text-[10px] text-[var(--text-muted)] truncate max-w-[140px]">
                        {unit.traitsVi.join(' · ')}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Expand / Collapse Top 20 */}
          {parsed.units.length > defaultLimit && (
            <div className="pt-1 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[7px] bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              >
                {showAll ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    <span>Thu gọn Top {defaultLimit}</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    <span>Xem đủ Top {parsed.units.length} tướng AI</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
};
