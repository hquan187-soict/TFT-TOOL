import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import React, { Suspense } from 'react';
import { Metadata } from 'next';
import { getSetMechanicTables } from '@/lib/data/set-tables';
import { ACTIVE_SET_DIGITS, ACTIVE_SET_ID } from '@/lib/config/set';
import { DatabaseHubClient } from '@/components/database/DatabaseHubClient';
import DatabaseLoading from './loading';
import { getDatabaseReferencePayload } from '@/lib/data/catalog/database-payload';

export const metadata: Metadata = {
  title: `Thông Số & Bách Khoa Toàn Thư TFT Mùa ${ACTIVE_SET_DIGITS} | TFT Tool`,
  description:
    'Tra cứu tướng, trang bị, tộc hệ, nâng cấp, ma trận ghép đồ và tỉ lệ roll trong mùa giải TFT.',
};

export const revalidate = 300; // ISR: 5-minute edge cache

export default async function DatabasePage() {
  const { champions, traits, catalogItems, catalogAugments, referenceVersion, augments, metaComps, isLiveDb } =
    await getDatabaseReferencePayload();

  const mechanicTables = getSetMechanicTables(ACTIVE_SET_ID);
  const iconDirectory = join(process.cwd(), 'public', 'icon');
  const specialIcons = (existsSync(iconDirectory) ? readdirSync(iconDirectory) : [])
    .filter((filename) => /^[a-z0-9-]+\.png$/.test(filename))
    .map((filename) => filename.slice(0, -4));

  return (
    <Suspense fallback={<DatabaseLoading />}>
      <DatabaseHubClient
        champions={champions}
        traits={traits}
        items={catalogItems}
        catalogItems={catalogItems}
        specialIcons={specialIcons}
        catalogAugments={catalogAugments}
        referenceVersion={referenceVersion}
        augments={augments}
        metaComps={metaComps}
        mechanicTables={mechanicTables}
        activeSetId={ACTIVE_SET_ID}
        isLiveDb={isLiveDb}
      />
    </Suspense>
  );
}
