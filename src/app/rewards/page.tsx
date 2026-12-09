import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Set19RewardsTab, type RewardEntity } from '@/components/database/Set19RewardsTab';
import { IS_SET_19 } from '@/lib/config/set';
import { getDatabaseReferencePayload } from '@/lib/data/catalog/database-payload';

export const metadata: Metadata = {
  title: 'Phần thưởng Mùa 19 | TFT Tool',
};

export const revalidate = 3600;

function toRewardEntity({ id, name, name_en, icon_url, set_id, cost }: RewardEntity): RewardEntity {
  return { id, name, name_en, icon_url, set_id, cost };
}

export default async function RewardsPage() {
  if (!IS_SET_19) notFound();

  const { catalogItems, champions } = await getDatabaseReferencePayload();
  return <Set19RewardsTab items={catalogItems.map(toRewardEntity)} champions={champions.map(toRewardEntity)} />;
}
