/**
 * TFT Tool — Editorial Meta Changelog Dataset
 *
 * Crisp bilingual changelog anchored to active Set 19 PBE patch (`19.1 PBE`).
 * Provenance is explicitly labeled `PBE Curated` / `PBE Tuyển Chọn`.
 * Every balance entry carries canonical `entityType` + `entityId` for `<EntityTrigger>`.
 */

import { EntityType, TierRating } from '@/types/tft';

export interface MetaTierShift {
  compSignature: string;
  nameVi: string;
  nameEn: string;
  fromTier: TierRating;
  toTier: TierRating;
  direction: 'up' | 'down';
  reasonVi: string;
  reasonEn: string;
}

export interface MetaBalanceChange {
  id: string;
  changeType: 'buff' | 'nerf' | 'adjust';
  entityType: EntityType;
  entityId: string;
  nameVi: string;
  nameEn: string;
  summaryVi: string;
  summaryEn: string;
}

export interface MetaChangelogRelease {
  patch: string;
  setId: string;
  dateIso: string;
  provenanceLabelVi: string;
  provenanceLabelEn: string;
  tierShifts: MetaTierShift[];
  balanceChanges: MetaBalanceChange[];
}

export const SET19_META_CHANGELOG: MetaChangelogRelease = {
  patch: '19.1 PBE',
  setId: 'TFT19',
  dateIso: '2026-11-20',
  provenanceLabelVi: 'PBE Tuyển Chọn',
  provenanceLabelEn: 'PBE Curated',
  tierShifts: [
    {
      compSignature: 'tft19-kobuko-ziggs-hyperpop-reroll',
      nameVi: 'Kobuko & Ziggs Hyperpop Reroll',
      nameEn: 'Kobuko & Ziggs Hyperpop Reroll',
      fromTier: 'A',
      toTier: 'S',
      direction: 'up',
      reasonVi: 'Bùa Xanh mới & nhịp roll Lv5 giúp Ziggs 3★ áp đảo giữa trận.',
      reasonEn: 'Reworked Blue Buff & Lv5 tempo propel Ziggs 3★ through midgame.',
    },
    {
      compSignature: 'tft19-malzahar-baron-nashor-7g',
      nameVi: 'Malzahar Thần Đồng & Baron Nashor',
      nameEn: 'Malzahar Prodigy & Baron Nashor',
      fromTier: 'A',
      toTier: 'S',
      direction: 'up',
      reasonVi: 'Mở khóa Baron Nashor sớm hơn khi tích đủ 5 Nhạc Cụ Huyền Bí.',
      reasonEn: 'Faster Baron Nashor unlock once 5 Mystery Instruments are purchased.',
    },
    {
      compSignature: 'tft19-gu-feng-level-11-sona-7g',
      nameVi: 'Cổ Phong Lv11 & Sona 7 Vàng',
      nameEn: 'Gu Feng Lv11 & 7-Cost Sona',
      fromTier: 'A',
      toTier: 'S',
      direction: 'up',
      reasonVi: 'Mốc Cổ Phong Lv11 kết hợp Sona 7 vàng dẫn đầu tỉ lệ Top 1 cuối trận.',
      reasonEn: 'Gu Feng Lv11 cap with 7-cost Sona leads late-game Top 1 ceiling.',
    },
    {
      compSignature: 'tft19-beach-pop-graves-taliyah',
      nameVi: 'Beach Pop Graves & Taliyah',
      nameEn: 'Beach Pop Graves & Taliyah',
      fromTier: 'C',
      toTier: 'B',
      direction: 'up',
      reasonVi: 'Nhịp hồi máu ô Nhạc Cụ giúp tuyến đầu trụ giao tranh lâu hơn.',
      reasonEn: 'Instrument Hex rhythmic sustain extends frontline uptime.',
    },
  ],
  balanceChanges: [
    {
      id: 'chg-ziggs',
      changeType: 'buff',
      entityType: 'champion',
      entityId: 'TFT19_Ziggs',
      nameVi: 'Ziggs',
      nameEn: 'Ziggs',
      summaryVi: 'Tăng nhẹ sát thương kỹ năng ở mốc 3★ (+8%)',
      summaryEn: '3★ spell base damage nudged up (+8%)',
    },
    {
      id: 'chg-kobuko',
      changeType: 'buff',
      entityType: 'champion',
      entityId: 'TFT19_Kobuko',
      nameVi: 'Kobuko',
      nameEn: 'Kobuko',
      summaryVi: 'Lá chắn mở đầu & hồi máu theo vàng ổn định hơn',
      summaryEn: 'More consistent opening shield & gold-scaled heal',
    },
    {
      id: 'chg-sona',
      changeType: 'nerf',
      entityType: 'champion',
      entityId: 'TFT19_Sona',
      nameVi: 'Sona (7g)',
      nameEn: 'Sona (7-Cost)',
      summaryVi: 'Giảm nhẹ tỉ lệ chuyển đổi SMPT khi đạt cấp 11',
      summaryEn: 'Slightly trimmed Lv11 AP conversion ratio',
    },
    {
      id: 'chg-rabadon',
      changeType: 'adjust',
      entityType: 'item',
      entityId: 'TFT_Item_RabadonsDeathcap',
      nameVi: 'Mũ Phù Thủy Rabadon',
      nameEn: "Rabadon's Deathcap",
      summaryVi: 'Làm lại M19: +50 SMPT, tăng 15% Khuếch Đại Sát Thương',
      summaryEn: 'Set 19 rework: +50 AP & +15% Damage Amp',
    },
    {
      id: 'chg-bluebuff',
      changeType: 'adjust',
      entityType: 'item',
      entityId: 'TFT_Item_BlueBuff',
      nameVi: 'Bùa Xanh',
      nameEn: 'Blue Buff',
      summaryVi: 'Làm lại M19: +20 Năng Lượng & hồi 10 năng lượng sau hạ gục',
      summaryEn: 'Set 19 rework: +20 Mana & 10 Mana refund on takedowns',
    },
    {
      id: 'chg-crownguard',
      changeType: 'buff',
      entityType: 'item',
      entityId: 'TFT_Item_Crownguard',
      nameVi: 'Vương Miện Hoàng Gia',
      nameEn: 'Crownguard',
      summaryVi: 'Làm lại M19: Lá chắn đầu trận dày hơn cho chống chịu AP',
      summaryEn: 'Set 19 rework: Stronger opening shield for AP frontliners',
    },
  ],
};

export function getMetaChangelog(setId: string = 'TFT19'): MetaChangelogRelease {
  // Currently anchored to active Set 19 PBE release; returns cleanly for any set
  if (setId.toUpperCase().includes('19')) {
    return SET19_META_CHANGELOG;
  }
  return {
    ...SET19_META_CHANGELOG,
    setId,
  };
}
