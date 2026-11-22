-- =============================================================================
-- TFT Set 19 (Prismatic Tour / Nhạc Hội Muôn Màu) - 40 Sample Meta Comps Seed
-- Target Table: public.meta_comps (Supabase / PostgreSQL)
-- Patch: 19.1 PBE
-- Categories: Reroll 1G (6), Reroll 2G (7), Reroll 3G (7),
--             Fast Lv8 (10), Exodia Lv9/10 & Collab Sona (6), Hero Augments (4)
-- Note: guide_notes includes 'category', 'sona_collab_tier', 'sona_unlock_viable'
--       for filtering/scoring Sona (7-cost) & Collab feature.
-- =============================================================================

INSERT INTO public.meta_comps (
  comp_signature,
  set_id,
  patch,
  custom_name,
  tier_override,
  is_pinned,
  games_count,
  avg_placement,
  top4_rate,
  win_rate,
  regions_seen,
  core_units,
  core_traits,
  board_positioning,
  guide_notes
)
VALUES
-- [01/40] REROLL_1G | Tier: S | Sona/Collab Tier: D
(
  'tft19-reroll-1g-kobuko-ziggs-hyperpop',
  'TFT19',
  '19.1 PBE',
  'Reroll 1V Kobuko & Ziggs Hyperpop',
  'S',
  true,
  940,
  3.74,
  62.40,
  18.90,
  '["vn2", "kr", "na1"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Kobuko",
    "name": "Kobuko",
    "cost": 1,
    "icon_url": "",
    "star_level": 3,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_WarmogsArmor"
    ]
  },
  {
    "champion_id": "TFT19_Elise",
    "name": "Elise",
    "cost": 1,
    "icon_url": "",
    "star_level": 3,
    "bis_items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Swain",
    "name": "Swain",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_Shyvana",
    "name": "Shyvana",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Ziggs",
    "name": "Ziggs",
    "cost": 1,
    "icon_url": "",
    "star_level": 3,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_MadredsBloodrazor",
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_HextechGunblade"
    ]
  },
  {
    "champion_id": "TFT19_Tristana",
    "name": "Tristana",
    "cost": 2,
    "icon_url": "",
    "star_level": 3,
    "bis_items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper"
    ]
  },
  {
    "champion_id": "TFT19_Lulu",
    "name": "Lulu",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_StatikkShiv"
    ]
  },
  {
    "champion_id": "TFT19_Teemo",
    "name": "Teemo",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_Morellonomicon",
      "TFT_Item_SpearOfShojin",
      "TFT_Item_StatikkShiv"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_Hyperpop",
    "name": "Hyperpop",
    "count": 5,
    "style": "chromatic"
  },
  {
    "trait_id": "TFT19_Frontman",
    "name": "Chủ Xướng",
    "count": 4,
    "style": "silver"
  },
  {
    "trait_id": "TFT19_Arcanist",
    "name": "Pháp Sư",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_HypeMan",
    "name": "Khuấy Động",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Kobuko",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_WarmogsArmor"
    ]
  },
  {
    "champion_id": "TFT19_Elise",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Swain",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_Shyvana",
    "row": 0,
    "col": 5,
    "items": []
  },
  {
    "champion_id": "TFT19_Ziggs",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_MadredsBloodrazor",
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_HextechGunblade"
    ]
  },
  {
    "champion_id": "TFT19_Tristana",
    "row": 3,
    "col": 5,
    "items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper"
    ]
  },
  {
    "champion_id": "TFT19_Lulu",
    "row": 3,
    "col": 4,
    "items": [
      "TFT_Item_StatikkShiv"
    ]
  },
  {
    "champion_id": "TFT19_Teemo",
    "row": 3,
    "col": 0,
    "items": [
      "TFT_Item_Morellonomicon",
      "TFT_Item_SpearOfShojin",
      "TFT_Item_StatikkShiv"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "1-Cost Reroll Kobuko & Ziggs Hyperpop",
  "category": "reroll_1g",
  "playstyle": "Slow Roll 5",
  "sona_collab_tier": "D",
  "sona_unlock_viable": false,
  "sona_collab_note": "Loại/Tier D khi đánh Sona: Slow roll Cấp 5 tiêu tốn quá nhiều vàng, xác suất lên Cấp 10 cực thấp và toàn bộ tộc Hyperpop bị cấm khỏi pool Collab.",
  "early_game": "Lắp sớm 1 đồ cho Ziggs để mở khóa Kobuko ngay Stage 2. Đánh chuỗi thua nhẹ hoặc giữ máu tích 50 vàng.",
  "roll_timing": "Cấp 5 Slow Roll trên 50 vàng tìm Kobuko 3★, Ziggs 3★, Elise 3★.",
  "item_priority": [
    "Giáp Lưới",
    "Cung Gỗ",
    "Gậy Quá Khổ"
  ],
  "recommended_augments": [
    "reroll.exe",
    "Vé Kim Cương",
    "Hộp Pandora"
  ],
  "vietnamese_tips": [
    "Chuỗi mở khóa tự nhiên: Ziggs cầm đồ -> Kobuko -> 5 mạng mở Tristana -> 10 chiêu mở Lulu -> 900 Hype mở Teemo 5 vàng.",
    "Không nên cố ép Collab hay mở khóa Sona với bài này vì nhịp roll ở Cấp 5 rất khó lên Cấp 10."
  ]
}'::jsonb
),

-- [02/40] REROLL_1G | Tier: S | Sona/Collab Tier: D
(
  'tft19-reroll-1g-neeko-lillia-kda',
  'TFT19',
  '19.1 PBE',
  'Reroll 1V Neeko & Lillia K/DA',
  'S',
  true,
  820,
  3.86,
  60.10,
  17.40,
  '["vn2", "kr"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Lillia",
    "name": "Lillia",
    "cost": 1,
    "icon_url": "",
    "star_level": 3,
    "bis_items": [
      "TFT_Item_IonicSpark",
      "TFT_Item_ProtectorsVow"
    ]
  },
  {
    "champion_id": "TFT19_Gragas",
    "name": "Gragas",
    "cost": 2,
    "icon_url": "",
    "star_level": 3,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_WarmogsArmor",
      "TFT_Item_Crownguard"
    ]
  },
  {
    "champion_id": "TFT19_Leona",
    "name": "Leona",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Evelynn",
    "name": "Evelynn",
    "cost": 3,
    "icon_url": "",
    "star_level": 3,
    "bis_items": [
      "TFT_Item_UnstableConcoction"
    ]
  },
  {
    "champion_id": "TFT19_AkaliKDA",
    "name": "Akali (K/DA)",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_GuardianAngel",
      "TFT_Item_UnstableConcoction",
      "TFT_Item_InfinityEdge"
    ]
  },
  {
    "champion_id": "TFT19_Neeko",
    "name": "Neeko",
    "cost": 1,
    "icon_url": "",
    "star_level": 3,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_SpearOfShojin",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_PowerGauntlet"
    ]
  },
  {
    "champion_id": "TFT19_KaiSa",
    "name": "Kai''Sa",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_GuinsoosRageblade"
    ]
  },
  {
    "champion_id": "TFT19_Ahri",
    "name": "Ahri",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_BlueBuff",
      "TFT_Item_Morellonomicon"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_KDA",
    "name": "K/DA",
    "count": 8,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_Bodyguard",
    "name": "Vệ Sĩ",
    "count": 2,
    "style": "bronze"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Lillia",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_IonicSpark",
      "TFT_Item_ProtectorsVow"
    ]
  },
  {
    "champion_id": "TFT19_Gragas",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_WarmogsArmor",
      "TFT_Item_Crownguard"
    ]
  },
  {
    "champion_id": "TFT19_Leona",
    "row": 0,
    "col": 4,
    "items": []
  },
  {
    "champion_id": "TFT19_Evelynn",
    "row": 1,
    "col": 1,
    "items": [
      "TFT_Item_UnstableConcoction"
    ]
  },
  {
    "champion_id": "TFT19_AkaliKDA",
    "row": 1,
    "col": 5,
    "items": [
      "TFT_Item_GuardianAngel",
      "TFT_Item_UnstableConcoction",
      "TFT_Item_InfinityEdge"
    ]
  },
  {
    "champion_id": "TFT19_Neeko",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_SpearOfShojin",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_PowerGauntlet"
    ]
  },
  {
    "champion_id": "TFT19_KaiSa",
    "row": 3,
    "col": 0,
    "items": [
      "TFT_Item_GuinsoosRageblade"
    ]
  },
  {
    "champion_id": "TFT19_Ahri",
    "row": 3,
    "col": 5,
    "items": [
      "TFT_Item_BlueBuff",
      "TFT_Item_Morellonomicon"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "1-Cost Reroll Neeko & Lillia K/DA",
  "category": "reroll_1g",
  "playstyle": "Slow Roll 5",
  "sona_collab_tier": "D",
  "sona_unlock_viable": false,
  "sona_collab_note": "Tier D khi đánh Sona: Đốt vàng reroll 1-2 vàng ở Cấp 5-6 để kích 12 sao K/DA, rất hiếm khi lên nổi Cấp 10.",
  "early_game": "Bắt toàn bộ Neeko, Lillia, Gragas ở Stage 2. Kích 3 K/DA sớm để mở khóa Evelynn.",
  "roll_timing": "Cấp 5 Slow Roll Neeko 3★ + Lillia 3★, lên Cấp 6 roll nốt Gragas 3★.",
  "item_priority": [
    "Nước Mắt Nữ Thần",
    "Găng Đấu Tập",
    "Gậy Quá Khổ"
  ],
  "recommended_augments": [
    "K/DA Prismatic Tour",
    "Vé Kim Cương",
    "Đêm Đầy Sao"
  ],
  "vietnamese_tips": [
    "Tộc K/DA tính mốc bài hát theo tổng cấp sao, nên lên 3★ các tướng 1-2 vàng giúp mở khóa Akali K/DA (12 sao) ngay ở Cấp 6-7.",
    "Nếu có Lõi K/DA Prismatic Tour, ưu tiên lên 3★ nhiều tướng rẻ nhất có thể để chạm 21 sao."
  ]
}'::jsonb
),

-- [03/40] REROLL_1G | Tier: A | Sona/Collab Tier: D
(
  'tft19-reroll-1g-kennen-sett-tempo',
  'TFT19',
  '19.1 PBE',
  'Reroll 1V Kennen & Sett Hộ Vệ',
  'A',
  false,
  320,
  4.12,
  56.50,
  14.20,
  '["vn2", "kr"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Kennen",
    "name": "Kennen",
    "cost": 1,
    "icon_url": "",
    "star_level": 3,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Redemption"
    ]
  },
  {
    "champion_id": "TFT19_Sett",
    "name": "Sett",
    "cost": 1,
    "icon_url": "",
    "star_level": 3,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_TitansResolve",
      "TFT_Item_SteraksGage"
    ]
  },
  {
    "champion_id": "TFT19_Illaoi",
    "name": "Illaoi",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_KSante",
    "name": "K''Sante",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Bard",
    "name": "Bard",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_GuinsoosRageblade"
    ]
  },
  {
    "champion_id": "TFT19_Ahri",
    "name": "Ahri",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_BlueBuff",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_RabadonsDeathcap"
    ]
  },
  {
    "champion_id": "TFT19_Xayah",
    "name": "Xayah",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_Frontman",
    "name": "Chủ Xướng",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Heartsteel",
    "name": "Heartsteel",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Bodyguard",
    "name": "Vệ Sĩ",
    "count": 2,
    "style": "bronze"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Kennen",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Redemption"
    ]
  },
  {
    "champion_id": "TFT19_Sett",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_TitansResolve",
      "TFT_Item_SteraksGage"
    ]
  },
  {
    "champion_id": "TFT19_Illaoi",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_KSante",
    "row": 0,
    "col": 5,
    "items": []
  },
  {
    "champion_id": "TFT19_Bard",
    "row": 3,
    "col": 1,
    "items": [
      "TFT_Item_GuinsoosRageblade"
    ]
  },
  {
    "champion_id": "TFT19_Ahri",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_BlueBuff",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_RabadonsDeathcap"
    ]
  },
  {
    "champion_id": "TFT19_Xayah",
    "row": 3,
    "col": 0,
    "items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "1-Cost Reroll Kennen & Sett",
  "category": "reroll_1g",
  "playstyle": "Slow Roll 5",
  "sona_collab_tier": "D",
  "sona_unlock_viable": false,
  "sona_collab_note": "Tier D khi đánh Sona: Bài Slow Roll Cấp 5 không phù hợp để lên Cấp 10, dù Kennen + Sett có thể tận dụng mốc (3) Collab Group 3 để in bản sao miễn phí.",
  "early_game": "Giữ chuỗi và roll nhẹ ở Cấp 5 (Stage 3-1) để lên Kennen 3★ + Sett 3★.",
  "roll_timing": "Cấp 5 Slow Roll trên 50 vàng",
  "item_priority": [
    "Giáp Lưới",
    "Đai Khổng Lồ",
    "Nước Mắt Nữ Thần"
  ],
  "recommended_augments": [
    "Vé Kim Cương",
    "Hộp Pandora"
  ],
  "vietnamese_tips": [
    "Nếu pool Collab có sẵn Kennen + Sett, giữ mốc (3) Collab lấy bản sao miễn phí nhưng không nên cố lên Cấp 10 mở Sona.",
    "Cất Bard vào sân sớm nếu muốn kiếm thêm XP bù lại tiền roll."
  ]
}'::jsonb
),

-- [04/40] REROLL_1G | Tier: B | Sona/Collab Tier: D
(
  'tft19-reroll-1g-olaf-gnar-pentakill',
  'TFT19',
  '19.1 PBE',
  'Reroll 1V Olaf & Gnar Pentakill',
  'B',
  false,
  265,
  4.31,
  52.80,
  12.10,
  '["vn2", "na1"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Olaf",
    "name": "Olaf",
    "cost": 1,
    "icon_url": "",
    "star_level": 3,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_TitansResolve",
      "TFT_Item_SteraksGage"
    ]
  },
  {
    "champion_id": "TFT19_Yorick",
    "name": "Yorick",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_Mordekaiser",
    "name": "Mordekaiser",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Crownguard",
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_Viego",
    "name": "Viego",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_UnstableConcoction"
    ]
  },
  {
    "champion_id": "TFT19_Gnar",
    "name": "Gnar",
    "cost": 1,
    "icon_url": "",
    "star_level": 3,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper",
      "TFT_Item_GuinsoosRageblade"
    ]
  },
  {
    "champion_id": "TFT19_Karthus",
    "name": "Karthus",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SpearOfShojin",
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Kayle",
    "name": "Kayle",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Vayne",
    "name": "Vayne",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_Pentakill",
    "name": "Pentakill",
    "count": 7,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_Juggernaut",
    "name": "Dũng Sĩ",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Trickshot",
    "name": "Xạ Thuật Sư",
    "count": 2,
    "style": "bronze"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Olaf",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_TitansResolve",
      "TFT_Item_SteraksGage"
    ]
  },
  {
    "champion_id": "TFT19_Yorick",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_Mordekaiser",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_Crownguard",
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_Viego",
    "row": 1,
    "col": 5,
    "items": [
      "TFT_Item_UnstableConcoction"
    ]
  },
  {
    "champion_id": "TFT19_Gnar",
    "row": 3,
    "col": 0,
    "items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper",
      "TFT_Item_GuinsoosRageblade"
    ]
  },
  {
    "champion_id": "TFT19_Karthus",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_SpearOfShojin",
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Kayle",
    "row": 3,
    "col": 5,
    "items": []
  },
  {
    "champion_id": "TFT19_Vayne",
    "row": 3,
    "col": 1,
    "items": []
  }
]'::jsonb,
  '{
  "custom_name_en": "1-Cost Reroll Olaf & Gnar Pentakill",
  "category": "reroll_1g",
  "playstyle": "Slow Roll 5",
  "sona_collab_tier": "D",
  "sona_unlock_viable": false,
  "sona_collab_note": "Tier D khi đánh Sona: Bài reroll 1 vàng dừng ở Cấp 7-8, cực hiếm khi chạm Cấp 10 mở Sona.",
  "early_game": "Bắt Olaf, Gnar, Karthus sớm kích 3 Pentakill. Không lên cấp ở Stage 2.",
  "roll_timing": "Cấp 5 Slow Roll Olaf 3★ và Gnar 3★ trước Stage 3-5.",
  "item_priority": [
    "Kiếm BF",
    "Cung Gỗ",
    "Áo Choàng Bạc"
  ],
  "recommended_augments": [
    "Pentakill Prismatic Tour",
    "Huyết Thệ",
    "Lưỡi Kiếm Uy Lực"
  ],
  "vietnamese_tips": [
    "Lên 3★ Olaf và Gnar giúp đạt 10 cấp sao Pentakill cực nhanh để mở khóa Mordekaiser 5 vàng.",
    "Cần Giáp Vai Nguyệt Thần (Evenshroud) trên Yorick để tối ưu sát thương vật lý của Olaf và Gnar."
  ]
}'::jsonb
),

-- [05/40] REROLL_1G | Tier: B | Sona/Collab Tier: D
(
  'tft19-reroll-1g-kayn-sett-heartsteel',
  'TFT19',
  '19.1 PBE',
  'Reroll 1V Kayn & Sett Heartsteel',
  'B',
  false,
  240,
  4.38,
  51.40,
  11.60,
  '["vn2", "kr"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Sett",
    "name": "Sett",
    "cost": 1,
    "icon_url": "",
    "star_level": 3,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_Crownguard",
      "TFT_Item_DragonsClaw"
    ]
  },
  {
    "champion_id": "TFT19_KSante",
    "name": "K''Sante",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Kayn",
    "name": "Kayn",
    "cost": 1,
    "icon_url": "",
    "star_level": 3,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_GuardianAngel",
      "TFT_Item_UnstableConcoction"
    ]
  },
  {
    "champion_id": "TFT19_Yone",
    "name": "Yone",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_TitansResolve",
      "TFT_Item_Bloodthirster",
      "TFT_Item_Quicksilver"
    ]
  },
  {
    "champion_id": "TFT19_Ezreal",
    "name": "Ezreal",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_RapidFireCannon"
    ]
  },
  {
    "champion_id": "TFT19_Alune",
    "name": "Alune",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_StatikkShiv"
    ]
  },
  {
    "champion_id": "TFT19_Aphelios",
    "name": "Aphelios",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_GuinsoosRageblade"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_Heartsteel",
    "name": "Heartsteel",
    "count": 7,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_Slayer",
    "name": "Đồ Tể",
    "count": 2,
    "style": "bronze"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Sett",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_Crownguard",
      "TFT_Item_DragonsClaw"
    ]
  },
  {
    "champion_id": "TFT19_KSante",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Kayn",
    "row": 1,
    "col": 2,
    "items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_GuardianAngel",
      "TFT_Item_UnstableConcoction"
    ]
  },
  {
    "champion_id": "TFT19_Yone",
    "row": 1,
    "col": 5,
    "items": [
      "TFT_Item_TitansResolve",
      "TFT_Item_Bloodthirster",
      "TFT_Item_Quicksilver"
    ]
  },
  {
    "champion_id": "TFT19_Ezreal",
    "row": 3,
    "col": 0,
    "items": [
      "TFT_Item_RapidFireCannon"
    ]
  },
  {
    "champion_id": "TFT19_Alune",
    "row": 3,
    "col": 5,
    "items": [
      "TFT_Item_StatikkShiv"
    ]
  },
  {
    "champion_id": "TFT19_Aphelios",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_GuinsoosRageblade"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "1-Cost Reroll Kayn & Sett Heartsteel",
  "category": "reroll_1g",
  "playstyle": "Slow Roll 5",
  "sona_collab_tier": "D",
  "sona_unlock_viable": false,
  "sona_collab_note": "Tier D khi đánh Sona: Reroll Kayn/Sett tiêu tốn vàng sớm, khó kéo kinh tế lên Cấp 10.",
  "early_game": "Kích 3 Heartsteel sớm, chọn Bias cho Kayn để tăng sức mạnh kỹ năng Đồ Tể.",
  "roll_timing": "Cấp 5 Slow Roll Kayn 3★ + Sett 3★, sau đó lên Cấp 7 mở Alune.",
  "item_priority": [
    "Kiếm BF",
    "Găng Đấu Tập",
    "Áo Choàng Bạc"
  ],
  "recommended_augments": [
    "Heartsteel Prismatic Tour",
    "Cận Chiến Điên Cuồng",
    "Túi Đồ Siêu Hùng"
  ],
  "vietnamese_tips": [
    "Ở mốc (5) Heartsteel chọn thêm Bias thứ 2 cho Yone hoặc Sett tùy lượng đồ.",
    "Đặt Kayn ở rìa hàng 2 để né sát thương dồn đầu giao tranh."
  ]
}'::jsonb
),

-- [06/40] REROLL_1G | Tier: SPECIAL (Bài Dị) | Sona/Collab Tier: D
(
  'tft19-reroll-1g-zoe-taric-beachpop',
  'TFT19',
  '19.1 PBE',
  'Bài Dị: Reroll 1V Zoe & Taric Beach Pop',
  'SPECIAL',
  false,
  210,
  4.42,
  50.90,
  11.20,
  '["vn2", "euw1"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Taric",
    "name": "Taric",
    "cost": 1,
    "icon_url": "",
    "star_level": 3,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_WarmogsArmor",
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_Renekton",
    "name": "Renekton",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Zac",
    "name": "Zac",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Redemption"
    ]
  },
  {
    "champion_id": "TFT19_Zoe",
    "name": "Zoe",
    "cost": 1,
    "icon_url": "",
    "star_level": 3,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_BlueBuff",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_RabadonsDeathcap"
    ]
  },
  {
    "champion_id": "TFT19_Syndra",
    "name": "Syndra",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SpearOfShojin",
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Ashe",
    "name": "Ashe",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_GuinsoosRageblade"
    ]
  },
  {
    "champion_id": "TFT19_Graves",
    "name": "Graves",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Bloodthirster"
    ]
  },
  {
    "champion_id": "TFT19_Mel",
    "name": "Mel",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_BeachPop",
    "name": "Beach Pop",
    "count": 7,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_Juggernaut",
    "name": "Dũng Sĩ",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Arcanist",
    "name": "Pháp Sư",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_RnB",
    "name": "R&B",
    "count": 1,
    "style": "bronze"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Taric",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_WarmogsArmor",
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_Renekton",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Zac",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_Redemption"
    ]
  },
  {
    "champion_id": "TFT19_Zoe",
    "row": 3,
    "col": 3,
    "items": [
      "TFT_Item_BlueBuff",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_RabadonsDeathcap"
    ]
  },
  {
    "champion_id": "TFT19_Syndra",
    "row": 3,
    "col": 2,
    "items": [
      "TFT_Item_SpearOfShojin",
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Ashe",
    "row": 3,
    "col": 4,
    "items": [
      "TFT_Item_GuinsoosRageblade"
    ]
  },
  {
    "champion_id": "TFT19_Graves",
    "row": 2,
    "col": 5,
    "items": [
      "TFT_Item_Bloodthirster"
    ]
  },
  {
    "champion_id": "TFT19_Mel",
    "row": 3,
    "col": 6,
    "items": []
  }
]'::jsonb,
  '{
  "custom_name_en": "Spicy: 1-Cost Reroll Zoe & Taric Beach Pop",
  "category": "reroll_1g",
  "is_spicy": true,
  "playstyle": "Slow Roll 5",
  "sona_collab_tier": "D",
  "sona_unlock_viable": false,
  "sona_collab_note": "Tier D khi đánh Sona: Đánh bài 1 vàng reroll không đủ kinh tế lên Cấp 10.",
  "early_game": "Gắn đồ cho Zoe/Taric sớm để mở khóa Ashe 2 vàng và kích mốc 3 Beach Pop lấy Nhạc Cụ.",
  "roll_timing": "Cấp 5 Slow Roll Zoe 3★ và Taric 3★.",
  "item_priority": [
    "Nước Mắt Nữ Thần",
    "Gậy Quá Khổ",
    "Giáp Lưới"
  ],
  "recommended_augments": [
    "Quyền Trượng Pháp Sư",
    "Vé Kim Cương",
    "Tăng Tốc Bãi Biển"
  ],
  "vietnamese_tips": [
    "Đặt Nhạc Cụ Beach Pop ở hàng 2-3 để cả Taric hàng trên lẫn Zoe hàng dưới hưởng hồi máu và hồi Mana.",
    "Có thể mở khóa Taliyah ở Cấp 8 nếu xếp đủ 1 tướng mỗi bậc giá quanh ô nhạc cụ."
  ]
}'::jsonb
),

-- [07/40] REROLL_2G | Tier: A | Sona/Collab Tier: D
(
  'tft19-reroll-2g-qiyana-senna-truedamage',
  'TFT19',
  '19.1 PBE',
  'Reroll 2V Qiyana & Ekko True Damage',
  'A',
  false,
  510,
  4.02,
  57.80,
  15.60,
  '["vn2", "kr", "na1"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Kennen",
    "name": "Kennen",
    "cost": 1,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Ekko",
    "name": "Ekko",
    "cost": 3,
    "icon_url": "",
    "star_level": 3,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_Crownguard",
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate"
    ]
  },
  {
    "champion_id": "TFT19_Qiyana",
    "name": "Qiyana",
    "cost": 2,
    "icon_url": "",
    "star_level": 3,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_UnstableConcoction",
      "TFT_Item_GuardianAngel"
    ]
  },
  {
    "champion_id": "TFT19_Yasuo",
    "name": "Yasuo",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_TitansResolve"
    ]
  },
  {
    "champion_id": "TFT19_AkaliTD",
    "name": "Akali (True Damage)",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_UnstableConcoction",
      "TFT_Item_InfinityEdge",
      "TFT_Item_PowerGauntlet"
    ]
  },
  {
    "champion_id": "TFT19_Senna",
    "name": "Senna",
    "cost": 3,
    "icon_url": "",
    "star_level": 3,
    "bis_items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_LastWhisper"
    ]
  },
  {
    "champion_id": "TFT19_Aurora",
    "name": "Aurora",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Morellonomicon"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_TrueDamage",
    "name": "True Damage",
    "count": 6,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_Renegade",
    "name": "Ngoại Đạo",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Freestyle",
    "name": "Freestyle",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Kennen",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Ekko",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_Crownguard",
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate"
    ]
  },
  {
    "champion_id": "TFT19_Qiyana",
    "row": 1,
    "col": 4,
    "items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_UnstableConcoction",
      "TFT_Item_GuardianAngel"
    ]
  },
  {
    "champion_id": "TFT19_Yasuo",
    "row": 1,
    "col": 1,
    "items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_TitansResolve"
    ]
  },
  {
    "champion_id": "TFT19_AkaliTD",
    "row": 1,
    "col": 5,
    "items": [
      "TFT_Item_UnstableConcoction",
      "TFT_Item_InfinityEdge",
      "TFT_Item_PowerGauntlet"
    ]
  },
  {
    "champion_id": "TFT19_Senna",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_LastWhisper"
    ]
  },
  {
    "champion_id": "TFT19_Aurora",
    "row": 3,
    "col": 0,
    "items": [
      "TFT_Item_Morellonomicon"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "2-Cost Reroll Qiyana True Damage",
  "category": "reroll_2g",
  "playstyle": "Slow Roll 6",
  "sona_collab_tier": "D",
  "sona_unlock_viable": false,
  "sona_collab_note": "Tier D khi đánh Sona: Lối chơi slow roll Cấp 6 tập trung giữ Mặt A chuỗi thắng ở giữa trận, xác suất lên Cấp 10 thấp.",
  "early_game": "Kích 3 True Damage sớm, đánh Mặt B (thua) đầu Stage 2 rồi lật Mặt A (thắng) khi Qiyana lên 2★.",
  "roll_timing": "Cấp 6 Slow Roll Qiyana 3★, sau đó lên Cấp 7 roll Ekko 3★ và Senna 3★.",
  "item_priority": [
    "Găng Đấu Tập",
    "Kiếm BF",
    "Giáp Lưới"
  ],
  "recommended_augments": [
    "True Damage Prismatic Tour",
    "Khảm Bảo Thạch",
    "Đầu Tư Bền Vững"
  ],
  "vietnamese_tips": [
    "Nhớ lật mặt đĩa True Damage (A-Side / B-Side) linh hoạt theo sức mạnh bàn cờ mỗi vòng.",
    "Tích đủ Bling để mở khóa Akali True Damage (tuyệt đối không mở nhầm Akali K/DA)."
  ]
}'::jsonb
),

-- [08/40] REROLL_2G | Tier: A | Sona/Collab Tier: D
(
  'tft19-reroll-2g-tristana-lulu-hyperpop',
  'TFT19',
  '19.1 PBE',
  'Reroll 2V Tristana & Lulu Hyperpop',
  'A',
  false,
  430,
  4.08,
  56.90,
  15.10,
  '["vn2", "na1"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Kobuko",
    "name": "Kobuko",
    "cost": 1,
    "icon_url": "",
    "star_level": 2,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_Garen",
    "name": "Garen",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Crownguard",
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Lulu",
    "name": "Lulu",
    "cost": 2,
    "icon_url": "",
    "star_level": 3,
    "bis_items": [
      "TFT_Item_SpearOfShojin",
      "TFT_Item_StatikkShiv"
    ]
  },
  {
    "champion_id": "TFT19_Ziggs",
    "name": "Ziggs",
    "cost": 1,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Tristana",
    "name": "Tristana",
    "cost": 2,
    "icon_url": "",
    "star_level": 3,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper",
      "TFT_Item_GuinsoosRageblade"
    ]
  },
  {
    "champion_id": "TFT19_Lucian",
    "name": "Lucian",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_MissFortune",
    "name": "Miss Fortune",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Deathblade",
      "TFT_Item_InfinityEdge"
    ]
  },
  {
    "champion_id": "TFT19_Teemo",
    "name": "Teemo",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_SpearOfShojin",
      "TFT_Item_JeweledGauntlet"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_Hyperpop",
    "name": "Hyperpop",
    "count": 5,
    "style": "chromatic"
  },
  {
    "trait_id": "TFT19_Hitmaker",
    "name": "Tạo Hit",
    "count": 3,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Choreographer",
    "name": "Biên Đạo",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_EightBit",
    "name": "8-Bit",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_HypeMan",
    "name": "Khuấy Động",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_Synthwave",
    "name": "Synthwave",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Kobuko",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_Garen",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_Crownguard",
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Lulu",
    "row": 3,
    "col": 5,
    "items": [
      "TFT_Item_SpearOfShojin",
      "TFT_Item_StatikkShiv"
    ]
  },
  {
    "champion_id": "TFT19_Ziggs",
    "row": 3,
    "col": 4,
    "items": [
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Tristana",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper",
      "TFT_Item_GuinsoosRageblade"
    ]
  },
  {
    "champion_id": "TFT19_Lucian",
    "row": 3,
    "col": 1,
    "items": []
  },
  {
    "champion_id": "TFT19_MissFortune",
    "row": 3,
    "col": 0,
    "items": [
      "TFT_Item_Deathblade",
      "TFT_Item_InfinityEdge"
    ]
  },
  {
    "champion_id": "TFT19_Teemo",
    "row": 3,
    "col": 2,
    "items": [
      "TFT_Item_SpearOfShojin",
      "TFT_Item_JeweledGauntlet"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "2-Cost Reroll Tristana & Lulu Hyperpop",
  "category": "reroll_2g",
  "playstyle": "Slow Roll 6",
  "sona_collab_tier": "D",
  "sona_unlock_viable": false,
  "sona_collab_note": "Tier D khi đánh Sona: Bài Reroll Cấp 6 + Hyperpop không xuất hiện trong pool Collab và hiếm khi lên Cấp 10.",
  "early_game": "Kích 2 Hyperpop sớm lấy 5 mạng mở khóa Tristana và 10 lần tung chiêu mở khóa Lulu.",
  "roll_timing": "Cấp 6 Slow Roll Tristana 3★ + Lulu 3★.",
  "item_priority": [
    "Kiếm BF",
    "Cung Gỗ",
    "Găng Đấu Tập"
  ],
  "recommended_augments": [
    "reroll.exe",
    "Tạo Hit Đỉnh Cao",
    "Vé Vàng"
  ],
  "vietnamese_tips": [
    "Tristana mang 3 đồ sẽ trở thành Ngôi Sao của hệ Tạo Hit (Hitmaker) nhận lượng lớn SMCK.",
    "Cố gắng tích đủ 900 Hype để mở khóa Teemo 5 vàng bổ sung sát thương phép cuối trận."
  ]
}'::jsonb
),

-- [09/40] REROLL_2G | Tier: SPECIAL (Bài Dị) | Sona/Collab Tier: D
(
  'tft19-reroll-2g-jax-lux-edm',
  'TFT19',
  '19.1 PBE',
  'Bài Dị: Reroll 2V Jax & Lux EDM Quạt Chả',
  'SPECIAL',
  false,
  290,
  4.35,
  51.90,
  11.80,
  '["vn2", "kr"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Jax",
    "name": "Jax",
    "cost": 2,
    "icon_url": "",
    "star_level": 3,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_TitansResolve",
      "TFT_Item_GuinsoosRageblade"
    ]
  },
  {
    "champion_id": "TFT19_Vi",
    "name": "Vi",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_SteraksGage",
      "TFT_Item_Bloodthirster",
      "TFT_Item_TitansResolve"
    ]
  },
  {
    "champion_id": "TFT19_KSante",
    "name": "K''Sante",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate"
    ]
  },
  {
    "champion_id": "TFT19_Leona",
    "name": "Leona",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Crownguard"
    ]
  },
  {
    "champion_id": "TFT19_Kennen",
    "name": "Kennen",
    "cost": 1,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Lux",
    "name": "Lux",
    "cost": 2,
    "icon_url": "",
    "star_level": 3,
    "bis_items": [
      "TFT_Item_SpearOfShojin",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_RabadonsDeathcap"
    ]
  },
  {
    "champion_id": "TFT19_Ekko",
    "name": "Ekko",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_IonicSpark"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_Bodyguard",
    "name": "Vệ Sĩ",
    "count": 4,
    "style": "silver"
  },
  {
    "trait_id": "TFT19_EDM",
    "name": "EDM",
    "count": 2,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_Juggernaut",
    "name": "Dũng Sĩ",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Prodigy",
    "name": "Thần Đồng",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Heartsteel",
    "name": "Heartsteel",
    "count": 1,
    "style": "bronze"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Jax",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_TitansResolve",
      "TFT_Item_GuinsoosRageblade"
    ]
  },
  {
    "champion_id": "TFT19_Vi",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_SteraksGage",
      "TFT_Item_Bloodthirster",
      "TFT_Item_TitansResolve"
    ]
  },
  {
    "champion_id": "TFT19_KSante",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate"
    ]
  },
  {
    "champion_id": "TFT19_Leona",
    "row": 0,
    "col": 5,
    "items": [
      "TFT_Item_Crownguard"
    ]
  },
  {
    "champion_id": "TFT19_Kennen",
    "row": 0,
    "col": 1,
    "items": []
  },
  {
    "champion_id": "TFT19_Lux",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_SpearOfShojin",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_RabadonsDeathcap"
    ]
  },
  {
    "champion_id": "TFT19_Ekko",
    "row": 1,
    "col": 3,
    "items": [
      "TFT_Item_IonicSpark"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "Spicy: 2-Cost Reroll Jax & Lux EDM",
  "category": "reroll_2g",
  "is_spicy": true,
  "playstyle": "Slow Roll 6",
  "sona_collab_tier": "D",
  "sona_unlock_viable": false,
  "sona_collab_note": "Tier D khi đánh Sona: Đánh reroll 2 vàng Jax + Lux dừng ở Cấp 7-8 để tìm Vi kích EDM, không phù hợp đẩy Cấp 10.",
  "early_game": "Khởi đầu với khung Vệ Sĩ + Tốc Kích, giữ đồ đấu sĩ cho Jax.",
  "roll_timing": "Cấp 6 Slow Roll Jax 3★ + Lux 3★, sau đó lên Cấp 8 tìm Vi kích (2) EDM.",
  "item_priority": [
    "Cung Gỗ",
    "Kiếm BF",
    "Áo Choàng Bạc"
  ],
  "recommended_augments": [
    "Cận Chiến Thăng Hoa",
    "Hồi Phục Hư Vô",
    "Vé Vàng"
  ],
  "vietnamese_tips": [
    "Vi là mảnh ghép bắt buộc cuối trận để kích (2) EDM giúp cả Jax lẫn Vi được cường hóa kỹ năng cực mạnh.",
    "Cần 4 Vệ Sĩ để Jax trụ đủ lâu tích Cuồng Đao và Quyền Năng."
  ]
}'::jsonb
),

-- [10/40] REROLL_2G | Tier: B | Sona/Collab Tier: D
(
  'tft19-reroll-2g-ashe-renekton-beachpop',
  'TFT19',
  '19.1 PBE',
  'Reroll 2V Ashe & Renekton Tốc Kích',
  'B',
  false,
  245,
  4.39,
  51.20,
  11.40,
  '["vn2", "na1"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Renekton",
    "name": "Renekton",
    "cost": 2,
    "icon_url": "",
    "star_level": 3,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Redemption"
    ]
  },
  {
    "champion_id": "TFT19_Taric",
    "name": "Taric",
    "cost": 1,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_Zac",
    "name": "Zac",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Swain",
    "name": "Swain",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Ashe",
    "name": "Ashe",
    "cost": 2,
    "icon_url": "",
    "star_level": 3,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper"
    ]
  },
  {
    "champion_id": "TFT19_Yunara",
    "name": "Yunara",
    "cost": 1,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Locke",
    "name": "Locke",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_RapidFireCannon"
    ]
  },
  {
    "champion_id": "TFT19_Zeri",
    "name": "Zeri",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_MadredsBloodrazor",
      "TFT_Item_Quicksilver"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_Swiftstriker",
    "name": "Tốc Kích",
    "count": 4,
    "style": "silver"
  },
  {
    "trait_id": "TFT19_BeachPop",
    "name": "Beach Pop",
    "count": 4,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Frontman",
    "name": "Chủ Xướng",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Juggernaut",
    "name": "Dũng Sĩ",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Goth",
    "name": "Goth",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Renekton",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Redemption"
    ]
  },
  {
    "champion_id": "TFT19_Taric",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_Zac",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Swain",
    "row": 0,
    "col": 5,
    "items": []
  },
  {
    "champion_id": "TFT19_Ashe",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper"
    ]
  },
  {
    "champion_id": "TFT19_Yunara",
    "row": 3,
    "col": 0,
    "items": []
  },
  {
    "champion_id": "TFT19_Locke",
    "row": 3,
    "col": 1,
    "items": [
      "TFT_Item_RapidFireCannon"
    ]
  },
  {
    "champion_id": "TFT19_Zeri",
    "row": 3,
    "col": 5,
    "items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_MadredsBloodrazor",
      "TFT_Item_Quicksilver"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "2-Cost Reroll Ashe & Renekton Swiftstriker",
  "category": "reroll_2g",
  "playstyle": "Slow Roll 6",
  "sona_collab_tier": "D",
  "sona_unlock_viable": false,
  "sona_collab_note": "Tier D khi đánh Sona: Bài slow roll Cấp 6 khó tích kinh tế lên Cấp 10, Ashe bị loại khỏi pool Collab.",
  "early_game": "Gắn đồ cho tướng Beach Pop (Taric/Zoe/Renekton) từ sớm để mở khóa Ashe 2 vàng.",
  "roll_timing": "Cấp 6 Slow Roll Ashe 3★ và Renekton 3★.",
  "item_priority": [
    "Cung Gỗ",
    "Kiếm BF",
    "Đai Khổng Lồ"
  ],
  "recommended_augments": [
    "Tốc Độ Ánh Sáng",
    "Hộp Pandora",
    "Vé Vàng"
  ],
  "vietnamese_tips": [
    "Đặt Ashe cạnh Nhạc Cụ Beach Pop để cộng dồn Tốc Độ Đánh cùng hệ Tốc Kích.",
    "Lên Cấp 8 bổ sung Zeri 5 vàng gánh phụ sát thương vật lý."
  ]
}'::jsonb
),

-- [11/40] REROLL_2G | Tier: A | Sona/Collab Tier: D
(
  'tft19-reroll-2g-samira-nasus-classical',
  'TFT19',
  '19.1 PBE',
  'Reroll 2V Samira & Nasus Cổ Điển',
  'A',
  false,
  390,
  4.14,
  55.80,
  14.50,
  '["vn2", "kr"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Nasus",
    "name": "Nasus",
    "cost": 2,
    "icon_url": "",
    "star_level": 3,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_Thresh",
    "name": "Thresh",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Crownguard",
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Katarina",
    "name": "Katarina",
    "cost": 1,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_RenataGlasc",
    "name": "Renata Glasc",
    "cost": 2,
    "icon_url": "",
    "star_level": 3,
    "bis_items": [
      "TFT_Item_Morellonomicon",
      "TFT_Item_StatikkShiv"
    ]
  },
  {
    "champion_id": "TFT19_Samira",
    "name": "Samira",
    "cost": 2,
    "icon_url": "",
    "star_level": 3,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper",
      "TFT_Item_UnstableConcoction"
    ]
  },
  {
    "champion_id": "TFT19_Jhin",
    "name": "Jhin",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Deathblade",
      "TFT_Item_InfinityEdge"
    ]
  },
  {
    "champion_id": "TFT19_Vladimir",
    "name": "Vladimir",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_ArchangelsStaff"
    ]
  },
  {
    "champion_id": "TFT19_Draven",
    "name": "Draven",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_Classical",
    "name": "Nhạc Cổ Điển",
    "count": 7,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_Trickshot",
    "name": "Xạ Thuật Sư",
    "count": 2,
    "style": "bronze"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Nasus",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_Thresh",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_Crownguard",
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Katarina",
    "row": 1,
    "col": 2,
    "items": []
  },
  {
    "champion_id": "TFT19_RenataGlasc",
    "row": 3,
    "col": 4,
    "items": [
      "TFT_Item_Morellonomicon",
      "TFT_Item_StatikkShiv"
    ]
  },
  {
    "champion_id": "TFT19_Samira",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper",
      "TFT_Item_UnstableConcoction"
    ]
  },
  {
    "champion_id": "TFT19_Jhin",
    "row": 3,
    "col": 0,
    "items": [
      "TFT_Item_Deathblade",
      "TFT_Item_InfinityEdge"
    ]
  },
  {
    "champion_id": "TFT19_Vladimir",
    "row": 2,
    "col": 3,
    "items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_ArchangelsStaff"
    ]
  },
  {
    "champion_id": "TFT19_Draven",
    "row": 3,
    "col": 5,
    "items": []
  }
]'::jsonb,
  '{
  "custom_name_en": "2-Cost Reroll Samira & Nasus Classical",
  "category": "reroll_2g",
  "playstyle": "Slow Roll 6",
  "sona_collab_tier": "D",
  "sona_unlock_viable": false,
  "sona_collab_note": "Tier D khi đánh Sona: Phải đầu tư roll Cấp 6 cho Samira + Nasus + Renata 3★ nên rất khó đủ vàng lên Cấp 10.",
  "early_game": "Lắp đồ cho Katarina/tướng Classical sớm để mở khóa đồng thời Nasus, Renata Glasc và Samira.",
  "roll_timing": "Cấp 6 Slow Roll Samira 3★, Nasus 3★ và Renata 3★.",
  "item_priority": [
    "Kiếm BF",
    "Găng Đấu Tập",
    "Cung Gỗ"
  ],
  "recommended_augments": [
    "Khảm Bảo Thạch",
    "Đêm Đầy Sao",
    "Cổ Điển Vĩnh Cửu"
  ],
  "vietnamese_tips": [
    "Mốc 6 Classical có tỷ lệ kéo kẻ địch bị Thu Hút về hàng chờ giúp in thêm vàng cuối trận.",
    "Xếp ít tướng ở 2 hàng đầu trong 1-2 vòng giữa trận nếu muốn mở khóa sớm Vladimir 5 vàng."
  ]
}'::jsonb
),

-- [12/40] REROLL_2G | Tier: B | Sona/Collab Tier: D
(
  'tft19-reroll-2g-karthus-gragas-arcanist',
  'TFT19',
  '19.1 PBE',
  'Reroll 2V Karthus & Gragas Pháp Sư',
  'B',
  false,
  230,
  4.44,
  50.40,
  10.90,
  '["vn2", "euw1"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Gragas",
    "name": "Gragas",
    "cost": 2,
    "icon_url": "",
    "star_level": 3,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_Crownguard",
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_Annie",
    "name": "Annie",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Swain",
    "name": "Swain",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_GargoyleStoneplate"
    ]
  },
  {
    "champion_id": "TFT19_Yorick",
    "name": "Yorick",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Karthus",
    "name": "Karthus",
    "cost": 2,
    "icon_url": "",
    "star_level": 3,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_SpearOfShojin",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_RabadonsDeathcap"
    ]
  },
  {
    "champion_id": "TFT19_Zoe",
    "name": "Zoe",
    "cost": 1,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Mel",
    "name": "Mel",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_BlueBuff",
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Mordekaiser",
    "name": "Mordekaiser",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Bloodthirster"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_Arcanist",
    "name": "Pháp Sư",
    "count": 5,
    "style": "silver"
  },
  {
    "trait_id": "TFT19_Juggernaut",
    "name": "Dũng Sĩ",
    "count": 3,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Pentakill",
    "name": "Pentakill",
    "count": 3,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_RnB",
    "name": "R&B",
    "count": 1,
    "style": "bronze"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Gragas",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_Crownguard",
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_Annie",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Swain",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_GargoyleStoneplate"
    ]
  },
  {
    "champion_id": "TFT19_Yorick",
    "row": 0,
    "col": 5,
    "items": []
  },
  {
    "champion_id": "TFT19_Karthus",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_SpearOfShojin",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_RabadonsDeathcap"
    ]
  },
  {
    "champion_id": "TFT19_Zoe",
    "row": 3,
    "col": 0,
    "items": []
  },
  {
    "champion_id": "TFT19_Mel",
    "row": 3,
    "col": 5,
    "items": [
      "TFT_Item_BlueBuff",
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Mordekaiser",
    "row": 1,
    "col": 3,
    "items": [
      "TFT_Item_Bloodthirster"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "2-Cost Reroll Karthus & Gragas Arcanist",
  "category": "reroll_2g",
  "playstyle": "Slow Roll 6",
  "sona_collab_tier": "D",
  "sona_unlock_viable": false,
  "sona_collab_note": "Tier D khi đánh Sona: Bài slow roll Cấp 6 thiên về dồn sát thương sớm, gần như không lên nổi Cấp 10.",
  "early_game": "Đánh khung 4 Pháp Sư + 2 Dũng Sĩ giữ máu, lắp đồ phép chuẩn cho Karthus.",
  "roll_timing": "Cấp 6 Slow Roll Karthus 3★ và Gragas 3★.",
  "item_priority": [
    "Gậy Quá Khổ",
    "Nước Mắt Nữ Thần",
    "Găng Đấu Tập"
  ],
  "recommended_augments": [
    "Mũ Phù Thủy",
    "Trí Tuệ Siêu Việt",
    "Vé Vàng"
  ],
  "vietnamese_tips": [
    "Mũ Phù Thủy mới tích vĩnh viễn +1% SMPT mỗi mạng hạ gục, cực kỳ hợp với Karthus 3★ có sát thương diện rộng.",
    "Kích 3 Pentakill cùng Yorick và Mordekaiser để có thêm hiệu ứng kết liễu gọi Quỷ Nhỏ."
  ]
}'::jsonb
),

-- [13/40] REROLL_2G | Tier: A | Sona/Collab Tier: D
(
  'tft19-reroll-2g-seraphine-indie-superstar',
  'TFT19',
  '19.1 PBE',
  'Reroll 2V Seraphine Siêu Sao Indie',
  'A',
  false,
  355,
  4.16,
  55.20,
  14.80,
  '["vn2", "kr"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Kennen",
    "name": "Kennen",
    "cost": 1,
    "icon_url": "",
    "star_level": 3,
    "bis_items": [
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_Lillia",
    "name": "Lillia",
    "cost": 1,
    "icon_url": "",
    "star_level": 3,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Crownguard"
    ]
  },
  {
    "champion_id": "TFT19_Gragas",
    "name": "Gragas",
    "cost": 2,
    "icon_url": "",
    "star_level": 3,
    "bis_items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Neeko",
    "name": "Neeko",
    "cost": 1,
    "icon_url": "",
    "star_level": 3,
    "bis_items": [
      "TFT_Item_SpearOfShojin",
      "TFT_Item_JeweledGauntlet"
    ]
  },
  {
    "champion_id": "TFT19_Seraphine",
    "name": "Seraphine",
    "cost": 2,
    "icon_url": "",
    "star_level": 3,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_BlueBuff",
      "TFT_Item_RabadonsDeathcap",
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Lux",
    "name": "Lux",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Ahri",
    "name": "Ahri",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_PowerGauntlet"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_KDA",
    "name": "K/DA",
    "count": 4,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Prodigy",
    "name": "Thần Đồng",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Bodyguard",
    "name": "Vệ Sĩ",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Indie",
    "name": "Indie",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Kennen",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_Lillia",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Crownguard"
    ]
  },
  {
    "champion_id": "TFT19_Gragas",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Neeko",
    "row": 3,
    "col": 5,
    "items": [
      "TFT_Item_SpearOfShojin",
      "TFT_Item_JeweledGauntlet"
    ]
  },
  {
    "champion_id": "TFT19_Seraphine",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_BlueBuff",
      "TFT_Item_RabadonsDeathcap",
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Lux",
    "row": 3,
    "col": 0,
    "items": []
  },
  {
    "champion_id": "TFT19_Ahri",
    "row": 3,
    "col": 1,
    "items": [
      "TFT_Item_PowerGauntlet"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "2-Cost Reroll Seraphine Indie Superstar",
  "category": "reroll_2g",
  "playstyle": "Hyper Roll / Slow Roll 5-6",
  "sona_collab_tier": "D",
  "sona_unlock_viable": false,
  "sona_collab_note": "Tier D khi đánh Sona: Điều kiện mở khóa Seraphine ép phải reroll ngay trước vòng đi chợ Stage 2, phá vỡ hoàn toàn lộ trình Fast 10.",
  "early_game": "Bắt buộc đổi Shop đủ số lần trước Vòng Đi Chợ Stage 2 để mở khóa Seraphine 2 vàng.",
  "roll_timing": "Cấp 5-6 Roll nhiều tướng 1-2 vàng lên 3★ để nâng cấp Seraphine thành Rising Star -> Superstar.",
  "item_priority": [
    "Nước Mắt Nữ Thần",
    "Gậy Quá Khổ",
    "Đai Khổng Lồ"
  ],
  "recommended_augments": [
    "Vé Kim Cương",
    "Đêm Đầy Sao",
    "Khu Giao Dịch"
  ],
  "vietnamese_tips": [
    "Mỗi tướng 3★ giúp Seraphine tiến hóa kỹ năng và trao thêm phần thưởng đăng ký.",
    "Chơi tốt nhất khi có Lõi cho lượt roll miễn phí ngay vòng 2-1."
  ]
}'::jsonb
),

-- [14/40] REROLL_3G | Tier: S | Sona/Collab Tier: D
(
  'tft19-reroll-3g-malzahar-prodigy-baron',
  'TFT19',
  '19.1 PBE',
  'Reroll 3V Malzahar Thần Đồng & Baron',
  'S',
  true,
  1120,
  3.62,
  64.10,
  21.30,
  '["vn2", "kr", "na1"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Ekko",
    "name": "Ekko",
    "cost": 3,
    "icon_url": "",
    "star_level": 3,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_Crownguard",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_WarmogsArmor"
    ]
  },
  {
    "champion_id": "TFT19_Leona",
    "name": "Leona",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_BaronNashor",
    "name": "Baron Nashor",
    "cost": 7,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_UnstableConcoction",
      "TFT_Item_InfinityEdge",
      "TFT_Item_PowerGauntlet"
    ]
  },
  {
    "champion_id": "TFT19_Neeko",
    "name": "Neeko",
    "cost": 1,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Lux",
    "name": "Lux",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Malzahar",
    "name": "Malzahar",
    "cost": 3,
    "icon_url": "",
    "star_level": 3,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_RabadonsDeathcap",
      "TFT_Item_PowerGauntlet"
    ]
  },
  {
    "champion_id": "TFT19_Alune",
    "name": "Alune",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Morellonomicon",
      "TFT_Item_StatikkShiv"
    ]
  },
  {
    "champion_id": "TFT19_Janna",
    "name": "Janna",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SpearOfShojin"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_Prodigy",
    "name": "Thần Đồng",
    "count": 6,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_Manager",
    "name": "Quản Lý",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Heartsteel",
    "name": "Heartsteel",
    "count": 1,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Composer",
    "name": "Nhà Soạn Nhạc",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_Windblessed",
    "name": "Phong Thần",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_OneMonsterBand",
    "name": "Độc Tấu Quái Vật",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Ekko",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_Crownguard",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_WarmogsArmor"
    ]
  },
  {
    "champion_id": "TFT19_Leona",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_BaronNashor",
    "row": 0,
    "col": 5,
    "items": [
      "TFT_Item_UnstableConcoction",
      "TFT_Item_InfinityEdge",
      "TFT_Item_PowerGauntlet"
    ]
  },
  {
    "champion_id": "TFT19_Neeko",
    "row": 3,
    "col": 0,
    "items": []
  },
  {
    "champion_id": "TFT19_Lux",
    "row": 3,
    "col": 1,
    "items": []
  },
  {
    "champion_id": "TFT19_Malzahar",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_RabadonsDeathcap",
      "TFT_Item_PowerGauntlet"
    ]
  },
  {
    "champion_id": "TFT19_Alune",
    "row": 3,
    "col": 4,
    "items": [
      "TFT_Item_Morellonomicon",
      "TFT_Item_StatikkShiv"
    ]
  },
  {
    "champion_id": "TFT19_Janna",
    "row": 3,
    "col": 5,
    "items": [
      "TFT_Item_SpearOfShojin"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "3-Cost Reroll Malzahar Prodigy Baron",
  "category": "reroll_3g",
  "playstyle": "Slow Roll 7",
  "sona_collab_tier": "D",
  "sona_unlock_viable": false,
  "sona_collab_note": "Tier D khi đánh Sona: Chiếm tới 5 ô hàng chờ cho Nhạc Cụ Huyền Bí và đốt vàng slow roll Cấp 7, gần như không thể lên Cấp 10 mở Sona.",
  "early_game": "Đưa Malzahar vào sân càng sớm càng tốt để 5 Nhạc Cụ Huyền Bí bắt đầu xuất hiện trong Shop và cộng dồn 60.000 sát thương.",
  "roll_timing": "Cấp 7 Slow Roll Malzahar 3★ + Ekko 3★, đồng thời kích 4 Prodigy/Heartsteel mở Alune.",
  "item_priority": [
    "Gậy Quá Khổ",
    "Găng Đấu Tập",
    "Giáp Lưới"
  ],
  "recommended_augments": [
    "Hang Ổ Baron",
    "Mũ Phù Thủy",
    "Trí Tuệ Siêu Việt"
  ],
  "vietnamese_tips": [
    "Bắt buộc giữ cả 5 Nhạc Cụ Huyền Bí trên hàng chờ (không bán) để cộng AP và mở khóa Baron Nashor (7 vàng).",
    "Lưu ý Baron Nashor chiếm 2 ô đội hình trên sân nên cần lên Cấp 8-9 để xếp đủ đội hình."
  ]
}'::jsonb
),

-- [15/40] REROLL_3G | Tier: S | Sona/Collab Tier: D
(
  'tft19-reroll-3g-malzahar-juggernaut-baron',
  'TFT19',
  '19.1 PBE',
  'Reroll 3V Malzahar Dũng Sĩ & Baron',
  'S',
  true,
  980,
  3.69,
  63.20,
  20.40,
  '["vn2", "kr"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Braum",
    "name": "Braum",
    "cost": 3,
    "icon_url": "",
    "star_level": 3,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Redemption",
      "TFT_Item_DragonsClaw"
    ]
  },
  {
    "champion_id": "TFT19_Ekko",
    "name": "Ekko",
    "cost": 3,
    "icon_url": "",
    "star_level": 3,
    "bis_items": [
      "TFT_Item_Crownguard",
      "TFT_Item_WarmogsArmor",
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_Yorick",
    "name": "Yorick",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Vi",
    "name": "Vi",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_SteraksGage"
    ]
  },
  {
    "champion_id": "TFT19_BaronNashor",
    "name": "Baron Nashor",
    "cost": 7,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_UnstableConcoction",
      "TFT_Item_InfinityEdge",
      "TFT_Item_PowerGauntlet"
    ]
  },
  {
    "champion_id": "TFT19_Malzahar",
    "name": "Malzahar",
    "cost": 3,
    "icon_url": "",
    "star_level": 3,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_HextechGunblade",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_PowerGauntlet"
    ]
  },
  {
    "champion_id": "TFT19_Alune",
    "name": "Alune",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Morellonomicon"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_Juggernaut",
    "name": "Dũng Sĩ",
    "count": 4,
    "style": "silver"
  },
  {
    "trait_id": "TFT19_Prodigy",
    "name": "Thần Đồng",
    "count": 3,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Heartsteel",
    "name": "Heartsteel",
    "count": 1,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Composer",
    "name": "Nhà Soạn Nhạc",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_OneMonsterBand",
    "name": "Độc Tấu Quái Vật",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Braum",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Redemption",
      "TFT_Item_DragonsClaw"
    ]
  },
  {
    "champion_id": "TFT19_Ekko",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_Crownguard",
      "TFT_Item_WarmogsArmor",
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_Yorick",
    "row": 0,
    "col": 1,
    "items": []
  },
  {
    "champion_id": "TFT19_Vi",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_SteraksGage"
    ]
  },
  {
    "champion_id": "TFT19_BaronNashor",
    "row": 0,
    "col": 6,
    "items": [
      "TFT_Item_UnstableConcoction",
      "TFT_Item_InfinityEdge",
      "TFT_Item_PowerGauntlet"
    ]
  },
  {
    "champion_id": "TFT19_Malzahar",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_HextechGunblade",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_PowerGauntlet"
    ]
  },
  {
    "champion_id": "TFT19_Alune",
    "row": 3,
    "col": 5,
    "items": [
      "TFT_Item_Morellonomicon"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "3-Cost Reroll Malzahar Juggernaut Baron",
  "category": "reroll_3g",
  "playstyle": "Slow Roll 7",
  "sona_collab_tier": "D",
  "sona_unlock_viable": false,
  "sona_collab_note": "Tier D khi đánh Sona: Slow Roll Cấp 7 cho 3 tướng 3 vàng + giữ 5 nhạc cụ trên hàng chờ khiến bài này không thể lên Cấp 10.",
  "early_game": "Lắp Kiếm Súng sớm cho Malzahar để câu kéo giao tranh lâu, giúp cày đủ 60.000 sát thương mở Baron cực nhanh.",
  "roll_timing": "Cấp 7 Slow Roll Malzahar 3★, Braum 3★ và Ekko 3★.",
  "item_priority": [
    "Gậy Quá Khổ",
    "Kiếm BF",
    "Giáp Lưới"
  ],
  "recommended_augments": [
    "Hang Ổ Baron",
    "Vững Như Bàn Thạch",
    "Hộp Pandora"
  ],
  "vietnamese_tips": [
    "Dàn chắn 4 Dũng Sĩ siêu trâu giúp Malzahar xả sát thương tối đa mỗi vòng để mở khóa Baron ngay đầu Stage 5.",
    "Gắn đồ Đấu Sĩ/Chí Mạng thừa cho Baron Nashor khi đã mở khóa."
  ]
}'::jsonb
),

-- [16/40] REROLL_3G | Tier: A | Sona/Collab Tier: D
(
  'tft19-reroll-3g-draven-braum-illbeats',
  'TFT19',
  '19.1 PBE',
  'Reroll 3V Draven & Braum Illbeats',
  'A',
  false,
  480,
  4.04,
  57.30,
  15.80,
  '["vn2", "na1"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Braum",
    "name": "Braum",
    "cost": 3,
    "icon_url": "",
    "star_level": 3,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_Illaoi",
    "name": "Illaoi",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Swain",
    "name": "Swain",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Draven",
    "name": "Draven",
    "cost": 3,
    "icon_url": "",
    "star_level": 3,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper"
    ]
  },
  {
    "champion_id": "TFT19_Yuumi",
    "name": "Yuumi",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SpearOfShojin",
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_KaiSa",
    "name": "Kai''Sa",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Vayne",
    "name": "Vayne",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_TwistedFate",
    "name": "Twisted Fate",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_StatikkShiv"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_Illbeats",
    "name": "Illbeats",
    "count": 4,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_Trickshot",
    "name": "Xạ Thuật Sư",
    "count": 4,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_Frontman",
    "name": "Chủ Xướng",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Tango",
    "name": "Tango",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Braum",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_Illaoi",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Swain",
    "row": 0,
    "col": 4,
    "items": []
  },
  {
    "champion_id": "TFT19_Draven",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper"
    ]
  },
  {
    "champion_id": "TFT19_Yuumi",
    "row": 3,
    "col": 5,
    "items": [
      "TFT_Item_SpearOfShojin",
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_KaiSa",
    "row": 3,
    "col": 0,
    "items": []
  },
  {
    "champion_id": "TFT19_Vayne",
    "row": 3,
    "col": 1,
    "items": []
  },
  {
    "champion_id": "TFT19_TwistedFate",
    "row": 3,
    "col": 4,
    "items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_StatikkShiv"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "3-Cost Reroll Draven & Braum Illbeats",
  "category": "reroll_3g",
  "playstyle": "Slow Roll 7",
  "sona_collab_tier": "D",
  "sona_unlock_viable": false,
  "sona_collab_note": "Tier D khi đánh Sona: Bài Slow Roll Cấp 7 tập trung nâng Draven + Braum 3★; dù Illbeats Mixer có kênh rơi vàng nhưng vẫn khó lên Cấp 10.",
  "early_game": "Kích sớm (2)-(3) Illbeats, phân bổ điểm Decibel trên Bàn Phối Âm vào kênh SMCK và Vàng.",
  "roll_timing": "Cấp 7 Slow Roll Draven 3★ + Braum 3★.",
  "item_priority": [
    "Kiếm BF",
    "Cung Gỗ",
    "Găng Đấu Tập"
  ],
  "recommended_augments": [
    "Cung Tên Vô Tận",
    "Bàn Phối Âm Cực Đại",
    "Túi Đồ Siêu Hùng"
  ],
  "vietnamese_tips": [
    "Xếp Twisted Fate cạnh Draven để Draven nhận hiệu ứng Bạn Nhảy Tango (+Tốc đánh + Thiêu Đốt).",
    "Về cuối trận chuyển điểm Decibel trên Illbeats Mixer từ kênh Vàng sang Máu & SMCK để đánh giao tranh."
  ]
}'::jsonb
),

-- [17/40] REROLL_3G | Tier: A | Sona/Collab Tier: D
(
  'tft19-reroll-3g-syndra-beachpop-choreo',
  'TFT19',
  '19.1 PBE',
  'Reroll 3V Syndra Beach Pop Biên Đạo',
  'A',
  false,
  415,
  4.11,
  56.20,
  14.90,
  '["vn2", "kr"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Renekton",
    "name": "Renekton",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Zac",
    "name": "Zac",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_Garen",
    "name": "Garen",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Crownguard"
    ]
  },
  {
    "champion_id": "TFT19_Viego",
    "name": "Viego",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Syndra",
    "name": "Syndra",
    "cost": 3,
    "icon_url": "",
    "star_level": 3,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_BlueBuff",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_RabadonsDeathcap"
    ]
  },
  {
    "champion_id": "TFT19_Ahri",
    "name": "Ahri",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SpearOfShojin",
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Graves",
    "name": "Graves",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_InfinityEdge"
    ]
  },
  {
    "champion_id": "TFT19_Taliyah",
    "name": "Taliyah",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_SpearOfShojin",
      "TFT_Item_JeweledGauntlet"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_BeachPop",
    "name": "Beach Pop",
    "count": 5,
    "style": "silver"
  },
  {
    "trait_id": "TFT19_Choreographer",
    "name": "Biên Đạo",
    "count": 4,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_Synthwave",
    "name": "Synthwave",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Renekton",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Zac",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_Garen",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_Crownguard"
    ]
  },
  {
    "champion_id": "TFT19_Viego",
    "row": 1,
    "col": 5,
    "items": []
  },
  {
    "champion_id": "TFT19_Syndra",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_BlueBuff",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_RabadonsDeathcap"
    ]
  },
  {
    "champion_id": "TFT19_Ahri",
    "row": 3,
    "col": 5,
    "items": [
      "TFT_Item_SpearOfShojin",
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Graves",
    "row": 2,
    "col": 1,
    "items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_InfinityEdge"
    ]
  },
  {
    "champion_id": "TFT19_Taliyah",
    "row": 3,
    "col": 0,
    "items": [
      "TFT_Item_SpearOfShojin",
      "TFT_Item_JeweledGauntlet"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "3-Cost Reroll Syndra Beach Pop",
  "category": "reroll_3g",
  "playstyle": "Slow Roll 7",
  "sona_collab_tier": "D",
  "sona_unlock_viable": false,
  "sona_collab_note": "Tier D khi đánh Sona: Bài Slow Roll Cấp 7 tìm Syndra 3★, ít dư tiền lên Cấp 10.",
  "early_game": "Kích sao các tướng Beach Pop/Choreographer rẻ để mở khóa Syndra sớm ở Stage 3.",
  "roll_timing": "Cấp 7 Slow Roll Syndra 3★.",
  "item_priority": [
    "Nước Mắt Nữ Thần",
    "Gậy Quá Khổ",
    "Găng Đấu Tập"
  ],
  "recommended_augments": [
    "Mũ Phù Thủy",
    "Vũ Đạo Bãi Biển",
    "Khảm Bảo Thạch"
  ],
  "vietnamese_tips": [
    "Đặt Nhạc Cụ Beach Pop ở hàng sau cạnh Syndra để cô xả chiêu liên tục nhờ hồi Mana kép.",
    "Hệ Biên Đạo cho Lá chắn hàng đầu và Khuếch đại sát thương hàng sau, tối ưu cho Syndra + Taliyah."
  ]
}'::jsonb
),

-- [18/40] REROLL_3G | Tier: B | Sona/Collab Tier: D
(
  'tft19-reroll-3g-viego-swain-pentakill',
  'TFT19',
  '19.1 PBE',
  'Reroll 3V Viego & Swain Pentakill',
  'B',
  false,
  275,
  4.34,
  52.10,
  12.20,
  '["vn2", "euw1"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Swain",
    "name": "Swain",
    "cost": 3,
    "icon_url": "",
    "star_level": 3,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_Crownguard",
      "TFT_Item_WarmogsArmor",
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_Yorick",
    "name": "Yorick",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Mordekaiser",
    "name": "Mordekaiser",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Redemption"
    ]
  },
  {
    "champion_id": "TFT19_Viego",
    "name": "Viego",
    "cost": 3,
    "icon_url": "",
    "star_level": 3,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_TitansResolve",
      "TFT_Item_UnstableConcoction"
    ]
  },
  {
    "champion_id": "TFT19_Yone",
    "name": "Yone",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_GuardianAngel"
    ]
  },
  {
    "champion_id": "TFT19_Karthus",
    "name": "Karthus",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SpearOfShojin",
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Kayle",
    "name": "Kayle",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_GuinsoosRageblade"
    ]
  },
  {
    "champion_id": "TFT19_Garen",
    "name": "Garen",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_Pentakill",
    "name": "Pentakill",
    "count": 5,
    "style": "silver"
  },
  {
    "trait_id": "TFT19_Choreographer",
    "name": "Biên Đạo",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Arcanist",
    "name": "Pháp Sư",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Slayer",
    "name": "Đồ Tể",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Heartsteel",
    "name": "Heartsteel",
    "count": 1,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Synthwave",
    "name": "Synthwave",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Swain",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_Crownguard",
      "TFT_Item_WarmogsArmor",
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_Yorick",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Mordekaiser",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_Redemption"
    ]
  },
  {
    "champion_id": "TFT19_Viego",
    "row": 1,
    "col": 5,
    "items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_TitansResolve",
      "TFT_Item_UnstableConcoction"
    ]
  },
  {
    "champion_id": "TFT19_Yone",
    "row": 1,
    "col": 1,
    "items": [
      "TFT_Item_GuardianAngel"
    ]
  },
  {
    "champion_id": "TFT19_Karthus",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_SpearOfShojin",
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Kayle",
    "row": 3,
    "col": 0,
    "items": [
      "TFT_Item_GuinsoosRageblade"
    ]
  },
  {
    "champion_id": "TFT19_Garen",
    "row": 0,
    "col": 5,
    "items": []
  }
]'::jsonb,
  '{
  "custom_name_en": "3-Cost Reroll Viego & Swain Pentakill",
  "category": "reroll_3g",
  "playstyle": "Slow Roll 7",
  "sona_collab_tier": "D",
  "sona_unlock_viable": false,
  "sona_collab_note": "Tier D khi đánh Sona: Slow roll 3 vàng Cấp 7 khó lên Cấp 10, Viego (3 tộc hệ) không nằm trong pool Collab.",
  "early_game": "Đánh khung 3 Pentakill + 2 Đồ Tể giữ máu ở Stage 3.",
  "roll_timing": "Cấp 7 Slow Roll Viego 3★ và Swain 3★.",
  "item_priority": [
    "Kiếm BF",
    "Áo Choàng Bạc",
    "Giáp Lưới"
  ],
  "recommended_augments": [
    "Pentakill Prismatic Tour",
    "Hút Máu Cực Đại",
    "Hộp Pandora"
  ],
  "vietnamese_tips": [
    "Xếp Viego ở hàng 2 để nhận Lá Chắn từ Biên Đạo (Choreographer) trước khi lao vào tuyến sau.",
    "Lên 3★ Viego giúp tích cấp sao Pentakill cực nhanh để mở khóa Mordekaiser."
  ]
}'::jsonb
),

-- [19/40] REROLL_3G | Tier: SPECIAL (Bài Dị) | Sona/Collab Tier: C
(
  'tft19-reroll-3g-bard-galio-jazz-reroll',
  'TFT19',
  '19.1 PBE',
  'Bài Dị: Reroll 3V Bard Kèn XP & Galio Jazz',
  'SPECIAL',
  false,
  395,
  4.09,
  56.60,
  15.30,
  '["vn2", "kr", "na1"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Galio",
    "name": "Galio",
    "cost": 3,
    "icon_url": "",
    "star_level": 3,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Crownguard"
    ]
  },
  {
    "champion_id": "TFT19_Illaoi",
    "name": "Illaoi",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Braum",
    "name": "Braum",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Smeech",
    "name": "Smeech",
    "cost": 7,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_TitansResolve",
      "TFT_Item_GuardianAngel"
    ]
  },
  {
    "champion_id": "TFT19_Lucian",
    "name": "Lucian",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Bard",
    "name": "Bard",
    "cost": 3,
    "icon_url": "",
    "star_level": 3,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_SpearOfShojin",
      "TFT_Item_StatikkShiv"
    ]
  },
  {
    "champion_id": "TFT19_Yuumi",
    "name": "Yuumi",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_MissFortune",
    "name": "Miss Fortune",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_Jazz",
    "name": "Jazz",
    "count": 4,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_Illbeats",
    "name": "Illbeats",
    "count": 3,
    "style": "silver"
  },
  {
    "trait_id": "TFT19_Frontman",
    "name": "Chủ Xướng",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Encore",
    "name": "Tái Diễn",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Hitmaker",
    "name": "Tạo Hit",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_EightBit",
    "name": "8-Bit",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Galio",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Crownguard"
    ]
  },
  {
    "champion_id": "TFT19_Illaoi",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Braum",
    "row": 0,
    "col": 4,
    "items": []
  },
  {
    "champion_id": "TFT19_Smeech",
    "row": 1,
    "col": 5,
    "items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_TitansResolve",
      "TFT_Item_GuardianAngel"
    ]
  },
  {
    "champion_id": "TFT19_Lucian",
    "row": 3,
    "col": 1,
    "items": []
  },
  {
    "champion_id": "TFT19_Bard",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_SpearOfShojin",
      "TFT_Item_StatikkShiv"
    ]
  },
  {
    "champion_id": "TFT19_Yuumi",
    "row": 3,
    "col": 5,
    "items": [
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_MissFortune",
    "row": 3,
    "col": 0,
    "items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "Spicy: 3-Cost Reroll Bard & Galio Jazz",
  "category": "reroll_3g",
  "is_spicy": true,
  "playstyle": "Slow Roll 7 -> Fast 9",
  "sona_collab_tier": "C",
  "sona_unlock_viable": true,
  "sona_collab_note": "Tier C khi đánh Sona: Dù là bài Reroll 3 vàng nhưng Kèn Của Lữ Khách (Bard) tạo Meep bán lấy XP giúp vẫn có cửa đẩy lên Cấp 9-10 nếu có thêm Lõi kinh tế hoặc Bard nằm trong pool Collab.",
  "early_game": "Triển khai sớm Bodyguard/Juggernaut/Frontman để mở khóa Galio 3 vàng. Lắp Kèn Của Lữ Khách cho Bard ở các vòng đầu để farm XP.",
  "roll_timing": "Cấp 7 Slow Roll Bard 3★ + Galio 3★, bán Meep lên Cấp 9 mở Smeech.",
  "item_priority": [
    "Cung Gỗ",
    "Nước Mắt Nữ Thần",
    "Đai Khổng Lồ"
  ],
  "recommended_augments": [
    "Đa Sắc Jazz",
    "Càng Đông Càng Vui",
    "Lên Cấp"
  ],
  "vietnamese_tips": [
    "Nhớ gỡ Kèn Của Lữ Khách (bằng cách đưa Bard lên hàng chờ) ở các giao tranh sinh tử cuối trận để Bard đánh đúng sức mạnh chiến đấu.",
    "Cố gắng kích 8 tộc hệ không độc nhất ở Cấp 9 để mở khóa Smeech 7 vàng."
  ]
}'::jsonb
),

-- [20/40] REROLL_3G | Tier: A | Sona/Collab Tier: D
(
  'tft19-reroll-3g-kaisa-evelynn-kda',
  'TFT19',
  '19.1 PBE',
  'Reroll 3V Kai''Sa & Evelynn K/DA',
  'A',
  false,
  340,
  4.18,
  54.90,
  14.10,
  '["vn2", "kr"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Gragas",
    "name": "Gragas",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_Leona",
    "name": "Leona",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Crownguard"
    ]
  },
  {
    "champion_id": "TFT19_Lillia",
    "name": "Lillia",
    "cost": 1,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Evelynn",
    "name": "Evelynn",
    "cost": 3,
    "icon_url": "",
    "star_level": 3,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_UnstableConcoction",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_GuardianAngel"
    ]
  },
  {
    "champion_id": "TFT19_AkaliKDA",
    "name": "Akali (K/DA)",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_InfinityEdge"
    ]
  },
  {
    "champion_id": "TFT19_KaiSa",
    "name": "Kai''Sa",
    "cost": 3,
    "icon_url": "",
    "star_level": 3,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper",
      "TFT_Item_SpearOfShojin"
    ]
  },
  {
    "champion_id": "TFT19_Ahri",
    "name": "Ahri",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_TwistedFate",
    "name": "Twisted Fate",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_GuinsoosRageblade"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_KDA",
    "name": "K/DA",
    "count": 7,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_Bodyguard",
    "name": "Vệ Sĩ",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Trickshot",
    "name": "Xạ Thuật Sư",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Tango",
    "name": "Tango",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Gragas",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_Leona",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Crownguard"
    ]
  },
  {
    "champion_id": "TFT19_Lillia",
    "row": 0,
    "col": 4,
    "items": []
  },
  {
    "champion_id": "TFT19_Evelynn",
    "row": 1,
    "col": 5,
    "items": [
      "TFT_Item_UnstableConcoction",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_GuardianAngel"
    ]
  },
  {
    "champion_id": "TFT19_AkaliKDA",
    "row": 1,
    "col": 1,
    "items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_InfinityEdge"
    ]
  },
  {
    "champion_id": "TFT19_KaiSa",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper",
      "TFT_Item_SpearOfShojin"
    ]
  },
  {
    "champion_id": "TFT19_Ahri",
    "row": 3,
    "col": 5,
    "items": [
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_TwistedFate",
    "row": 3,
    "col": 0,
    "items": [
      "TFT_Item_GuinsoosRageblade"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "3-Cost Reroll Kai''Sa & Evelynn K/DA",
  "category": "reroll_3g",
  "playstyle": "Slow Roll 7",
  "sona_collab_tier": "D",
  "sona_unlock_viable": false,
  "sona_collab_note": "Tier D khi đánh Sona: Đốt tiền ở Cấp 7 tìm Kai''Sa + Evelynn 3★ khiến xác suất lên Cấp 10 rất thấp.",
  "early_game": "Triển khai 3 K/DA từ sớm để mở khóa Evelynn, giữ chuỗi thắng bằng khung K/DA + Xạ Thuật Sư.",
  "roll_timing": "Cấp 7 Slow Roll Kai''Sa 3★ và Evelynn 3★.",
  "item_priority": [
    "Kiếm BF",
    "Găng Đấu Tập",
    "Cung Gỗ"
  ],
  "recommended_augments": [
    "K/DA Prismatic Tour",
    "Khảm Bảo Thạch",
    "Túi Đồ Siêu Hùng"
  ],
  "vietnamese_tips": [
    "Kai''Sa 3★ + Evelynn 3★ giúp bạn nhanh chóng chạm mốc 12 cấp sao K/DA để mở khóa Akali K/DA.",
    "Đặt Twisted Fate cạnh Kai''Sa kích (2) Xạ Thuật Sư và nhận buff Bạn Nhảy Tango."
  ]
}'::jsonb
),

-- [21/40] FAST_8 | Tier: S | Sona/Collab Tier: A
(
  'tft19-fast8-jinx-ionicspark-vertical',
  'TFT19',
  '19.1 PBE',
  'Fast 8 Jinx & Gwen 7 Ionic Spark',
  'S',
  true,
  1250,
  3.68,
  63.50,
  19.80,
  '["vn2", "kr", "na1"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Shyvana",
    "name": "Shyvana",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Redemption",
      "TFT_Item_WarmogsArmor"
    ]
  },
  {
    "champion_id": "TFT19_Tibbers",
    "name": "Tibbers",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SunfireCape",
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_Elise",
    "name": "Elise",
    "cost": 1,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Briar",
    "name": "Briar",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Gwen",
    "name": "Gwen",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_UnstableConcoction",
      "TFT_Item_GuardianAngel"
    ]
  },
  {
    "champion_id": "TFT19_Annie",
    "name": "Annie",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Aurora",
    "name": "Aurora",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_RapidFireCannon",
      "TFT_Item_SpearOfShojin",
      "TFT_Item_StatikkShiv"
    ]
  },
  {
    "champion_id": "TFT19_Jinx",
    "name": "Jinx",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_IonicSpark",
    "name": "Ionic Spark",
    "count": 8,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_Frontman",
    "name": "Chủ Xướng",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_MelodicHeart",
    "name": "Trái Tim Giai Điệu",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Shyvana",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Redemption",
      "TFT_Item_WarmogsArmor"
    ]
  },
  {
    "champion_id": "TFT19_Tibbers",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_SunfireCape",
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_Elise",
    "row": 0,
    "col": 4,
    "items": []
  },
  {
    "champion_id": "TFT19_Briar",
    "row": 1,
    "col": 5,
    "items": []
  },
  {
    "champion_id": "TFT19_Gwen",
    "row": 1,
    "col": 1,
    "items": [
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_UnstableConcoction",
      "TFT_Item_GuardianAngel"
    ]
  },
  {
    "champion_id": "TFT19_Annie",
    "row": 2,
    "col": 3,
    "items": []
  },
  {
    "champion_id": "TFT19_Aurora",
    "row": 3,
    "col": 0,
    "items": [
      "TFT_Item_RapidFireCannon",
      "TFT_Item_SpearOfShojin",
      "TFT_Item_StatikkShiv"
    ]
  },
  {
    "champion_id": "TFT19_Jinx",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "Fast 8 Jinx & Gwen Ionic Spark",
  "category": "fast_8",
  "playstyle": "Fast 8 -> Push 10",
  "sona_collab_tier": "A",
  "sona_unlock_viable": true,
  "sona_collab_note": "Tier A khi đánh Sona: Mốc 7 Ionic Spark tặng vàng và Charm mỗi 2 vòng giúp dễ đẩy lên Cấp 10. Đưa Sona vào chọn Producer = Ionic Spark cực mạnh.",
  "early_game": "Lên Annie 2★ gắn 1 món đồ để mở khóa Tibbers giữ máu đầu trận. Có thể kẹp 3 Collab ở Stage 2-3 nộp ''thuế Sona'' rồi chuyển sang 7 Ionic Spark.",
  "roll_timing": "Lên Cấp 7 gắn đủ 3 đồ cho tướng Ionic Spark/Hitmaker mở khóa Jinx, sau đó Fast 8 ở 4-2 roll bộ khung 2★.",
  "item_priority": [
    "Cung Gỗ",
    "Kiếm BF",
    "Găng Đấu Tập"
  ],
  "recommended_augments": [
    "Ionic Spark Prismatic Tour",
    "Khảm Bảo Thạch",
    "Đầu Tư++"
  ],
  "vietnamese_tips": [
    "Tích đủ 250 lần Fan cổ vũ để mở khóa Gwen 5 vàng; dùng 4 loại Charm của 7 Ionic Spark buff trực tiếp cho Jinx và Gwen.",
    "Nếu lên được Cấp 10 và đã xong 15 Cảm Hứng Collab, kẹp Sona chọn ban nhạc Ionic Spark để kích mốc hoặc khóa giao tranh bằng 2 giây Choáng."
  ]
}'::jsonb
),

-- [22/40] FAST_8 | Tier: A | Sona/Collab Tier: B
(
  'tft19-fast8-graves-syndra-beachpop',
  'TFT19',
  '19.1 PBE',
  'Fast 8 Graves & Taliyah Beach Pop',
  'A',
  false,
  540,
  3.98,
  58.10,
  16.20,
  '["vn2", "kr"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Zac",
    "name": "Zac",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Redemption"
    ]
  },
  {
    "champion_id": "TFT19_Renekton",
    "name": "Renekton",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_Taric",
    "name": "Taric",
    "cost": 1,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Graves",
    "name": "Graves",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper"
    ]
  },
  {
    "champion_id": "TFT19_Ashe",
    "name": "Ashe",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Syndra",
    "name": "Syndra",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_BlueBuff",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_RabadonsDeathcap"
    ]
  },
  {
    "champion_id": "TFT19_Taliyah",
    "name": "Taliyah",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_SpearOfShojin",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Pyke",
    "name": "Pyke",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_GuardianAngel",
      "TFT_Item_UnstableConcoction"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_BeachPop",
    "name": "Beach Pop",
    "count": 7,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_Juggernaut",
    "name": "Dũng Sĩ",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Renegade",
    "name": "Ngoại Đạo",
    "count": 2,
    "style": "bronze"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Zac",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Redemption"
    ]
  },
  {
    "champion_id": "TFT19_Renekton",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_Taric",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Graves",
    "row": 1,
    "col": 5,
    "items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper"
    ]
  },
  {
    "champion_id": "TFT19_Ashe",
    "row": 3,
    "col": 1,
    "items": []
  },
  {
    "champion_id": "TFT19_Syndra",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_BlueBuff",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_RabadonsDeathcap"
    ]
  },
  {
    "champion_id": "TFT19_Taliyah",
    "row": 3,
    "col": 5,
    "items": [
      "TFT_Item_SpearOfShojin",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Pyke",
    "row": 1,
    "col": 0,
    "items": [
      "TFT_Item_GuardianAngel",
      "TFT_Item_UnstableConcoction"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "Fast 8 Graves & Taliyah Beach Pop",
  "category": "fast_8",
  "playstyle": "Fast 8 Flex",
  "sona_collab_tier": "B",
  "sona_unlock_viable": true,
  "sona_collab_note": "Tier B khi đánh Sona: Đánh Fast 8 ổn định, có thể nộp thuế 3 Collab ở Stage 2-3 (Taric/Renekton/Graves/Zoe hay xuất hiện trong Collab) rồi lên 10 nếu có Lõi kinh tế.",
  "early_game": "Kích 3-5 Beach Pop lấy 2 Nhạc Cụ đặt trên sân. Mở khóa Syndra sớm giữ đồ phép.",
  "roll_timing": "Fast 8 ở 4-2 tìm Graves 2★, Zac 2★ và hoàn thành điều kiện mở khóa Taliyah.",
  "item_priority": [
    "Kiếm BF",
    "Găng Đấu Tập",
    "Nước Mắt Nữ Thần"
  ],
  "recommended_augments": [
    "Hộp Pandora",
    "Khảm Bảo Thạch",
    "Lên Cấp"
  ],
  "vietnamese_tips": [
    "Để mở khóa Taliyah (5 vàng), nhớ xếp đủ 1 tướng mỗi bậc giá (1-2-3-4g) đứng trong ô nhạc cụ Beach Pop đầu giao tranh.",
    "Ưu tiên 5 Beach Pop + 2 Ngoại Đạo (Graves + Pyke) để tối ưu sát thương chí mạng."
  ]
}'::jsonb
),

-- [23/40] FAST_8 | Tier: S | Sona/Collab Tier: A
(
  'tft19-fast8-ahri-leona-kda-vertical',
  'TFT19',
  '19.1 PBE',
  'Fast 8 Ahri & Akali K/DA Chuẩn',
  'S',
  true,
  860,
  3.78,
  61.90,
  18.50,
  '["vn2", "kr", "na1"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Leona",
    "name": "Leona",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_WarmogsArmor",
      "TFT_Item_Crownguard"
    ]
  },
  {
    "champion_id": "TFT19_Gragas",
    "name": "Gragas",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_Lillia",
    "name": "Lillia",
    "cost": 1,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_DrMundo",
    "name": "Dr. Mundo",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Redemption",
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Evelynn",
    "name": "Evelynn",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_AkaliKDA",
    "name": "Akali (K/DA)",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_GuardianAngel",
      "TFT_Item_UnstableConcoction",
      "TFT_Item_InfinityEdge"
    ]
  },
  {
    "champion_id": "TFT19_KaiSa",
    "name": "Kai''Sa",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_RapidFireCannon"
    ]
  },
  {
    "champion_id": "TFT19_Ahri",
    "name": "Ahri",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_BlueBuff",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_RabadonsDeathcap"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_KDA",
    "name": "K/DA",
    "count": 7,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_Manager",
    "name": "Quản Lý",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Bodyguard",
    "name": "Vệ Sĩ",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_RecordMogul",
    "name": "Ông Trùm Hãng Đĩa",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Leona",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_WarmogsArmor",
      "TFT_Item_Crownguard"
    ]
  },
  {
    "champion_id": "TFT19_Gragas",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_Lillia",
    "row": 0,
    "col": 4,
    "items": []
  },
  {
    "champion_id": "TFT19_DrMundo",
    "row": 0,
    "col": 5,
    "items": [
      "TFT_Item_Redemption",
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Evelynn",
    "row": 1,
    "col": 1,
    "items": []
  },
  {
    "champion_id": "TFT19_AkaliKDA",
    "row": 1,
    "col": 6,
    "items": [
      "TFT_Item_GuardianAngel",
      "TFT_Item_UnstableConcoction",
      "TFT_Item_InfinityEdge"
    ]
  },
  {
    "champion_id": "TFT19_KaiSa",
    "row": 3,
    "col": 0,
    "items": [
      "TFT_Item_RapidFireCannon"
    ]
  },
  {
    "champion_id": "TFT19_Ahri",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_BlueBuff",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_RabadonsDeathcap"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "Fast 8 Ahri & Akali K/DA",
  "category": "fast_8",
  "playstyle": "Fast 8 -> Push 9/10",
  "sona_collab_tier": "A",
  "sona_unlock_viable": true,
  "sona_collab_note": "Tier A khi đánh Sona: Khung Fast 8 mạnh, có sẵn Dr. Mundo (Manager) + Ahri/Leona. Lên Cấp 10 kẹp Sona chọn Producer = K/DA tăng thêm 2 sao cho bài hát K/DA.",
  "early_game": "Giữ máu bằng Neeko/Lillia K/DA hoặc kẹp 3 Collab lấy 15 Cảm Hứng sớm ở Stage 2-3.",
  "roll_timing": "Fast 8 ở 4-2 roll Leona 2★, Ahri 2★ và nâng đủ 12 cấp sao K/DA để mở Akali K/DA.",
  "item_priority": [
    "Nước Mắt Nữ Thần",
    "Gậy Quá Khổ",
    "Găng Đấu Tập"
  ],
  "recommended_augments": [
    "K/DA Prismatic Tour+",
    "Management Track",
    "Mũ Phù Thủy"
  ],
  "vietnamese_tips": [
    "Đặt Ahri hoặc Akali K/DA vào Ô Tâm Điểm Ánh Nhìn (Spotlight Hex) của hệ Quản Lý (Leona + Dr. Mundo).",
    "Ký Hợp Đồng Thu Âm của Mundo cho Ahri/Akali để cộng vĩnh viễn Máu cho Mundo."
  ]
}'::jsonb
),

-- [24/40] FAST_8 | Tier: A | Sona/Collab Tier: A
(
  'tft19-fast8-yone-alune-heartsteel',
  'TFT19',
  '19.1 PBE',
  'Fast 8 Yone & Aphelios 7 Heartsteel',
  'A',
  false,
  690,
  3.89,
  59.40,
  17.60,
  '["vn2", "kr", "na1"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_KSante",
    "name": "K''Sante",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_Sett",
    "name": "Sett",
    "cost": 1,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_DrMundo",
    "name": "Dr. Mundo",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Crownguard",
      "TFT_Item_Redemption"
    ]
  },
  {
    "champion_id": "TFT19_Kayn",
    "name": "Kayn",
    "cost": 1,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Yone",
    "name": "Yone",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_TitansResolve",
      "TFT_Item_GuardianAngel"
    ]
  },
  {
    "champion_id": "TFT19_Ezreal",
    "name": "Ezreal",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_RapidFireCannon"
    ]
  },
  {
    "champion_id": "TFT19_Alune",
    "name": "Alune",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_StatikkShiv",
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Aphelios",
    "name": "Aphelios",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_Heartsteel",
    "name": "Heartsteel",
    "count": 7,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_Manager",
    "name": "Quản Lý",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Slayer",
    "name": "Đồ Tể",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_RecordMogul",
    "name": "Ông Trùm Hãng Đĩa",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_KSante",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_Sett",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_DrMundo",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_Crownguard",
      "TFT_Item_Redemption"
    ]
  },
  {
    "champion_id": "TFT19_Kayn",
    "row": 1,
    "col": 1,
    "items": []
  },
  {
    "champion_id": "TFT19_Yone",
    "row": 1,
    "col": 5,
    "items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_TitansResolve",
      "TFT_Item_GuardianAngel"
    ]
  },
  {
    "champion_id": "TFT19_Ezreal",
    "row": 3,
    "col": 0,
    "items": [
      "TFT_Item_RapidFireCannon"
    ]
  },
  {
    "champion_id": "TFT19_Alune",
    "row": 3,
    "col": 5,
    "items": [
      "TFT_Item_StatikkShiv",
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Aphelios",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "Fast 8 Yone & Aphelios Heartsteel",
  "category": "fast_8",
  "playstyle": "Fast 8 -> Push 10",
  "sona_collab_tier": "A",
  "sona_unlock_viable": true,
  "sona_collab_note": "Tier A khi đánh Sona: Đánh Fast 8 chuẩn, lên 10 đưa Sona chọn Producer = Heartsteel để kích mốc cao nhất và bổ sung khống chế diện rộng.",
  "early_game": "Kích 3 Heartsteel + 2 Quản Lý sớm, lên Cấp 7 triển khai 4 Heartsteel/Prodigy để mở khóa Alune.",
  "roll_timing": "Fast 8 ở 4-2 nâng Yone 2★ hoặc Alune 2★ để mở khóa Aphelios 5 vàng.",
  "item_priority": [
    "Kiếm BF",
    "Cung Gỗ",
    "Áo Choàng Bạc"
  ],
  "recommended_augments": [
    "Heartsteel Prismatic Tour+",
    "Management Track",
    "Đầu Tư++"
  ],
  "vietnamese_tips": [
    "Ở mốc (3) và (5) Heartsteel, chọn Bias cho Yone và Aphelios để tối đa hóa sát thương.",
    "Đặt Aphelios vào Ô Spotlight của Manager (Alune + Mundo) để tích Chakram siêu nhanh."
  ]
}'::jsonb
),

-- [25/40] FAST_8 | Tier: A | Sona/Collab Tier: A
(
  'tft19-fast8-kayle-yorick-pentakill',
  'TFT19',
  '19.1 PBE',
  'Fast 8 Kayle & Mordekaiser 7 Pentakill',
  'A',
  false,
  610,
  3.94,
  58.60,
  16.90,
  '["vn2", "kr"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Yorick",
    "name": "Yorick",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Redemption"
    ]
  },
  {
    "champion_id": "TFT19_Mordekaiser",
    "name": "Mordekaiser",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_Crownguard",
      "TFT_Item_IonicSpark",
      "TFT_Item_Bloodthirster"
    ]
  },
  {
    "champion_id": "TFT19_Olaf",
    "name": "Olaf",
    "cost": 1,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Viego",
    "name": "Viego",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_UnstableConcoction",
      "TFT_Item_TitansResolve"
    ]
  },
  {
    "champion_id": "TFT19_Gnar",
    "name": "Gnar",
    "cost": 1,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Karthus",
    "name": "Karthus",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Morellonomicon",
      "TFT_Item_SpearOfShojin"
    ]
  },
  {
    "champion_id": "TFT19_Kayle",
    "name": "Kayle",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_HextechGunblade"
    ]
  },
  {
    "champion_id": "TFT19_Zeri",
    "name": "Zeri",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_Pentakill",
    "name": "Pentakill",
    "count": 7,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_Juggernaut",
    "name": "Dũng Sĩ",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Swiftstriker",
    "name": "Tốc Kích",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Goth",
    "name": "Goth",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Yorick",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Redemption"
    ]
  },
  {
    "champion_id": "TFT19_Mordekaiser",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_Crownguard",
      "TFT_Item_IonicSpark",
      "TFT_Item_Bloodthirster"
    ]
  },
  {
    "champion_id": "TFT19_Olaf",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Viego",
    "row": 1,
    "col": 5,
    "items": [
      "TFT_Item_UnstableConcoction",
      "TFT_Item_TitansResolve"
    ]
  },
  {
    "champion_id": "TFT19_Gnar",
    "row": 3,
    "col": 0,
    "items": []
  },
  {
    "champion_id": "TFT19_Karthus",
    "row": 3,
    "col": 5,
    "items": [
      "TFT_Item_Morellonomicon",
      "TFT_Item_SpearOfShojin"
    ]
  },
  {
    "champion_id": "TFT19_Kayle",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_HextechGunblade"
    ]
  },
  {
    "champion_id": "TFT19_Zeri",
    "row": 3,
    "col": 1,
    "items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "Fast 8 Kayle & Mordekaiser 7 Pentakill",
  "category": "fast_8",
  "playstyle": "Fast 8 -> Push 10",
  "sona_collab_tier": "A",
  "sona_unlock_viable": true,
  "sona_collab_note": "Tier A khi đánh Sona: Nhiệm vụ Kim Cương Pentakill yêu cầu lên Cấp 10 rất trùng khớp với điều kiện mở khóa Sona (7 vàng).",
  "early_game": "Triển khai các tướng Pentakill + Tốc Kích mở khóa Kayle 4 vàng; có thể kẹp 3 Collab sớm lấy 15 Cảm Hứng.",
  "roll_timing": "Fast 8 ở 4-2 roll Yorick 2★ + Kayle 2★, tích đủ 10 sao Pentakill mở khóa Mordekaiser.",
  "item_priority": [
    "Cung Gỗ",
    "Gậy Quá Khổ",
    "Giáp Lưới"
  ],
  "recommended_augments": [
    "Pentakill Prismatic Tour+",
    "Tốc Độ Ánh Sáng",
    "Lên Cấp"
  ],
  "vietnamese_tips": [
    "Ở mốc 7 Pentakill, kẻ địch đầu tiên bị kết liễu sẽ gọi Trinh Nữ Sắt (Iron Maiden) cực mạnh.",
    "Lên Cấp 10 kẹp Sona chọn Producer = Pentakill giúp cả đội sống lâu để Kayle tích Cuồng Đao."
  ]
}'::jsonb
),

-- [26/40] FAST_8 | Tier: S | Sona/Collab Tier: S
(
  'tft19-fast8-yasuo-ekko-truedamage',
  'TFT19',
  '19.1 PBE',
  'Fast 8 Yasuo & Akali True Damage Nổ Hũ',
  'S',
  true,
  780,
  3.81,
  61.20,
  19.40,
  '["vn2", "kr", "na1"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Ekko",
    "name": "Ekko",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_Crownguard",
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate"
    ]
  },
  {
    "champion_id": "TFT19_Kennen",
    "name": "Kennen",
    "cost": 1,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_Braum",
    "name": "Braum",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Yasuo",
    "name": "Yasuo",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_TitansResolve",
      "TFT_Item_GuardianAngel"
    ]
  },
  {
    "champion_id": "TFT19_Qiyana",
    "name": "Qiyana",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_AkaliTD",
    "name": "Akali (True Damage)",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_UnstableConcoction",
      "TFT_Item_InfinityEdge",
      "TFT_Item_PowerGauntlet"
    ]
  },
  {
    "champion_id": "TFT19_Senna",
    "name": "Senna",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_RapidFireCannon"
    ]
  },
  {
    "champion_id": "TFT19_Pyke",
    "name": "Pyke",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_UnstableConcoction",
      "TFT_Item_GuardianAngel"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_TrueDamage",
    "name": "True Damage",
    "count": 6,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_Juggernaut",
    "name": "Dũng Sĩ",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Renegade",
    "name": "Ngoại Đạo",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Freestyle",
    "name": "Freestyle",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Ekko",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_Crownguard",
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate"
    ]
  },
  {
    "champion_id": "TFT19_Kennen",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_Braum",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Yasuo",
    "row": 1,
    "col": 2,
    "items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_TitansResolve",
      "TFT_Item_GuardianAngel"
    ]
  },
  {
    "champion_id": "TFT19_Qiyana",
    "row": 1,
    "col": 5,
    "items": []
  },
  {
    "champion_id": "TFT19_AkaliTD",
    "row": 1,
    "col": 6,
    "items": [
      "TFT_Item_UnstableConcoction",
      "TFT_Item_InfinityEdge",
      "TFT_Item_PowerGauntlet"
    ]
  },
  {
    "champion_id": "TFT19_Senna",
    "row": 3,
    "col": 0,
    "items": [
      "TFT_Item_RapidFireCannon"
    ]
  },
  {
    "champion_id": "TFT19_Pyke",
    "row": 1,
    "col": 0,
    "items": [
      "TFT_Item_UnstableConcoction",
      "TFT_Item_GuardianAngel"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "Fast 8 Yasuo & Akali True Damage Cashout",
  "category": "fast_8",
  "playstyle": "Fast 8 -> Cashout Fast 10",
  "sona_collab_tier": "S",
  "sona_unlock_viable": true,
  "sona_collab_note": "Tier S khi đánh Sona: True Damage tích Bling nổ hũ kinh tế cực khủng (đặc biệt Akali TD Mặt A in vàng), là một trong những con đường dễ lên Cấp 10 mở Sona nhất.",
  "early_game": "Kích 3 True Damage (kẹp 3 Collab nếu thuận lợi) lật Mặt B chuỗi thua lấy Bling lớn, nổ hũ ở 3-5 hoặc 4-1.",
  "roll_timing": "Sau khi nổ hũ lên thẳng Cấp 8 ở 4-2 tìm Yasuo 2★, Akali TD 2★ rồi lật Mặt A in vàng đẩy Cấp 10.",
  "item_priority": [
    "Kiếm BF",
    "Găng Đấu Tập",
    "Áo Choàng Bạc"
  ],
  "recommended_augments": [
    "True Damage Prismatic Tour",
    "Nổ Hũ Siêu Cấp",
    "Đầu Tư++"
  ],
  "vietnamese_tips": [
    "Akali True Damage trên Mặt A trực tiếp in thêm vàng, giúp bạn chạm Cấp 10 mở khóa Sona cực nhanh.",
    "Lên Cấp 10 đưa Sona chọn Producer = True Damage."
  ]
}'::jsonb
),

-- [27/40] FAST_8 | Tier: A | Sona/Collab Tier: B
(
  'tft19-fast8-jhin-thresh-classical',
  'TFT19',
  '19.1 PBE',
  'Fast 8 Jhin & Vladimir Nhạc Cổ Điển',
  'A',
  false,
  520,
  4.01,
  57.50,
  16.00,
  '["vn2", "euw1"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Thresh",
    "name": "Thresh",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_Nasus",
    "name": "Nasus",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Vladimir",
    "name": "Vladimir",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_ArchangelsStaff",
      "TFT_Item_JeweledGauntlet"
    ]
  },
  {
    "champion_id": "TFT19_Katarina",
    "name": "Katarina",
    "cost": 1,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_RenataGlasc",
    "name": "Renata Glasc",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Samira",
    "name": "Samira",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_LastWhisper"
    ]
  },
  {
    "champion_id": "TFT19_Jhin",
    "name": "Jhin",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_Deathblade",
      "TFT_Item_MadredsBloodrazor"
    ]
  },
  {
    "champion_id": "TFT19_Yuumi",
    "name": "Yuumi",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SpearOfShojin"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_Classical",
    "name": "Nhạc Cổ Điển",
    "count": 7,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_Encore",
    "name": "Tái Diễn",
    "count": 2,
    "style": "bronze"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Thresh",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_Nasus",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Vladimir",
    "row": 2,
    "col": 3,
    "items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_ArchangelsStaff",
      "TFT_Item_JeweledGauntlet"
    ]
  },
  {
    "champion_id": "TFT19_Katarina",
    "row": 2,
    "col": 1,
    "items": []
  },
  {
    "champion_id": "TFT19_RenataGlasc",
    "row": 3,
    "col": 4,
    "items": [
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Samira",
    "row": 3,
    "col": 1,
    "items": [
      "TFT_Item_LastWhisper"
    ]
  },
  {
    "champion_id": "TFT19_Jhin",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_Deathblade",
      "TFT_Item_MadredsBloodrazor"
    ]
  },
  {
    "champion_id": "TFT19_Yuumi",
    "row": 3,
    "col": 5,
    "items": [
      "TFT_Item_SpearOfShojin"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "Fast 8 Jhin & Vladimir 6 Classical",
  "category": "fast_8",
  "playstyle": "Fast 8 -> Push 9/10",
  "sona_collab_tier": "B",
  "sona_unlock_viable": true,
  "sona_collab_note": "Tier B khi đánh Sona: Mốc 6 Classical có tỷ lệ thu phục kẻ địch về hàng chờ bán lấy vàng giúp đẩy cấp 9-10; Vladimir cũng là tướng 5 vàng khóa duy nhất xuất hiện trong pool Collab (Group 12).",
  "early_game": "Kích 2-4 Classical để cộng giây Thu Hút mở khóa Thresh. Chỉ xếp 2 tướng ở 2 hàng đầu để mở khóa Vladimir.",
  "roll_timing": "Fast 8 ở 4-2 tìm Jhin 2★, Thresh 2★ và Vladimir.",
  "item_priority": [
    "Kiếm BF",
    "Găng Đấu Tập",
    "Gậy Quá Khổ"
  ],
  "recommended_augments": [
    "Tái Diễn Đỉnh Cao",
    "Hộp Pandora",
    "Lên Cấp"
  ],
  "vietnamese_tips": [
    "Nhớ kích (2) Tái Diễn (Jhin + Yuumi hoặc Taliyah) để Jhin bắn thêm phát đạn phụ.",
    "Bán các kẻ địch bị 6 Classical thu phục về hàng chờ để tích vàng lên Cấp 9-10."
  ]
}'::jsonb
),

-- [28/40] FAST_8 | Tier: SPECIAL (Bài Dị) | Sona/Collab Tier: B
(
  'tft19-fast8-vayne-locke-rock-idol',
  'TFT19',
  '19.1 PBE',
  'Bài Dị: Fast 8 Vayne & Pyke Rock Tượng Thần',
  'SPECIAL',
  false,
  495,
  4.05,
  57.10,
  15.70,
  '["vn2", "na1"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Swain",
    "name": "Swain",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_Olaf",
    "name": "Olaf",
    "cost": 1,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Camille",
    "name": "Camille",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Pyke",
    "name": "Pyke",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_GuardianAngel",
      "TFT_Item_UnstableConcoction",
      "TFT_Item_InfinityEdge"
    ]
  },
  {
    "champion_id": "TFT19_Varus",
    "name": "Varus",
    "cost": 1,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Locke",
    "name": "Locke",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_RapidFireCannon",
      "TFT_Item_MadredsBloodrazor"
    ]
  },
  {
    "champion_id": "TFT19_Vayne",
    "name": "Vayne",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper"
    ]
  },
  {
    "champion_id": "TFT19_TwistedFate",
    "name": "Twisted Fate",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_StatikkShiv"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_Rock",
    "name": "Rock",
    "count": 7,
    "style": "chromatic"
  },
  {
    "trait_id": "TFT19_Trickshot",
    "name": "Xạ Thuật Sư",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Tango",
    "name": "Tango",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Swain",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_Olaf",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Camille",
    "row": 0,
    "col": 4,
    "items": []
  },
  {
    "champion_id": "TFT19_Pyke",
    "row": 1,
    "col": 5,
    "items": [
      "TFT_Item_GuardianAngel",
      "TFT_Item_UnstableConcoction",
      "TFT_Item_InfinityEdge"
    ]
  },
  {
    "champion_id": "TFT19_Varus",
    "row": 3,
    "col": 0,
    "items": []
  },
  {
    "champion_id": "TFT19_Locke",
    "row": 3,
    "col": 5,
    "items": [
      "TFT_Item_RapidFireCannon",
      "TFT_Item_MadredsBloodrazor"
    ]
  },
  {
    "champion_id": "TFT19_Vayne",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper"
    ]
  },
  {
    "champion_id": "TFT19_TwistedFate",
    "row": 3,
    "col": 1,
    "items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_StatikkShiv"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "Spicy: Fast 8 Vayne & Pyke Rock Idol",
  "category": "fast_8",
  "is_spicy": true,
  "playstyle": "Fast 8 -> Eco 85g Unlock Pyke",
  "sona_collab_tier": "B",
  "sona_unlock_viable": true,
  "sona_collab_note": "Tier B khi đánh Sona: Điều kiện mở Pyke yêu cầu tích 85 vàng ở Cấp 7+, rất đồng điệu với lối đánh ôm tiền đẩy Cấp 9-10 mở Sona.",
  "early_game": "Triển khai 3 Rock đủ số vòng để mở khóa Vayne 4 vàng. Tích tiền vượt 85 vàng ở Cấp 7-8 để mở khóa Pyke.",
  "roll_timing": "Giữ 85 vàng mở khóa Pyke trước, sau đó xả vàng ở Cấp 8 roll Vayne 2★ + Locke 2★ + Pyke.",
  "item_priority": [
    "Cung Gỗ",
    "Kiếm BF",
    "Găng Đấu Tập"
  ],
  "recommended_augments": [
    "Quỹ Phòng Hộ",
    "Đầu Tư++",
    "Khảm Bảo Thạch"
  ],
  "vietnamese_tips": [
    "Tượng Thần Hỏa Ngục (Rock) hồi máu theo sát thương tướng Rock gây ra, đặt gần dàn chắn tuyến đầu để câu kéo cực lâu.",
    "Cẩn thận đừng mua quá tay dưới 85 vàng trước khi mở khóa Pyke."
  ]
}'::jsonb
),

-- [29/40] FAST_8 | Tier: A | Sona/Collab Tier: B
(
  'tft19-fast8-mel-rell-rb-arcanist',
  'TFT19',
  '19.1 PBE',
  'Fast 8 Mel & Rell R&B Pháp Sư',
  'A',
  false,
  535,
  3.99,
  58.00,
  16.40,
  '["vn2", "kr"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Rell",
    "name": "Rell",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_Crownguard",
      "TFT_Item_WarmogsArmor",
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_Swain",
    "name": "Swain",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_GargoyleStoneplate"
    ]
  },
  {
    "champion_id": "TFT19_Annie",
    "name": "Annie",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Vladimir",
    "name": "Vladimir",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_ArchangelsStaff"
    ]
  },
  {
    "champion_id": "TFT19_Zoe",
    "name": "Zoe",
    "cost": 1,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Karthus",
    "name": "Karthus",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Mel",
    "name": "Mel",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_BlueBuff",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_RabadonsDeathcap"
    ]
  },
  {
    "champion_id": "TFT19_Ziggs",
    "name": "Ziggs",
    "cost": 1,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_StatikkShiv"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_Arcanist",
    "name": "Pháp Sư",
    "count": 7,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_RnB",
    "name": "R&B",
    "count": 2,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_BeatMaster",
    "name": "Bậc Thầy Nhịp Điệu",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Rell",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_Crownguard",
      "TFT_Item_WarmogsArmor",
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_Swain",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_GargoyleStoneplate"
    ]
  },
  {
    "champion_id": "TFT19_Annie",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Vladimir",
    "row": 2,
    "col": 3,
    "items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_ArchangelsStaff"
    ]
  },
  {
    "champion_id": "TFT19_Zoe",
    "row": 3,
    "col": 0,
    "items": []
  },
  {
    "champion_id": "TFT19_Karthus",
    "row": 3,
    "col": 1,
    "items": [
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Mel",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_BlueBuff",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_RabadonsDeathcap"
    ]
  },
  {
    "champion_id": "TFT19_Ziggs",
    "row": 3,
    "col": 5,
    "items": [
      "TFT_Item_StatikkShiv"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "Fast 8 Mel & Rell R&B Arcanist",
  "category": "fast_8",
  "playstyle": "Fast 8 -> Push 9",
  "sona_collab_tier": "B",
  "sona_unlock_viable": true,
  "sona_collab_note": "Tier B khi đánh Sona: Khung Fast 8 siêu trâu nhờ liên kết linh hồn R&B giữa Mel và Rell; dễ giữ máu lên 9-10 nếu có Lõi kinh tế hoặc kẹp Collab đầu trận.",
  "early_game": "Dùng khung 4 Pháp Sư giữ đồ phép cho Mel, giữ máu tốt giai đoạn Stage 2-3.",
  "roll_timing": "Fast 8 ở 4-2 roll Mel 2★ và tìm Rell 5 vàng để kích (2) R&B.",
  "item_priority": [
    "Nước Mắt Nữ Thần",
    "Gậy Quá Khổ",
    "Giáp Lưới"
  ],
  "recommended_augments": [
    "Mũ Phù Thủy",
    "Trí Tuệ Siêu Việt",
    "Khảm Bảo Thạch"
  ],
  "vietnamese_tips": [
    "Khi kích (2) R&B, sát thương Mel nhận vào được chuyển sang Rell và sát thương Mel gây ra lại hồi máu ngược cho Rell — combo bất tử cực khó chịu.",
    "Cần Nỏ Sét (Ionic Spark) trên Rell hoặc Dao Điện/Trượng Hư Vô để trừ Kháng Phép."
  ]
}'::jsonb
),

-- [30/40] FAST_8 | Tier: S | Sona/Collab Tier: S
(
  'tft19-fast8-xayah-wukong-gufeng',
  'TFT19',
  '19.1 PBE',
  'Fast 8 Xayah & Ngộ Không Cổ Phong',
  'S',
  true,
  910,
  3.71,
  62.90,
  20.10,
  '["vn2", "kr", "na1"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_NgoKhong",
    "name": "Ngộ Không",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_LeeSin",
    "name": "Lee Sin",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_TitansResolve",
      "TFT_Item_GuardianAngel"
    ]
  },
  {
    "champion_id": "TFT19_Galio",
    "name": "Galio",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Janna",
    "name": "Janna",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SpearOfShojin",
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Xayah",
    "name": "Xayah",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper"
    ]
  },
  {
    "champion_id": "TFT19_MissFortune",
    "name": "Miss Fortune",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Deathblade",
      "TFT_Item_InfinityEdge"
    ]
  },
  {
    "champion_id": "TFT19_Lucian",
    "name": "Lucian",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Alune",
    "name": "Alune",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_StatikkShiv"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_GuFeng",
    "name": "Cổ Phong",
    "count": 4,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_Hitmaker",
    "name": "Tạo Hit",
    "count": 3,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Jazz",
    "name": "Jazz",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Prodigy",
    "name": "Thần Đồng",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Heartsteel",
    "name": "Heartsteel",
    "count": 1,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_EightBit",
    "name": "8-Bit",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_Windblessed",
    "name": "Phong Thần",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_NgoKhong",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_LeeSin",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_TitansResolve",
      "TFT_Item_GuardianAngel"
    ]
  },
  {
    "champion_id": "TFT19_Galio",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Janna",
    "row": 3,
    "col": 5,
    "items": [
      "TFT_Item_SpearOfShojin",
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Xayah",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper"
    ]
  },
  {
    "champion_id": "TFT19_MissFortune",
    "row": 3,
    "col": 0,
    "items": [
      "TFT_Item_Deathblade",
      "TFT_Item_InfinityEdge"
    ]
  },
  {
    "champion_id": "TFT19_Lucian",
    "row": 3,
    "col": 1,
    "items": []
  },
  {
    "champion_id": "TFT19_Alune",
    "row": 3,
    "col": 4,
    "items": [
      "TFT_Item_StatikkShiv"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "Fast 8 Xayah & Wukong Gu Feng",
  "category": "fast_8",
  "playstyle": "Fast 8 -> Scroll Lv11",
  "sona_collab_tier": "S",
  "sona_unlock_viable": true,
  "sona_collab_note": "Tier S khi đánh Sona: Đạt mốc (4) Cổ Phong chọn Cuộn Quái Thú (Scroll of the Beast) cho lượng XP khổng lồ để đột phá Cấp 10-11, cực kỳ lý tưởng mở khóa Sona!",
  "early_game": "Nếu có Xayah sớm ở Cấp 6-7, đưa ngay vào sân để tích đồng thời 3 nhiệm vụ mở khóa: Ngộ Không (sát thương), Janna (lợi tức) và Lee Sin (sát thương Linh Thú).",
  "roll_timing": "Fast 8 ở 4-2 tìm Xayah 2★ và mở đủ bộ tứ Cổ Phong, chọn Cuộn Chú phù hợp.",
  "item_priority": [
    "Kiếm BF",
    "Cung Gỗ",
    "Găng Đấu Tập"
  ],
  "recommended_augments": [
    "Lên Cấp",
    "Đầu Tư++",
    "Tạo Hit Đỉnh Cao"
  ],
  "vietnamese_tips": [
    "Chỉ chọn Cuộn Quái Thú (Scroll of the Beast) khi bàn cờ đủ khỏe giữ chuỗi thắng, vì thua 2 trận liên tiếp sẽ bị Quái Thú nuốt chửng.",
    "Nếu đang yếu máu, chọn Cuộn Thỉnh Nguyện Thiên Giới để nhận trang bị Ánh Sáng ở Cấp 10."
  ]
}'::jsonb
),

-- [31/40] EXODIA_9_10 | Tier: S | Sona/Collab Tier: S
(
  'tft19-exodia-lv10-gufeng-sona-cap11',
  'TFT19',
  '19.1 PBE',
  'Exodia Cấp 10-11 Cổ Phong & Sona',
  'S',
  true,
  640,
  3.28,
  69.50,
  28.40,
  '["vn2", "kr", "na1"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_NgoKhong",
    "name": "Ngộ Không",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Crownguard"
    ]
  },
  {
    "champion_id": "TFT19_LeeSin",
    "name": "Lee Sin",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_TitansResolve",
      "TFT_Item_GuardianAngel"
    ]
  },
  {
    "champion_id": "TFT19_DrMundo",
    "name": "Dr. Mundo",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Redemption",
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Rell",
    "name": "Rell",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_NunuWillump",
    "name": "Nunu & Willump",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Janna",
    "name": "Janna",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SpearOfShojin"
    ]
  },
  {
    "champion_id": "TFT19_Xayah",
    "name": "Xayah",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper"
    ]
  },
  {
    "champion_id": "TFT19_MissFortune",
    "name": "Miss Fortune",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Deathblade",
      "TFT_Item_InfinityEdge"
    ]
  },
  {
    "champion_id": "TFT19_Sona",
    "name": "Sona",
    "cost": 7,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_AdaptiveHelm",
      "TFT_Item_BlueBuff",
      "TFT_Item_Morellonomicon"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_GuFeng",
    "name": "Cổ Phong",
    "count": 4,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_Hitmaker",
    "name": "Tạo Hit",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_RnB",
    "name": "R&B",
    "count": 1,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_EightBit",
    "name": "8-Bit",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_BeatMaster",
    "name": "Bậc Thầy Nhịp Điệu",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_Disco",
    "name": "Disco",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_Producer",
    "name": "Nhà Sản Xuất",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_Windblessed",
    "name": "Phong Thần",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_RecordMogul",
    "name": "Ông Trùm Hãng Đĩa",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_NgoKhong",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Crownguard"
    ]
  },
  {
    "champion_id": "TFT19_LeeSin",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_TitansResolve",
      "TFT_Item_GuardianAngel"
    ]
  },
  {
    "champion_id": "TFT19_DrMundo",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_Redemption",
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Rell",
    "row": 0,
    "col": 5,
    "items": [
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_NunuWillump",
    "row": 0,
    "col": 1,
    "items": []
  },
  {
    "champion_id": "TFT19_Janna",
    "row": 3,
    "col": 5,
    "items": [
      "TFT_Item_SpearOfShojin"
    ]
  },
  {
    "champion_id": "TFT19_Xayah",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper"
    ]
  },
  {
    "champion_id": "TFT19_MissFortune",
    "row": 3,
    "col": 0,
    "items": [
      "TFT_Item_Deathblade",
      "TFT_Item_InfinityEdge"
    ]
  },
  {
    "champion_id": "TFT19_Sona",
    "row": 3,
    "col": 3,
    "items": [
      "TFT_Item_AdaptiveHelm",
      "TFT_Item_BlueBuff",
      "TFT_Item_Morellonomicon"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "Exodia Lv10-11 Gu Feng & Sona",
  "category": "exodia_9_10",
  "playstyle": "Fast 10 / 11 Exodia",
  "sona_collab_tier": "S",
  "sona_unlock_viable": true,
  "sona_collab_note": "Tier S khi đánh Sona: Con đường lên Cấp 10-11 nhanh nhất Mùa 19 nhờ Cuộn Quái Thú của 4 Cổ Phong; hoàn thành 15 Cảm Hứng Collab sớm rồi chuyển khung này mở khóa Sona cực dễ.",
  "early_game": "Kích 3 Collab từ Stage 2-1 để hoàn thành sớm 15/15 Cảm Hứng, sau đó bán bớt Collab chuyển sang khung giữ máu và tìm Xayah mở nhánh Cổ Phong.",
  "roll_timing": "Roll ổn định ở Cấp 8 kích 4 Cổ Phong lấy Cuộn Quái Thú -> đẩy thẳng Cấp 10 mở khóa Sona và roll 5 vàng 2★.",
  "item_priority": [
    "Nước Mắt Nữ Thần",
    "Kiếm BF",
    "Áo Choàng Bạc"
  ],
  "recommended_augments": [
    "Lên Cấp",
    "Đầu Tư++",
    "Kỷ Nguyên"
  ],
  "vietnamese_tips": [
    "Sona KHÔNG đánh thường nên tuyệt đối tránh Ngọn Giáo Shojin; ưu tiên Mũ Thích Nghi, Bùa Xanh, Quỷ Thư và Mũ Phù Thủy.",
    "Các tướng Cổ Phong tăng tiến chỉ số mạnh theo Cấp độ, đạt Cấp 10-11 sẽ áp đảo toàn bộ sảnh."
  ]
}'::jsonb
),

-- [32/40] EXODIA_9_10 | Tier: S | Sona/Collab Tier: S
(
  'tft19-exodia-lv10-jazz-smeech-sona',
  'TFT19',
  '19.1 PBE',
  'Exodia Cấp 10 Jazz Smeech & Sona',
  'S',
  true,
  580,
  3.35,
  68.10,
  26.90,
  '["vn2", "kr", "na1"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Galio",
    "name": "Galio",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_DrMundo",
    "name": "Dr. Mundo",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Crownguard",
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Rell",
    "name": "Rell",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_Smeech",
    "name": "Smeech",
    "cost": 7,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_TitansResolve",
      "TFT_Item_GuardianAngel"
    ]
  },
  {
    "champion_id": "TFT19_Lucian",
    "name": "Lucian",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Bard",
    "name": "Bard",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_GuinsoosRageblade"
    ]
  },
  {
    "champion_id": "TFT19_MissFortune",
    "name": "Miss Fortune",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper",
      "TFT_Item_Deathblade"
    ]
  },
  {
    "champion_id": "TFT19_TwistedFate",
    "name": "Twisted Fate",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_RapidFireCannon",
      "TFT_Item_StatikkShiv"
    ]
  },
  {
    "champion_id": "TFT19_Sona",
    "name": "Sona",
    "cost": 7,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_AdaptiveHelm",
      "TFT_Item_BlueBuff",
      "TFT_Item_RabadonsDeathcap"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_Jazz",
    "name": "Jazz",
    "count": 4,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_Collab",
    "name": "Hợp Tác",
    "count": 3,
    "style": "silver"
  },
  {
    "trait_id": "TFT19_Hitmaker",
    "name": "Tạo Hit",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_RnB",
    "name": "R&B",
    "count": 1,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_EightBit",
    "name": "8-Bit",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_BeatMaster",
    "name": "Bậc Thầy Nhịp Điệu",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_Producer",
    "name": "Nhà Sản Xuất",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_Tango",
    "name": "Tango",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_RecordMogul",
    "name": "Ông Trùm Hãng Đĩa",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Galio",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_DrMundo",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_Crownguard",
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Rell",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_Smeech",
    "row": 1,
    "col": 5,
    "items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_TitansResolve",
      "TFT_Item_GuardianAngel"
    ]
  },
  {
    "champion_id": "TFT19_Lucian",
    "row": 3,
    "col": 0,
    "items": []
  },
  {
    "champion_id": "TFT19_Bard",
    "row": 3,
    "col": 1,
    "items": [
      "TFT_Item_GuinsoosRageblade"
    ]
  },
  {
    "champion_id": "TFT19_MissFortune",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper",
      "TFT_Item_Deathblade"
    ]
  },
  {
    "champion_id": "TFT19_TwistedFate",
    "row": 3,
    "col": 5,
    "items": [
      "TFT_Item_RapidFireCannon",
      "TFT_Item_StatikkShiv"
    ]
  },
  {
    "champion_id": "TFT19_Sona",
    "row": 3,
    "col": 3,
    "items": [
      "TFT_Item_AdaptiveHelm",
      "TFT_Item_BlueBuff",
      "TFT_Item_RabadonsDeathcap"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "Exodia Lv10 4 Jazz Smeech & Sona",
  "category": "exodia_9_10",
  "playstyle": "Fast 9/10 Flex Exodia",
  "sona_collab_tier": "S",
  "sona_unlock_viable": true,
  "sona_collab_note": "Tier S khi đánh Sona: Nhóm Collab có 0 tộc hệ trùng nhau kết hợp hoàn hảo với Jazz để kích 8+ tộc hệ ở Cấp 9 mở Smeech, sau đó lên 10 mở Sona.",
  "early_game": "Kích 3 Collab + Bard (đeo Kèn XP) ở đầu-giữa trận để vừa gom 15 Cảm Hứng vừa tăng tốc độ lên cấp.",
  "roll_timing": "Lên Cấp 9 kích 8+ tộc hệ mở Smeech (7 vàng), tiếp tục dùng Twisted Fate + 8-Bit in vàng lên Cấp 10 mở Sona.",
  "item_priority": [
    "Nước Mắt Nữ Thần",
    "Kiếm BF",
    "Cung Gỗ"
  ],
  "recommended_augments": [
    "Đa Sắc Jazz",
    "Lên Cấp",
    "Bản Giao Hưởng"
  ],
  "vietnamese_tips": [
    "Smeech tự tặng thêm Ấn của tộc hệ chưa kích hoạt sau khi tích đủ Beat, giúp mốc Jazz càng về cuối càng khủng.",
    "Sona chọn Producer bất kỳ ban nhạc nào đang thiếu 1 mốc hoặc đang kẹp nhiều tướng nhất."
  ]
}'::jsonb
),

-- [33/40] EXODIA_9_10 | Tier: S | Sona/Collab Tier: S
(
  'tft19-exodia-lv10-collab-tf-bard-sona',
  'TFT19',
  '19.1 PBE',
  'Exodia Cấp 10 Collab Group 3 (Bard & TF Sona)',
  'S',
  true,
  510,
  3.41,
  66.80,
  25.10,
  '["vn2", "kr"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Kennen",
    "name": "Kennen",
    "cost": 1,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Sett",
    "name": "Sett",
    "cost": 1,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Galio",
    "name": "Galio",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Crownguard"
    ]
  },
  {
    "champion_id": "TFT19_DrMundo",
    "name": "Dr. Mundo",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Redemption",
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_Evelynn",
    "name": "Evelynn",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Karthus",
    "name": "Karthus",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Bard",
    "name": "Bard",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_GuinsoosRageblade"
    ]
  },
  {
    "champion_id": "TFT19_TwistedFate",
    "name": "Twisted Fate",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_StatikkShiv",
      "TFT_Item_JeweledGauntlet"
    ]
  },
  {
    "champion_id": "TFT19_Sona",
    "name": "Sona",
    "cost": 7,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_AdaptiveHelm",
      "TFT_Item_BlueBuff",
      "TFT_Item_RabadonsDeathcap"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_Collab",
    "name": "Hợp Tác",
    "count": 5,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_Frontman",
    "name": "Chủ Xướng",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Jazz",
    "name": "Jazz",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Heartsteel",
    "name": "Heartsteel",
    "count": 1,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Producer",
    "name": "Nhà Sản Xuất",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_Tango",
    "name": "Tango",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_RecordMogul",
    "name": "Ông Trùm Hãng Đĩa",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Kennen",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Sett",
    "row": 0,
    "col": 1,
    "items": []
  },
  {
    "champion_id": "TFT19_Galio",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Crownguard"
    ]
  },
  {
    "champion_id": "TFT19_DrMundo",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_Redemption",
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_Evelynn",
    "row": 1,
    "col": 5,
    "items": []
  },
  {
    "champion_id": "TFT19_Karthus",
    "row": 3,
    "col": 0,
    "items": [
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Bard",
    "row": 3,
    "col": 1,
    "items": [
      "TFT_Item_GuinsoosRageblade"
    ]
  },
  {
    "champion_id": "TFT19_TwistedFate",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_StatikkShiv",
      "TFT_Item_JeweledGauntlet"
    ]
  },
  {
    "champion_id": "TFT19_Sona",
    "row": 3,
    "col": 5,
    "items": [
      "TFT_Item_AdaptiveHelm",
      "TFT_Item_BlueBuff",
      "TFT_Item_RabadonsDeathcap"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "Exodia Lv10 Collab Group 3 Bard & TF Sona",
  "category": "exodia_9_10",
  "playstyle": "Fast 10 5-Collab Showcase",
  "sona_collab_tier": "S",
  "sona_unlock_viable": true,
  "sona_collab_note": "Tier S khi đánh Sona: Đội hình mẫu chuyên dụng để test tính năng Collab Group 3 (Kennen, Sett, Karthus, Bard, Evelynn, Twisted Fate + Sona).",
  "early_game": "Kích 3 Collab ngay vòng 2-1 với Kennen + Sett + Karthus. Kennen và Sett đứng tuyến đầu nhận 8 đòn cực nhanh -> xong 15 Cảm Hứng ngay Stage 2.",
  "roll_timing": "Dùng Kèn XP của Bard + rút bài in tiền của Twisted Fate và các lượt Cashout (0/7) Collab đẩy thẳng lên Cấp 10 mở khóa Sona.",
  "item_priority": [
    "Nước Mắt Nữ Thần",
    "Cung Gỗ",
    "Gậy Quá Khổ"
  ],
  "recommended_augments": [
    "Lên Cấp",
    "Đầu Tư++",
    "Hộp Pandora"
  ],
  "vietnamese_tips": [
    "Nhớ làm mới Shop (1 lần) mỗi vòng khi có Twisted Fate trên sân để kích hoạt rút bài thưởng Vàng/Mảnh đồ/Hộp Bí Ẩn.",
    "Ở Cấp 10 kích đủ (5) Collab nhận +20% SMCK & SMPT và liên tục in bản sao tướng bậc cao."
  ]
}'::jsonb
),

-- [34/40] EXODIA_9_10 | Tier: S | Sona/Collab Tier: S
(
  'tft19-exodia-lv9-mundo-manager-5cost',
  'TFT19',
  '19.1 PBE',
  'Exodia Cấp 9-10 Mundo Quản Lý 5 Vàng',
  'S',
  false,
  620,
  3.48,
  65.90,
  23.80,
  '["vn2", "kr", "na1"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_DrMundo",
    "name": "Dr. Mundo",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate"
    ]
  },
  {
    "champion_id": "TFT19_Rell",
    "name": "Rell",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Crownguard",
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_Leona",
    "name": "Leona",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_NunuWillump",
    "name": "Nunu & Willump",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Redemption"
    ]
  },
  {
    "champion_id": "TFT19_Alune",
    "name": "Alune",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_StatikkShiv"
    ]
  },
  {
    "champion_id": "TFT19_Mel",
    "name": "Mel",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_MissFortune",
    "name": "Miss Fortune",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper",
      "TFT_Item_Deathblade"
    ]
  },
  {
    "champion_id": "TFT19_Zeri",
    "name": "Zeri",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_InfinityEdge",
      "TFT_Item_MadredsBloodrazor"
    ]
  },
  {
    "champion_id": "TFT19_Sona",
    "name": "Sona",
    "cost": 7,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_AdaptiveHelm",
      "TFT_Item_BlueBuff",
      "TFT_Item_RabadonsDeathcap"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_Manager",
    "name": "Quản Lý",
    "count": 3,
    "style": "silver"
  },
  {
    "trait_id": "TFT19_RnB",
    "name": "R&B",
    "count": 2,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_Heartsteel",
    "name": "Heartsteel",
    "count": 1,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_EightBit",
    "name": "8-Bit",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_BeatMaster",
    "name": "Bậc Thầy Nhịp Điệu",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_Disco",
    "name": "Disco",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_Goth",
    "name": "Goth",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_Producer",
    "name": "Nhà Sản Xuất",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_RecordMogul",
    "name": "Ông Trùm Hãng Đĩa",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_DrMundo",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate"
    ]
  },
  {
    "champion_id": "TFT19_Rell",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_Crownguard",
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_Leona",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_NunuWillump",
    "row": 0,
    "col": 5,
    "items": [
      "TFT_Item_Redemption"
    ]
  },
  {
    "champion_id": "TFT19_Alune",
    "row": 3,
    "col": 1,
    "items": [
      "TFT_Item_StatikkShiv"
    ]
  },
  {
    "champion_id": "TFT19_Mel",
    "row": 3,
    "col": 4,
    "items": [
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_MissFortune",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper",
      "TFT_Item_Deathblade"
    ]
  },
  {
    "champion_id": "TFT19_Zeri",
    "row": 3,
    "col": 0,
    "items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_InfinityEdge",
      "TFT_Item_MadredsBloodrazor"
    ]
  },
  {
    "champion_id": "TFT19_Sona",
    "row": 3,
    "col": 5,
    "items": [
      "TFT_Item_AdaptiveHelm",
      "TFT_Item_BlueBuff",
      "TFT_Item_RabadonsDeathcap"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "Exodia Lv9-10 Dr. Mundo Manager 5-Cost Soup",
  "category": "exodia_9_10",
  "playstyle": "Fast 9 -> Cap 10",
  "sona_collab_tier": "S",
  "sona_unlock_viable": true,
  "sona_collab_note": "Tier S khi đánh Sona: Hệ Quản Lý (3) cho chỉ số + Mana, kẹp MF 8-Bit in đồ/tiền cực dễ lên Cấp 10 kẹp Sona hoàn thiện bàn cờ Exodia.",
  "early_game": "Giữ máu bằng bộ khung bất kỳ (ưu tiên kẹp 3 Collab lấy 15 Cảm Hứng ở Stage 2-3), ưu tiên Lõi kinh tế.",
  "roll_timing": "Lên Cấp 9 ở 5-1 roll toàn bộ dàn 5 vàng 2★, tích tiền đẩy Cấp 10 bổ sung Sona.",
  "item_priority": [
    "Đai Khổng Lồ",
    "Kiếm BF",
    "Nước Mắt Nữ Thần"
  ],
  "recommended_augments": [
    "Management Track",
    "Đầu Tư++",
    "Lên Cấp"
  ],
  "vietnamese_tips": [
    "Build cho Dr. Mundo vượt mốc 3.000 Máu tối đa để kích hoạt trạng thái Sung Sức (+20% Máu, đánh phép theo Máu).",
    "Ký Hợp Đồng Thu Âm của Mundo cho Miss Fortune hoặc Zeri để farm Máu vĩnh viễn cho Mundo."
  ]
}'::jsonb
),

-- [35/40] EXODIA_9_10 | Tier: S | Sona/Collab Tier: A
(
  'tft19-exodia-lv10-rakan-choreographer-exodia',
  'TFT19',
  '19.1 PBE',
  'Exodia Cấp 9-10 Rakan 7 Vàng Biên Đạo',
  'S',
  false,
  470,
  3.44,
  66.20,
  24.50,
  '["vn2", "kr"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Garen",
    "name": "Garen",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_Crownguard",
      "TFT_Item_GargoyleStoneplate"
    ]
  },
  {
    "champion_id": "TFT19_Rakan",
    "name": "Rakan",
    "cost": 7,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_UnstableConcoction"
    ]
  },
  {
    "champion_id": "TFT19_Nidalee",
    "name": "Nidalee",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_UnstableConcoction",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_GuardianAngel"
    ]
  },
  {
    "champion_id": "TFT19_Viego",
    "name": "Viego",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_TitansResolve"
    ]
  },
  {
    "champion_id": "TFT19_Lulu",
    "name": "Lulu",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_RenataGlasc",
    "name": "Renata Glasc",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Ahri",
    "name": "Ahri",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_BlueBuff",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_RabadonsDeathcap"
    ]
  },
  {
    "champion_id": "TFT19_Syndra",
    "name": "Syndra",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_StatikkShiv"
    ]
  },
  {
    "champion_id": "TFT19_Sona",
    "name": "Sona",
    "cost": 7,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_AdaptiveHelm",
      "TFT_Item_BlueBuff"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_Choreographer",
    "name": "Biên Đạo",
    "count": 8,
    "style": "chromatic"
  },
  {
    "trait_id": "TFT19_BoyBand",
    "name": "Boy Band",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_Mariachi",
    "name": "Mariachi",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_Producer",
    "name": "Nhà Sản Xuất",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_Synthwave",
    "name": "Synthwave",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Garen",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_Crownguard",
      "TFT_Item_GargoyleStoneplate"
    ]
  },
  {
    "champion_id": "TFT19_Rakan",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_UnstableConcoction"
    ]
  },
  {
    "champion_id": "TFT19_Nidalee",
    "row": 1,
    "col": 2,
    "items": [
      "TFT_Item_UnstableConcoction",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_GuardianAngel"
    ]
  },
  {
    "champion_id": "TFT19_Viego",
    "row": 1,
    "col": 5,
    "items": [
      "TFT_Item_TitansResolve"
    ]
  },
  {
    "champion_id": "TFT19_Lulu",
    "row": 3,
    "col": 0,
    "items": []
  },
  {
    "champion_id": "TFT19_RenataGlasc",
    "row": 3,
    "col": 1,
    "items": [
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Ahri",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_BlueBuff",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_RabadonsDeathcap"
    ]
  },
  {
    "champion_id": "TFT19_Syndra",
    "row": 3,
    "col": 5,
    "items": [
      "TFT_Item_StatikkShiv"
    ]
  },
  {
    "champion_id": "TFT19_Sona",
    "row": 3,
    "col": 3,
    "items": [
      "TFT_Item_AdaptiveHelm",
      "TFT_Item_BlueBuff"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "Exodia Lv9-10 Rakan Boy Band Choreographer",
  "category": "exodia_9_10",
  "playstyle": "Fast 9 -> Cap 10",
  "sona_collab_tier": "A",
  "sona_unlock_viable": true,
  "sona_collab_note": "Tier A khi đánh Sona: Điều kiện mở khóa Rakan đòi chuỗi thắng + chuỗi thua ở Cấp 8+ nên người chơi thường dư kinh tế đẩy tiếp lên Cấp 10 kẹp Sona.",
  "early_game": "Kiểm soát chuỗi thắng/thua thông minh từ sớm; kẹp 3 Collab ở Stage 2-3 nếu định đánh song song Sona.",
  "roll_timing": "Hoàn thành điều kiện mở Rakan ở Cấp 8-9, dồn trang bị hoàn chỉnh/Ánh Sáng cho Rakan vì Bản Sao Boy Band sao chép toàn bộ đồ của Rakan.",
  "item_priority": [
    "Găng Đấu Tập",
    "Gậy Quá Khổ",
    "Nước Mắt Nữ Thần"
  ],
  "recommended_augments": [
    "Kỳ Tích Ánh Sáng",
    "Lên Cấp",
    "Vũ Điệu Chiến Thắng"
  ],
  "vietnamese_tips": [
    "Luôn ưu tiên lắp Đồ Ánh Sáng cho Rakan vì các Bản Sao Boy Band đặt trên sân cũng sao chép nguyên xi Đồ Ánh Sáng.",
    "Kích (5) Biên Đạo giúp Rakan và Nidalee hàng trên có lá chắn khổng lồ, còn Ahri và Sona hàng sau tối đa sát thương."
  ]
}'::jsonb
),

-- [36/40] EXODIA_9_10 | Tier: A | Sona/Collab Tier: S
(
  'tft19-exodia-lv9-zeri-mf-pyke-fast9',
  'TFT19',
  '19.1 PBE',
  'Exodia Cấp 9 Zeri & Miss Fortune 8-Bit',
  'A',
  false,
  560,
  3.61,
  63.80,
  21.70,
  '["vn2", "na1", "kr"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_DrMundo",
    "name": "Dr. Mundo",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_NunuWillump",
    "name": "Nunu & Willump",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Redemption",
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Vi",
    "name": "Vi",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SteraksGage",
      "TFT_Item_Bloodthirster"
    ]
  },
  {
    "champion_id": "TFT19_Pyke",
    "name": "Pyke",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_GuardianAngel",
      "TFT_Item_UnstableConcoction"
    ]
  },
  {
    "champion_id": "TFT19_Bard",
    "name": "Bard",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_RapidFireCannon"
    ]
  },
  {
    "champion_id": "TFT19_TwistedFate",
    "name": "Twisted Fate",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_StatikkShiv"
    ]
  },
  {
    "champion_id": "TFT19_MissFortune",
    "name": "Miss Fortune",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper",
      "TFT_Item_Deathblade"
    ]
  },
  {
    "champion_id": "TFT19_Zeri",
    "name": "Zeri",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_InfinityEdge",
      "TFT_Item_Quicksilver"
    ]
  },
  {
    "champion_id": "TFT19_Sona",
    "name": "Sona",
    "cost": 7,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_AdaptiveHelm",
      "TFT_Item_BlueBuff",
      "TFT_Item_Morellonomicon"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_Swiftstriker",
    "name": "Tốc Kích",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_EightBit",
    "name": "8-Bit",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_Disco",
    "name": "Disco",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_Goth",
    "name": "Goth",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_Producer",
    "name": "Nhà Sản Xuất",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_Tango",
    "name": "Tango",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_RecordMogul",
    "name": "Ông Trùm Hãng Đĩa",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_DrMundo",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_Evenshroud"
    ]
  },
  {
    "champion_id": "TFT19_NunuWillump",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_Redemption",
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Vi",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_SteraksGage",
      "TFT_Item_Bloodthirster"
    ]
  },
  {
    "champion_id": "TFT19_Pyke",
    "row": 1,
    "col": 5,
    "items": [
      "TFT_Item_GuardianAngel",
      "TFT_Item_UnstableConcoction"
    ]
  },
  {
    "champion_id": "TFT19_Bard",
    "row": 3,
    "col": 1,
    "items": [
      "TFT_Item_RapidFireCannon"
    ]
  },
  {
    "champion_id": "TFT19_TwistedFate",
    "row": 3,
    "col": 5,
    "items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_StatikkShiv"
    ]
  },
  {
    "champion_id": "TFT19_MissFortune",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_LastWhisper",
      "TFT_Item_Deathblade"
    ]
  },
  {
    "champion_id": "TFT19_Zeri",
    "row": 3,
    "col": 0,
    "items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_InfinityEdge",
      "TFT_Item_Quicksilver"
    ]
  },
  {
    "champion_id": "TFT19_Sona",
    "row": 3,
    "col": 3,
    "items": [
      "TFT_Item_AdaptiveHelm",
      "TFT_Item_BlueBuff",
      "TFT_Item_Morellonomicon"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "Fast 9 Zeri & Miss Fortune 8-Bit Exodia",
  "category": "exodia_9_10",
  "playstyle": "Fast 9 -> Push 10",
  "sona_collab_tier": "S",
  "sona_unlock_viable": true,
  "sona_collab_note": "Tier S khi đánh Sona: Miss Fortune (8-Bit) phá kỷ lục sát thương tặng thưởng + Twisted Fate rút bài in tiền + Bard Kèn XP tạo thành bộ ba đẩy Cấp 10 mở Sona siêu mượt.",
  "early_game": "Chơi bộ khung 3 Collab (ví dụ Group 31 có sẵn Miss Fortune) để nộp thuế 15 Cảm Hứng rồi giữ máu lên Fast 9.",
  "roll_timing": "Lên Cấp 9 roll Miss Fortune 2★, Zeri 2★, Mundo 2★; lấy thưởng 8-Bit và TF đẩy tiếp Cấp 10 mở Sona.",
  "item_priority": [
    "Kiếm BF",
    "Cung Gỗ",
    "Găng Đấu Tập"
  ],
  "recommended_augments": [
    "Đầu Tư++",
    "Lên Cấp",
    "Quỹ Phòng Hộ"
  ],
  "vietnamese_tips": [
    "Sát thương của Miss Fortune được tính gấp 3 lần vào bảng điểm 8-Bit, ưu tiên 3 đồ sát thương chuẩn cho cô sớm nhất có thể.",
    "Zeri cắp SMCK của toàn bộ kẻ địch ở lần gây sát thương đầu tiên, nên xếp Zeri đối diện dàn chủ lực vật lý địch."
  ]
}'::jsonb
),

-- [37/40] HERO_AUGMENT | Tier: S | Sona/Collab Tier: D
(
  'tft19-hero-annie-ride-tibbers',
  'TFT19',
  '19.1 PBE',
  'Lõi Anh Hùng: Annie Cưỡi Tibbers',
  'S',
  true,
  710,
  3.58,
  65.20,
  22.40,
  '["vn2", "kr", "na1"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Annie",
    "name": "Annie",
    "cost": 2,
    "icon_url": "",
    "star_level": 3,
    "is_carry": true,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_TitansResolve",
      "TFT_Item_JeweledGauntlet"
    ]
  },
  {
    "champion_id": "TFT19_Tibbers",
    "name": "Tibbers",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_IonicSpark",
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Shyvana",
    "name": "Shyvana",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate"
    ]
  },
  {
    "champion_id": "TFT19_Elise",
    "name": "Elise",
    "cost": 1,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Gwen",
    "name": "Gwen",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_UnstableConcoction",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_GuardianAngel"
    ]
  },
  {
    "champion_id": "TFT19_Lux",
    "name": "Lux",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_StatikkShiv"
    ]
  },
  {
    "champion_id": "TFT19_Aurora",
    "name": "Aurora",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Morellonomicon",
      "TFT_Item_SpearOfShojin"
    ]
  },
  {
    "champion_id": "TFT19_Jinx",
    "name": "Jinx",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_InfinityEdge"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_IonicSpark",
    "name": "Ionic Spark",
    "count": 8,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_Frontman",
    "name": "Chủ Xướng",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_MelodicHeart",
    "name": "Trái Tim Giai Điệu",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Annie",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_TitansResolve",
      "TFT_Item_JeweledGauntlet"
    ]
  },
  {
    "champion_id": "TFT19_Tibbers",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_IonicSpark",
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Shyvana",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate"
    ]
  },
  {
    "champion_id": "TFT19_Elise",
    "row": 0,
    "col": 1,
    "items": []
  },
  {
    "champion_id": "TFT19_Gwen",
    "row": 1,
    "col": 5,
    "items": [
      "TFT_Item_UnstableConcoction",
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_GuardianAngel"
    ]
  },
  {
    "champion_id": "TFT19_Lux",
    "row": 3,
    "col": 0,
    "items": [
      "TFT_Item_StatikkShiv"
    ]
  },
  {
    "champion_id": "TFT19_Aurora",
    "row": 3,
    "col": 5,
    "items": [
      "TFT_Item_Morellonomicon",
      "TFT_Item_SpearOfShojin"
    ]
  },
  {
    "champion_id": "TFT19_Jinx",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_InfinityEdge"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "Hero Augment: Annie Riding Tibbers",
  "category": "hero_augment",
  "playstyle": "Hero Augment Slow Roll 6",
  "sona_collab_tier": "D",
  "sona_unlock_viable": false,
  "sona_collab_note": "Loại/Tier D khi đánh Sona: Lõi Anh Hùng bắt buộc slow roll Cấp 6 tìm Annie 3★ và dồn tài nguyên cho Ionic Spark, không khả thi lên Cấp 10 mở Sona.",
  "early_game": "Chỉ chơi khi ra Lõi Anh Hùng của Annie ở 2-1. Lắp ngay 1 món đồ cho Annie 2★ để mở khóa Tibbers.",
  "roll_timing": "Cấp 6 Slow Roll Annie 3★ làm chủ lực đấu sĩ phép cận chiến.",
  "item_priority": [
    "Gậy Quá Khổ",
    "Áo Choàng Bạc",
    "Kiếm BF"
  ],
  "recommended_augments": [
    "Annie Hero Augment",
    "Cận Chiến Thăng Hoa",
    "Hộp Pandora"
  ],
  "vietnamese_tips": [
    "Khi có Lõi Anh Hùng, Annie trực tiếp cưỡi lưng Tibbers chiến đấu như một chủ lực độc lập cực trâu và nhiều sát thương.",
    "Kích 7 Ionic Spark để nhận thêm Charm tăng AP/HP buff thẳng cho Annie."
  ]
}'::jsonb
),

-- [38/40] HERO_AUGMENT | Tier: S | Sona/Collab Tier: D
(
  'tft19-hero-kennen-stack-carry',
  'TFT19',
  '19.1 PBE',
  'Lõi Anh Hùng: Kennen Tích Cộng Dồn',
  'S',
  true,
  650,
  3.66,
  63.90,
  21.10,
  '["vn2", "kr"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Kennen",
    "name": "Kennen",
    "cost": 1,
    "icon_url": "",
    "star_level": 3,
    "is_carry": true,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_TitansResolve",
      "TFT_Item_ArchangelsStaff"
    ]
  },
  {
    "champion_id": "TFT19_Ekko",
    "name": "Ekko",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_IonicSpark",
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Leona",
    "name": "Leona",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate"
    ]
  },
  {
    "champion_id": "TFT19_KSante",
    "name": "K''Sante",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Nasus",
    "name": "Nasus",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Qiyana",
    "name": "Qiyana",
    "cost": 2,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_UnstableConcoction"
    ]
  },
  {
    "champion_id": "TFT19_Senna",
    "name": "Senna",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_RapidFireCannon"
    ]
  },
  {
    "champion_id": "TFT19_AkaliTD",
    "name": "Akali (True Damage)",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_GuardianAngel"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_TrueDamage",
    "name": "True Damage",
    "count": 5,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_Bodyguard",
    "name": "Vệ Sĩ",
    "count": 4,
    "style": "silver"
  },
  {
    "trait_id": "TFT19_Heartsteel",
    "name": "Heartsteel",
    "count": 1,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Freestyle",
    "name": "Freestyle",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Kennen",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_Bloodthirster",
      "TFT_Item_TitansResolve",
      "TFT_Item_ArchangelsStaff"
    ]
  },
  {
    "champion_id": "TFT19_Ekko",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_IonicSpark",
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Leona",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate"
    ]
  },
  {
    "champion_id": "TFT19_KSante",
    "row": 0,
    "col": 1,
    "items": []
  },
  {
    "champion_id": "TFT19_Nasus",
    "row": 0,
    "col": 5,
    "items": []
  },
  {
    "champion_id": "TFT19_Qiyana",
    "row": 1,
    "col": 6,
    "items": [
      "TFT_Item_UnstableConcoction"
    ]
  },
  {
    "champion_id": "TFT19_Senna",
    "row": 3,
    "col": 0,
    "items": [
      "TFT_Item_RapidFireCannon"
    ]
  },
  {
    "champion_id": "TFT19_AkaliTD",
    "row": 1,
    "col": 0,
    "items": [
      "TFT_Item_InfinityEdge",
      "TFT_Item_GuardianAngel"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "Hero Augment: Kennen Infinite Stacking",
  "category": "hero_augment",
  "playstyle": "Hero Augment Slow Roll 5",
  "sona_collab_tier": "D",
  "sona_unlock_viable": false,
  "sona_collab_note": "Loại/Tier D khi đánh Sona: Phải roll sớm Kennen 3★ ở Cấp 5 để tích cộng dồn từ Stage 2-3, xác suất lên Cấp 10 cực thấp.",
  "early_game": "Chỉ chơi khi ra Lõi Anh Hùng của Kennen ở 2-1. Đưa Kennen lên tuyến đầu sớm nhất để tích cộng dồn (trên PBE đạt 100+ stack).",
  "roll_timing": "Cấp 5 Slow Roll Kennen 3★ càng sớm càng tốt.",
  "item_priority": [
    "Áo Choàng Bạc",
    "Cung Gỗ",
    "Gậy Quá Khổ"
  ],
  "recommended_augments": [
    "Kennen Hero Augment",
    "Vé Kim Cương",
    "Hồi Phục Vô Tận"
  ],
  "vietnamese_tips": [
    "Kích 4-6 Vệ Sĩ giúp Kennen trụ giao tranh cực lâu và tích cộng dồn tối đa mỗi vòng.",
    "Lên đủ 3 đồ hồi phục/câu kéo (Huyết Kiếm, Quyền Năng, Quyền Trượng) cho Kennen."
  ]
}'::jsonb
),

-- [39/40] HERO_AUGMENT | Tier: A | Sona/Collab Tier: D
(
  'tft19-hero-elise-bite-mark',
  'TFT19',
  '19.1 PBE',
  'Lõi Anh Hùng: Elise Dấu Răng',
  'A',
  false,
  440,
  3.96,
  58.40,
  16.50,
  '["vn2", "kr", "na1"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Elise",
    "name": "Elise",
    "cost": 1,
    "icon_url": "",
    "star_level": 3,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_UnstableConcoction",
      "TFT_Item_Bloodthirster"
    ]
  },
  {
    "champion_id": "TFT19_Shyvana",
    "name": "Shyvana",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_Swain",
    "name": "Swain",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_NunuWillump",
    "name": "Nunu & Willump",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Crownguard"
    ]
  },
  {
    "champion_id": "TFT19_Galio",
    "name": "Galio",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  },
  {
    "champion_id": "TFT19_Aurora",
    "name": "Aurora",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_Morellonomicon",
      "TFT_Item_StatikkShiv"
    ]
  },
  {
    "champion_id": "TFT19_Jinx",
    "name": "Jinx",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_InfinityEdge"
    ]
  },
  {
    "champion_id": "TFT19_Gwen",
    "name": "Gwen",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_GuardianAngel",
      "TFT_Item_UnstableConcoction"
    ]
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_Frontman",
    "name": "Chủ Xướng",
    "count": 5,
    "style": "silver"
  },
  {
    "trait_id": "TFT19_IonicSpark",
    "name": "Ionic Spark",
    "count": 5,
    "style": "silver"
  },
  {
    "trait_id": "TFT19_Disco",
    "name": "Disco",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_MelodicHeart",
    "name": "Trái Tim Giai Điệu",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Elise",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_UnstableConcoction",
      "TFT_Item_Bloodthirster"
    ]
  },
  {
    "champion_id": "TFT19_Shyvana",
    "row": 0,
    "col": 2,
    "items": [
      "TFT_Item_WarmogsArmor",
      "TFT_Item_GargoyleStoneplate",
      "TFT_Item_IonicSpark"
    ]
  },
  {
    "champion_id": "TFT19_Swain",
    "row": 0,
    "col": 4,
    "items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_NunuWillump",
    "row": 0,
    "col": 5,
    "items": [
      "TFT_Item_Crownguard"
    ]
  },
  {
    "champion_id": "TFT19_Galio",
    "row": 0,
    "col": 1,
    "items": []
  },
  {
    "champion_id": "TFT19_Aurora",
    "row": 3,
    "col": 0,
    "items": [
      "TFT_Item_Morellonomicon",
      "TFT_Item_StatikkShiv"
    ]
  },
  {
    "champion_id": "TFT19_Jinx",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_GuinsoosRageblade",
      "TFT_Item_InfinityEdge"
    ]
  },
  {
    "champion_id": "TFT19_Gwen",
    "row": 1,
    "col": 4,
    "items": [
      "TFT_Item_GuardianAngel",
      "TFT_Item_UnstableConcoction"
    ]
  }
]'::jsonb,
  '{
  "custom_name_en": "Hero Augment: Elise Bite Mark",
  "category": "hero_augment",
  "playstyle": "Hero Augment Slow Roll 5",
  "sona_collab_tier": "D",
  "sona_unlock_viable": false,
  "sona_collab_note": "Loại/Tier D khi đánh Sona: Lõi Anh Hùng Bạc bắt buộc roll 1 vàng Cấp 5 (Elise 3★), không đủ kinh tế lên Cấp 10 mở Sona.",
  "early_game": "Chỉ chơi khi chọn Lõi Anh Hùng Dấu Răng (Bạc) ở 2-1. Biến Elise thành Sát Thủ Phép cắn liên hoàn khi hạ gục mục tiêu.",
  "roll_timing": "Cấp 5 Slow Roll Elise 3★ trên 50 vàng.",
  "item_priority": [
    "Găng Đấu Tập",
    "Gậy Quá Khổ",
    "Kiếm BF"
  ],
  "recommended_augments": [
    "Dấu Răng (Elise)",
    "Khảm Bảo Thạch",
    "Vé Kim Cương"
  ],
  "vietnamese_tips": [
    "Cần Shyvana cầm Nỏ Sét đứng gần Elise để trừ Kháng Phép, giúp cú cắn đầu tiên của Elise hạ gục mục tiêu và kích hoạt chuỗi cắn lại.",
    "Kích 4-6 Chủ Xướng (Frontman) kết hợp 5 Ionic Spark để tối đa Máu và sát thương cho Elise."
  ]
}'::jsonb
),

-- [40/40] HERO_AUGMENT | Tier: B | Sona/Collab Tier: D
(
  'tft19-hero-amumu-emo-solo',
  'TFT19',
  '19.1 PBE',
  'Lõi Anh Hùng (Mẫu): Amumu Emo Cô Độc',
  'B',
  false,
  215,
  4.28,
  53.10,
  12.90,
  '["vn2", "pbe"]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Amumu",
    "name": "Amumu",
    "cost": 3,
    "icon_url": "",
    "star_level": 3,
    "is_carry": true,
    "is_main_tank": true,
    "bis_items": [
      "TFT_Item_Crownguard",
      "TFT_Item_IonicSpark",
      "TFT_Item_ArchangelsStaff"
    ]
  },
  {
    "champion_id": "TFT19_Braum",
    "name": "Braum",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_WarmogsArmor"
    ]
  },
  {
    "champion_id": "TFT19_Ekko",
    "name": "Ekko",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Malzahar",
    "name": "Malzahar",
    "cost": 3,
    "icon_url": "",
    "star_level": 2,
    "is_carry": true,
    "bis_items": [
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_RabadonsDeathcap",
      "TFT_Item_SpearOfShojin"
    ]
  },
  {
    "champion_id": "TFT19_Mel",
    "name": "Mel",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_BlueBuff",
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Alune",
    "name": "Alune",
    "cost": 4,
    "icon_url": "",
    "star_level": 2,
    "bis_items": [
      "TFT_Item_StatikkShiv"
    ]
  },
  {
    "champion_id": "TFT19_Janna",
    "name": "Janna",
    "cost": 5,
    "icon_url": "",
    "star_level": 2,
    "bis_items": []
  }
]'::jsonb,
  '[
  {
    "trait_id": "TFT19_Prodigy",
    "name": "Thần Đồng",
    "count": 4,
    "style": "gold"
  },
  {
    "trait_id": "TFT19_Juggernaut",
    "name": "Dũng Sĩ",
    "count": 2,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Heartsteel",
    "name": "Heartsteel",
    "count": 1,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_RnB",
    "name": "R&B",
    "count": 1,
    "style": "bronze"
  },
  {
    "trait_id": "TFT19_Emo",
    "name": "Emo",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_Composer",
    "name": "Nhà Soạn Nhạc",
    "count": 1,
    "style": "unique"
  },
  {
    "trait_id": "TFT19_Windblessed",
    "name": "Phong Thần",
    "count": 1,
    "style": "unique"
  }
]'::jsonb,
  '[
  {
    "champion_id": "TFT19_Amumu",
    "row": 0,
    "col": 3,
    "items": [
      "TFT_Item_Crownguard",
      "TFT_Item_IonicSpark",
      "TFT_Item_ArchangelsStaff"
    ]
  },
  {
    "champion_id": "TFT19_Braum",
    "row": 1,
    "col": 0,
    "items": [
      "TFT_Item_WarmogsArmor"
    ]
  },
  {
    "champion_id": "TFT19_Ekko",
    "row": 1,
    "col": 6,
    "items": [
      "TFT_Item_SunfireCape"
    ]
  },
  {
    "champion_id": "TFT19_Malzahar",
    "row": 3,
    "col": 6,
    "items": [
      "TFT_Item_JeweledGauntlet",
      "TFT_Item_RabadonsDeathcap",
      "TFT_Item_SpearOfShojin"
    ]
  },
  {
    "champion_id": "TFT19_Mel",
    "row": 3,
    "col": 5,
    "items": [
      "TFT_Item_BlueBuff",
      "TFT_Item_Morellonomicon"
    ]
  },
  {
    "champion_id": "TFT19_Alune",
    "row": 3,
    "col": 1,
    "items": [
      "TFT_Item_StatikkShiv"
    ]
  },
  {
    "champion_id": "TFT19_Janna",
    "row": 3,
    "col": 0,
    "items": []
  }
]'::jsonb,
  '{
  "custom_name_en": "Hero Augment Sample: Amumu Solo Emo",
  "category": "hero_augment",
  "playstyle": "Hero Augment Slow Roll 7",
  "sona_collab_tier": "D",
  "sona_unlock_viable": false,
  "sona_collab_note": "Loại/Tier D khi đánh Sona: Bài mẫu Lõi Anh Hùng Slow Roll 3 vàng (placeholder chờ Riot công bố nốt 3/6 Lõi Anh Hùng còn lại trên PBE), xác suất lên Cấp 10 thấp.",
  "early_game": "Xếp Amumu đứng một mình ở hàng 1 (không có đồng minh ở ô liền kề) để kích hoạt nội tại tộc Emo cộng Giáp và Kháng Phép theo cấp sao.",
  "roll_timing": "Cấp 7 Slow Roll Amumu 3★ làm tank-carry phản sát thương phép.",
  "item_priority": [
    "Giáp Lưới",
    "Gậy Quá Khổ",
    "Áo Choàng Bạc"
  ],
  "recommended_augments": [
    "Lõi Anh Hùng Amumu (Sample PBE)",
    "Đứng Một Mình",
    "Mũ Phù Thủy"
  ],
  "vietnamese_tips": [
    "Lưu ý xếp hình: Để trống hoàn toàn các ô (0,2), (0,4), (1,2), (1,3) xung quanh Amumu ở (0,3) để kích hoạt tộc Emo.",
    "Đây là slot mẫu cho nhóm Lõi Anh Hùng còn lại của Mùa 19 — có thể đổi tên lõi/tướng ngay khi bản PBE chốt đủ 6 Lõi Anh Hùng."
  ]
}'::jsonb
)
ON CONFLICT (comp_signature, set_id, patch)
DO UPDATE SET
  custom_name = EXCLUDED.custom_name,
  tier_override = EXCLUDED.tier_override,
  core_units = EXCLUDED.core_units,
  core_traits = EXCLUDED.core_traits,
  board_positioning = EXCLUDED.board_positioning,
  guide_notes = EXCLUDED.guide_notes,
  updated_at = NOW();
