import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { loadTierListHubData } from '@/lib/tier-list/tier-data';
import { ACTIVE_SET_DIGITS, ACTIVE_SET_ID } from '@/lib/config/set';
import { TierListClientHub } from '@/components/tier-list/TierListClientHub';
import TierListLoading from './loading';

export const revalidate = 300;

export const metadata: Metadata = {
  title: `Trung Tâm Xếp Hạng Mùa ${ACTIVE_SET_DIGITS} | TFT.VN`,
  description: `Bảng xếp hạng Meta ĐTCL Mùa ${ACTIVE_SET_DIGITS} (Đội Hình, Tướng, Trang Bị & Ấn, Tộc Hệ, Lõi Nâng Cấp) theo dữ liệu Thách Đấu đa khu vực & xếp hạng tham khảo.`,
};

export default async function TierListPage() {
  const payload = await loadTierListHubData(ACTIVE_SET_ID);

  return (
    <Suspense fallback={<TierListLoading />}>
      <TierListClientHub initialData={payload} />
    </Suspense>
  );
}
