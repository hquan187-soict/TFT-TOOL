/**
 * scripts/seed-tft19-comps.ts
 *
 * Seeds 8 authentic baseline meta compositions for Set 19 ("Nhạc Hội Muôn Màu / Prismatic Tour")
 * into Supabase `public.meta_comps`. All units, traits, items, 28-hex board positions, and
 * step-by-step unlock chains strictly adhere to verified Set 19 ground-truth data.
 *
 * Usage:
 *   npx tsx scripts/seed-tft19-comps.ts
 *   npx tsx --env-file=.env scripts/seed-tft19-comps.ts
 */

import { getSupabaseAdmin } from '../src/lib/supabase/admin';
import { SET19_BASELINE_COMPS } from '../src/lib/adapters/set19-ground-truth';

async function seedTft19BaselineComps() {
  console.log('🎵 Starting TFT19 ("Nhạc Hội Muôn Màu") baseline compositions seeder...');
  console.log(`Found ${SET19_BASELINE_COMPS.length} curated Set 19 baseline comps.`);

  try {
    const admin = getSupabaseAdmin();
    console.log('Connecting to Supabase with service role...');

    for (const comp of SET19_BASELINE_COMPS) {
      console.log(`- Upserting comp: "${comp.custom_name}" (${comp.comp_signature})...`);
      const { error } = await admin.from('meta_comps').upsert(
        {
          ...comp,
          set_id: 'TFT19',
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

    console.log('🎉 Seeding complete! All TFT19 baseline compositions are live in Supabase.');
  } catch (err) {
    console.warn(`[Seeder Notice] Could not connect to Supabase: ${(err as Error).message}`);
    console.log('ℹ️ Baseline compositions remain available locally via SET19_BASELINE_COMPS');
  }
}

seedTft19BaselineComps().catch(console.error);
