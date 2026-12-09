'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  KeyRound,
} from 'lucide-react';

// ─── Types (Client-safe mirror of /api/admin/sync-status) ─────────────────────

type SyncJobStatus =
  | 'ok'
  | 'waiting_for_live_set'
  | 'key_expired_403'
  | 'rate_limited_429'
  | 'error';

type RiotKeySource = 'db_override' | 'env_var' | 'none';

interface SyncStatusRow {
  job_name:
    | 'live_static_sync'
    | 'cdragon_pbe_sync'
    | 'riot_meta_crawler'
    | 'riot_api_health'
    | 'tft_meta_ai';
  active_set_id: string | null;
  detected_patch: string | null;
  status: SyncJobStatus;
  last_success_at: string | null;
  last_run_at: string | null;
  summary: Record<string, unknown>;
  updated_at: string | null;
}

interface SyncStatusResponse {
  ok: boolean;
  available?: boolean;
  statuses?: {
    live_static_sync?: SyncStatusRow;
    cdragon_pbe_sync?: SyncStatusRow;
    riot_meta_crawler?: SyncStatusRow;
    tft_meta_ai?: SyncStatusRow;
    riot_api_health?: SyncStatusRow;
  };
  rows?: SyncStatusRow[];
  riotKey?: {
    configured: boolean;
    maskedKey: string | null;
    source: RiotKeySource;
    lastVerifiedAt: string | null;
    lastStatus: number | null;
  };
  error?: string;
}

interface HotSwapResponse {
  ok: boolean;
  maskedKey?: string;
  source?: RiotKeySource;
  verifiedAt?: string;
  message?: string;
  error?: string;
}

export interface SystemHealthPanelProps {
  onRequireReauth: () => void;
  onToast?: (type: 'success' | 'error', message: string) => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatTimestamp(iso: string | null | undefined): string {
  if (!iso) return 'Chưa có';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Chưa có';

  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  return `${hh}:${min} · ${dd}/${mm}`;
}

type BadgeTone = 'ok' | 'warn' | 'error';

function getBadgeClasses(tone: BadgeTone): string {
  if (tone === 'ok') {
    return 'bg-[var(--tier-c-bg)] text-[var(--tier-c)] border-[var(--tier-c)]/30';
  }
  if (tone === 'error') {
    return 'bg-[var(--tier-s-bg)] text-[var(--tier-s)] border-[var(--tier-s)]/30';
  }
  return 'bg-[var(--tier-b-bg)] text-[var(--tier-b)] border-[var(--tier-b)]/30';
}

function getRiotKeyBadge(
  data: SyncStatusResponse | null
): { label: string; tone: BadgeTone } {
  if (!data?.riotKey || !data.riotKey.configured) {
    return { label: 'Chưa cấu hình', tone: 'warn' };
  }

  const healthStatus = data.statuses?.riot_api_health?.status;
  const lastStatus = data.riotKey.lastStatus;

  if (
    healthStatus === 'key_expired_403' ||
    lastStatus === 401 ||
    lastStatus === 403
  ) {
    return { label: 'Hết hạn 403', tone: 'error' };
  }
  if (healthStatus === 'rate_limited_429' || lastStatus === 429) {
    return { label: 'Giới hạn 429', tone: 'warn' };
  }
  if (healthStatus === 'error') {
    return { label: 'Lỗi kết nối', tone: 'error' };
  }
  return { label: 'Đang hoạt động', tone: 'ok' };
}

function getCdragonBadge(
  row: SyncStatusRow | undefined
): { label: string; tone: BadgeTone } {
  if (!row) {
    return { label: 'Chưa chạy', tone: 'warn' };
  }
  if (row.status === 'ok') {
    return { label: 'Đang hoạt động', tone: 'ok' };
  }
  if (row.status === 'error') {
    return { label: 'Lỗi đồng bộ', tone: 'error' };
  }
  return { label: 'Chờ đồng bộ', tone: 'warn' };
}

function getCrawlerBadge(
  row: SyncStatusRow | undefined
): { label: string; tone: BadgeTone } {
  if (!row || row.status === 'waiting_for_live_set') {
    return { label: 'Chờ Mùa Live', tone: 'warn' };
  }
  if (row.status === 'ok') {
    return { label: 'Đang hoạt động', tone: 'ok' };
  }
  if (row.status === 'key_expired_403') {
    return { label: 'Hết hạn 403', tone: 'error' };
  }
  if (row.status === 'rate_limited_429') {
    return { label: 'Giới hạn 429', tone: 'warn' };
  }
  return { label: row.job_name === 'tft_meta_ai' ? 'Lỗi Meta AI' : 'Lỗi crawler', tone: 'error' };
}

// ─── Component ────────────────────────────────────────────────────────────────

export const SystemHealthPanel: React.FC<SystemHealthPanelProps> = ({
  onRequireReauth,
  onToast,
}) => {
  const [statusData, setStatusData] = useState<SyncStatusResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [authRequired, setAuthRequired] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [newRiotKey, setNewRiotKey] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const response = await fetch('/api/admin/sync-status', {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
      });

      if (response.status === 401) {
        setAuthRequired(true);
        setStatusData(null);
        return;
      }

      const json = (await response.json()) as SyncStatusResponse;
      if (!response.ok || !json.ok) {
        setFetchError(json.error ?? 'Không thể tải trạng thái hệ thống.');
        return;
      }

      setAuthRequired(false);
      setStatusData(json);
    } catch {
      setFetchError('Lỗi kết nối tới API trạng thái hệ thống.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchStatus();
  }, [fetchStatus]);

  const handleHotSwap = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const candidate = newRiotKey.trim();
      if (!candidate || saving) return;

      setSaving(true);
      setFeedback(null);
      try {
        const response = await fetch('/api/admin/riot-key', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'same-origin',
          body: JSON.stringify({ apiKey: candidate }),
          cache: 'no-store',
        });

        if (response.status === 401) {
          setAuthRequired(true);
          setFeedback({
            type: 'error',
            message: 'Phiên xác thực admin đã hết hạn. Vui lòng đăng nhập lại.',
          });
          return;
        }

        const json = (await response.json()) as HotSwapResponse;
        if (!response.ok || !json.ok) {
          const msg = json.error ?? 'Không thể xác thực Riot API Key.';
          setFeedback({ type: 'error', message: msg });
          onToast?.('error', msg);
          return;
        }

        const okMsg = json.message ?? 'Đã xác thực và lưu Riot API Key mới!';
        setNewRiotKey('');
        setFeedback({
          type: 'success',
          message: json.maskedKey ? `${okMsg} (${json.maskedKey})` : okMsg,
        });
        onToast?.('success', okMsg);
        await fetchStatus();
      } catch {
        const errMsg = 'Lỗi kết nối khi kiểm tra Riot API Key.';
        setFeedback({ type: 'error', message: errMsg });
        onToast?.('error', errMsg);
      } finally {
        setSaving(false);
      }
    },
    [newRiotKey, saving, fetchStatus, onToast]
  );

  if (authRequired) {
    return (
      <section className="border border-hairline bg-surface-low">
        <div className="px-3 py-2 border-b border-hairline sm:px-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
            <KeyRound className="w-4 h-4 text-[var(--text-primary)] shrink-0" />
            <h2 className="font-headline text-lg leading-tight font-bold text-on-surface">
              Trạng Thái Hệ Thống &amp; Riot API
            </h2>
          </div>
        </div>
        <div className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[var(--text-secondary)]">
          <span>
            Phiên đăng nhập admin đã hết hạn. Vui lòng đăng nhập lại để xem trạng thái và đổi Riot API Key.
          </span>
          <button
            type="button"
            onClick={onRequireReauth}
            className="px-3 py-1.5 rounded-md bg-[var(--accent-gold)] hover:bg-[var(--accent-gold-hover)] text-[var(--accent-gold-text)] font-bold text-xs shrink-0 transition-colors"
          >
            Đăng nhập lại
          </button>
        </div>
      </section>
    );
  }

  const riotBadge = getRiotKeyBadge(statusData);
  const cdragonRow =
    statusData?.statuses?.live_static_sync ?? statusData?.statuses?.cdragon_pbe_sync;
  const cdragonBadge = getCdragonBadge(cdragonRow);
  // Meta AI là pipeline tự động duy nhất; crawler cũ chỉ hiện khi chưa có lần chạy AI nào
  const crawlerRow = statusData?.statuses?.tft_meta_ai ?? statusData?.statuses?.riot_meta_crawler;
  const crawlerBadge = getCrawlerBadge(crawlerRow);

  return (
    <section className="border border-hairline bg-surface-low">
      {/* ── Header Row ───────────────────────────────────────────────────── */}
      <div className="px-3 py-2 border-b border-hairline sm:px-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
          <KeyRound className="w-4 h-4 text-[var(--text-primary)] shrink-0" />
          <h2 className="font-headline text-lg leading-tight font-bold text-on-surface">
            Trạng Thái Hệ Thống &amp; Riot API
          </h2>
          {statusData && statusData.available === false && (
            <span className="px-2 py-0.5 rounded text-caption font-medium bg-[var(--tier-b-bg)] text-[var(--tier-b)] border border-[var(--tier-b)]/30 shrink-0">
              Chưa chạy migration 005
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => void fetchStatus()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] transition-colors disabled:opacity-50 shrink-0"
        >
          <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới</span>
        </button>
      </div>

      {/* ── Compact 3-Column Hairline-Divided Status Strip ───────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--divider-hairline)]">
        {/* Column 1: Riot API Key */}
        <div className="px-3 py-2.5 flex flex-col gap-1.5 sm:px-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-caption font-semibold uppercase text-[var(--text-muted)]">
              Riot API Key
            </span>
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded border text-caption font-semibold whitespace-nowrap ${getBadgeClasses(
                riotBadge.tone
              )}`}
            >
              {loading && !statusData ? 'Đang tải...' : riotBadge.label}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
            <span className="font-mono text-[var(--text-primary)] truncate">
              {statusData?.riotKey?.maskedKey ?? '—'}
            </span>
            <span className="font-mono text-caption text-[var(--text-muted)] shrink-0">
              {statusData?.riotKey?.source ?? 'none'}
            </span>
          </div>
        </div>

        {/* Column 2: Đồng bộ dữ liệu tĩnh (Live) */}
        <div className="px-3 py-2.5 flex flex-col gap-1.5 sm:px-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-caption font-semibold uppercase text-[var(--text-muted)]">
              Đồng bộ dữ liệu tĩnh (Live)
            </span>
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded border text-caption font-semibold whitespace-nowrap ${getBadgeClasses(
                cdragonBadge.tone
              )}`}
            >
              {loading && !statusData ? 'Đang tải...' : cdragonBadge.label}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
            <span className="text-[var(--text-secondary)]">
              Thành công: {formatTimestamp(cdragonRow?.last_success_at)}
            </span>
            <span className="font-mono text-caption text-[var(--text-muted)] shrink-0">
              {cdragonRow?.detected_patch
                ? `Patch ${cdragonRow.detected_patch}`
                : 'Patch —'}
            </span>
          </div>
        </div>

        {/* Column 3: Crawler Live Meta */}
        <div className="px-3 py-2.5 flex flex-col gap-1.5 sm:px-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-caption font-semibold uppercase text-[var(--text-muted)]">
              {crawlerRow?.job_name === 'riot_meta_crawler' ? 'Crawler Live Meta' : 'Meta AI (03:00)'}
            </span>
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded border text-caption font-semibold whitespace-nowrap ${getBadgeClasses(
                crawlerBadge.tone
              )}`}
            >
              {loading && !statusData ? 'Đang tải...' : crawlerBadge.label}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
            <span className="text-[var(--text-secondary)]">
              Chạy gần nhất: {formatTimestamp(crawlerRow?.last_run_at)}
            </span>
            <span className="font-mono text-caption text-[var(--text-muted)] shrink-0">
              {crawlerRow
                ? [crawlerRow.active_set_id, crawlerRow.detected_patch].filter(Boolean).join(' · ') || '—'
                : '—'}
            </span>
          </div>
          {(() => {
            const tl = crawlerRow?.summary?.tier_list;
            if (!tl || typeof tl !== 'object' || Array.isArray(tl)) return null;
            const rec = tl as Record<string, unknown>;
            const st = typeof rec.status === 'string' ? rec.status : '';
            const text =
              st === 'ok' && typeof rec.entries === 'number'
                ? `Bảng ngày: ${rec.entries} đội hình`
                : `Bảng ngày: ${typeof rec.reason === 'string' ? rec.reason : st || '—'}`;
            return (
              <div className="text-caption tabular-nums text-[var(--text-muted)] truncate">
                {text}
              </div>
            );
          })()}
        </div>
      </div>

      {/* ── Fetch Error Banner (if any) ──────────────────────────────────── */}
      {fetchError && (
        <div className="px-4 py-2 border-t border-[var(--divider-hairline)] bg-[var(--tier-s-bg)] text-xs text-[var(--tier-s)] flex items-center gap-2">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{fetchError}</span>
        </div>
      )}

      {/* ── 3-Second Hot-Swap Console ────────────────────────────────────── */}
      <div className="px-4 py-3 border-t border-[var(--divider-hairline)] bg-[var(--bg-elevated)]/40">
        <form onSubmit={handleHotSwap} className="space-y-1.5">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              key="riot-api-hot-swap-input"
              id="riot-api-hot-swap-input"
              name="riot-api-hot-swap-input"
              type="password"
              value={newRiotKey}
              onChange={(e) => setNewRiotKey(e.target.value)}
              autoComplete="new-password"
              data-lpignore="true"
              data-1p-ignore="true"
              spellCheck={false}
              placeholder="RGAPI-xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              aria-label="Riot API Key mới"
              className="flex-1 min-w-0 px-3 py-2 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder-[var(--text-muted)] font-mono text-xs focus:border-[var(--text-muted)] transition-colors"
            />
            <button
              type="submit"
              disabled={saving || !newRiotKey.trim()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-[var(--accent-gold)] hover:bg-[var(--accent-gold-hover)] text-[var(--accent-gold-text)] font-bold text-xs shrink-0 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{saving ? 'Đang kiểm tra...' : 'Kiểm Tra & Lưu Ngay'}</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
            <p className="text-caption text-[var(--text-muted)]">
              Dùng tạm trong lúc chờ Riot duyệt Personal API Key vĩnh viễn.
            </p>
            {feedback && (
              <div
                role="status"
                className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                  feedback.type === 'success'
                    ? 'text-[var(--tier-c)]'
                    : 'text-[var(--tier-s)]'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{feedback.message}</span>
              </div>
            )}
          </div>
        </form>
      </div>
    </section>
  );
};
