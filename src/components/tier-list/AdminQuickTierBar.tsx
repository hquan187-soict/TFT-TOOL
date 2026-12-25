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
import { logoutAdmin } from '@/app/admin/actions';
import type { SupportedLanguage } from '@/types/tft';
import { cn } from '@/lib/utils';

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

const TIER_STAMP_CLASSES: Record<
  TierRank,
  { active: string; inactive: string }
> = {
  S: {
    active: 'bg-tier-s text-on-tier-s border-tier-s',
    inactive:
      'bg-surface text-on-surface border-[var(--edge)] hover:border-tier-s',
  },
  A: {
    active: 'bg-tier-a text-on-tier-a border-tier-a',
    inactive:
      'bg-surface text-on-surface border-[var(--edge)] hover:border-tier-a',
  },
  B: {
    active: 'bg-tier-b text-on-tier-b border-tier-b',
    inactive:
      'bg-surface text-on-surface border-[var(--edge)] hover:border-tier-b',
  },
  C: {
    active: 'bg-tier-c text-on-tier-c border-tier-c',
    inactive:
      'bg-surface text-on-surface border-[var(--edge)] hover:border-tier-c',
  },
  D: {
    active: 'bg-tier-d text-on-tier-d border-tier-d',
    inactive:
      'bg-surface-lowest text-on-surface-muted border-hairline hover:border-tier-d hover:text-on-surface',
  },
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

interface AdminApiResponse {
  ok?: boolean;
  verified?: boolean;
  authenticated?: boolean;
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
  const [isUnlocked, setIsUnlocked] = useState<boolean>(false);
  const [keyInput, setKeyInput] = useState<string>('');
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    migrationPending: boolean;
  } | null>(null);

  useEffect(() => {
    try {
      sessionStorage.removeItem('tft_tier_admin_key');
    } catch {
      // ignore storage errors
    }

    let cancelled = false;
    fetch('/api/admin/tiers?checkSession=1', {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
    })
      .then((res) => {
        if (!cancelled && res.ok) {
          setIsUnlocked(true);
        }
      })
      .catch(() => {
        // Stay locked on network failure
      });

    return () => {
      cancelled = true;
    };
  }, []);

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
        credentials: 'same-origin',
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

      setIsUnlocked(true);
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
    void logoutAdmin();
    setIsUnlocked(false);
    setKeyInput('');
    setErrorMsg(null);
    setToast(null);
    onClearSelection?.();
  };

  const handleAssignTier = async (targetTier: TierRank) => {
    if (!isUnlocked || !selectedEntity || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/admin/tiers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'same-origin',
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
        setIsUnlocked(false);
        setToast(null);
        setErrorMsg(
          language === 'vi'
            ? 'Phiên Admin hết hạn hoặc không hợp lệ (401).'
            : 'Admin session expired or invalid (401).'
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
      className="station-paper w-full px-3.5 py-2.5"
      role="region"
      aria-label={
        language === 'vi' ? 'Thanh quản trị xếp hạng nhanh' : 'Admin quick tier bar'
      }
    >
      {!isUnlocked ? (
        <form
          onSubmit={handleUnlock}
          className="flex flex-wrap items-center justify-between gap-2.5"
        >
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-xs bg-surface-lowest border border-hairline text-on-surface-muted shrink-0">
              <KeyRound className="w-3.5 h-3.5" strokeWidth={1.75} />
            </span>
            <span className="font-headline text-sm font-semibold text-on-surface whitespace-nowrap">
              {language === 'vi'
                ? 'Chế độ Admin xếp hạng'
                : 'Admin Tier Curation'}
            </span>
            <span className="hidden sm:inline text-xs text-on-surface-muted">
              {language === 'vi'
                ? 'Nhập khóa bí mật để sửa bậc S–D trực tiếp'
                : 'Enter secret key to reassign S–D tiers live'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 ml-auto">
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
              className="w-40 sm:w-48 station-button px-2.5 rounded-sm bg-surface-lowest border border-hairline-strong text-xs text-on-surface placeholder:text-on-surface-subtle focus:outline-none focus:border-primary"
            />
            <button
              type="submit"
              disabled={isVerifying}
              className="rounded-md inline-flex items-center justify-center min-w-[82px] station-button px-3 bg-primary text-on-primary font-label text-xs font-semibold station-primary transition-colors duration-100 whitespace-nowrap"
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
                className="inline-flex items-center justify-center station-target rounded-sm bg-surface-container border border-hairline text-on-surface-muted hover:text-on-surface hover:border-hairline-strong transition-colors duration-100"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            )}
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Left: Unlocked status & selected entity */}
          <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs bg-[var(--bg-elevated)] border border-hairline-strong text-on-surface tabular-nums text-caption font-semibold shrink-0">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
              <span>ADMIN</span>
            </span>

            {selectedEntity ? (
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                <span className="px-1.5 py-0.5 rounded-xs bg-surface-lowest border border-hairline tabular-nums text-caption font-semibold text-on-surface-muted shrink-0">
                  {getEntityTypeLabel(selectedEntity.entityType, language)}
                </span>
                <span className="font-headline text-sm font-semibold text-on-surface max-w-[180px] sm:max-w-[260px]">
                  {selectedEntity.name}
                </span>
                <span
                  className={cn(
                    'rounded-full inline-flex items-center justify-center w-6 h-6 tabular-nums text-xs font-bold shrink-0',
                    TIER_STAMP_CLASSES[selectedEntity.currentTier].active
                  )}
                >
                  {selectedEntity.currentTier}
                </span>
                {onClearSelection && (
                  <button
                    type="button"
                    onClick={onClearSelection}
                    title={language === 'vi' ? 'Bỏ chọn' : 'Clear selection'}
                    aria-label={language === 'vi' ? 'Bỏ chọn' : 'Clear selection'}
                    className="inline-flex items-center justify-center station-target rounded-sm text-on-surface-muted hover:text-on-surface hover:bg-surface-container transition-colors duration-100 shrink-0"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </button>
                )}
              </div>
            ) : (
              <span className="text-xs text-on-surface-muted">
                {language === 'vi'
                  ? 'Chọn 1 mục bất kỳ bên dưới để đổi hạng S–D'
                  : 'Click any item below to reassign S–D tier'}
              </span>
            )}
          </div>

          {/* Right: 5 one-click tier buttons + Lock + Close */}
          <div className="flex flex-wrap items-center gap-1.5 max-w-full">
            <div
              className="inline-flex items-center gap-1 bg-surface-lowest border border-hairline rounded-sm p-0.5"
              role="group"
              aria-label={
                language === 'vi' ? 'Chọn bậc xếp hạng' : 'Assign tier rank'
              }
            >
              {TIER_RANKS.map((tier) => {
                const isCurrent = selectedEntity?.currentTier === tier;
                const disabled = !selectedEntity || isSubmitting;
                const stampSpec = TIER_STAMP_CLASSES[tier];

                return (
                  <button
                    key={tier}
                    type="button"
                    disabled={disabled}
                    onClick={() => handleAssignTier(tier)}
                    aria-pressed={isCurrent}
                    className={cn(
                      'rounded-full inline-flex items-center justify-center station-target tabular-nums text-xs font-bold border transition-colors duration-100 disabled:cursor-not-allowed',
                      isCurrent ? stampSpec.active : stampSpec.inactive
                    )}
                  >
                    {tier}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleLock}
              className="inline-flex items-center justify-center gap-1 min-w-[68px] station-button px-2.5 rounded-sm bg-surface-container border border-hairline hover:border-hairline-strong font-label text-xs font-semibold text-on-surface-muted hover:text-on-surface transition-colors duration-100 whitespace-nowrap"
            >
              <Lock className="w-3 h-3 shrink-0" strokeWidth={1.75} />
              <span>{language === 'vi' ? 'Khóa' : 'Lock'}</span>
            </button>

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label={language === 'vi' ? 'Đóng thanh Admin' : 'Close Admin bar'}
                className="inline-flex items-center justify-center station-target rounded-sm bg-surface-container border border-hairline text-on-surface-muted hover:text-on-surface hover:border-hairline-strong transition-colors duration-100"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Feedback row: errors or toast */}
      {errorMsg && (
        <div
          role="alert"
          className="mt-2 pt-2 border-t border-hairline flex flex-wrap items-center gap-1.5 text-xs font-medium text-delta-bad"
        >
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
          <span>{errorMsg}</span>
        </div>
      )}

      {toast && !errorMsg && (
        <div
          role="status"
          className={cn(
            'mt-2 pt-2 border-t border-hairline flex flex-wrap items-center gap-1.5 text-xs font-medium',
            toast.migrationPending ? 'text-secondary' : 'text-delta-good'
          )}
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
