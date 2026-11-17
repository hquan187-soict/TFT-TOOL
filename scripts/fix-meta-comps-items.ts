/**
 * scripts/fix-meta-comps-items.ts
 *
 * Repairs all existing `meta_comps` rows in Supabase `public.meta_comps`:
 * Replaces legacy 404 URLs (e.g. `assets/items/tft/...`) in `core_units.bis_items`
 * and `board_positioning.items` with authentic CommunityDragon `.png` URLs.
 *
 * Usage:
 *   npx tsx --env-file=.env scripts/fix-meta-comps-items.ts
 */

import { getSupabaseAdmin } from '../src/lib/supabase/admin';
import { StaticEntity, MetaComp } from '../src/types/tft';
import { resolveItemEntity, buildItemEntityMap } from '../src/lib/adapters/item-resolver';

async function main() {
  console.log('[Fix Meta Items] Connecting to Supabase...');
  const admin = getSupabaseAdmin();
  const activeSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT18';

  // 1. Fetch static entities for items
  let allItems: StaticEntity[] = [];
  let page = 0;
  while (true) {
    const { data, error } = await admin
      .from('static_entities')
      .select('*')
      .eq('entity_type', 'item')
      .range(page * 1000, (page + 1) * 1000 - 1);
    if (error || !data || data.length === 0) break;
    allItems.push(...(data as StaticEntity[]));
    if (data.length < 1000) break;
    page++;
  }

  console.log(`[Fix Meta Items] Loaded ${allItems.length} item entities from static_entities.`);
  const itemMap = buildItemEntityMap(allItems);

  // 2. Fetch all meta comps
  const { data: comps, error: compsErr } = await admin
    .from('meta_comps')
    .select('*')
    .eq('set_id', activeSetId);

  if (compsErr || !comps) {
    console.error('[Fix Meta Items] Error fetching meta_comps:', compsErr);
    process.exit(1);
  }

  console.log(`[Fix Meta Items] Found ${comps.length} meta comps to inspect.`);

  let updatedCount = 0;
  let itemsFixedTotal = 0;

  for (const comp of comps as MetaComp[]) {
    let hasChanges = false;

    // Fix core_units bis_items
    const fixedUnits = (comp.core_units || []).map((unit) => {
      if (!unit.bis_items || unit.bis_items.length === 0) return unit;

      const fixedBis = unit.bis_items.map((rawItem) => {
        const resolved = resolveItemEntity(rawItem, itemMap);
        const resolvedUrl = resolved.icon_url || rawItem;
        if (resolvedUrl !== rawItem) {
          hasChanges = true;
          itemsFixedTotal++;
        }
        return resolvedUrl;
      });

      return {
        ...unit,
        bis_items: fixedBis,
      };
    });

    // Fix board_positioning items
    const fixedBoard = (comp.board_positioning || []).map((pos) => {
      if (!pos.items || pos.items.length === 0) return pos;

      const fixedItems = pos.items.map((rawItem) => {
        const resolved = resolveItemEntity(rawItem, itemMap);
        const resolvedUrl = resolved.icon_url || rawItem;
        if (resolvedUrl !== rawItem) {
          hasChanges = true;
          itemsFixedTotal++;
        }
        return resolvedUrl;
      });

      return {
        ...pos,
        items: fixedItems,
      };
    });

    if (hasChanges) {
      const { error: updateErr } = await admin
        .from('meta_comps')
        .update({
          core_units: fixedUnits,
          board_positioning: fixedBoard,
          updated_at: new Date().toISOString(),
        })
        .eq('comp_signature', comp.comp_signature)
        .eq('set_id', activeSetId);

      if (updateErr) {
        console.warn(`[Fix Meta Items] Failed to update comp ${comp.comp_signature}:`, updateErr.message);
      } else {
        updatedCount++;
      }
    }
  }

  console.log(`[Fix Meta Items] SUCCESS: Updated ${updatedCount}/${comps.length} comps (${itemsFixedTotal} item URLs repaired).`);
}

main().catch(console.error);
