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

const ACTIVE_SET_ID = process.env.NEXT_PUBLIC_ACTIVE_SET_ID ?? 'TFT18';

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

  return (
    <main className="min-h-screen bg-[#090B10] text-slate-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Page Title & Breadcrumb Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/[0.08] pb-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
              <span>Xếp Đội Hình 28 Ô</span>
              <span className="text-xs font-mono font-bold text-sky-400 px-2 py-0.5 rounded bg-sky-500/10 border border-sky-500/20">
                TEAM BUILDER
              </span>
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Kéo thả tướng, ghép trang bị, tự động tính mốc tộc/hệ và tạo link chia sẻ bạn bè
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Mùa 18 • Không Lưu DB (Zero-DB Sharing)</span>
          </div>
        </div>

        {/* Builder Workspace Client */}
        <BuilderClient
          initialCode={initialCode}
          allChampions={champions}
          allTraits={traits}
        />
      </div>
    </main>
  );
}
