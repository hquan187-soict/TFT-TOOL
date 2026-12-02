import type { ChampionArchetype } from '@/lib/adapters/champion-builds';
import { ACTIVE_SET_ID } from '@/lib/config/set';
import type { StaticEntity } from '@/types/tft';

// Set 19 champion and item IDs from the active catalog. Core trios are based on the
// supplied portrait grid, adjusted using champion abilities where icons are ambiguous.
// The alternative pair replaces slots two and three.
type ChampionBuildReference = readonly [
  archetype: ChampionArchetype,
  core: readonly [string, string, string],
  alternatives: readonly [string, string],
];

const SET19_CHAMPION_BUILD_REFERENCE: Readonly<Partial<Record<string, ChampionBuildReference>>> = {
  // 1-cost
  tft19_elise: ['tank_support', ['DA_GargoyleStoneplate', 'DA_WarmogsArmor', 'DA_ProtectorsVow'], ['DA_Crownguard', 'DA_SpiritVisage']],
  tft19_gnar: ['ad_carry', ['DA_GuinsoosRageblade', 'DA_StrikersFlail', 'DA_GiantSlayer'], ['DA_Deathblade', 'DA_LastWhisper']],
  tft19_katarina: ['melee_fighter', ['DA_RabadonsDeathcap', 'DA_HandOfJustice', 'DA_JeweledGauntlet'], ['DA_Bloodthirster', 'DA_StrikersFlail']],
  tft19_kayn: ['melee_fighter', ['DA_InfinityEdge', 'DA_HandOfJustice', 'DA_Bloodthirster'], ['DA_SteraksGage', 'DA_EdgeOfNight']],
  tft19_kennen: ['tank_support', ['DA_GargoyleStoneplate', 'DA_WarmogsArmor', 'DA_SpiritVisage'], ['DA_TitansResolve', 'DA_SteadfastHeart']],
  tft19_kobuko: ['tank_support', ['DA_GargoyleStoneplate', 'DA_Crownguard', 'DA_SpiritVisage'], ['DA_DragonsClaw', 'DA_BrambleVest']],
  tft19_lillia: ['tank_support', ['DA_GargoyleStoneplate', 'DA_WarmogsArmor', 'DA_Crownguard'], ['DA_SpiritVisage', 'DA_ProtectorsVow']],
  tft19_neeko: ['ap_carry', ['DA_NashorsTooth', 'DA_StrikersFlail', 'DA_SpearOfShojin'], ['DA_JeweledGauntlet', 'DA_RabadonsDeathcap']],
  tft19_olaf: ['tank_support', ['DA_GargoyleStoneplate', 'DA_WarmogsArmor', 'DA_SpiritVisage'], ['DA_TitansResolve', 'DA_SteadfastHeart']],
  tft19_sett: ['tank_support', ['DA_GargoyleStoneplate', 'DA_WarmogsArmor', 'DA_SpiritVisage'], ['DA_SteadfastHeart', 'DA_ProtectorsVow']],
  tft19_taric: ['tank_support', ['DA_GargoyleStoneplate', 'DA_WarmogsArmor', 'DA_Crownguard'], ['DA_ProtectorsVow', 'DA_SpiritVisage']],
  tft19_varus: ['ad_carry', ['DA_InfinityEdge', 'DA_StrikersFlail', 'DA_SpearOfShojin'], ['DA_Deathblade', 'DA_LastWhisper']],
  tft19_yunara: ['ad_carry', ['DA_GuinsoosRageblade', 'DA_StrikersFlail', 'DA_HextechGunblade'], ['DA_Deathblade', 'DA_GiantSlayer']],
  tft19_ziggs: ['ap_carry', ['DA_GuinsoosRageblade', 'DA_NashorsTooth', 'DA_StrikersFlail'], ['DA_RabadonsDeathcap', 'DA_HextechGunblade']],
  tft19_zoe: ['ap_carry', ['DA_RabadonsDeathcap', 'DA_StrikersFlail', 'DA_SpearOfShojin'], ['DA_JeweledGauntlet', 'DA_NashorsTooth']],

  // 2-cost
  tft19_annie: ['tank_support', ['DA_GargoyleStoneplate', 'DA_WarmogsArmor', 'DA_Crownguard'], ['DA_SpiritVisage', 'DA_SteadfastHeart']],
  tft19_ashe: ['ad_carry', ['DA_StrikersFlail', 'DA_KrakensFury', 'DA_InfinityEdge'], ['DA_Deathblade', 'DA_GuinsoosRageblade']],
  tft19_camille: ['melee_fighter', ['DA_InfinityEdge', 'DA_Bloodthirster', 'DA_StrikersFlail'], ['DA_HandOfJustice', 'DA_SteraksGage']],
  tft19_ezreal: ['ad_carry', ['DA_InfinityEdge', 'DA_StrikersFlail', 'DA_BlueBuff'], ['DA_Deathblade', 'DA_GiantSlayer']],
  tft19_gragas: ['tank_support', ['DA_GargoyleStoneplate', 'DA_Crownguard', 'DA_WarmogsArmor'], ['DA_SpiritVisage', 'DA_ProtectorsVow']],
  tft19_illaoi: ['tank_support', ['DA_GargoyleStoneplate', 'DA_SpiritVisage', 'DA_SteadfastHeart'], ['DA_WarmogsArmor', 'DA_DragonsClaw']],
  tft19_jax: ['melee_fighter', ['DA_Bloodthirster', 'DA_SpearOfShojin', 'DA_HandOfJustice'], ['DA_JeweledGauntlet', 'DA_Crownguard']],
  tft19_karthus: ['ap_carry', ['DA_RabadonsDeathcap', 'DA_StrikersFlail', 'DA_SpearOfShojin'], ['DA_JeweledGauntlet', 'DA_BlueBuff']],
  tft19_lucian: ['ad_carry', ['DA_InfinityEdge', 'DA_StrikersFlail', 'DA_SpearOfShojin'], ['DA_Deathblade', 'DA_HandOfJustice']],
  tft19_lulu: ['ap_carry', ['DA_BlueBuff', 'DA_VoidStaff', 'DA_StrikersFlail'], ['DA_RabadonsDeathcap', 'DA_Morellonomicon']],
  tft19_lux: ['ap_carry', ['DA_RabadonsDeathcap', 'DA_StrikersFlail', 'DA_SpearOfShojin'], ['DA_JeweledGauntlet', 'DA_BlueBuff']],
  tft19_nasus: ['tank_support', ['DA_Crownguard', 'DA_SpiritVisage', 'DA_SteadfastHeart'], ['DA_GargoyleStoneplate', 'DA_WarmogsArmor']],
  tft19_qiyana: ['melee_fighter', ['DA_HandOfJustice', 'DA_EdgeOfNight', 'DA_Bloodthirster'], ['DA_InfinityEdge', 'DA_SteraksGage']],
  tft19_renataglasc: ['ap_carry', ['DA_ArchangelsStaff', 'DA_BlueBuff', 'DA_HextechGunblade'], ['DA_RabadonsDeathcap', 'DA_Morellonomicon']],
  tft19_renekton: ['tank_support', ['DA_GargoyleStoneplate', 'DA_WarmogsArmor', 'DA_Crownguard'], ['DA_SpiritVisage', 'DA_SteadfastHeart']],
  tft19_samira: ['ad_carry', ['DA_InfinityEdge', 'DA_StrikersFlail', 'DA_SpearOfShojin'], ['DA_LastWhisper', 'DA_GiantSlayer']],
  tft19_seraphine: ['ap_carry', ['DA_VoidStaff', 'DA_StrikersFlail', 'DA_SpearOfShojin'], ['DA_RabadonsDeathcap', 'DA_JeweledGauntlet']],
  tft19_tristana: ['ad_carry', ['DA_Deathblade', 'DA_InfinityEdge', 'DA_GiantSlayer'], ['DA_LastWhisper', 'DA_StrikersFlail']],

  // 3-cost
  tft19_amumu: ['tank_support', ['DA_GargoyleStoneplate', 'DA_SpiritVisage', 'DA_BrambleVest'], ['DA_WarmogsArmor', 'DA_Crownguard']],
  tft19_bard: ['ap_carry', ['DA_RabadonsDeathcap', 'DA_NashorsTooth', 'DA_StrikersFlail'], ['DA_ArchangelsStaff', 'DA_JeweledGauntlet']],
  tft19_braum: ['tank_support', ['DA_GargoyleStoneplate', 'DA_Crownguard', 'DA_WarmogsArmor'], ['DA_SpiritVisage', 'DA_ProtectorsVow']],
  tft19_briar: ['melee_fighter', ['DA_Bloodthirster', 'DA_HandOfJustice', 'DA_Deathblade'], ['DA_SteraksGage', 'DA_EdgeOfNight']],
  tft19_draven: ['ad_carry', ['DA_BlueBuff', 'DA_InfinityEdge', 'DA_StrikersFlail'], ['DA_Deathblade', 'DA_LastWhisper']],
  tft19_ekko: ['tank_support', ['DA_Crownguard', 'DA_GargoyleStoneplate', 'DA_SpiritVisage'], ['DA_ProtectorsVow', 'DA_SteadfastHeart']],
  tft19_evelynn: ['melee_fighter', ['DA_RabadonsDeathcap', 'DA_HandOfJustice', 'DA_StrikersFlail'], ['DA_JeweledGauntlet', 'DA_HextechGunblade']],
  tft19_galio: ['tank_support', ['DA_GargoyleStoneplate', 'DA_SpiritVisage', 'DA_WarmogsArmor'], ['DA_ProtectorsVow', 'DA_DragonsClaw']],
  tft19_ksante: ['tank_support', ['DA_GargoyleStoneplate', 'DA_WarmogsArmor', 'DA_Crownguard'], ['DA_SteadfastHeart', 'DA_SpiritVisage']],
  tft19_kaisa: ['ad_carry', ['DA_GuinsoosRageblade', 'DA_InfinityEdge', 'DA_Deathblade'], ['DA_LastWhisper', 'DA_GiantSlayer']],
  tft19_malzahar: ['ap_carry', ['DA_RabadonsDeathcap', 'DA_StrikersFlail', 'DA_HextechGunblade'], ['DA_SpearOfShojin', 'DA_Morellonomicon']],
  tft19_senna: ['ad_carry', ['DA_BlueBuff', 'DA_InfinityEdge', 'DA_Deathblade'], ['DA_StrikersFlail', 'DA_GiantSlayer']],
  tft19_swain: ['tank_support', ['DA_GargoyleStoneplate', 'DA_WarmogsArmor', 'DA_BrambleVest'], ['DA_Crownguard', 'DA_SpiritVisage']],
  tft19_syndra: ['ap_carry', ['DA_BlueBuff', 'DA_NashorsTooth', 'DA_RabadonsDeathcap'], ['DA_JeweledGauntlet', 'DA_StrikersFlail']],
  tft19_tibbers: ['tank_support', ['DA_Crownguard', 'DA_GargoyleStoneplate', 'DA_WarmogsArmor'], ['DA_ProtectorsVow', 'DA_BrambleVest']],
  tft19_viego: ['melee_fighter', ['DA_InfinityEdge', 'DA_HandOfJustice', 'DA_StrikersFlail'], ['DA_Bloodthirster', 'DA_SteraksGage']],

  // 4-cost
  tft19_ahri: ['ap_carry', ['DA_SpearOfShojin', 'DA_RabadonsDeathcap', 'DA_StrikersFlail'], ['DA_BlueBuff', 'DA_JeweledGauntlet']],
  tft19_alistar: ['tank_support', ['DA_BrambleVest', 'DA_SpiritVisage', 'DA_SteadfastHeart'], ['DA_GargoyleStoneplate', 'DA_WarmogsArmor']],
  tft19_alune: ['ap_carry', ['DA_Morellonomicon', 'DA_VoidStaff', 'DA_AdaptiveHelm'], ['DA_SpearOfShojin', 'DA_RabadonsDeathcap']],
  tft19_aurora: ['ap_carry', ['DA_BlueBuff', 'DA_RabadonsDeathcap', 'DA_NashorsTooth'], ['DA_JeweledGauntlet', 'DA_StrikersFlail']],
  tft19_garen: ['tank_support', ['DA_BrambleVest', 'DA_GargoyleStoneplate', 'DA_SteadfastHeart'], ['DA_SpiritVisage', 'DA_ProtectorsVow']],
  tft19_graves: ['melee_fighter', ['DA_GiantSlayer', 'DA_Bloodthirster', 'DA_SteraksGage'], ['DA_HandOfJustice', 'DA_EdgeOfNight']],
  tft19_jhin: ['ad_carry', ['DA_InfinityEdge', 'DA_LastWhisper', 'DA_Deathblade'], ['DA_GiantSlayer', 'DA_StrikersFlail']],
  tft19_jinx: ['ad_carry', ['DA_GuinsoosRageblade', 'DA_LastWhisper', 'DA_StrikersFlail'], ['DA_Deathblade', 'DA_GiantSlayer']],
  tft19_kayle: ['ap_carry', ['DA_GuinsoosRageblade', 'DA_NashorsTooth', 'DA_RabadonsDeathcap'], ['DA_HextechGunblade', 'DA_StrikersFlail']],
  tft19_leona: ['tank_support', ['DA_SteadfastHeart', 'DA_Crownguard', 'DA_GargoyleStoneplate'], ['DA_SpiritVisage', 'DA_WarmogsArmor']],
  tft19_locke: ['melee_fighter', ['DA_NashorsTooth', 'DA_HandOfJustice', 'DA_RabadonsDeathcap'], ['DA_JeweledGauntlet', 'DA_Bloodthirster']],
  tft19_mel: ['ap_carry', ['DA_VoidStaff', 'DA_Morellonomicon', 'DA_AdaptiveHelm'], ['DA_SpearOfShojin', 'DA_RabadonsDeathcap']],
  tft19_shyvana: ['tank_support', ['DA_GargoyleStoneplate', 'DA_SpiritVisage', 'DA_Crownguard'], ['DA_WarmogsArmor', 'DA_SteadfastHeart']],
  tft19_thresh: ['tank_support', ['DA_GargoyleStoneplate', 'DA_SpiritVisage', 'DA_Crownguard'], ['DA_ProtectorsVow', 'DA_WarmogsArmor']],
  tft19_vayne: ['ad_carry', ['DA_GuinsoosRageblade', 'DA_StrikersFlail', 'DA_HextechGunblade'], ['DA_Deathblade', 'DA_GiantSlayer']],
  tft19_ngokhong: ['tank_support', ['DA_GargoyleStoneplate', 'DA_SpiritVisage', 'DA_Crownguard'], ['DA_WarmogsArmor', 'DA_SteadfastHeart']],
  tft19_xayah: ['ad_carry', ['DA_BlueBuff', 'DA_InfinityEdge', 'DA_StrikersFlail'], ['DA_Deathblade', 'DA_LastWhisper']],
  tft19_yasuo: ['melee_fighter', ['DA_EdgeOfNight', 'DA_HandOfJustice', 'DA_InfinityEdge'], ['DA_Bloodthirster', 'DA_SteraksGage']],
  tft19_yone: ['melee_fighter', ['DA_Bloodthirster', 'DA_HandOfJustice', 'DA_SteraksGage'], ['DA_TitansResolve', 'DA_EdgeOfNight']],
  tft19_yorick: ['tank_support', ['DA_BrambleVest', 'DA_GargoyleStoneplate', 'DA_Crownguard'], ['DA_WarmogsArmor', 'DA_SpiritVisage']],
  tft19_yuumi: ['ap_carry', ['DA_NashorsTooth', 'DA_BlueBuff', 'DA_AdaptiveHelm'], ['DA_RabadonsDeathcap', 'DA_HextechGunblade']],
  tft19_zac: ['tank_support', ['DA_GargoyleStoneplate', 'DA_HandOfJustice', 'DA_SpiritVisage'], ['DA_Crownguard', 'DA_WarmogsArmor']],

  // 5-cost
  tft19_akalikda: ['melee_fighter', ['DA_RedBuff', 'DA_EdgeOfNight', 'DA_Bloodthirster'], ['DA_HandOfJustice', 'DA_InfinityEdge']],
  tft19_akalitd: ['melee_fighter', ['DA_VoidStaff', 'DA_Crownguard', 'DA_Bloodthirster'], ['DA_HandOfJustice', 'DA_RabadonsDeathcap']],
  tft19_aphelios: ['ad_carry', ['DA_GuinsoosRageblade', 'DA_StrikersFlail', 'DA_GiantSlayer'], ['DA_Deathblade', 'DA_LastWhisper']],
  tft19_drmundo: ['tank_support', ['DA_GargoyleStoneplate', 'DA_SpiritVisage', 'DA_WarmogsArmor'], ['DA_Crownguard', 'DA_SteadfastHeart']],
  tft19_gwen: ['melee_fighter', ['DA_NashorsTooth', 'DA_HandOfJustice', 'DA_JeweledGauntlet'], ['DA_Bloodthirster', 'DA_RabadonsDeathcap']],
  tft19_janna: ['ap_carry', ['DA_RabadonsDeathcap', 'DA_StrikersFlail', 'DA_BlueBuff'], ['DA_JeweledGauntlet', 'DA_SpearOfShojin']],
  tft19_leesin: ['melee_fighter', ['DA_Bloodthirster', 'DA_HandOfJustice', 'DA_SteraksGage'], ['DA_EdgeOfNight', 'DA_InfinityEdge']],
  tft19_missfortune: ['ad_carry', ['DA_BlueBuff', 'DA_GiantSlayer', 'DA_InfinityEdge'], ['DA_Deathblade', 'DA_LastWhisper']],
  tft19_mordekaiser: ['melee_fighter', ['DA_JeweledGauntlet', 'DA_GuinsoosRageblade', 'DA_Crownguard'], ['DA_Bloodthirster', 'DA_HandOfJustice']],
  tft19_nidalee: ['melee_fighter', ['DA_JeweledGauntlet', 'DA_StrikersFlail', 'DA_RabadonsDeathcap'], ['DA_HextechGunblade', 'DA_HandOfJustice']],
  tft19_nunuwillump: ['melee_fighter', ['DA_JeweledGauntlet', 'DA_Crownguard', 'DA_RabadonsDeathcap'], ['DA_Bloodthirster', 'DA_HextechGunblade']],
  tft19_pyke: ['melee_fighter', ['DA_HandOfJustice', 'DA_Bloodthirster', 'DA_InfinityEdge'], ['DA_EdgeOfNight', 'DA_Deathblade']],
  tft19_rell: ['tank_support', ['DA_GargoyleStoneplate', 'DA_SpiritVisage', 'DA_Crownguard'], ['DA_WarmogsArmor', 'DA_ProtectorsVow']],
  tft19_taliyah: ['ap_carry', ['DA_BlueBuff', 'DA_NashorsTooth', 'DA_RabadonsDeathcap'], ['DA_JeweledGauntlet', 'DA_StrikersFlail']],
  tft19_teemo: ['ap_carry', ['DA_SpearOfShojin', 'DA_NashorsTooth', 'DA_GiantSlayer'], ['DA_RabadonsDeathcap', 'DA_JeweledGauntlet']],
  tft19_twistedfate: ['ap_carry', ['DA_GuinsoosRageblade', 'DA_JeweledGauntlet', 'DA_RabadonsDeathcap'], ['DA_HextechGunblade', 'DA_StrikersFlail']],
  tft19_vi: ['melee_fighter', ['DA_InfinityEdge', 'DA_HandOfJustice', 'DA_SteraksGage'], ['DA_Bloodthirster', 'DA_EdgeOfNight']],
  tft19_vladimir: ['melee_fighter', ['DA_SpearOfShojin', 'DA_NashorsTooth', 'DA_Crownguard'], ['DA_RabadonsDeathcap', 'DA_StrikersFlail']],
  tft19_zeri: ['ad_carry', ['DA_SpearOfShojin', 'DA_InfinityEdge', 'DA_StrikersFlail'], ['DA_Deathblade', 'DA_GiantSlayer']],

  // 7-cost
  tft19_baronnashor: ['melee_fighter', ['DA_InfinityEdge', 'DA_HandOfJustice', 'DA_StrikersFlail'], ['DA_Bloodthirster', 'DA_SteraksGage']],
  tft19_rakan: ['melee_fighter', ['DA_RabadonsDeathcap', 'DA_HandOfJustice', 'DA_StrikersFlail'], ['DA_JeweledGauntlet', 'DA_Bloodthirster']],
  tft19_smeech: ['melee_fighter', ['DA_Bloodthirster', 'DA_EdgeOfNight', 'DA_SteraksGage'], ['DA_InfinityEdge', 'DA_StrikersFlail']],
  tft19_sona: ['ap_carry', ['DA_AdaptiveHelm', 'DA_BlueBuff', 'DA_RabadonsDeathcap'], ['DA_VoidStaff', 'DA_Morellonomicon']],
};

export function getChampionBuildReference(champion: Pick<StaticEntity, 'id' | 'set_id'>) {
  if (ACTIVE_SET_ID.toUpperCase() !== 'TFT19' || champion.set_id.toUpperCase() !== 'TFT19') {
    return undefined;
  }
  return SET19_CHAMPION_BUILD_REFERENCE[champion.id.toLowerCase()];
}
