import React from 'react';
import { Metadata } from 'next';
import { StaticEntity } from '@/types/tft';
import { getSupabaseClient } from '@/lib/supabase/client';
import { BuilderClient } from '@/components/builder/BuilderClient';

export const metadata: Metadata = {
  title: 'Xếp Đội Hình TFT 28 Ô & Chia Sẻ Link | TFT.VN',
  description:
    'Công cụ xếp đội hình TFT 28 ô chuẩn xác, tự động tính mốc tộc/hệ kích hoạt, ghép trang bị và tạo link chia sẻ tức thì không cần cơ sở dữ liệu.',
};

export const revalidate = 300; // 5-minute ISR cache

const ACTIVE_SET_ID = process.env.NEXT_PUBLIC_ACTIVE_SET_ID ?? 'TFT19';

async function fetchStaticEntities(): Promise<{
  champions: StaticEntity[];
  traits: StaticEntity[];
}> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { champions: [], traits: [] };
  }

  const [champRes, traitRes] = await Promise.all([
    supabase
      .from('static_entities')
      .select('*')
      .eq('set_id', ACTIVE_SET_ID)
      .eq('entity_type', 'champion')
      .order('cost', { ascending: true }),
    supabase
      .from('static_entities')
      .select('*')
      .eq('set_id', ACTIVE_SET_ID)
      .eq('entity_type', 'trait')
      .order('name', { ascending: true }),
  ]);

  return {
    champions: (champRes.data as StaticEntity[]) ?? [],
    traits: (traitRes.data as StaticEntity[]) ?? [],
  };
}

interface BuilderPageProps {
  searchParams: Promise<{
    code?: string;
  }>;
}

export default async function BuilderPage({ searchParams }: BuilderPageProps) {
  const resolvedParams = await searchParams;
  const initialCode = resolvedParams.code || '';

  const { champions, traits } = await fetchStaticEntities();
  const setNumber = ACTIVE_SET_ID.replace(/\D/g, '') || '19';

  return (
    <div className="space-y-4">
      {/* Single-Row Header (py-3) */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight truncate">
            Xếp Đội Hình 28 Ô
          </h1>
          <p className="text-xs text-[var(--text-secondary)] truncate">
            Kéo thả tướng, ghép trang bị, tự động tính mốc tộc/hệ và tạo link chia sẻ tức thì.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="px-2.5 py-1 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums">
            Mùa {setNumber} · URL Sharing
          </span>
        </div>
      </div>

      {/* Builder Workspace Client */}
      <BuilderClient
        initialCode={initialCode}
        allChampions={champions}
        allTraits={traits}
        activeSetId={ACTIVE_SET_ID}
      />
    </div>
  );
}
