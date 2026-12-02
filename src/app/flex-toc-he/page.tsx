import type { Metadata } from 'next';
import { ACTIVE_SET_ID, IS_SET_19 } from '@/lib/config/set';
import { makeFlexCatalog } from '@/lib/flex/catalog';
import { FlexClient } from '@/components/flex/FlexClient';

export const metadata: Metadata = {
  title: 'Flex | TFT Tool',
  description: 'Tìm bàn Flex cấp 8–10 theo carry, tộc/hệ, ấn và pool Collab.',
};

export default function FlexPage() {
  return (
    <main className="space-y-4">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Flex</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">Tìm bàn cấp 8–10 và cách chuyển đồ khi xoay bài.</p>
      </header>
      {IS_SET_19 ? <FlexClient catalog={makeFlexCatalog()} setId={ACTIVE_SET_ID} />
        : <p className="text-sm">Mùa hiện tại chưa có dữ liệu cho Flex.</p>}
    </main>
  );
}
