import { AdminClient } from '@/components/admin/AdminClient';
import { checkAdminSession } from './actions';

export const dynamic = 'force-dynamic'; // No caching for admin page

export default async function AdminPage() {
  const isAuthed = await checkAdminSession();
  const activeSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19';
  const setNumber = activeSetId.replace(/\D/g, '') || '19';

  return (
    <div className="space-y-4">
      {/* ── Single-Row Admin Header (py-3) ─────────────────────────────── */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold tracking-tight text-[var(--text-primary)] truncate">
            Admin — Quản Lý Đội Hình Meta
          </h1>
          <p className="text-xs text-[var(--text-secondary)] truncate">
            Chỉnh sửa tên Việt hóa, xếp hạng tier, ghi chú hướng dẫn và bảng vị trí tướng.
          </p>
        </div>
        <span className="px-2.5 py-1 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)] shrink-0 self-start sm:self-auto tabular-nums">
          Mùa {setNumber} · Editor
        </span>
      </div>

      {/* ── Admin Client Shell ───────────────────────────────────────── */}
      <AdminClient initialAuthed={isAuthed} />
    </div>
  );
}
