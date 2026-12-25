import { AdminClient, AdminHeader } from '@/components/admin/AdminClient';
import { checkAdminSession } from './actions';

export const dynamic = 'force-dynamic'; // No caching for admin page

export default async function AdminPage() {
  const isAuthed = await checkAdminSession();
  const activeSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19';
  const setNumber = activeSetId.replace(/\D/g, '') || '19';

  return (
    <div className="station-tools space-y-4 [overflow-wrap:anywhere]">
      <AdminHeader setNumber={setNumber} />

      {/* ── Admin Client Shell ───────────────────────────────────────── */}
      <AdminClient initialAuthed={isAuthed} />
    </div>
  );
}
