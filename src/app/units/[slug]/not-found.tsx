'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { buttonClass } from '@/components/ui/Button';
import { usePreferences } from '@/context/PreferencesContext';

export default function UnitNotFoundPage() {
  const { language } = usePreferences();
  const isEn = language === 'en';

  return (
    <div className="max-w-lg mx-auto my-12 px-4">
      <div className="surface-card p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-[var(--bg-elevated)] border border-[var(--text-muted)] flex items-center justify-center shrink-0">
            <ShieldAlert
              className="w-5 h-5 text-[var(--text-primary)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </div>
          <div className="min-w-0 space-y-1">
            <h1 className="text-base font-bold text-[var(--text-primary)] tabular-nums">
              {isEn ? '404 · Champion Not Found' : '404 · Không tìm thấy tướng'}
            </h1>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {isEn
                ? 'This unit slug does not belong to the active TFT set or has been renamed. Browse the Database or Tier List to pick a live unit.'
                : 'Định danh tướng này không thuộc mùa ĐTCL hiện tại hoặc đã được thay đổi. Hãy mở thư viện hoặc bảng xếp hạng để chọn tướng.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--divider-hairline)]">
          <Link
            href="/database"
            className={buttonClass({ variant: 'primary', size: 'lg' })}
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
            <span>{isEn ? 'Champion Database' : 'Thư viện tướng'}</span>
          </Link>

          <Link
            href="/tier-list"
            className={buttonClass({ variant: 'secondary', size: 'lg' })}
          >
            <span>{isEn ? 'Tier List' : 'Bảng xếp hạng'}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
