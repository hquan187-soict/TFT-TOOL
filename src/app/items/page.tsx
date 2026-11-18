import React from 'react';
import { StaticEntity, MetaComp } from '@/types/tft';
import { getSupabaseClient } from '@/lib/supabase/client';
import { getBaselineComps, TFT18_BASELINE_COMPS } from '@/lib/data/baseline-comps';
import { buildTraitEntityMap, enrichCoreTraits } from '@/lib/adapters/trait-resolver';
import { ItemFlexClient } from '@/components/items/ItemFlexClient';

export const revalidate = 300; // ISR: revalidate every 5 minutes

const ACTIVE_SET_ID = process.env.NEXT_PUBLIC_ACTIVE_SET_ID ?? 'TFT19';

async function fetchStaticEntities(): Promise<{
  champions: StaticEntity[];
  items: StaticEntity[];
  traits: StaticEntity[];
}> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { champions: [], items: [], traits: [] };
  }

  const [champRes, itemRes, traitRes] = await Promise.all([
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
      .eq('entity_type', 'item')
      .limit(500),
    supabase
      .from('static_entities')
      .select('*')
      .eq('set_id', ACTIVE_SET_ID)
      .eq('entity_type', 'trait')
      .order('name', { ascending: true }),
  ]);

  return {
    champions: (champRes.data as StaticEntity[]) ?? [],
    items: (itemRes.data as StaticEntity[]) ?? [],
    traits: (traitRes.data as StaticEntity[]) ?? [],
  };
}

async function fetchMetaComps(): Promise<MetaComp[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return getBaselineComps(ACTIVE_SET_ID);

  const { data, error } = await supabase
    .from('meta_comps')
    .select('*')
    .eq('set_id', ACTIVE_SET_ID)
    .order('avg_placement', { ascending: true })
    .limit(50);

  if (error || !data || data.length === 0) {
    return getBaselineComps(ACTIVE_SET_ID);
  }

  return data as MetaComp[];
}

export default async function ItemsPage() {
  const [{ champions, items, traits }, rawComps] = await Promise.all([
    fetchStaticEntities(),
    fetchMetaComps(),
  ]);

  const traitMap = buildTraitEntityMap(traits, ACTIVE_SET_ID);
  const metaComps = rawComps.map((comp) => ({
    ...comp,
    core_traits: enrichCoreTraits(comp.core_traits || [], traitMap),
  }));

  return (
    <ItemFlexClient
      champions={champions}
      items={items}
      traits={traits}
      metaComps={metaComps}
      activeSetId={ACTIVE_SET_ID}
    />
  );
}
