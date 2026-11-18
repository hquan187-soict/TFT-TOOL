import { resolveUnit } from '../src/lib/adapters/entity-resolver';

async function main() {
  const ids = [
    'DA_18_Xayah', 'DA_18_Ornn', 'DA_Nidalee18_AP', 'DA_18_Hecarim', 'DA_18_Ezreal',
    'DA_18_Azir', 'DA_18_RekSai', 'DA_18_Veigar', 'DA_18_Maokai', 'DA_18_Malphite',
    'DA_18_Yorick', 'DA_18_Yunara', 'DA_18_Sett', 'DA_18_Ahri', 'DA_18_Ashe',
    'DA_18_Elise', 'DA_18_Caitlyn', 'DA_18_Cassiopeia', 'DA_18_Morgana', 'DA_18_Rakan',
    'DA_18_Lillia', 'DA_18_Kobuko', 'DA_18_Teemo', 'DA_18_Rammus', 'DA_18_GnarSmall',
    'DA_18_Tristana', 'DA_18_Sivir', 'DA_Vi18', 'DA_18_Akali_AD', 'DA_18_Varus',
    'DA_Amumu18', 'DA_18_Kennen', 'DA_18_Aphelios', 'DA_18_Diana', 'DA_18_Alune',
    'DA_18_Leona', 'DA_18_Kayle', 'DA_18_Sejuani', 'DA_18_KhaZix', 'DA_18_Rengar',
    'DA_KogMaw18_AD', 'DA_18_Zyra', 'DA_Fiddlesticks18', 'DA_18_Soraka', 'DA_Taric18',
    'DA_18_Ivern', 'DA_Lux18_Base', 'DA_18_Alistar', 'DA_Draven18', 'DA_18_ElderDragon',
    'DA_Karma18', 'DA_18_MasterYi_AD', 'DA_18_Riftbeast', 'DA_Gromp18', 'DA_Murkwolf18',
    'DA_Razorbeak18', 'DA_CrimsonRaptor18', 'DA_Krug18', 'DA_MiniKrug18', 'DA_RedBrambleback18',
    'DA_BlueSentinel18', 'DA_RiftHerald18', 'DA_BaronNashor18', 'DA_Scuttler18'
  ];

  for (const id of ids) {
    const unit = resolveUnit(id);
    if (!unit) {
      console.log('NULL unit for id:', id);
      continue;
    }
    const res = await fetch(unit.iconUrl, { method: 'HEAD' });
    if (res.status !== 200) {
      console.log(`STATUS ${res.status}: ${id} -> ${unit.iconUrl}`);
    }
  }
  console.log('Finished checking units.');
}

main();
