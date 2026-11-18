import { getSupabaseAdmin } from '../src/lib/supabase/admin';

async function main() {
  const sb = getSupabaseAdmin();
  const { data: augs } = await sb.from('static_entities').select('id, name, icon_url, mechanics').eq('set_id', 'TFT18').eq('entity_type', 'augment');
  console.log('Augments with missing-t2 count:', augs?.filter(a => a.icon_url?.includes('missing')).length);
  console.log('Augments with real icon count:', augs?.filter(a => !a.icon_url?.includes('missing')).length);
  const realIconAugs = augs?.filter(a => !a.icon_url?.includes('missing')).slice(0, 10);
  console.log('Real icon samples:', realIconAugs?.map(a => ({ id: a.id, name: a.name, icon: a.icon_url })));
}

main().catch(console.error);
