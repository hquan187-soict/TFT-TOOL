'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowLeft, RotateCcw } from 'lucide-react';
import { buttonClass } from '@/components/ui/Button';
import { usePreferences } from '@/context/PreferencesContext';

export interface RootErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function RootError({ error, reset }: RootErrorProps) {
  const { language } = usePreferences();
  const isEn = language === 'en';

  useEffect(() => {
    console.error('[TFT Tool] Unhandled route error:', error);
  }, [error]);

  return (
    <div className="max-w-lg mx-auto my-12 px-4">
      <div className="surface-card p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-[var(--tier-s-bg)] border border-[var(--tier-s)]/30 flex items-center justify-center shrink-0">
            <AlertTriangle
              className="w-5 h-5 text-[var(--tier-s)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </div>
          <div className="min-w-0 space-y-1">
            <h1 className="text-base font-bold text-[var(--text-primary)]">
              {isEn ? 'Unable to Load Page Data' : 'Không thể tải dữ liệu trang'}
            </h1>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {isEn
                ? 'A temporary error occurred while connecting or processing TFT telemetry data. Please retry or return to the home page.'
                : 'Đã xảy ra lỗi tạm thời khi kết nối hoặc xử lý dữ liệu ĐTCL. Vui lòng thử tải lại trang hoặc quay về trang chủ.'}
            </p>
          </div>
        </div>

        {error?.digest && (
          <div className="px-2.5 py-1.5 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-caption tabular-nums text-[var(--text-muted)]">
            {isEn ? 'Reference ID' : 'Mã tham chiếu'}: {error.digest}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--divider-hairline)]">
          <button
            type="button"
            onClick={reset}
            className={buttonClass({ variant: 'primary', size: 'lg' })}
          >
            <RotateCcw className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
            <span>{isEn ? 'Retry' : 'Thử lại'}</span>
          </button>

          <Link
            href="/"
            className={buttonClass({ variant: 'secondary', size: 'lg' })}
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
            <span>{isEn ? 'Back to Meta Comps' : 'Về Đội Hình Meta'}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
