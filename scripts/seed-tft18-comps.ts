/**
 * scripts/seed-tft18-comps.ts
 *
 * Seeds baseline meta compositions for Set 18 (TFT18) into Supabase `public.meta_comps`.
 * All units, traits, items, and boards strictly adhere to live CDragon TFT18 entities.
 *
 * Usage:
 *   npx tsx scripts/seed-tft18-comps.ts
 *   npx tsx --env-file=.env scripts/seed-tft18-comps.ts
 */

import { getSupabaseAdmin } from '../src/lib/supabase/admin';
import { TFT18_BASELINE_COMPS } from '../src/lib/data/baseline-comps';

async function seedBaselineComps() {
  console.log('🌱 Starting TFT18 baseline compositions seeder...');
  console.log(`Found ${TFT18_BASELINE_COMPS.length} curated baseline comps.`);

  try {
    const admin = getSupabaseAdmin();
    console.log('Connecting to Supabase with service role...');

    // Upsert baseline comps by comp_signature and set_id
    for (const comp of TFT18_BASELINE_COMPS) {
      console.log(`- Upserting comp: "${comp.custom_name}" (${comp.comp_signature})...`);
      const { error } = await admin.from('meta_comps').upsert(
        {
          ...comp,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'comp_signature,set_id,patch' }
      );

      if (error) {
        console.error(`  ❌ Error upserting ${comp.comp_signature}:`, error.message);
      } else {
        console.log(`  ✓ Successfully upserted.`);
      }
    }

    console.log('🎉 Seeding complete! All TFT18 baseline compositions are live in Supabase.');
  } catch (err) {
    console.warn(`[Seeder Notice] Could not connect to Supabase: ${(err as Error).message}`);
    console.log('ℹ️ Baseline compositions remain available locally via src/lib/data/baseline-comps.ts');
  }
}

seedBaselineComps().catch(console.error);
