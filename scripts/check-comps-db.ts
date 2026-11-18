import { getSupabaseAdmin } from '../src/lib/supabase/admin';

async function main() {
  const sb = getSupabaseAdmin();
  if (!sb) return;
  const { data: comps, error } = await sb.from('meta_comps').select('comp_signature, guide_notes').eq('set_id', 'TFT18').limit(5);
  console.log('Error:', error);
  console.log('Sample guide notes:', JSON.stringify(comps));
}

main().catch(console.error);
