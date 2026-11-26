'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';

export default function UnitNotFoundPage() {
  const { language } = usePreferences();
  const isEn = language === 'en';

  return (
    <div className="max-w-lg mx-auto my-12 px-4">
      <div className="surface-card p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center shrink-0">
            <ShieldAlert
              className="w-5 h-5 text-[var(--accent-primary)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </div>
          <div className="min-w-0 space-y-1">
            <h1 className="text-base font-bold text-[var(--text-primary)] tracking-tight tabular-nums">
              {isEn ? '404 · Champion Not Found' : '404 · Không tìm thấy tướng'}
            </h1>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {isEn
                ? 'This unit slug does not belong to the active TFT set or has been renamed. Browse the Database or Tier List to pick a live unit.'
                : 'Định danh tướng này không thuộc mùa ĐTCL hiện tại hoặc đã được thay đổi. Hãy mở Thư Viện hoặc Bảng Xếp Hạng để chọn tướng.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--divider-hairline)]">
          <Link
            href="/database"
            className="h-10 lg:h-9 px-3.5 rounded-lg bg-[var(--accent-subtle)] hover:bg-[var(--accent-primary)]/20 border border-[var(--accent-border)] text-xs font-bold text-[var(--accent-primary)] inline-flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
            <span>{isEn ? 'Champion Database' : 'Thư Viện Tướng'}</span>
          </Link>

          <Link
            href="/tier-list"
            className="h-10 lg:h-9 px-3.5 rounded-lg bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 transition-colors"
          >
            <span>{isEn ? 'Tier List' : 'Bảng Xếp Hạng'}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
