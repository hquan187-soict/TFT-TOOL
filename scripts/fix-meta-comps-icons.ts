import { getSupabaseAdmin } from '../src/lib/supabase/admin';
import type { MetaComp, StaticEntity, CompUnit, HexPosition, ChampionCost } from '../src/types/tft';

function normalizeKey(str: string): string {
  return str
    .toLowerCase()
    .replace(/^tft\d+_/, '')
    .replace(/^tft_/, '')
    .replace(/^da_\d+_/, '')
    .replace(/^da_/, '')
    .replace(/\d+$/, '')
    .replace(/[^a-z0-9]/g, '');
}

async function fixComps() {
  console.log('🔧 Starting meta_comps icon & name repair...');
  const sb = getSupabaseAdmin();

  // 1. Fetch all champions from static_entities
  const { data: champions, error: champErr } = await sb
    .from('static_entities')
    .select('id, name, icon_url, cost')
    .eq('set_id', 'TFT18')
    .eq('entity_type', 'champion');

  if (champErr || !champions) {
    console.error('Failed to fetch champions:', champErr?.message);
    return;
  }

  console.log(`Loaded ${champions.length} champion entities.`);

  // Build lookup map
  const entityMap = new Map<string, StaticEntity>();
  for (const c of champions) {
    const entity = c as StaticEntity;
    entityMap.set(entity.id, entity);
    entityMap.set(entity.id.toLowerCase(), entity);
    entityMap.set(normalizeKey(entity.id), entity);
    if (entity.name) {
      entityMap.set(entity.name, entity);
      entityMap.set(entity.name.toLowerCase(), entity);
      entityMap.set(normalizeKey(entity.name), entity);
    }
  }

  function lookup(idOrName: string): StaticEntity | undefined {
    if (!idOrName) return undefined;
    const clean = normalizeKey(idOrName);
    return (
      entityMap.get(idOrName) ??
      entityMap.get(idOrName.toLowerCase()) ??
      entityMap.get(clean) ??
      entityMap.get(`da_18_${clean}`) ??
      entityMap.get(`da_${clean}`)
    );
  }

  // 2. Fetch all meta_comps
  const { data: comps, error: compsErr } = await sb
    .from('meta_comps')
    .select('*')
    .eq('set_id', 'TFT18');

  if (compsErr || !comps) {
    console.error('Failed to fetch meta_comps:', compsErr?.message);
    return;
  }

  console.log(`Found ${comps.length} meta comps to inspect & update.`);

  let updatedCount = 0;
  for (const comp of comps as MetaComp[]) {
    let hasChanged = false;

    // Fix core_units
    const fixedUnits: CompUnit[] = (comp.core_units || []).map((u) => {
      const match = lookup(u.champion_id) || lookup(u.name);
      if (match) {
        if (match.icon_url !== u.icon_url || match.name !== u.name || match.cost !== u.cost) {
          hasChanged = true;
          return {
            ...u,
            name: match.name,
            icon_url: match.icon_url,
            cost: (match.cost as ChampionCost) || u.cost,
          };
        }
      }
      return u;
    });

    // Fix board_positioning
    const fixedBoard: HexPosition[] = (comp.board_positioning || []).map((p) => {
      const match = lookup(p.champion_id);
      if (match) {
        if (match.icon_url !== p.icon_url || match.cost !== p.cost) {
          hasChanged = true;
          return {
            ...p,
            icon_url: match.icon_url,
            cost: (match.cost as ChampionCost) || p.cost,
          };
        }
      }
      return p;
    });

    if (hasChanged) {
      const { error: updateErr } = await sb
        .from('meta_comps')
        .update({
          core_units: fixedUnits,
          board_positioning: fixedBoard,
          updated_at: new Date().toISOString(),
        })
        .eq('comp_signature', comp.comp_signature)
        .eq('set_id', comp.set_id)
        .eq('patch', comp.patch);

      if (updateErr) {
        console.warn(`Failed to update ${comp.comp_signature}: ${updateErr.message}`);
      } else {
        updatedCount++;
      }
    }
  }

  console.log(`✅ Successfully enriched and updated ${updatedCount} / ${comps.length} meta comps in Supabase!`);
}

fixComps().catch(console.error);
