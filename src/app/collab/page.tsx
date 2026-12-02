import React, { Suspense } from 'react';
import { Metadata } from 'next';
import { StaticEntity } from '@/types/tft';
import { ACTIVE_SET_ID } from '@/lib/config/set';
import { getCachedCollabPayload } from '@/lib/data/collab-payload';
import { COLLAB_RULES, isEligibleCollabCandidate } from '@/lib/collab/types';
import {
  getCollabGroupById,
  isCanonicalCollabEligibleId,
} from '@/data/tft19-collab-groups';
import {
  isWithinByteLimit,
  stripControlChars,
} from '@/lib/security/validators';
import { CollabFlexClient } from '@/components/collab/CollabFlexClient';
import CollabLoading from './loading';

export const metadata: Metadata = {
  title: 'Xoay Bài Theo Collab (Mùa 19) | TFT Tool',
  description:
    'Đánh giá pool tướng Hợp Tác (Collab) ngẫu nhiên Mùa 19 theo 5 tiêu chí tham khảo, khớp nhanh 40 nhóm tướng, chấm hạng S–D và gợi ý đội hình mở khóa Sona 7 Vàng.',
};

export const revalidate = 300; // 5-minute ISR cache

function sanitizeUnitsQueryParam(
  rawUnits: string | undefined,
  champions: StaticEntity[]
): string[] {
  if (typeof rawUnits !== 'string') return [];
  const trimmed = rawUnits.trim();
  if (!trimmed || !isWithinByteLimit(trimmed, 512)) return [];

  const clean = stripControlChars(trimmed);
  const knownByLowerId = new Map<string, string>();
  for (const champ of champions) {
    if (!isCanonicalCollabEligibleId(champ.id) || !isEligibleCollabCandidate(champ)) {
      continue;
    }
    knownByLowerId.set(champ.id.toLowerCase(), champ.id);
  }

  const result: string[] = [];
  const seen = new Set<string>();
  for (const token of clean.split(',')) {
    const key = token.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    const canonicalId = knownByLowerId.get(key);
    if (!canonicalId) continue;
    seen.add(key);
    result.push(canonicalId);
    if (result.length >= COLLAB_RULES.MAX_RANDOM_SLOTS) break;
  }

  return result;
}

function sanitizeCollabIdQueryParam(rawCollab?: string): number | null {
  if (typeof rawCollab !== 'string') return null;
  const trimmed = rawCollab.trim();
  if (!trimmed || !isWithinByteLimit(trimmed, 8)) return null;
  const clean = stripControlChars(trimmed);
  if (!/^\d+$/.test(clean)) return null;
  const parsed = Number.parseInt(clean, 10);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 40) return null;
  return parsed;
}

interface CollabPageProps {
  searchParams: Promise<{
    units?: string;
    collab?: string;
  }>;
}

export default async function CollabPage({ searchParams }: CollabPageProps) {
  const [resolvedParams, payload] = await Promise.all([
    searchParams,
    getCachedCollabPayload(),
  ]);

  const initialCollabId = sanitizeCollabIdQueryParam(resolvedParams.collab);
  const matchedPreset = initialCollabId
    ? getCollabGroupById(initialCollabId)
    : null;

  let initialUnitIds: string[];
  if (matchedPreset) {
    const champByLowerId = new Map<string, string>();
    for (const c of payload.champions) {
      champByLowerId.set(c.id.toLowerCase(), c.id);
    }
    initialUnitIds = matchedPreset.units
      .map((u) => champByLowerId.get(u.toLowerCase()) ?? u)
      .slice(0, COLLAB_RULES.MAX_RANDOM_SLOTS);
  } else {
    initialUnitIds = sanitizeUnitsQueryParam(
      resolvedParams.units,
      payload.champions
    );
  }

  return (
    <Suspense fallback={<CollabLoading />}>
      <CollabFlexClient
        key={`${matchedPreset?.id ?? ''}:${initialUnitIds.join(',')}`}
        champions={payload.champions}
        traits={payload.traits}
        metaComps={payload.metaComps}
        telemetry={payload.telemetry}
        sonaChampion={payload.sonaChampion}
        initialUnitIds={initialUnitIds}
        initialCollabId={matchedPreset ? matchedPreset.id : null}
        activeSetId={ACTIVE_SET_ID}
      />
    </Suspense>
  );
}
