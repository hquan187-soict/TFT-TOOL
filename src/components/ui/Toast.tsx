'use client';

import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** Bottom-centre status message, portalled so containers and transforms never clip it. Clears the mobile tab bar. */
export function Toast({ open, children }: { open: boolean; children: ReactNode }) {
  if (!open || typeof document === 'undefined') return null;
  return createPortal(
    <div
      role="status"
      className="toast-in fixed left-1/2 bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] lg:bottom-6 z-[95] flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-body-sm font-medium text-[var(--text-primary)] shadow-[var(--shadow-popover)]"
    >
      {children}
    </div>,
    document.body
  );
}
