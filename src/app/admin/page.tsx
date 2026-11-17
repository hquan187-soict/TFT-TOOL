import { AdminClient } from '@/components/admin/AdminClient';
import { checkAdminSession } from './actions';

export const dynamic = 'force-dynamic'; // No caching for admin page

export default async function AdminPage() {
  const isAuthed = await checkAdminSession();

  return (
    <div className="space-y-6">
      {/* ── Admin Header ─────────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#131B2E] via-[#101827] to-[#131B2E] border border-[#1E293B] p-6 shadow-xl">
        <div className="relative z-10 space-y-2">
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500" />
            </span>
            <span className="text-xs font-semibold text-amber-400 uppercase tracking-widest">
              Bảng Điều Khiển Quản Trị
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Admin — Quản Lý Đội Hình Meta
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">
            Chỉnh sửa tên Việt hóa, xếp hạng tier, ghi chú hướng dẫn,
            và bảng vị trí tướng cho các đội hình meta.
          </p>
        </div>
      </div>

      {/* ── Admin Client Shell ───────────────────────────────────────── */}
      <AdminClient initialAuthed={isAuthed} />
    </div>
  );
}
