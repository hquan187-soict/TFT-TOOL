'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  CuratedEntityType,
  TIER_RANKS,
  TierRank,
} from '@/lib/tier-list/tier-data';
import type { SupportedLanguage } from '@/types/tft';

export const ADMIN_TIER_KEY_STORAGE = 'tft_tier_admin_key';

export interface SelectedAdminEntity {
  entityType: CuratedEntityType;
  id: string;
  name: string;
  currentTier: TierRank;
}

export interface AdminQuickTierBarProps {
  setId: string;
  language: SupportedLanguage;
  selectedEntity: SelectedAdminEntity | null;
  onTierUpdated: (
    entityType: CuratedEntityType,
    entityId: string,
    newTier: TierRank
  ) => void;
  onClearSelection?: () => void;
  onClose?: () => void;
}

const TIER_COLOR_STYLES: Record<TierRank, { color: string; bg: string }> = {
  S: { color: 'var(--tier-s)', bg: 'var(--tier-s-bg)' },
  A: { color: 'var(--tier-a)', bg: 'var(--tier-a-bg)' },
  B: { color: 'var(--tier-b)', bg: 'var(--tier-b-bg)' },
  C: { color: 'var(--tier-c)', bg: 'var(--tier-c-bg)' },
  D: { color: 'var(--tier-d)', bg: 'var(--tier-d-bg)' },
};

function getEntityTypeLabel(
  entityType: CuratedEntityType,
  language: SupportedLanguage
): string {
  switch (entityType) {
    case 'comp':
      return language === 'vi' ? 'Đội hình' : 'Comp';
    case 'unit':
      return language === 'vi' ? 'Tướng' : 'Unit';
    case 'item':
      return language === 'vi' ? 'Trang bị' : 'Item';
    case 'trait':
      return language === 'vi' ? 'Tộc hệ' : 'Trait';
    case 'augment':
      return language === 'vi' ? 'Lõi' : 'Augment';
  }
}

function readStoredAdminKey(): string | null {
  try {
    const val = sessionStorage.getItem(ADMIN_TIER_KEY_STORAGE);
    return val && val.trim().length > 0 ? val.trim() : null;
  } catch {
    return null;
  }
}

function writeStoredAdminKey(key: string): void {
  try {
    sessionStorage.setItem(ADMIN_TIER_KEY_STORAGE, key);
  } catch {
    // ignore storage quota / private mode error
  }
}

function clearStoredAdminKey(): void {
  try {
    sessionStorage.removeItem(ADMIN_TIER_KEY_STORAGE);
  } catch {
    // ignore storage error
  }
}

interface AdminApiResponse {
  ok?: boolean;
  verified?: boolean;
  migrationPending?: boolean;
  error?: string;
}

export const AdminQuickTierBar: React.FC<AdminQuickTierBarProps> = ({
  setId,
  language,
  selectedEntity,
  onTierUpdated,
  onClearSelection,
  onClose,
}) => {
  const [adminKey, setAdminKey] = useState<string | null>(null);
  const [keyInput, setKeyInput] = useState<string>('');
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    migrationPending: boolean;
  } | null>(null);

  // Hydrate verified key from sessionStorage on mount
  useEffect(() => {
    const saved = readStoredAdminKey();
    if (saved) {
      setAdminKey(saved);
    }
  }, []);

  // Auto-dismiss status toast
  useEffect(() => {
    if (!toast) return;
    const timeoutMs = toast.migrationPending ? 7000 : 3500;
    const timer = setTimeout(() => {
      setToast(null);
    }, timeoutMs);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleUnlock = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = keyInput.trim();
    if (!trimmed) {
      setErrorMsg(
        language === 'vi'
          ? 'Vui lòng nhập khóa Admin.'
          : 'Please enter the admin key.'
      );
      return;
    }

    setIsVerifying(true);
    setErrorMsg(null);
    setToast(null);

    try {
      const res = await fetch('/api/admin/tiers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-key': trimmed,
        },
        body: JSON.stringify({ verifyOnly: true }),
      });

      let data: AdminApiResponse = {};
      try {
        data = (await res.json()) as AdminApiResponse;
      } catch {
        // ignore JSON parse failure
      }

      if (res.status === 401) {
        setErrorMsg(
          language === 'vi'
            ? 'Sai khóa Admin (401). Vui lòng kiểm tra lại.'
            : 'Invalid admin key (401). Please try again.'
        );
        return;
      }

      if (!res.ok) {
        setErrorMsg(
          data.error ||
            (language === 'vi'
              ? `Không thể xác thực (${res.status}).`
              : `Verification failed (${res.status}).`)
        );
        return;
      }

      writeStoredAdminKey(trimmed);
      setAdminKey(trimmed);
      setKeyInput('');
      setErrorMsg(null);
    } catch {
      setErrorMsg(
        language === 'vi'
          ? 'Lỗi kết nối máy chủ khi xác thực Admin.'
          : 'Network error while verifying admin key.'
      );
    } finally {
      setIsVerifying(false);
    }
  };

  const handleLock = () => {
    clearStoredAdminKey();
    setAdminKey(null);
    setKeyInput('');
    setErrorMsg(null);
    setToast(null);
    onClearSelection?.();
  };

  const handleAssignTier = async (targetTier: TierRank) => {
    if (!adminKey || !selectedEntity || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/admin/tiers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-key': adminKey,
        },
        body: JSON.stringify({
          entity_id: selectedEntity.id,
          set_id: setId,
          entity_type: selectedEntity.entityType,
          tier: targetTier,
        }),
      });

      let data: AdminApiResponse = {};
      try {
        data = (await res.json()) as AdminApiResponse;
      } catch {
        // ignore JSON parse failure
      }

      if (res.status === 401) {
        clearStoredAdminKey();
        setAdminKey(null);
        setToast(null);
        setErrorMsg(
          language === 'vi'
            ? 'Khóa Admin hết hạn hoặc không hợp lệ (401).'
            : 'Admin key expired or invalid (401).'
        );
        return;
      }

      if (!res.ok) {
        setErrorMsg(
          data.error ||
            (language === 'vi'
              ? `Cập nhật thất bại (${res.status}).`
              : `Failed to update tier (${res.status}).`)
        );
        return;
      }

      onTierUpdated(selectedEntity.entityType, selectedEntity.id, targetTier);

      if (data.migrationPending) {
        setToast({
          migrationPending: true,
          message:
            language === 'vi'
              ? `Đã đổi hạng ${targetTier}. Lưu ý: hãy chạy 003_curated_tiers.sql trong Supabase để lưu vĩnh viễn.`
              : `Updated to Tier ${targetTier}. Run 003_curated_tiers.sql in Supabase to persist curated_tiers.`,
        });
      } else {
        setToast({
          migrationPending: false,
          message:
            language === 'vi'
              ? `Đã lưu hạng ${targetTier} cho ${selectedEntity.name}`
              : `Saved Tier ${targetTier} for ${selectedEntity.name}`,
        });
      }
    } catch {
      setErrorMsg(
        language === 'vi'
          ? 'Lỗi kết nối khi lưu hạng.'
          : 'Network error while saving tier.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-strong)] px-3 py-2 transition-colors"
      role="region"
      aria-label={
        language === 'vi' ? 'Thanh quản trị xếp hạng nhanh' : 'Admin quick tier bar'
      }
    >
      {!adminKey ? (
        <form
          onSubmit={handleUnlock}
          className="flex flex-wrap items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--accent-primary)] shrink-0">
              <KeyRound className="w-3.5 h-3.5" strokeWidth={1.75} />
            </span>
            <span className="text-xs font-semibold text-[var(--text-primary)] whitespace-nowrap">
              {language === 'vi'
                ? 'Chế độ Admin xếp hạng'
                : 'Admin Tier Curation'}
            </span>
            <span className="hidden sm:inline text-[11px] text-[var(--text-muted)] truncate">
              {language === 'vi'
                ? 'Nhập khóa bí mật để sửa bậc S–D trực tiếp'
                : 'Enter secret key to reassign S–D tiers live'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 ml-auto">
            <input
              type="password"
              value={keyInput}
              onChange={(e) => {
                setKeyInput(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder={
                language === 'vi' ? 'Khóa Admin...' : 'Admin key...'
              }
              autoComplete="current-password"
              className="w-40 sm:w-48 h-7 px-2.5 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
            <button
              type="submit"
              disabled={isVerifying}
              className="inline-flex items-center justify-center min-w-[78px] h-7 px-2.5 rounded-md text-xs font-semibold bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/40 hover:border-[var(--accent-primary)] disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              {isVerifying
                ? language === 'vi'
                  ? 'Đang mở...'
                  : 'Checking...'
                : language === 'vi'
                ? 'Mở khóa'
                : 'Unlock'}
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label={language === 'vi' ? 'Đóng thanh Admin' : 'Close Admin bar'}
                className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            )}
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Left: Unlocked status & selected entity */}
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--accent-subtle)] border border-[var(--accent-primary)]/30 text-[11px] font-semibold text-[var(--accent-primary)] shrink-0">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
              <span>Admin</span>
            </span>

            {selectedEntity ? (
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="px-1.5 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[10px] font-semibold text-[var(--text-secondary)] shrink-0 uppercase tracking-wide">
                  {getEntityTypeLabel(selectedEntity.entityType, language)}
                </span>
                <span className="text-xs font-semibold text-[var(--text-primary)] truncate max-w-[180px] sm:max-w-[260px]">
                  {selectedEntity.name}
                </span>
                <span
                  className="inline-flex items-center justify-center w-5 h-5 rounded text-[11px] font-bold tabular-nums shrink-0 border"
                  style={{
                    color: TIER_COLOR_STYLES[selectedEntity.currentTier].color,
                    backgroundColor:
                      TIER_COLOR_STYLES[selectedEntity.currentTier].bg,
                    borderColor: `color-mix(in srgb, ${
                      TIER_COLOR_STYLES[selectedEntity.currentTier].color
                    } 40%, transparent)`,
                  }}
                >
                  {selectedEntity.currentTier}
                </span>
                {onClearSelection && (
                  <button
                    type="button"
                    onClick={onClearSelection}
                    title={language === 'vi' ? 'Bỏ chọn' : 'Clear selection'}
                    aria-label={language === 'vi' ? 'Bỏ chọn' : 'Clear selection'}
                    className="inline-flex items-center justify-center w-5 h-5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-slot)] transition-colors shrink-0"
                  >
                    <X className="w-3 h-3" strokeWidth={1.75} />
                  </button>
                )}
              </div>
            ) : (
              <span className="text-xs text-[var(--text-secondary)] truncate">
                {language === 'vi'
                  ? 'Chọn 1 mục bất kỳ bên dưới để đổi hạng'
                  : 'Click any item below to reassign tier'}
              </span>
            )}
          </div>

          {/* Right: 5 one-click pastel tier buttons + Lock button */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div
              className="inline-flex items-center gap-1 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-md p-0.5"
              role="group"
              aria-label={
                language === 'vi' ? 'Chọn bậc xếp hạng' : 'Assign tier rank'
              }
            >
              {TIER_RANKS.map((tier) => {
                const style = TIER_COLOR_STYLES[tier];
                const isCurrent = selectedEntity?.currentTier === tier;
                const disabled = !selectedEntity || isSubmitting;

                return (
                  <button
                    key={tier}
                    type="button"
                    disabled={disabled}
                    onClick={() => handleAssignTier(tier)}
                    aria-pressed={isCurrent}
                    style={{
                      color: style.color,
                      backgroundColor: isCurrent ? style.bg : 'transparent',
                      borderColor: isCurrent
                        ? `color-mix(in srgb, ${style.color} 55%, transparent)`
                        : 'transparent',
                    }}
                    className="inline-flex items-center justify-center w-7 h-6 rounded text-xs font-bold tabular-nums border transition-colors hover:bg-[var(--bg-elevated)] disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {tier}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleLock}
              className="inline-flex items-center justify-center gap-1 min-w-[64px] h-7 px-2 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
            >
              <Lock className="w-3 h-3 shrink-0" strokeWidth={1.75} />
              <span>{language === 'vi' ? 'Khóa' : 'Lock'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Feedback row: errors or toast */}
      {errorMsg && (
        <div
          role="alert"
          className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium"
          style={{ color: 'var(--tier-s)' }}
        >
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
          <span>{errorMsg}</span>
        </div>
      )}

      {toast && !errorMsg && (
        <div
          role="status"
          className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium"
          style={{
            color: toast.migrationPending
              ? 'var(--tier-b)'
              : 'var(--accent-primary)',
          }}
        >
          {toast.migrationPending ? (
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
};
