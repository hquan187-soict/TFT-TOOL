import React from 'react';
import type { Metadata } from 'next';
import { unstable_cache } from 'next/cache';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { ACTIVE_SET_ID } from '@/lib/config/set';
import { fetchTftMetaRow, TftMetaRow } from '@/lib/meta/ai-meta-insights';
import { getSupabaseClient } from '@/lib/supabase/client';
import { StaticEntity } from '@/types/tft';
import { AiMetaInsightsPanel } from '@/components/meta/AiMetaInsightsPanel';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'AI Meta Insights (LightGBM) | TFT Tool',
  description:
    'Phân tích Top 20 tướng ảnh hưởng mạnh nhất đến tỷ lệ Top 4 từ mô hình LightGBM huấn luyện trên dữ liệu Thách Đấu VN2, đồng bộ trực tiếp từ Supabase.',
};

async function fetchStaticEntitiesForAiMeta(activeSetId: string): Promise<StaticEntity[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];

  const rows: StaticEntity[] = [];
  const pageSize = 1000;
  let offset = 0;

  try {
    while (offset < 4000) {
      const { data, error } = await supabase
        .from('static_entities')
        .select('id, set_id, entity_type, name, name_en, icon_url, cost, traits, stats, mechanics')
        .eq('set_id', activeSetId)
        .in('entity_type', ['champion', 'item', 'trait'])
        .order('id', { ascending: true })
        .range(offset, offset + pageSize - 1);

      if (error || !Array.isArray(data) || data.length === 0) break;
      rows.push(...(data as StaticEntity[]));
      if (data.length < pageSize) break;
      offset += pageSize;
    }
  } catch {
    return rows;
  }

  return rows;
}

const getCachedAiMetaPagePayload = unstable_cache(
  async (activeSetId: string): Promise<{
    staticEntities: StaticEntity[];
    initialRow: TftMetaRow | null;
  }> => {
    const [staticEntities, metaResult] = await Promise.all([
      fetchStaticEntitiesForAiMeta(activeSetId),
      fetchTftMetaRow(),
    ]);
    return {
      staticEntities,
      initialRow: metaResult.row,
    };
  },
  ['ai-meta-page-payload-v1'],
  { revalidate: 300, tags: ['ai-meta', 'shell-data'] }
);

export default async function AiMetaPage() {
  const { staticEntities, initialRow } = await getCachedAiMetaPagePayload(ACTIVE_SET_ID);

  return (
    <div className="space-y-3">
      <div className="surface-card px-4 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/"
            className="h-7 px-2 rounded-[6px] bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Trang chủ</span>
          </Link>
          <h1 className="text-base sm:text-lg font-bold tracking-tight text-[var(--text-primary)] truncate">
            Hệ Thống AI Phân Tích Meta TFT
          </h1>
        </div>
        <span className="text-xs font-semibold text-[var(--accent-primary)] whitespace-nowrap">
          Batch Inference · 0đ
        </span>
      </div>

      <AiMetaInsightsPanel
        staticEntities={staticEntities}
        activeSetId={ACTIVE_SET_ID}
        initialRow={initialRow}
        defaultLimit={20}
        standalone={true}
      />
    </div>
  );
}
