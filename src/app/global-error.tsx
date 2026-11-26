'use client';

import React, { useEffect } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    console.error('[TFT Tool] Critical global error:', error);
  }, [error]);

  return (
    <html lang="vi" className="dark">
      <body className="min-h-screen bg-[#0D0F14] text-[#F1F5F9] font-sans antialiased flex items-center justify-center p-4">
        <main className="max-w-lg w-full rounded-xl bg-[#161922] border border-white/10 p-6 space-y-4 shadow-xl">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-amber-400" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div className="min-w-0 space-y-1">
              <h1 className="text-base font-bold tracking-tight text-white">
                Ứng dụng gặp sự cố nghiêm trọng / Critical Application Error
              </h1>
              <p className="text-xs text-slate-300 leading-relaxed">
                Không thể khởi tạo khung giao diện gốc. Vui lòng thử tải lại ứng dụng hoặc quay về trang chủ.
              </p>
            </div>
          </div>

          {error?.digest && (
            <div className="px-2.5 py-1.5 rounded-md bg-black/30 border border-white/10 text-[11px] font-mono text-slate-400 tabular-nums">
              Digest: {error.digest}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={reset}
              className="h-10 px-4 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-xs font-bold text-amber-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
              <span>Thử lại / Retry</span>
            </button>

            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="h-10 px-4 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>Trang chủ / Home</span>
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
