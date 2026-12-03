import type { Metadata } from 'next';
import { ACTIVE_SET_ID, IS_SET_19 } from '@/lib/config/set';
import { makeFlexCatalog } from '@/lib/flex/catalog';
import { FlexClient } from '@/components/flex/FlexClient';
import { PageHeader } from '@/components/ui/PageHeader';

export const metadata: Metadata = {
  title: 'Flex | TFT Tool',
  description: 'Tìm bàn Flex cấp 8–10 theo carry, tộc/hệ, ấn và pool Collab.',
};

export default function FlexPage() {
  return (
    <main className="space-y-4">
      <PageHeader title="Flex 8–10" meta="Tìm bàn cấp 8–10 và cách chuyển đồ khi xoay bài." />
      {IS_SET_19 ? <FlexClient catalog={makeFlexCatalog()} setId={ACTIVE_SET_ID} />
        : <p className="text-sm">Mùa hiện tại chưa có dữ liệu cho Flex.</p>}
    </main>
  );
}
