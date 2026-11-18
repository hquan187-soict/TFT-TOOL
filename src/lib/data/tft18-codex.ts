/**
 * TFT Tool — Verified CommunityDragon Set 18 (`TFTSet18`) Codex
 *
 * 100% programmatically derived from official CommunityDragon `vi_vn.json` + `en_us.json`.
 * ZERO fabricated abilities, ZERO invented trait lore, ZERO guessed numbers:
 * - 65 unique playable Set 18 champions (1g–5g, including recruitable Riftbeast jungle units)
 * - 35 playable Set 18 traits with FNV-1a resolved breakpoint variables
 * - Verified Set 18 Wisps (`Tinh Linh`) from `setData[18].items`
 */

import {
  StaticEntity,
  ChampionAbility,
  ChampionCost,
  TraitEffectTier,
} from '@/types/tft';

export interface CodexTraitMetadata {
  id: string;
  name: string;
  nameEn?: string;
  category: 'origin' | 'class' | 'unique';
  icon_url: string;
  descriptionVi: string;
  breakpoints: number[];
  tierEffects: TraitEffectTier[];
  emblemKey?: string;
}

export interface CodexWispMetadata {
  id: string;
  nameVi: string;
  nameEn: string;
  tier: 'standard' | 'prismatic';
  icon_url: string;
  descriptionVi: string;
}

interface VerifiedChampionSeed {
  id: string;
  name: string;
  nameEn: string;
  cost: ChampionCost;
  icon_url: string;
  traits: string[];
  hp: number;
  ad: number;
  as: number;
  armor: number;
  mr: number;
  range: number;
  mana: [number, number];
  ability: ChampionAbility;
}

const VERIFIED_SET18_CHAMPIONS: VerifiedChampionSeed[] = [
  {
    "id": "DA_18_Akali_AD",
    "name": "Akali",
    "nameEn": "Akali",
    "cost": 1,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_akali/skins/base/images/tft18_akali_splash_tile_2.png",
    "traits": [
      "Hỏa Ngục",
      "Thích Ứng",
      "Tàn Phá"
    ],
    "hp": 650,
    "ad": 40,
    "as": 0.75,
    "armor": 35,
    "mr": 35,
    "range": 1,
    "mana": [
      0,
      25
    ],
    "ability": {
      "name": "Phi Đao Song Kích",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_akali/skins/base/images/tft18_akali_splash_tile_2.png",
      "damageType": "physical",
      "description": "Thích Ứng (theo SMCK): Phóng một loạt phi đao vào mục tiêu, gây (theo SMCK & SMPT) sát thương vật lý. Nếu mục tiêu đang bị Thiêu Đốt, gây thêm (theo SMCK) sát thương. Thích Ứng (theo SMPT): Nếu Kỹ Năng kết liễu mục tiêu, thi triển thêm lần nữa.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "650 / 1170 / 2106"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "40 / 60 / 90"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 25"
        }
      ]
    }
  },
  {
    "id": "DA_18_Camille",
    "name": "Camille",
    "nameEn": "Camille",
    "cost": 1,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_camille/skins/base/images/tft18_camille_splash_tile_2.png",
    "traits": [
      "Tiên Hắc Ám",
      "Tàn Phá"
    ],
    "hp": 700,
    "ad": 40,
    "as": 0.75,
    "armor": 40,
    "mr": 40,
    "range": 1,
    "mana": [
      0,
      25
    ],
    "ability": {
      "name": "Đá Quét Phòng Ngự",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_camille/skins/base/images/tft18_camille_splash_tile_2.png",
      "damageType": "physical",
      "description": "Chém mục tiêu gây (theo SMCK & SMPT) sát thương vật lý và nhận Lá Chắn trong thời gian ngắn.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "700 / 1260 / 2268"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "40 / 60 / 90"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 25"
        }
      ]
    }
  },
  {
    "id": "DA_Karma18",
    "name": "Karma",
    "nameEn": "Karma",
    "cost": 1,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_karma/skins/base/images/tft18_karma_splash_tile_70.png",
    "traits": [
      "Hoa Linh",
      "Thuật Sư"
    ],
    "hp": 500,
    "ad": 25,
    "as": 0.7,
    "armor": 25,
    "mr": 25,
    "range": 4,
    "mana": [
      0,
      40
    ],
    "ability": {
      "name": "Liên Kết Nghiệp Duyên",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_karma/skins/base/images/tft18_karma_splash_tile_70.png",
      "damageType": "magic",
      "description": "Nối liên kết với mục tiêu hiện tại, gây (theo SMPT) sát thương phép trong thời gian ngắn. Rồi giải phóng một luồng sức mạnh xung quanh kẻ đó, gây (theo SMPT) sát thương phép lên tất cả kẻ địch trong phạm vi lân cận và Làm Chậm chúng trong thời gian ngắn. Làm Chậm: Giảm Tốc Độ Đánh",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "500 / 900 / 1620"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "25 / 38 / 56"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 40"
        }
      ]
    }
  },
  {
    "id": "DA_18_Kobuko",
    "name": "Kobuko",
    "nameEn": "Kobuko",
    "cost": 1,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_kobuko/skins/base/images/tft18_kobuko_splash_tile_2.png",
    "traits": [
      "Tinh Nghịch",
      "Đấu Sĩ"
    ],
    "hp": 700,
    "ad": 55,
    "as": 0.65,
    "armor": 40,
    "mr": 40,
    "range": 1,
    "mana": [
      30,
      90
    ],
    "ability": {
      "name": "Vũ Điệu Đời Thường",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_kobuko/skins/base/images/tft18_kobuko_splash_tile_2.png",
      "damageType": "magic",
      "description": "Hồi lại (theo Máu & SMPT) Máu trong vòng [2] giây. Đòn đánh tiếp theo được thay thế bằng một cú nện gây (theo Máu & SMPT) sát thương phép.",
      "scaling": [
        {
          "label": "Máu vĩnh viễn mỗi mốc lợi tức",
          "values": "10 / 12 / 20"
        },
        {
          "label": "Thời gian hiệu lực (giây)",
          "values": "2"
        },
        {
          "label": "Hồi máu (1★ / 2★ / 3★)",
          "values": "350 / 400 / 475"
        },
        {
          "label": "Sát thương theo % Máu",
          "values": "15%"
        }
      ]
    }
  },
  {
    "id": "DA_18_Leona",
    "name": "Leona",
    "nameEn": "Leona",
    "cost": 1,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_leona/skins/base/images/tft18_leona_splash_tile_10.png",
    "traits": [
      "Mặt Trời",
      "Vệ Quân"
    ],
    "hp": 750,
    "ad": 50,
    "as": 0.65,
    "armor": 40,
    "mr": 40,
    "range": 1,
    "mana": [
      30,
      90
    ],
    "ability": {
      "name": "Nện Khiên",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_leona/skins/base/images/tft18_leona_splash_tile_10.png",
      "damageType": "magic",
      "description": "Nội Tại: Bắt đầu giao tranh với (theo SMPT) Giáp và Kháng Phép cộng thêm, giảm dần trong thời gian ngắn. Kích Hoạt: Đập mục tiêu hiện tại, gây (theo Giáp) sát thương phép và Làm Choáng nạn nhân trong thời gian ngắn.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "750 / 1350 / 2430"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "50 / 75 / 113"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "30 / 90"
        }
      ]
    }
  },
  {
    "id": "DA_Cinderling18",
    "name": "Mầm Non",
    "nameEn": "Cinderling",
    "cost": 1,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_cinderling/skins/base/images/t_18_cinderling_teamplannersplash.png",
    "traits": [
      "Quái Rừng",
      "Thợ Săn"
    ],
    "hp": 500,
    "ad": 40,
    "as": 0.7,
    "armor": 25,
    "mr": 25,
    "range": 4,
    "mana": [
      0,
      50
    ],
    "ability": {
      "name": "Lá Sắc Lẹm",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_cinderling/skins/base/images/t_18_cinderling_teamplannersplash.png",
      "damageType": "physical",
      "description": "Triệu hồi 5 chiếc lá sắc như dao cạo đồng loạt tấn công vào mục tiêu hiện tại, gây tổng cộng (theo SMCK & SMPT) sát thương vật lý và áp dụng Vết Thương Sâu và Thiêu Đốt trong thời gian ngắn. Bùa Đỏ: Mầm Non nhận Sức Mạnh Công Kích mỗi lần tung chiêu. Vết Thương Sâu: Giảm hồi máu nhận được. Thiêu Đốt: Gây sát thương chuẩn mỗi giây bằng một phần Máu tối đa của mục tiêu.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "500 / 900 / 1620"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "40 / 60 / 90"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 50"
        }
      ]
    }
  },
  {
    "id": "DA_18_Ornn",
    "name": "Ornn",
    "nameEn": "Ornn",
    "cost": 1,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_ornn/skins/base/images/tft18_ornn_splash_tile_2.png",
    "traits": [
      "Thần Rừng",
      "Vệ Quân"
    ],
    "hp": 700,
    "ad": 40,
    "as": 0.6,
    "armor": 40,
    "mr": 40,
    "range": 1,
    "mana": [
      40,
      100
    ],
    "ability": {
      "name": "Thổi Bễ",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_ornn/skins/base/images/tft18_ornn_splash_tile_2.png",
      "damageType": "magic",
      "description": "Kích Hoạt: Nhận (theo SMPT) Lá Chắn trong thời gian ngắn và gây (theo SMPT) sát thương phép lên các kẻ địch trong phạm vi hình nón. Nhiệm Vụ: Mỗi giao tranh người chơi, Ornn tích trữ sát thương đã chặn thành Sức Mạnh Lò Rèn, tăng thêm ở mốc 3 sao. Nhận 1 Gói Trang Bị Tạo Tác mỗi khi ông nhận đủ Sức Mạnh Lò Rèn.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "700 / 1260 / 2268"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "40 / 60 / 90"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "40 / 100"
        }
      ]
    }
  },
  {
    "id": "DA_18_Rakan",
    "name": "Rakan",
    "nameEn": "Rakan",
    "cost": 1,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_rakan/skins/base/images/tft18_rakan_splash_tile_9.png",
    "traits": [
      "Tiên Linh",
      "Dũng Sĩ",
      "Tiên Phong"
    ],
    "hp": 700,
    "ad": 45,
    "as": 0.6,
    "armor": 35,
    "mr": 35,
    "range": 1,
    "mana": [
      35,
      105
    ],
    "ability": {
      "name": "Điệu Vũ Mê Hồn",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_rakan/skins/base/images/tft18_rakan_splash_tile_9.png",
      "damageType": "magic",
      "description": "Nhận (theo SMPT) Lá Chắn trong thời gian ngắn. Sau đó, ban cho đồng minh đã gây nhiều sát thương nhất trong giao tranh này (theo SMPT) Tốc Độ Đánh giảm dần trong thời gian ngắn.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "700 / 1260 / 2268"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "45 / 68 / 101"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "35 / 105"
        }
      ]
    }
  },
  {
    "id": "DA_18_RekSai",
    "name": "Rek'Sai",
    "nameEn": "Rek'Sai",
    "cost": 1,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_reksai/skins/base/images/tft18_reksai_splash_tile_17.png",
    "traits": [
      "Gai Đen",
      "Đấu Sĩ"
    ],
    "hp": 700,
    "ad": 50,
    "as": 0.55,
    "armor": 40,
    "mr": 40,
    "range": 1,
    "mana": [
      40,
      100
    ],
    "ability": {
      "name": "Nhổ Rễ",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_reksai/skins/base/images/tft18_reksai_splash_tile_17.png",
      "damageType": "magic",
      "description": "Nội Tại: Hồi (theo Máu) Máu mỗi giây, tăng gấp ba trong thời gian ngắn sau khi tung chiêu. Kích Hoạt: Lao lên từ mặt đất, Làm Choáng những kẻ địch liền kề trong thời gian ngắn và gây (theo SMPT) sát thương phép lên chúng.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "700 / 1260 / 2268"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "50 / 75 / 113"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "40 / 100"
        }
      ]
    }
  },
  {
    "id": "DA_18_Sentry",
    "name": "Sỏi",
    "nameEn": "Pebbles",
    "cost": 1,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_sentry/skins/base/images/t_18_sentry_teamplannersplash.png",
    "traits": [
      "Quái Rừng",
      "Thuật Sĩ"
    ],
    "hp": 500,
    "ad": 35,
    "as": 0.8,
    "armor": 25,
    "mr": 25,
    "range": 4,
    "mana": [
      30,
      70
    ],
    "ability": {
      "name": "Tia Laze Lam",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_sentry/skins/base/images/t_18_sentry_teamplannersplash.png",
      "damageType": "magic",
      "description": "Bắt đầu tiêu thụ Năng Lượng tối đa mỗi giây và vận sức bắn laser vào mục tiêu. Định kỳ trong khi thi triển, gây (theo SMPT) sát thương phép và giảm Kháng Phép của kẻ địch. Bùa Xanh Mòng Két: Nhận Hồi Năng Lượng với mỗi giây đã vận sức.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "500 / 900 / 1620"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "35 / 53 / 79"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "30 / 70"
        }
      ]
    }
  },
  {
    "id": "DA_18_Varus",
    "name": "Varus",
    "nameEn": "Varus",
    "cost": 1,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_varus/skins/base/images/tft18_varus_splash_tile_9.png",
    "traits": [
      "Hỏa Ngục",
      "Liên Kích"
    ],
    "hp": 500,
    "ad": 40,
    "as": 0.75,
    "armor": 25,
    "mr": 25,
    "range": 4,
    "mana": [
      20,
      110
    ],
    "ability": {
      "name": "Mũi Tên Xuyên Phá",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_varus/skins/base/images/tft18_varus_splash_tile_9.png",
      "damageType": "physical",
      "description": "Vận sức, sau đó bắn một mũi tên theo đường thẳng có nhiều kẻ địch nhất xuyên qua mục tiêu. Nó gây (theo SMCK & SMPT) sát thương vật lý lên các kẻ địch trúng đòn, giảm đi với mỗi kẻ địch nó đi qua.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "500 / 900 / 1620"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "40 / 60 / 90"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "20 / 110"
        }
      ]
    }
  },
  {
    "id": "DA_18_Veigar",
    "name": "Veigar",
    "nameEn": "Veigar",
    "cost": 1,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_veigar/skins/base/images/tft18_veigar_splash_tile_13.png",
    "traits": [
      "Gai Đen",
      "Tinh Nghịch",
      "Thuật Sư"
    ],
    "hp": 500,
    "ad": 25,
    "as": 0.7,
    "armor": 25,
    "mr": 25,
    "range": 4,
    "mana": [
      0,
      30
    ],
    "ability": {
      "name": "Vụ Nổ Vũ Trụ",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_veigar/skins/base/images/tft18_veigar_splash_tile_13.png",
      "damageType": "magic",
      "description": "Phóng ra một luồng năng lượng khổng lồ vào mục tiêu, gây (theo SMPT) sát thương phép, tăng thành (theo SMPT) nếu mục tiêu còn dưới Máu tối đa. Nếu mục tiêu bị hạ gục, nhận vĩnh viễn Sức Mạnh Phép Thuật.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "500 / 900 / 1620"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "25 / 38 / 56"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 30"
        }
      ]
    }
  },
  {
    "id": "DA_18_Xayah",
    "name": "Xayah",
    "nameEn": "Xayah",
    "cost": 1,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_xayah/skins/base/images/tft18_xayah_splash_tile_8.png",
    "traits": [
      "Thần Rừng",
      "Tiên Linh",
      "Liên Kích"
    ],
    "hp": 450,
    "ad": 45,
    "as": 0.7,
    "armor": 25,
    "mr": 25,
    "range": 4,
    "mana": [
      0,
      50
    ],
    "ability": {
      "name": "Bộ Cánh Chết Người",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_xayah/skins/base/images/tft18_xayah_splash_tile_8.png",
      "damageType": "physical",
      "description": "Nhận Tốc Độ Đánh trong đòn đánh tiếp theo. Những đòn đánh này được thay thế bằng các lông vũ gây (theo SMCK) sát thương vật lý và giảm Giáp đi (theo SMPT).",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "450 / 810 / 1458"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "45 / 68 / 101"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 50"
        }
      ]
    }
  },
  {
    "id": "DA_18_Yorick",
    "name": "Yorick",
    "nameEn": "Yorick",
    "cost": 1,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_yorick/skins/base/images/tft18_yorick_splash_tile_30.png",
    "traits": [
      "Hoa Linh",
      "Dũng Sĩ",
      "Triệu Hồi"
    ],
    "hp": 650,
    "ad": 50,
    "as": 0.6,
    "armor": 35,
    "mr": 35,
    "range": 1,
    "mana": [
      50,
      110
    ],
    "ability": {
      "name": "Tử Lễ",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_yorick/skins/base/images/tft18_yorick_splash_tile_30.png",
      "damageType": "physical",
      "description": "Nội Tại: Khi bị hạ gục, sinh ra 1 Lữ Khách với (theo Máu) Máu tối đa, lập tức khiêu khích và buộc kẻ địch phải tấn công nó. Kích Hoạt: Hồi lại (theo SMPT) Máu và ra đòn lên mục tiêu, gây (theo SMCK) sát thương vật lý.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "650 / 1170 / 2106"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "50 / 75 / 113"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "50 / 110"
        }
      ]
    }
  },
  {
    "id": "DA_18_Alistar",
    "name": "Alistar",
    "nameEn": "Alistar",
    "cost": 2,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_alistar/skins/base/images/tft18_alistar_splash_tile_40.png",
    "traits": [
      "Thần Rừng",
      "Đấu Sĩ"
    ],
    "hp": 950,
    "ad": 50,
    "as": 0.6,
    "armor": 45,
    "mr": 45,
    "range": 1,
    "mana": [
      30,
      90
    ],
    "ability": {
      "name": "Tiếng Gầm Chiến Thắng",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_alistar/skins/base/images/tft18_alistar_splash_tile_40.png",
      "damageType": "magic",
      "description": "Gầm thét, hồi lại (theo Máu & SMPT) Máu, thanh tẩy hiệu ứng khống chế, và hồi (theo SMPT) Máu cho 2 đồng minh có phần trăm Máu thấp nhất. Sau đó nện vào mục tiêu hiện tại, gây (theo SMPT) sát thương phép và làm choáng chúng trong thời gian ngắn.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "950 / 1710 / 3078"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "50 / 75 / 113"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "30 / 90"
        }
      ]
    }
  },
  {
    "id": "DA_18_Caitlyn",
    "name": "Caitlyn",
    "nameEn": "Caitlyn",
    "cost": 2,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_caitlyn/skins/base/images/tft18_caitlyn_splash_tile_30.png",
    "traits": [
      "Tiên Hắc Ám",
      "Thợ Săn"
    ],
    "hp": 550,
    "ad": 50,
    "as": 0.7,
    "armor": 30,
    "mr": 30,
    "range": 4,
    "mana": [
      0,
      3
    ],
    "ability": {
      "name": "Thiện Xạ",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_caitlyn/skins/base/images/tft18_caitlyn_splash_tile_30.png",
      "damageType": "physical",
      "description": "Nội Tại: Mỗi đòn đánh thứ ba được thay thế bằng phát bắn Thiện Xạ gây (theo SMCK & SMPT) sát thương vật lý.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "550 / 990 / 1782"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "50 / 75 / 113"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 3"
        }
      ]
    }
  },
  {
    "id": "DA_Gromp18_AP",
    "name": "Cóc Thành Tinh",
    "nameEn": "Gromp",
    "cost": 2,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_gromp/skins/base/images/t_18_gromp_teamplannersplash.png",
    "traits": [
      "Quái Rừng",
      "Thích Ứng"
    ],
    "hp": 550,
    "ad": 30,
    "as": 0.7,
    "armor": 30,
    "mr": 30,
    "range": 4,
    "mana": [
      0,
      45
    ],
    "ability": {
      "name": "Bong Bóng Ợ Hơi",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_gromp/skins/base/images/t_18_gromp_teamplannersplash.png",
      "damageType": "magic",
      "description": "Thích Ứng (theo SMPT): Phun ra một bong bóng độc hại về phía mục tiêu hiện tại, phát nổ khi trúng kẻ địch đầu tiên, gây (theo SMPT) sát thương phép. Kẻ địch trong bán kính 1 ô quanh vụ nổ chịu (theo SMPT) sát thương phép theo thời gian. Thích Ứng (theo SMCK): Làm chậm mạnh mục tiêu. Bùa Tím: Định kỳ, Cóc Thành Tinh Gromp nhận Sức Mạnh Phép Thuật.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "550 / 990 / 1782"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "30 / 45 / 68"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 45"
        }
      ]
    }
  },
  {
    "id": "DA_Scuttlecrab18",
    "name": "Cua Kỳ Cục",
    "nameEn": "Scuttlecrab",
    "cost": 2,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_scuttlecrab/skins/base/images/t_18_scuttlecrab_teamplannersplash.png",
    "traits": [
      "Quái Rừng",
      "Dũng Sĩ"
    ],
    "hp": 950,
    "ad": 50,
    "as": 0.65,
    "armor": 45,
    "mr": 45,
    "range": 1,
    "mana": [
      40,
      100
    ],
    "ability": {
      "name": "Bạn Hiểu Mà Đúng Không?",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_scuttlecrab/skins/base/images/t_18_scuttlecrab_teamplannersplash.png",
      "damageType": "physical",
      "description": "Nội Tại: Đòn đánh được thay thế bằng một điệu nhảy gây (theo SMCK) sát thương vật lý lên tất cả kẻ địch liền kề. Kích Hoạt: Chui xuống đất, nhận Chống Chịu trong thời gian ngắn và hồi (theo SMPT) Máu trong suốt thời gian này. Bùa Xanh Lá: Khi đồng minh xuống dưới Máu, họ hồi lại Máu tối đa.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "950 / 1710 / 3078"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "50 / 75 / 113"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "40 / 100"
        }
      ]
    }
  },
  {
    "id": "DA_18_Elise",
    "name": "Elise",
    "nameEn": "Elise",
    "cost": 2,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_elise/skins/base/images/tft18_elise_splash_tile_24.png",
    "traits": [
      "Tiên Hắc Ám",
      "Tiên Phong"
    ],
    "hp": 900,
    "ad": 20,
    "as": 0.65,
    "armor": 45,
    "mr": 45,
    "range": 1,
    "mana": [
      20,
      70
    ],
    "ability": {
      "name": "Nữ Hoàng Nhền Nhện",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_elise/skins/base/images/tft18_elise_splash_tile_24.png",
      "damageType": "magic",
      "description": "Hóa thành nhện và nhận Máu tối đa. Đòn đánh trong Dạng Nhện gây (theo SMPT) sát thương phép cộng thêm và hồi (theo SMPT) Máu. Các lần tung chiêu tiếp theo nhận Tốc Độ Đánh giảm dần trong thời gian ngắn.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "900 / 1620 / 2916"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "20 / 30 / 45"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "20 / 70"
        }
      ]
    }
  },
  {
    "id": "DA_18_Kayle",
    "name": "Kayle",
    "nameEn": "Kayle",
    "cost": 2,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_kayle/skins/base/images/tft18_kayle_splash_tile_42.png",
    "traits": [
      "Mặt Trời",
      "Liên Kích"
    ],
    "hp": 550,
    "ad": 45,
    "as": 0.75,
    "armor": 30,
    "mr": 30,
    "range": 4,
    "mana": [
      0,
      0
    ],
    "ability": {
      "name": "Phán Quyết Mặt Trời",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_kayle/skins/base/images/tft18_kayle_splash_tile_42.png",
      "damageType": "magic",
      "description": "Nội Tại: Kayle thăng hoa dựa trên cấp sao của mình, cho cô các hiệu ứng thưởng cộng dồn. Thăng Hoa 1: Đòn đánh gây (theo SMPT) sát thương phép cộng thêm. Thăng Hoa 2: Đòn đánh gây Cào Xé lên kẻ địch trong thời gian ngắn. Thăng Hoa 3: Đòn đánh phóng ra sóng năng lượng, gây (theo SMPT) sát thương phép lên tất cả các đơn vị khác trúng đòn. Thăng Hoa 4: Nhận tầm đánh vô hạn. Mỗi đợt sóng thứ sẽ lớn hơn nhiều. Cào Xé: Giảm Kháng Phép",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "550 / 990 / 1782"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "45 / 68 / 101"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 0"
        }
      ]
    }
  },
  {
    "id": "DA_18_LeBlanc",
    "name": "LeBlanc",
    "nameEn": "LeBlanc",
    "cost": 2,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_leblanc/skins/base/images/tft18_leblanc_splash_tile_5.png",
    "traits": [
      "Thần Rừng",
      "Thuật Sư"
    ],
    "hp": 550,
    "ad": 30,
    "as": 0.7,
    "armor": 30,
    "mr": 30,
    "range": 4,
    "mana": [
      0,
      40
    ],
    "ability": {
      "name": "Ảo Ảnh",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_leblanc/skins/base/images/tft18_leblanc_splash_tile_5.png",
      "damageType": "magic",
      "description": "Nội Tại: Sau giao tranh người chơi, LeBlanc mạnh nhất của bạn có cơ hội tạo ra 1 bản sao của một đồng minh trên bàn của bạn, tăng thêm cho mỗi lần hạ gục. Kích Hoạt: Phóng 1 ảo ảnh vào mục tiêu hiện tại, gây (theo SMPT) sát thương phép và (theo SMPT) sát thương lên những kẻ địch liền kề.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "550 / 990 / 1782"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "30 / 45 / 68"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 40"
        }
      ]
    }
  },
  {
    "id": "DA_18_Sejuani",
    "name": "Sejuani",
    "nameEn": "Sejuani",
    "cost": 2,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_sejuani/skins/base/images/tft18_sejuani_splash_tile_26.png",
    "traits": [
      "Mặt Trời",
      "Dũng Sĩ"
    ],
    "hp": 900,
    "ad": 50,
    "as": 0.6,
    "armor": 45,
    "mr": 45,
    "range": 1,
    "mana": [
      40,
      100
    ],
    "ability": {
      "name": "Mặt Trời Thịnh Nộ",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_sejuani/skins/base/images/tft18_sejuani_splash_tile_26.png",
      "damageType": "magic",
      "description": "Nhận (theo Máu & SMPT) Lá Chắn trong thời gian ngắn. Sau đó, quét theo hình nón gây (theo SMPT) sát thương phép và tấn công theo một đường thẳng, gây (theo SMPT) sát thương phép lên những kẻ địch trúng chiêu.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "900 / 1620 / 2916"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "50 / 75 / 113"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "40 / 100"
        }
      ]
    }
  },
  {
    "id": "DA_18_Shen",
    "name": "Shen",
    "nameEn": "Shen",
    "cost": 2,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_shen/skins/base/images/tft18_shen_splash_tile_16.png",
    "traits": [
      "Hỏa Ngục",
      "Vệ Quân"
    ],
    "hp": 900,
    "ad": 50,
    "as": 0.65,
    "armor": 45,
    "mr": 45,
    "range": 1,
    "mana": [
      30,
      90
    ],
    "ability": {
      "name": "Lá Chắn Kiếm Khí",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_shen/skins/base/images/tft18_shen_splash_tile_16.png",
      "damageType": "magic",
      "description": "Trao (theo SMPT) Lá Chắn cho Shen và (theo SMPT) Lá Chắn cho 1 đồng minh đã chịu sát thương gần đó trong thời gian ngắn. đòn đánh tiếp theo của cả hai được tăng Tốc Độ Đánh và gây (theo SMPT) sát thương phép cộng thêm.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "900 / 1620 / 2916"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "50 / 75 / 113"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "30 / 90"
        }
      ]
    }
  },
  {
    "id": "DA_Murkwolf18",
    "name": "Sói Hắc Ám",
    "nameEn": "Murkwolf",
    "cost": 2,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_murkwolf/skins/base/images/t_18_murkwolf_teamplannersplash.png",
    "traits": [
      "Quái Rừng",
      "Tàn Phá"
    ],
    "hp": 700,
    "ad": 50,
    "as": 0.75,
    "armor": 40,
    "mr": 40,
    "range": 1,
    "mana": [
      0,
      40
    ],
    "ability": {
      "name": "Vuốt Xé",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_murkwolf/skins/base/images/t_18_murkwolf_teamplannersplash.png",
      "damageType": "physical",
      "description": "Nhảy đến kẻ địch thấp Máu nhất trong phạm vi lân cận và gây (theo SMCK & SMPT) sát thương vật lý. đòn đánh tiếp theo được tăng Tốc Độ Đánh và gây (theo SMCK) sát thương vật lý cộng thêm. Bùa Xám: Nhận thêm Chuẩn Xác và Tỉ Lệ Chí Mạng, tăng lên tối đa dựa trên Máu đã mất.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "700 / 1260 / 2268"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "50 / 75 / 113"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 40"
        }
      ]
    }
  },
  {
    "id": "DA_18_Teemo",
    "name": "Teemo",
    "nameEn": "Teemo",
    "cost": 2,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_teemo/skins/base/images/tft18_teemo_splash_tile_0.png",
    "traits": [
      "Tinh Nghịch",
      "Thuật Sĩ"
    ],
    "hp": 550,
    "ad": 35,
    "as": 0.75,
    "armor": 30,
    "mr": 30,
    "range": 4,
    "mana": [
      0,
      50
    ],
    "ability": {
      "name": "Nấm Nhỏ Nấm To",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_teemo/skins/base/images/tft18_teemo_splash_tile_0.png",
      "damageType": "magic",
      "description": "Ném 2 cụm nấm gây (theo SMPT) sát thương phép lên kẻ địch gần nhất. Sau đó ném 1 cây nấm khổng lồ gây (theo SMPT) sát thương phép lên mục tiêu. Mỗi lần thi triển có cơ hội tìm thêm một cây nấm có thể thu thập để nhận hiệu ứng thưởng. Đỏ: Lượt Đổi (Nấm Đỏ Đã Nhận: ) Xanh Lá: Máu Linh Thú (Nấm Xanh Lá Đã Nhận: ) Vàng: XP (Nấm Vàng Đã Nhận: )",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "550 / 990 / 1782"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "35 / 53 / 79"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 50"
        }
      ]
    }
  },
  {
    "id": "DA_18_Warwick",
    "name": "Warwick",
    "nameEn": "Warwick",
    "cost": 2,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_warwick/skins/base/images/tft18_warwick_splash_tile_35.png",
    "traits": [
      "Gai Đen",
      "Tàn Phá"
    ],
    "hp": 750,
    "ad": 45,
    "as": 0.75,
    "armor": 45,
    "mr": 45,
    "range": 1,
    "mana": [
      0,
      40
    ],
    "ability": {
      "name": "Cắn Xé",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_warwick/skins/base/images/tft18_warwick_splash_tile_35.png",
      "damageType": "physical",
      "description": "Cắn mục tiêu hiện tại, gây (theo SMCK) sát thương vật lý và hồi máu bằng (theo SMPT) lượng sát thương gây ra. Nhận Tốc Độ Đánh cho đến hết giao tranh.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "750 / 1350 / 2430"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "45 / 68 / 101"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 40"
        }
      ]
    }
  },
  {
    "id": "DA_18_Yunara",
    "name": "Yunara",
    "nameEn": "Yunara",
    "cost": 2,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_yunara/skins/base/images/tft18_yunara_splash_tile_0.png",
    "traits": [
      "Hoa Linh",
      "Đao Phủ"
    ],
    "hp": 550,
    "ad": 42,
    "as": 0.75,
    "armor": 30,
    "mr": 30,
    "range": 4,
    "mana": [
      0,
      35
    ],
    "ability": {
      "name": "Kết Linh Thành Châu",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_yunara/skins/base/images/tft18_yunara_splash_tile_0.png",
      "damageType": "physical",
      "description": "Lướt và phóng một quả cầu vào mục tiêu hiện tại, gây (theo SMCK & SMPT) sát thương vật lý và tách ra, gây (theo SMCK & SMPT) sát thương vật lý lên kẻ địch ở gần.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "550 / 990 / 1782"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "42 / 63 / 95"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 35"
        }
      ]
    }
  },
  {
    "id": "DA_18_Azir",
    "name": "Azir",
    "nameEn": "Azir",
    "cost": 3,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_azir/skins/base/images/tft18_azir_splash_tile_5.png",
    "traits": [
      "Gai Đen",
      "Đao Phủ",
      "Triệu Hồi"
    ],
    "hp": 650,
    "ad": 30,
    "as": 0.75,
    "armor": 35,
    "mr": 35,
    "range": 4,
    "mana": [
      0,
      35
    ],
    "ability": {
      "name": "Trỗi Dậy!",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_azir/skins/base/images/tft18_azir_splash_tile_5.png",
      "damageType": "magic",
      "description": "Nhận Tốc Độ Đánh và triệu hồi lính cát trong đòn đánh tiếp theo. Những đòn đánh này được thay thế bằng các mệnh lệnh, chỉ huy binh sĩ gây (theo SMPT) sát thương phép mỗi đòn đánh.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "650 / 1170 / 2106"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "30 / 45 / 68"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 35"
        }
      ]
    }
  },
  {
    "id": "DA_18_Cassiopeia",
    "name": "Cassiopeia",
    "nameEn": "Cassiopeia",
    "cost": 3,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_cassiopeia/skins/base/images/tft18_cassiopeia_splash_tile_18.png",
    "traits": [
      "Tiên Hắc Ám",
      "Thuật Sư"
    ],
    "hp": 650,
    "ad": 30,
    "as": 0.75,
    "armor": 35,
    "mr": 35,
    "range": 4,
    "mana": [
      0,
      30
    ],
    "ability": {
      "name": "Vụ Nổ Độc Hại",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_cassiopeia/skins/base/images/tft18_cassiopeia_splash_tile_18.png",
      "damageType": "magic",
      "description": "Hạ độc mục tiêu và kẻ địch gần nhất chưa trúng độc, gây (theo SMPT) sát thương phép trong thời gian ngắn. Độc có thể cộng dồn.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "650 / 1170 / 2106"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "30 / 45 / 68"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 30"
        }
      ]
    }
  },
  {
    "id": "DA_CrimsonRaptor18",
    "name": "Chim Mẹ",
    "nameEn": "Mama Beak",
    "cost": 3,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_raptor/skins/base/images/t_18_crimsonraptor_teamplannersplash.png",
    "traits": [
      "Quái Rừng",
      "Triệu Hồi",
      "Liên Kích"
    ],
    "hp": 650,
    "ad": 60,
    "as": 0.75,
    "armor": 35,
    "mr": 35,
    "range": 4,
    "mana": [
      20,
      60
    ],
    "ability": {
      "name": "Gia Đình Chim Biến Dị",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_raptor/skins/base/images/t_18_crimsonraptor_teamplannersplash.png",
      "damageType": "physical",
      "description": "Triệu hồi 4 Chim Non không thể bị chọn làm mục tiêu gần đó trong (theo SMPT) giây. Mỗi khi Chim Mẹ tấn công, Chim Non cũng tấn công mục tiêu đó, gây (theo SMCK) sát thương vật lý. Bùa Cam: Gây sát thương vật lý sẽ giảm Giáp của kẻ địch.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "650 / 1170 / 2106"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "60 / 90 / 135"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "20 / 60"
        }
      ]
    }
  },
  {
    "id": "DA_18_Diana",
    "name": "Diana",
    "nameEn": "Diana",
    "cost": 3,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_diana/skins/base/images/tft18_diana_splash_tile_0.png",
    "traits": [
      "Mặt Trăng",
      "Tàn Phá",
      "Tiên Phong"
    ],
    "hp": 850,
    "ad": 30,
    "as": 0.8,
    "armor": 50,
    "mr": 50,
    "range": 1,
    "mana": [
      0,
      40
    ],
    "ability": {
      "name": "Lá Chắn Nhợt Nhạt",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_diana/skins/base/images/tft18_diana_splash_tile_0.png",
      "damageType": "magic",
      "description": "Nhận lá chắn trong thời gian ngắn và phóng ra cầu ánh trăng tỏa ra kẻ địch trong phạm vi 2 ô, mỗi quả cầu gây (theo SMPT) sát thương phép.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "850 / 1530 / 2754"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "30 / 45 / 68"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 40"
        }
      ]
    }
  },
  {
    "id": "DA_Fiddlesticks18",
    "name": "Fiddlesticks",
    "nameEn": "Fiddlesticks",
    "cost": 3,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_fiddlesticks/skins/base/images/tft18_fiddlesticks_splash_tile_46.png",
    "traits": [
      "Thực Vật",
      "Vệ Quân",
      "Thuật Sư"
    ],
    "hp": 1000,
    "ad": 50,
    "as": 0.65,
    "armor": 55,
    "mr": 55,
    "range": 1,
    "mana": [
      30,
      90
    ],
    "ability": {
      "name": "Thu Hoạch",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_fiddlesticks/skins/base/images/tft18_fiddlesticks_splash_tile_46.png",
      "damageType": "magic",
      "description": "Giảm Kháng Phép của kẻ địch gần nhất. Sau đó hút sinh lực từ chúng trong thời gian ngắn, hồi (theo SMPT) Máu và gây (theo SMPT) sát thương phép lên mỗi mục tiêu trong suốt thời gian hiệu lực.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "1000 / 1800 / 3240"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "50 / 75 / 113"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "30 / 90"
        }
      ]
    }
  },
  {
    "id": "DA_18_Hecarim",
    "name": "Hecarim",
    "nameEn": "Hecarim",
    "cost": 3,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_hecarim/skins/base/images/tft18_hecarim_splash_tile_5.png",
    "traits": [
      "Thần Rừng",
      "Tiên Phong"
    ],
    "hp": 1100,
    "ad": 50,
    "as": 0.65,
    "armor": 50,
    "mr": 50,
    "range": 1,
    "mana": [
      50,
      110
    ],
    "ability": {
      "name": "Nhiếp Hồn Trận",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_hecarim/skins/base/images/tft18_hecarim_splash_tile_5.png",
      "damageType": "magic",
      "description": "Nhận Giáp và Kháng Phép trong 3 giây và hồi lại (theo SMPT) Máu trong thời gian hiệu lực. Phóng các kỵ sĩ hồn ma về phía kẻ địch gần nhất, gây (theo SMPT) sát thương phép và Làm Choáng chúng trong thời gian ngắn.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "1100 / 1980 / 3564"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "50 / 75 / 113"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "50 / 110"
        }
      ]
    }
  },
  {
    "id": "DA_18_KhaZix",
    "name": "Kha'Zix",
    "nameEn": "Kha'Zix",
    "cost": 3,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_khazix/skins/base/images/tft18_khazix_splash_tile_0.png",
    "traits": [
      "Khắc Tinh"
    ],
    "hp": 950,
    "ad": 40,
    "as": 0.85,
    "armor": 55,
    "mr": 55,
    "range": 1,
    "mana": [
      0,
      25
    ],
    "ability": {
      "name": "Nếm Mùi Sợ Hãi",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_khazix/skins/base/images/tft18_khazix_splash_tile_0.png",
      "damageType": "magic",
      "description": "Nhảy tới kẻ địch ở xa nhất trong phạm vi lân cận, gây (theo SMPT) sát thương phép. Nếu kẻ địch không có đồng minh liền kề, thay vào đó, gây (theo SMPT) sát thương phép và nhận năng lượng.{Augment.Variant.RivalsAugment.AbilityTooltip}",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "950 / 1710 / 3078"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "40 / 60 / 90"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 25"
        }
      ]
    }
  },
  {
    "id": "DA_KogMaw18_AD",
    "name": "Kog'Maw",
    "nameEn": "Kog'Maw",
    "cost": 3,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_kogmaw/skins/base/images/tft18_kogmaw_splash_tile_3.png",
    "traits": [
      "Ăn Mòn",
      "Thích Ứng",
      "Thuật Sĩ"
    ],
    "hp": 650,
    "ad": 40,
    "as": 0.8,
    "armor": 35,
    "mr": 35,
    "range": 4,
    "mana": [
      15,
      55
    ],
    "ability": {
      "name": "Đạn Pháo Oanh Tạc",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_kogmaw/skins/base/images/tft18_kogmaw_splash_tile_3.png",
      "damageType": "physical",
      "description": "Thích Ứng (theo SMCK): Phóng axit vào mục tiêu và kẻ địch gần nhất còn lại, gây (theo SMCK & SMPT) sát thương vật lý. Kẻ địch dưới Máu tối đa sẽ nhận (theo SMCK & SMPT) sát thương vật lý. Thích Ứng(theo SMPT): Gây sát thương theo thời gian lên kẻ địch.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "650 / 1170 / 2106"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "40 / 60 / 90"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "15 / 55"
        }
      ]
    }
  },
  {
    "id": "DA_18_MasterYi_AD",
    "name": "Master Yi",
    "nameEn": "Master Yi",
    "cost": 3,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_masteryi/skins/base/images/tft18_masteryi_splash_tile_52.png",
    "traits": [
      "Hoa Linh",
      "Thích Ứng"
    ],
    "hp": 850,
    "ad": 63,
    "as": 0.8,
    "armor": 55,
    "mr": 55,
    "range": 1,
    "mana": [
      0,
      3
    ],
    "ability": {
      "name": "Võ Thuật Wuju",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_masteryi/skins/base/images/tft18_masteryi_splash_tile_52.png",
      "damageType": "magic",
      "description": "Nội Tại: Mỗi đòn đánh thứ 3 là một cú Chém Đôi. Tham gia hạ gục sẽ tăng tốc độ di chuyển. Thích Ứng (theo SMCK): Cú Chém Đôi cho (theo SMPT) Tốc Độ Đánh cộng dồn. Thích Ứng (theo SMPT): Cú Chém Đôi gây sát thương cộng thêm và hồi máu.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "850 / 1530 / 2754"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "63 / 95 / 142"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 3"
        }
      ]
    }
  },
  {
    "id": "DA_Krug18",
    "name": "Quái Đá Krug",
    "nameEn": "Krug",
    "cost": 3,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_krug/skins/base/images/t_18_krug_teamplannersplash.png",
    "traits": [
      "Quái Rừng",
      "Đấu Sĩ"
    ],
    "hp": 1100,
    "ad": 55,
    "as": 0.6,
    "armor": 40,
    "mr": 40,
    "range": 1,
    "mana": [
      80,
      135
    ],
    "ability": {
      "name": "Sức Mạnh Của Đá",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_krug/skins/base/images/t_18_krug_teamplannersplash.png",
      "damageType": "magic",
      "description": "Nội Tại: Khi hy sinh, tách thành 2 Quái Đá Nhỏ với (theo Máu) Máu, lập tức khiêu khích và buộc kẻ địch phải tấn công chúng. Kích Hoạt: Nhận (theo SMPT) Máu tối đa, sau đó lăn vào mục tiêu, gây (theo SMCK & Máu) sát thương. Bùa Đá Phiến: Khi hy sinh, Quái Đá và Quái Đá Nhỏ tạo Lá Chắn cho đồng minh bằng Máu tối đa.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "1100 / 1980 / 3564"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "55 / 83 / 124"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "80 / 135"
        }
      ]
    }
  },
  {
    "id": "DA_18_Rammus",
    "name": "Rammus",
    "nameEn": "Rammus",
    "cost": 3,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_rammus/skins/base/images/tft18_rammus_splash_tile_26.png",
    "traits": [
      "Tinh Nghịch",
      "Vệ Quân"
    ],
    "hp": 1100,
    "ad": 50,
    "as": 0.6,
    "armor": 50,
    "mr": 50,
    "range": 1,
    "mana": [
      30,
      80
    ],
    "ability": {
      "name": "Thế Thủ",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_rammus/skins/base/images/tft18_rammus_splash_tile_26.png",
      "damageType": "physical",
      "description": "Khiêu khích, buộc kẻ địch tấn công tướng này. trong thời gian ngắn, nhận (theo SMPT) Lá Chắn cùng Giáp và Kháng Phép. Khi Lá Chắn vỡ, gây (theo Giáp & Kháng Phép) sát thương vật lý lên kẻ địch trong phạm vi lân cận.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "1100 / 1980 / 3564"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "50 / 75 / 113"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "30 / 80"
        }
      ]
    }
  },
  {
    "id": "DA_18_Rengar",
    "name": "Rengar",
    "nameEn": "Rengar",
    "cost": 3,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_rengar/skins/base/images/tft18_rengar_splash_tile_0.png",
    "traits": [
      "Khắc Tinh"
    ],
    "hp": 900,
    "ad": 60,
    "as": 0.75,
    "armor": 55,
    "mr": 55,
    "range": 1,
    "mana": [
      10,
      50
    ],
    "ability": {
      "name": "Tàn Ác",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_rengar/skins/base/images/tft18_rengar_splash_tile_0.png",
      "damageType": "physical",
      "description": "Nhảy tới kẻ địch có phần trăm Máu thấp nhất trong phạm vi lân cận và đâm chúng, gây (theo SMCK) sát thương vật lý. Sau đó hồi (theo SMPT) máu, tăng lên tối đa (theo SMPT) dựa trên lượng Máu đã mất của họ.{Augment.Variant.RivalsAugment.AbilityTooltip}",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "900 / 1620 / 2916"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "60 / 90 / 135"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "10 / 50"
        }
      ]
    }
  },
  {
    "id": "DA_18_Tristana",
    "name": "Tristana",
    "nameEn": "Tristana",
    "cost": 3,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_tristana/skins/base/images/tft18_tristana_splash_tile_61.png",
    "traits": [
      "Tiên Linh",
      "Tinh Nghịch",
      "Thợ Săn"
    ],
    "hp": 650,
    "ad": 55,
    "as": 0.75,
    "armor": 35,
    "mr": 35,
    "range": 4,
    "mana": [
      0,
      50
    ],
    "ability": {
      "name": "Bọc Thuốc Súng",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_tristana/hud/icons2d/tft18_tristana_e.png",
      "damageType": "physical",
      "description": "Gắn một bọc thuốc súng lên mục tiêu, tồn tại trong thời gian ngắn. Khi kích hoạt, nhận tầm đánh vô hạn và (theo SMPT) Tốc Độ Đánh. Sau khi hết thời gian, bọc thuốc súng phát nổ và chia đều sát thương lên tất cả kẻ địch trong phạm vi 2 ô, gây (theo SMCK) sát thương vật lý + (theo SMCK) với mỗi đòn đánh trong lúc thi triển. Nếu kẻ địch đang dính bọc thuốc súng bị hạ gục, bọc thuốc súng sẽ gắn lên mục tiêu mới của Tristana.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "650 / 1170 / 2106"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "55 / 83 / 124"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 50"
        }
      ]
    }
  },
  {
    "id": "DA_Vi18",
    "name": "Vi",
    "nameEn": "Vi",
    "cost": 3,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_vi/skins/base/images/tft18_vi_splash_tile_39.png",
    "traits": [
      "Nguyên Sinh",
      "Dũng Sĩ"
    ],
    "hp": 1100,
    "ad": 45,
    "as": 0.75,
    "armor": 50,
    "mr": 50,
    "range": 1,
    "mana": [
      0,
      60
    ],
    "ability": {
      "name": "Nắm Đấm Cuồng Nộ",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_vi/skins/base/images/tft18_vi_splash_tile_39.png",
      "damageType": "utility",
      "description": "Nội Tại: Khi tung đòn đánh, hồi lại (theo Máu) Máu. Kích Hoạt: Phát ra một tiếng gầm nguyên thủy, hồi lại (theo SMPT) Máu. Sau đó nhận Tốc Độ Đánh, Chống Chịu, và trở nên không thể cản phá trong thời gian ngắn.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "1100 / 1980 / 3564"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "45 / 68 / 101"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 60"
        }
      ]
    }
  },
  {
    "id": "DA_18_Ahri",
    "name": "Ahri",
    "nameEn": "Ahri",
    "cost": 4,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_ahri/skins/base/images/tft18_ahri_splash_tile_27.png",
    "traits": [
      "Hoa Linh",
      "Thuật Sư"
    ],
    "hp": 850,
    "ad": 40,
    "as": 0.8,
    "armor": 40,
    "mr": 40,
    "range": 4,
    "mana": [
      20,
      100
    ],
    "ability": {
      "name": "Tinh Linh Cầu",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_ahri/skins/base/images/tft18_ahri_splash_tile_27.png",
      "damageType": "magic",
      "description": "Phóng một quả cầu linh hồn vào khu vực trong phạm vi lân cận có nhiều kẻ địch xung quanh nhất. Quả cầu gây (theo SMPT) sát thương phép lên kẻ địch trong bán kính ô, giảm đi mỗi ô cách xa tâm chấn.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "850 / 1530 / 2754"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "40 / 60 / 90"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "20 / 100"
        }
      ]
    }
  },
  {
    "id": "DA_Amumu18",
    "name": "Amumu",
    "nameEn": "Amumu",
    "cost": 4,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_amumu/skins/base/images/tft18_amumu_splash_tile_17.png",
    "traits": [
      "Hỏa Ngục",
      "Dũng Sĩ"
    ],
    "hp": 1300,
    "ad": 70,
    "as": 0.7,
    "armor": 60,
    "mr": 60,
    "range": 1,
    "mana": [
      30,
      125
    ],
    "ability": {
      "name": "Giận Dữ",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_amumu/skins/base/images/tft18_amumu_splash_tile_17.png",
      "damageType": "magic",
      "description": "Nội Tại: Định kỳ, hồi lại (theo SMPT & Máu) Máu và gây (theo SMPT) sát thương phép lên kẻ địch trong phạm vi lân cận. Kích Hoạt: Gây (theo SMPT) sát thương phép lên kẻ địch trong phạm vi lân cận và Làm Choáng chúng trong thời gian ngắn, tăng thành giây nếu mục tiêu đang bị Thiêu Đốt. Thiêu Đốt: Gây sát thương chuẩn mỗi giây theo Máu tối đa của mục tiêu.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "1300 / 2340 / 4212"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "70 / 105 / 158"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "30 / 125"
        }
      ]
    }
  },
  {
    "id": "DA_18_Aphelios",
    "name": "Aphelios",
    "nameEn": "Aphelios",
    "cost": 4,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_aphelios/skins/base/images/tft18_aphelios_splash_tile_0.png",
    "traits": [
      "Mặt Trăng",
      "Liên Kích"
    ],
    "hp": 850,
    "ad": 60,
    "as": 0.8,
    "armor": 40,
    "mr": 40,
    "range": 4,
    "mana": [
      20,
      70
    ],
    "ability": {
      "name": "Xung Kích Ánh Trăng",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_aphelios/skins/base/images/tft18_aphelios_splash_tile_0.png",
      "damageType": "physical",
      "description": "Trang bị Súng Huyết Tinh và quét mục tiêu (theo Tốc Đánh) lần trong thời gian ngắn, mỗi lần gây (theo SMCK) sát thương vật lý. Sau khi đợt tấn công kết thúc, bắn ra một luồng năng lượng gây (theo SMCK & SMPT) sát thương vật lý, chia đều cho tất cả kẻ địch trong bán kính 2 Ô.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "850 / 1530 / 2754"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "60 / 90 / 135"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "20 / 70"
        }
      ]
    }
  },
  {
    "id": "DA_Brambleback18",
    "name": "Bụi Gai Đỏ",
    "nameEn": "Brambleback",
    "cost": 4,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_brambleback/skins/base/images/t_18_brambleback_teamplannersplash.png",
    "traits": [
      "Quái Rừng",
      "Tàn Phá"
    ],
    "hp": 1100,
    "ad": 120,
    "as": 0.55,
    "armor": 65,
    "mr": 65,
    "range": 1,
    "mana": [
      0,
      40
    ],
    "ability": {
      "name": "Cuồng Nộ Rực Lửa",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_brambleback/skins/base/images/t_18_brambleback_teamplannersplash.png",
      "damageType": "physical",
      "description": "Nội Tại: Khi mục tiêu bị hạ gục, nhảy tới mục tiêu tiếp theo, gây (theo SMCK) sát thương vật lý. Kích Hoạt: Nhận thêm Sức Mạnh Công Kích trong thời gian ngắn. Trong thời gian này, bỏ qua (theo SMPT) Giáp. Bùa Đỏ: Đòn đánh áp dụng Thiêu Đốt lên kẻ địch và hồi Máu tối đa cho Bụi Gai Đỏ.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "1100 / 1980 / 3564"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "120 / 180 / 270"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 40"
        }
      ]
    }
  },
  {
    "id": "DA_18_Ezreal",
    "name": "Ezreal",
    "nameEn": "Ezreal",
    "cost": 4,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_ezreal/skins/base/images/tft18_ezreal_splash_tile_1.png",
    "traits": [
      "Thần Rừng",
      "Đao Phủ"
    ],
    "hp": 850,
    "ad": 45,
    "as": 0.75,
    "armor": 40,
    "mr": 40,
    "range": 4,
    "mana": [
      0,
      30
    ],
    "ability": {
      "name": "Loạn Chiến Rừng Thẳm",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_ezreal/skins/base/images/tft18_ezreal_splash_tile_1.png",
      "damageType": "physical",
      "description": "Dịch chuyển tránh xa mục tiêu hiện tại, gây (theo SMCK) sát thương vật lý lên kẻ đó và nhận (theo SMPT) Tốc Độ Đánh. Mỗi lần thi triển thứ 4 sẽ tiêu hao Tốc Độ Đánh nhận được từ Loạn Chiến Rừng Thẳm và bắn ra một luồng năng lượng xuyên qua khu vực đông kẻ địch nhất, gây (theo SMCK) sát thương vật lý, giảm đi với mỗi kẻ địch bị xuyên qua.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "850 / 1530 / 2754"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "45 / 68 / 101"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 30"
        }
      ]
    }
  },
  {
    "id": "DA_18_Lillia",
    "name": "Lillia",
    "nameEn": "Lillia",
    "cost": 4,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_lillia/skins/base/images/tft18_lillia_splash_tile_28.png",
    "traits": [
      "Tiên Linh",
      "Vệ Quân"
    ],
    "hp": 1300,
    "ad": 40,
    "as": 0.65,
    "armor": 60,
    "mr": 60,
    "range": 1,
    "mana": [
      40,
      140
    ],
    "ability": {
      "name": "Khúc Ru Rừng Thẳm",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_lillia/skins/base/images/tft18_lillia_splash_tile_28.png",
      "damageType": "magic",
      "description": "Hồi lại (theo SMPT) Máu và phóng cánh bướm vào các kẻ địch gần đó. Kẻ địch trúng chiêu chịu (theo SMPT) sát thương phép và rơi vào giấc Ngủ trong thời gian ngắn. Nếu kẻ địch nhận sát thương, chúng sẽ tỉnh dậy và chịu thêm sát thương phép bằng Máu tối đa.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "1300 / 2340 / 4212"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "40 / 60 / 90"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "40 / 140"
        }
      ]
    }
  },
  {
    "id": "DA_18_Malphite",
    "name": "Malphite",
    "nameEn": "Malphite",
    "cost": 4,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_malphite/skins/base/images/tft18_malphite_splash_tile_27.png",
    "traits": [
      "Gai Đen",
      "Cự Thạch"
    ],
    "hp": 1300,
    "ad": 70,
    "as": 0.55,
    "armor": 70,
    "mr": 70,
    "range": 1,
    "mana": [
      30,
      80
    ],
    "ability": {
      "name": "Vỏ Cây Hóa Đá",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_malphite/skins/base/images/tft18_malphite_splash_tile_27.png",
      "damageType": "magic",
      "description": "Nhận (theo SMPT) Lá Chắn trong thời gian ngắn và trở nên hóa đá. Khi lá chắn vỡ, giải phóng một làn sóng năng lượng hắc ám, gây (theo SMPT & Giáp & Kháng Phép) sát thương phép lên các kẻ địch trong phạm vi lân cận.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "1300 / 2340 / 4212"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "70 / 105 / 158"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "30 / 80"
        }
      ]
    }
  },
  {
    "id": "DA_18_Morgana",
    "name": "Morgana",
    "nameEn": "Morgana",
    "cost": 4,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_morgana/skins/base/images/tft18_morgana_splash_tile_26.png",
    "traits": [
      "Tiên Hắc Ám",
      "Thuật Sĩ"
    ],
    "hp": 1100,
    "ad": 45,
    "as": 0.75,
    "armor": 60,
    "mr": 60,
    "range": 2,
    "mana": [
      0,
      65
    ],
    "ability": {
      "name": "Lời Nguyền Tàn Úa",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_morgana/skins/base/images/tft18_morgana_splash_tile_26.png",
      "damageType": "magic",
      "description": "Nội Tại: Nhận Hút Máu Toàn Phần. Kích Hoạt: Bắn một luồng năng lượng hắc ám vào kẻ địch gần đó, gây (theo SMPT) sát thương phép và nguyền rủa chúng trong thời gian ngắn. Sau đó, tạo ra một vùng tàn úa có phạm vi Ô trong cùng khoảng thời gian, gây (theo SMPT) sát thương phép mỗi giây. Kẻ địch bị Nguyền Rủa chịu thêm (theo SMPT) sát thương cho mỗi lần bị nguyền.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "1100 / 1980 / 3564"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "45 / 68 / 101"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 65"
        }
      ]
    }
  },
  {
    "id": "DA_Sentinel18",
    "name": "Người Đá",
    "nameEn": "Sentinel",
    "cost": 4,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_sentinel/skins/base/images/t_18_sentinel_teamplannersplash.png",
    "traits": [
      "Quái Rừng",
      "Tiên Phong",
      "Thuật Sĩ"
    ],
    "hp": 1300,
    "ad": 75,
    "as": 0.6,
    "armor": 60,
    "mr": 60,
    "range": 1,
    "mana": [
      60,
      150
    ],
    "ability": {
      "name": "Sóng Xung Kích Lam",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_sentinel/skins/base/images/t_18_sentinel_teamplannersplash.png",
      "damageType": "magic",
      "description": "Nhận (theo SMPT & Máu) Lá Chắn trong thời gian ngắn. Dậm xuống mặt đất, tạo ra một vết nứt hướng về phía có nhiều kẻ địch nhất. Kẻ địch trúng chiêu sẽ bị hất tung trong chốc lát, chịu (theo SMPT) sát thương phép và bị Phá Năng Lượng. Bùa Xanh: Mỗi khi Người Đá tung chiêu, đồng minh nhận được Hồi Năng Lượng. Phá Năng Lượng: Tăng tiêu hao Năng Lượng của lần dùng Kỹ Năng tiếp theo.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "1300 / 2340 / 4212"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "75 / 113 / 169"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "60 / 150"
        }
      ]
    }
  },
  {
    "id": "DA_Nidalee18_AP",
    "name": "Nidalee",
    "nameEn": "Nidalee",
    "cost": 4,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_nidalee/skins/base/images/tft18_nidalee_splash_tile_0.png",
    "traits": [
      "Nguyên Sinh",
      "Thích Ứng"
    ],
    "hp": 850,
    "ad": 35,
    "as": 0.8,
    "armor": 30,
    "mr": 30,
    "range": 1,
    "mana": [
      0,
      45
    ],
    "ability": {
      "name": "Phóng Lao",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_nidalee/skins/base/images/tft18_nidalee_splash_tile_0.png",
      "damageType": "magic",
      "description": "Thích Ứng (theo SMPT): Nhận Tốc Độ Đánh trong đòn đánh tiếp theo. Những đòn đánh này được thay thế bằng phóng lao, gây (theo SMPT) sát thương phép. Đòn đánh thứ 3 sẽ nhắm vào kẻ địch xa nhất, có ít trang bị nhất và gây (theo SMPT) sát thương phép. Thích Ứng (theo SMCK): Biến hình thành một Sát Thủ dạng báo Cận Chiến để tấn công kẻ địch.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "850 / 1530 / 2754"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "35 / 53 / 79"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 45"
        }
      ]
    }
  },
  {
    "id": "DA_18_Sett",
    "name": "Sett",
    "nameEn": "Sett",
    "cost": 4,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_sett/skins/base/images/tft18_sett_splash_tile_38.png",
    "traits": [
      "Hoa Linh",
      "Đấu Sĩ"
    ],
    "hp": 1200,
    "ad": 80,
    "as": 0.65,
    "armor": 60,
    "mr": 60,
    "range": 1,
    "mana": [
      60,
      135
    ],
    "ability": {
      "name": "Cuồng Long Quyền",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_sett/skins/base/images/tft18_sett_splash_tile_38.png",
      "damageType": "physical",
      "description": "Nội Tại: Khi xuống dưới Máu tối đa lần đầu tiên mỗi giao tranh, nhận 100 năng lượng. Kích Hoạt: Vung tay tung một cú đấm mạnh, nhanh chóng hồi lại (theo Máu & SMPT) Máu trước khi gây (theo Máu & SMCK) sát thương vật lý theo hình nón rộng.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "1200 / 2160 / 3888"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "80 / 120 / 180"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "60 / 135"
        }
      ]
    }
  },
  {
    "id": "DA_18_Sivir",
    "name": "Sivir",
    "nameEn": "Sivir",
    "cost": 4,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_sivir/skins/base/images/tft18_sivir_splash_tile_61.png",
    "traits": [
      "Nguyên Sinh",
      "Thợ Săn"
    ],
    "hp": 850,
    "ad": 50,
    "as": 0.8,
    "armor": 40,
    "mr": 40,
    "range": 4,
    "mana": [
      0,
      40
    ],
    "ability": {
      "name": "Gươm Boomerang",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_sivir/skins/base/images/tft18_sivir_splash_tile_61.png",
      "damageType": "physical",
      "description": "Ném một phi tiêu chữ thập lớn gây (theo SMCK & SMPT) sát thương vật lý lên mục tiêu hiện tại và nảy lần giữa các kẻ địch ở gần, gây (theo SMCK & SMPT) sát thương vật lý mỗi lần nảy. Khi kỹ năng này hạ gục một kẻ địch, nảy thêm lần nữa.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "850 / 1530 / 2754"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "50 / 75 / 113"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 40"
        }
      ]
    }
  },
  {
    "id": "DA_18_Soraka",
    "name": "Soraka",
    "nameEn": "Soraka",
    "cost": 4,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_soraka/skins/base/images/tft18_soraka_splash_tile_53.png",
    "traits": [
      "Thực Vật",
      "Đao Phủ"
    ],
    "hp": 850,
    "ad": 30,
    "as": 0.75,
    "armor": 40,
    "mr": 40,
    "range": 4,
    "mana": [
      0,
      30
    ],
    "ability": {
      "name": "Vẫn Tinh",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_soraka/skins/base/images/tft18_soraka_splash_tile_53.png",
      "damageType": "magic",
      "description": "Gọi xuống 1 tinh tú vào mục tiêu hiện tại, gây (theo SMPT) sát thương phép. Nếu một tinh tú trước đó đã rơi trúng mục tiêu, gọi xuống thêm tinh tú, mỗi tinh tú gây (theo SMPT) sát thương phép.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "850 / 1530 / 2754"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "30 / 45 / 68"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 30"
        }
      ]
    }
  },
  {
    "id": "DA_18_Zyra",
    "name": "Zyra",
    "nameEn": "Zyra",
    "cost": 4,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_zyra/skins/base/images/tft18_zyra_splash_tile_0.png",
    "traits": [
      "Vườn Gai",
      "Triệu Hồi"
    ],
    "hp": 850,
    "ad": 40,
    "as": 0.75,
    "armor": 40,
    "mr": 40,
    "range": 4,
    "mana": [
      0,
      45
    ],
    "ability": {
      "name": "Sum Sê",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_zyra/skins/base/images/tft18_zyra_splash_tile_0.png",
      "damageType": "magic",
      "description": "Triệu hồi cái cây quanh chiến trường để tấn công kẻ địch gần nhất lần. Mỗi đòn đánh gây (theo SMPT) sát thương phép.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "850 / 1530 / 2754"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "40 / 60 / 90"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 45"
        }
      ]
    }
  },
  {
    "id": "DA_18_Alune",
    "name": "Alune",
    "nameEn": "Alune",
    "cost": 5,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_alune/skins/base/images/tft18_alune_splash_tile_15.png",
    "traits": [
      "Hòa Hợp",
      "Mặt Trăng",
      "Thuật Sư"
    ],
    "hp": 900,
    "ad": 40,
    "as": 0.85,
    "armor": 45,
    "mr": 45,
    "range": 4,
    "mana": [
      0,
      35
    ],
    "ability": {
      "name": "Trăng Mờ",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_alune/skins/base/images/tft18_alune_splash_tile_15.png",
      "damageType": "magic",
      "description": "Gọi mảnh trăng rơi xuống, chia đều cho kẻ địch gần nhất, gây (theo SMPT) sát thương phép với mỗi mục tiêu. Nếu trăng tròn, cả mặt trăng sẽ giáng xuống sân đấu, gây (theo SMPT) sát thương phép chia đều cho tất cả kẻ địch.",
      "scaling": [
        {
          "label": "Magic Damage",
          "values": "380 / 570 / 900"
        },
        {
          "label": "Shred Duration",
          "values": "6"
        },
        {
          "label": "Shred Percent",
          "values": "20%"
        },
        {
          "label": "Primary Magic Damage",
          "values": "160 / 240 / 380"
        }
      ]
    }
  },
  {
    "id": "DA_18_Ashe",
    "name": "Ashe",
    "nameEn": "Ashe",
    "cost": 5,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_ashe/skins/base/images/tft18_ashe_splash_tile_76.png",
    "traits": [
      "Hoa Linh",
      "Thợ Săn"
    ],
    "hp": 900,
    "ad": 75,
    "as": 0.8,
    "armor": 45,
    "mr": 45,
    "range": 6,
    "mana": [
      0,
      80
    ],
    "ability": {
      "name": "Khe Nứt Tâm Linh",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_ashe/skins/base/images/tft18_ashe_splash_tile_76.png",
      "damageType": "physical",
      "description": "Bắn một mũi tên xuyên qua nhiều kẻ địch nhất theo đường thẳng, gây (theo SMCK) sát thương vật lý, giảm đi với mỗi kẻ địch trúng phải. Nếu không có kẻ địch nào trúng chiêu, hoàn trả năng lượng tiêu hao. Mũi tên để lại một vệt dài trong thời gian ngắn, gây (theo SMCK & SMPT) + sát thương vật lý mỗi giây theo Máu tối đa lên các kẻ địch trong phạm vi, đồng thời Làm Chậm chúng. Làm Chậm: Giảm Tốc Độ Đánh",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "900 / 1620 / 2916"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "75 / 113 / 169"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 80"
        }
      ]
    }
  },
  {
    "id": "DA_Draven18",
    "name": "Draven",
    "nameEn": "Draven",
    "cost": 5,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_draven/skins/base/images/tft18_draven_splash_tile_5.png",
    "traits": [
      "Săn Thưởng"
    ],
    "hp": 900,
    "ad": 48,
    "as": 0.85,
    "armor": 45,
    "mr": 45,
    "range": 6,
    "mana": [
      0,
      110
    ],
    "ability": {
      "name": "Lốc Xoáy Tử Vong",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_draven/skins/base/images/tft18_draven_splash_tile_5.png",
      "damageType": "physical",
      "description": "Nội Tại: Đòn đánh nhắm vào kẻ địch ngẫu nhiên trong tầm đánh và áp dụng 1 cộng dồn chảy máu, gây (theo SMCK) sát thương vật lý trong thời gian ngắn. Mỗi đòn đánh có (theo SMPT) cơ hội gây thêm sát thương vật lý và áp dụng cộng dồn chảy máu. Kích hoạt: Ném 2 rìu khổng lồ về phía kẻ địch đang chịu nhiều hiệu ứng chảy máu nhất. Gây (theo SMCK) sát thương vật lý lên những kẻ địch trúng chiêu và tiêu hao cộng dồn chảy máu, lập tức gây ra toàn bộ lượng sát thương còn lại. Sau đó thu rìu về, gây (theo SMCK) sát thương vật lý lên những kẻ địch trúng chiêu. Nếu không có kẻ địch nào trúng chiêu, hoàn trả năng lượng tiêu hao.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "900 / 1620 / 2916"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "48 / 72 / 108"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 110"
        }
      ]
    }
  },
  {
    "id": "DA_18_GnarSmall",
    "name": "Gnar",
    "nameEn": "Gnar",
    "cost": 5,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_gnar/skins/base/images/tft18_gnar_splash_tile_0.png",
    "traits": [
      "Thần Rừng",
      "Tinh Nghịch",
      "Đấu Sĩ"
    ],
    "hp": 900,
    "ad": 100,
    "as": 0.9,
    "armor": 55,
    "mr": 55,
    "range": 2,
    "mana": [
      0,
      70
    ],
    "ability": {
      "name": "Đột Biến Gien",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_gnar/skins/base/images/tft18_gnar_splash_tile_0.png",
      "damageType": "physical",
      "description": "Nội Tại: Nhận Nộ mỗi giây và Nộ mỗi đòn đánh. Kích Hoạt: Biến hình thành Gnar Khổng Lồ và nhảy vào nhóm kẻ địch đông nhất trong phạm vi lân cận. Sau đó, gây (theo SMCK) sát thương vật lý lên những kẻ địch trong phạm vi lân cận, giảm Giáp và Kháng Phép của chúng đi (theo SMPT), và Làm Choáng chúng trong thời gian ngắn. Gnar Khổng Lồ nhận thêm Máu và thay thế Kỹ Năng của mình bằng Nắm & Quăng. Nắm & Quăng: Quăng mục tiêu về phía kẻ địch xa nhất, gây (theo SMCK) sát thương vật lý lên mục tiêu và (theo SMCK) sát thương vật lý lên những kẻ địch mà mục tiêu bay xuyên qua. Nếu chỉ còn 1 kẻ địch, ném kẻ đó khỏi sàn đấu.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "900 / 1620 / 2916"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "100 / 150 / 225"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 70"
        }
      ]
    }
  },
  {
    "id": "DA_18_Ivern",
    "name": "Ivern",
    "nameEn": "Ivern",
    "cost": 5,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_ivern/skins/base/images/tft18_ivern_splash_tile_0.png",
    "traits": [
      "Thụ Thần"
    ],
    "hp": 1000,
    "ad": 60,
    "as": 0.8,
    "armor": 55,
    "mr": 55,
    "range": 3,
    "mana": [
      50,
      80
    ],
    "ability": {
      "name": "Hạt Hư Hỏng",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_ivern/skins/base/images/tft18_ivern_splash_tile_0.png",
      "damageType": "magic",
      "description": "Nội Tại: Lá chắn từ Kỹ Năng này có thể chí mạng với Chuẩn Xác. Kích Hoạt: Trao cho đồng minh (theo SMPT) Lá Chắn và Khuếch Đại Sát Thương trong thời gian ngắn. Sau đó gây (theo SMPT) sát thương phép lên kẻ địch liền kề họ. Sau khi thi triển lần, cũng sẽ cho mục tiêu cộng dồn Tốc Độ Đánh.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "1000 / 1800 / 3240"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "60 / 90 / 135"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "50 / 80"
        }
      ]
    }
  },
  {
    "id": "DA_18_Kennen",
    "name": "Kennen",
    "nameEn": "Kennen",
    "cost": 5,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_kennen/skins/base/images/tft18_kennen_splash_tile_8.png",
    "traits": [
      "Hỏa Ngục",
      "Đao Phủ"
    ],
    "hp": 1200,
    "ad": 50,
    "as": 0.85,
    "armor": 60,
    "mr": 60,
    "range": 2,
    "mana": [
      0,
      40
    ],
    "ability": {
      "name": "Bão Lửa",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_kennen/skins/base/images/tft18_kennen_splash_tile_8.png",
      "damageType": "magic",
      "description": "Tích tụ sức mạnh, nhận Sức Mạnh Phép Thuật với mỗi kẻ địch bị Thiêu Đốt. Sau đó, nhận (theo SMPT) Lá Chắn trong thời gian ngắn và lao qua một nhóm kẻ địch gần đó, gây (theo SMPT) sát thương phép lên mỗi kẻ địch. Sau khi lao tới, giải phóng một cơn bão lửa có phạm vi Ô, gây tổng cộng (theo SMPT) sát thương phép, chia đều cho tất cả kẻ địch trúng phải theo thời gian.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "1200 / 2160 / 3888"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "50 / 75 / 113"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 40"
        }
      ]
    }
  },
  {
    "id": "DA_Lux18_Base",
    "name": "Lux",
    "nameEn": "Lux",
    "cost": 5,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_lux/skins/base/images/tft18_lux_splash_tile_7.png",
    "traits": [
      "Thế Thần"
    ],
    "hp": 900,
    "ad": 40,
    "as": 0.8,
    "armor": 40,
    "mr": 40,
    "range": 6,
    "mana": [
      20,
      70
    ],
    "ability": {
      "name": "Cầu Vồng Tối Thượng",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_lux/skins/base/images/tft18_lux_splash_tile_7.png",
      "damageType": "magic",
      "description": "Nội Tại: Khi dùng chiêu, tất cả đồng minh có chung một tộc/hệ với Lux nhận (theo SMPT) năng lượng. Kích Hoạt: Bắn một tia laser về phía có đông kẻ địch nhất gây (theo SMPT) sát thương phép, giảm đi với mỗi kẻ địch trúng chiêu.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "900 / 1620 / 2916"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "40 / 60 / 90"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "20 / 70"
        }
      ]
    }
  },
  {
    "id": "DA_18_Maokai",
    "name": "Maokai",
    "nameEn": "Maokai",
    "cost": 5,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_maokai/skins/base/images/tft18_maokai_splash_tile_0.png",
    "traits": [
      "Cổ Thụ",
      "Dũng Sĩ"
    ],
    "hp": 1150,
    "ad": 80,
    "as": 0.65,
    "armor": 60,
    "mr": 60,
    "range": 1,
    "mana": [
      30,
      100
    ],
    "ability": {
      "name": "Gieo Hạt Giống",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_maokai/skins/base/images/tft18_maokai_splash_tile_0.png",
      "damageType": "magic",
      "description": "Nội Tại: Sau mỗi sát thương chặn được, một chồi non sẽ nhảy về phía một kẻ địch lân cận và gây (theo Máu) sát thương phép. Khi bị hạ gục, chồi non sẽ nhảy ra. Kích Hoạt: Gây (theo Máu) sát thương phép lên mục tiêu và hồi lại (theo SMPT) kèm Máu đã mất.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "1150 / 2070 / 3726"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "80 / 120 / 180"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "30 / 100"
        }
      ]
    }
  },
  {
    "id": "DA_18_ElderDragon",
    "name": "Rồng Ngàn Tuổi",
    "nameEn": "Elder Dragon",
    "cost": 5,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_elderdragon/skins/base/images/t_18_elderdragon_teamplannersplash.png",
    "traits": [
      "Bá Chủ",
      "Quái Rừng"
    ],
    "hp": 1800,
    "ad": 125,
    "as": 0.5,
    "armor": 75,
    "mr": 75,
    "range": 2,
    "mana": [
      20,
      60
    ],
    "ability": {
      "name": "Sức Nóng Vô Song",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_elderdragon/skins/base/images/t_18_elderdragon_teamplannersplash.png",
      "damageType": "physical",
      "description": "Nội Tại: Đòn đánh gây sát thương lên những kẻ địch liền kề mục tiêu. Kích Hoạt: Trở nên bất tử và bay lên không trung. Khi quay lại, làm choáng tất cả kẻ địch trong thời gian ngắn, nhận Hút Máu Toàn Phần, và Thiêu Đốt chúng trong thời gian ngắn. Kẻ địch bị thiêu đốt chịu sát thương vật lý bằng Máu tối đa mỗi giây. Thay thế kỹ năng này bằng Hơi Thở Của Rồng và lập tức sử dụng kỹ năng này. Hơi Thở Của Rồng: Phun lửa theo đường thẳng xuyên qua mục tiêu, tấn công nhiều kẻ địch nhất có thể, gây (theo SMCK & SMPT) sát thương vật lý, giảm đi với mỗi kẻ địch đã xuyên qua (tối thiểu.) Thiêu đốt kẻ địch trong thời gian ngắn. Bùa Rồng Ngàn Tuổi: Gây sát thương lên kẻ địch dưới Máu sẽ hành quyết mục tiêu.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "1800 / 3240 / 5832"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "125 / 188 / 281"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "20 / 60"
        }
      ]
    }
  },
  {
    "id": "DA_Taric18",
    "name": "Taric",
    "nameEn": "Taric",
    "cost": 5,
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_taric/skins/base/images/tft18_taric_splash_tile_1.png",
    "traits": [
      "Lục Bảo",
      "Tiên Phong"
    ],
    "hp": 1300,
    "ad": 55,
    "as": 0.75,
    "armor": 70,
    "mr": 70,
    "range": 1,
    "mana": [
      0,
      65
    ],
    "ability": {
      "name": "Lục Bảo Huy Hoàng",
      "icon_url": "https://raw.communitydragon.org/latest/game/assets/characters/tft18_taric/skins/base/images/tft18_taric_splash_tile_1.png",
      "damageType": "magic",
      "description": "Nội Tại: Lần đầu tiên Taric hoặc đồng minh được ghép cặp giảm xuống dưới Máu, giải phóng năng lượng lục bảo từ cả hai, tạo (theo Máu) Lá Chắn cho các đồng minh trong phạm vi lân cận trong thời gian ngắn. Kích Hoạt: Hồi (theo SMPT) Máu. Taric và đồng minh được ghép cặp gây (theo SMPT) sát thương phép cộng thêm trong đòn đánh tiếp theo.",
      "scaling": [
        {
          "label": "Máu theo cấp sao (1★ / 2★ / 3★)",
          "values": "1300 / 2340 / 4212"
        },
        {
          "label": "SMCK theo cấp sao (1★ / 2★ / 3★)",
          "values": "55 / 83 / 124"
        },
        {
          "label": "Năng lượng khởi đầu / tối đa",
          "values": "0 / 65"
        }
      ]
    }
  }
];

export const TFT18_CHAMPION_NAME_EN_BY_ID: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  for (const c of VERIFIED_SET18_CHAMPIONS) {
    map[c.id] = c.nameEn;
    map[c.id.toLowerCase()] = c.nameEn;
  }
  return map;
})();

export const TFT18_CODEX_CHAMPIONS: StaticEntity[] = VERIFIED_SET18_CHAMPIONS.map((c) => ({
  id: c.id,
  set_id: 'TFT18',
  entity_type: 'champion',
  name: c.name,
  icon_url: c.icon_url,
  cost: c.cost,
  traits: c.traits,
  stats: {
    hp: c.hp,
    attackDamage: c.ad,
    attackSpeed: c.as,
    armor: c.armor,
    magicResist: c.mr,
    range: c.range,
    initialMana: c.mana[0],
    maxMana: c.mana[1],
    hpByStar: [c.hp, Math.round(c.hp * 1.8), Math.round(c.hp * 3.24)],
    adByStar: [c.ad, Math.round(c.ad * 1.5), Math.round(c.ad * 2.25)],
    ability: c.ability,
  },
  mechanics: { type: 'standard' },
}));

export const TFT18_ABILITY_BY_CHAMPION_KEY: Record<string, ChampionAbility> = (() => {
  const map: Record<string, ChampionAbility> = {};
  for (const c of VERIFIED_SET18_CHAMPIONS) {
    map[c.id.toLowerCase()] = c.ability;
    map[c.name.toLowerCase()] = c.ability;
    map[c.nameEn.toLowerCase()] = c.ability;
    const stripped = c.id
      .toLowerCase()
      .replace(/^da_18_|^da_|^tft18_|^tft_/, '')
      .replace(/_ad$|_ap$|_base$|small$|18$/i, '')
      .replace(/[^a-z0-9]/g, '');
    if (stripped) map[stripped] = c.ability;
  }
  return map;
})();

export const TFT18_CODEX_TRAITS: CodexTraitMetadata[] = [
  {
    "id": "DA_18_Blackthorn",
    "name": "Gai Đen",
    "nameEn": "Blackthorn",
    "category": "origin",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_oldgod.png",
    "descriptionVi": "Đồng minh trên ô Gai Đen sẽ bị hiến tế trước khi giao tranh, tăng Máu cho các tướng của bạn. Tướng Gai Đen nhận thêm chỉ số dựa trên Vai Trò, Cấp Sao và Giá của vật tế.",
    "breakpoints": [
      2,
      4,
      6
    ],
    "tierEffects": [
      {
        "minUnits": 2,
        "style": "bronze",
        "descriptionVi": "175 Máu"
      },
      {
        "minUnits": 4,
        "style": "silver",
        "descriptionVi": "350 Máu; Hiệu ứng cộng thêm mạnh hơn 30%"
      },
      {
        "minUnits": 6,
        "style": "gold",
        "descriptionVi": "600 Máu; Hiệu ứng cộng thêm mạnh hơn 50%"
      }
    ],
    "emblemKey": "blackthorn_emblem"
  },
  {
    "id": "DA_18_Blossom",
    "name": "Hoa Linh",
    "nameEn": "Blossom",
    "category": "origin",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_blossom.png",
    "descriptionVi": "Sau giao tranh, các Tinh Linh của bạn được cường hóa. Tướng Hoa Linh nhận thêm Sức Mạnh Công Kích, Sức Mạnh Phép Thuật và 10% Máu tối đa.",
    "breakpoints": [
      3,
      5,
      7,
      9,
      11
    ],
    "tierEffects": [
      {
        "minUnits": 3,
        "style": "bronze",
        "descriptionVi": "Tinh Linh được nâng cấp, 12% SMCK & SMPT"
      },
      {
        "minUnits": 5,
        "style": "silver",
        "descriptionVi": "Tinh Linh xuất hiện trong mọi cửa hàng, 30% SMCK & SMPT"
      },
      {
        "minUnits": 7,
        "style": "gold",
        "descriptionVi": "Nhận 4 vàng sau khi mua 1 Tinh Linh, 50% SMCK & SMPT"
      },
      {
        "minUnits": 9,
        "style": "gold",
        "descriptionVi": "Bạn có thể mua 2 Tinh Linh mỗi vòng, 55% SMCK & SMPT"
      },
      {
        "minUnits": 11,
        "style": "prismatic",
        "descriptionVi": "Tinh Linh tràn đầy sức mạnh, 100% SMCK & SMPT"
      }
    ],
    "emblemKey": "spirit_emblem"
  },
  {
    "id": "DA_18_Inferno",
    "name": "Hỏa Ngục",
    "nameEn": "Inferno",
    "category": "origin",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_inferno.png",
    "descriptionVi": "Sát thương từ tướng Hỏa Ngục sẽ gây Thiêu Đốt và Vết Thương Sâu lên kẻ địch trong 3 giây. Thiêu Đốt từ Hỏa Ngục cộng dồn với các hiệu ứng Thiêu Đốt khác.",
    "breakpoints": [
      2,
      3,
      5,
      7
    ],
    "tierEffects": [
      {
        "minUnits": 2,
        "style": "bronze",
        "descriptionVi": "Thiêu Đốt 1%, Vết Thương Sâu 33%"
      },
      {
        "minUnits": 3,
        "style": "silver",
        "descriptionVi": "Sau giao tranh, 1 ô cửa hàng không chứa tướng Hỏa Ngục của bạn sẽ bốc cháy, hiện ra tướng cao hơn 1 bậc"
      },
      {
        "minUnits": 5,
        "style": "gold",
        "descriptionVi": "2 ô cửa hàng Bốc Cháy, Thiêu Đốt 3%"
      },
      {
        "minUnits": 7,
        "style": "gold",
        "descriptionVi": "4 ô cửa hàng Bốc Cháy, Thiêu Đốt 4%"
      }
    ],
    "emblemKey": "pyro_emblem"
  },
  {
    "id": "DA_18_Rival",
    "name": "Khắc Tinh",
    "nameEn": "Rival",
    "category": "origin",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_rival.png",
    "descriptionVi": "(1) Chỉ kích hoạt khi triển khai 1 tướng Khắc Tinh. Tướng Khắc Tinh thu thập điểm tham gia hạ gục, nhận 3 điểm nếu tham gia hạ gục một tướng Khắc Tinh khác. (1) Tướng Khắc Tinh thu thập điểm tham gia hạ gục, nhận 3 điểm nếu tham gia hạ gục một tướng Khắc Tinh khác. Tham gia hạ gục sẽ tiến hóa Kha'Zix, vĩnh viễn ban cho hắn lựa chọn tùy ý: Đao Phủ, Liên Kích, Tàn Phá hoặc Thuật Sư. Rengar trao 2/3/5 vàng mỗi 8 lần tham gia hạ gục. Sau 30 lần tham gia hạ gục, đội của bạn nhận 5% Sức Mạnh Công Kích + 0.2% SMCK cho mỗi lần tham gia hạ gục tiếp theo. • (2) tướng Khắc Tinh được triển khai cùng nhau, và kỹ năng của họ sẽ trao hiệu ứng thưởng cho nhau.",
    "breakpoints": [
      1,
      2
    ],
    "tierEffects": [
      {
        "minUnits": 1,
        "style": "gold",
        "descriptionVi": "Chỉ kích hoạt khi triển khai 1 tướng Khắc Tinh. Tướng Khắc Tinh thu thập điểm tham gia hạ gục, nhận 3 điểm nếu tham gia hạ gục một tướng Khắc Tinh khác. (1) Tướng Khắc Tinh thu thập điểm tham gia hạ gục, nhận 3 điểm nếu tham gia hạ gục một tướng Khắc Tinh khác. Tham gia hạ gục sẽ tiến hóa Kha'Zix, vĩnh viễn ban cho hắn lựa chọn tùy ý: Đao Phủ, Liên Kích, Tàn Phá hoặc Thuật Sư. Rengar trao 2/3/5 vàng mỗi 8 lần tham gia hạ gục. Sau 30 lần tham gia hạ gục, đội của bạn nhận 5% Sức Mạnh Công Kích + 0.2% SMCK cho mỗi lần tham gia hạ gục tiếp theo."
      },
      {
        "minUnits": 2,
        "style": "gold",
        "descriptionVi": "tướng Khắc Tinh được triển khai cùng nhau, và kỹ năng của họ sẽ trao hiệu ứng thưởng cho nhau."
      }
    ]
  },
  {
    "id": "DA_18_Lunar",
    "name": "Mặt Trăng",
    "nameEn": "Lunar",
    "category": "origin",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_lunar.png",
    "descriptionVi": "Các tướng Mặt Trăng và đồng minh liền kề nhận Tốc Độ Đánh và Sức Mạnh Phép Thuật. Các tướng Mặt Trăng nhận thêm 100%.",
    "breakpoints": [
      2,
      3,
      4,
      5
    ],
    "tierEffects": [
      {
        "minUnits": 2,
        "style": "bronze",
        "descriptionVi": "7% Tốc Đánh, 7% SMPT"
      },
      {
        "minUnits": 3,
        "style": "silver",
        "descriptionVi": "10% Tốc Đánh, 12% SMPT"
      },
      {
        "minUnits": 4,
        "style": "silver",
        "descriptionVi": "14% Tốc Đánh, 16% SMPT"
      },
      {
        "minUnits": 5,
        "style": "gold",
        "descriptionVi": "18% Tốc Đánh, 20% SMPT"
      }
    ],
    "emblemKey": "lunari_emblem"
  },
  {
    "id": "DA_18_Solar",
    "name": "Mặt Trời",
    "nameEn": "Solar",
    "category": "origin",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_solar.png",
    "descriptionVi": "(3) Tướng của bạn nhận lá chắn bằng 5% Máu tối đa và gây 8% sát thương phép cộng thêm. Nhận thêm hiệu ứng bổ sung với mỗi tướng 3 sao độc nhất: 1: Tăng lá chắn và sát thương phép thêm 1% với mỗi tướng 3 sao. 3: 15% Tốc Đánh và 12 Giáp & Kháng Phép 5: Chuyển đổi 40% sát thương phép cộng thêm thành sát thương chuẩn. 8: Mỗi 4 giây giao tranh, 1 tướng 3 sao thăng hoa lên 4 sao.",
    "breakpoints": [
      3
    ],
    "tierEffects": [
      {
        "minUnits": 3,
        "style": "gold",
        "descriptionVi": "Tướng của bạn nhận lá chắn bằng 5% Máu tối đa và gây 8% sát thương phép cộng thêm. Nhận thêm hiệu ứng bổ sung với mỗi tướng 3 sao độc nhất: 1: Tăng lá chắn và sát thương phép thêm 1% với mỗi tướng 3 sao. 3: 15% Tốc Đánh và 12 Giáp & Kháng Phép 5: Chuyển đổi 40% sát thương phép cộng thêm thành sát thương chuẩn. 8: Mỗi 4 giây giao tranh, 1 tướng 3 sao thăng hoa lên 4 sao."
      }
    ]
  },
  {
    "id": "DA_Primal18",
    "name": "Nguyên Sinh",
    "nameEn": "Primal",
    "category": "origin",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_primal.png",
    "descriptionVi": "Chọn 1 trong 4 Phước Lành Nguyên Sinh.",
    "breakpoints": [
      2,
      4
    ],
    "tierEffects": [
      {
        "minUnits": 2,
        "style": "bronze",
        "descriptionVi": "Chọn 1 trong 4 Phước Lành Nguyên Sinh."
      },
      {
        "minUnits": 4,
        "style": "gold",
        "descriptionVi": "Chọn 1 trong 4 Phước Lành Nguyên Sinh."
      }
    ],
    "emblemKey": "primal_emblem"
  },
  {
    "id": "DA_Riftbeast18",
    "name": "Quái Rừng",
    "nameEn": "Riftbeast",
    "category": "origin",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_riftbeast.png",
    "descriptionVi": "(3) Sử dụng Dấu Ấn Đầu Đàn để trao Bùa Lợi độc nhất cho một tướng Quái Rừng • (5) Mỗi 3 giao tranh, cửa hàng tiếp theo của bạn sẽ tràn ngập tướng Quái Rừng. • (7) Khi bắt đầu giao tranh và cứ mỗi 5 giây, tướng Quái Rừng tăng trưởng và nhận 5% SMCK 5% SMPT 6% Tốc Đánh +5 Giáp +5 Kháng Phép +50 Máu +1 Hồi Năng Lượng • (10) +2 số lượng tướng tối đa",
    "breakpoints": [
      3,
      5,
      7,
      10
    ],
    "tierEffects": [
      {
        "minUnits": 3,
        "style": "bronze",
        "descriptionVi": "Sử dụng Dấu Ấn Đầu Đàn để trao Bùa Lợi độc nhất cho một tướng Quái Rừng"
      },
      {
        "minUnits": 5,
        "style": "silver",
        "descriptionVi": "Mỗi 3 giao tranh, cửa hàng tiếp theo của bạn sẽ tràn ngập tướng Quái Rừng."
      },
      {
        "minUnits": 7,
        "style": "gold",
        "descriptionVi": "Khi bắt đầu giao tranh và cứ mỗi 5 giây, tướng Quái Rừng tăng trưởng và nhận 5% SMCK 5% SMPT 6% Tốc Đánh +5 Giáp +5 Kháng Phép +50 Máu +1 Hồi Năng Lượng"
      },
      {
        "minUnits": 10,
        "style": "gold",
        "descriptionVi": "+2 số lượng tướng tối đa"
      }
    ]
  },
  {
    "id": "DA_18_Elderwood",
    "name": "Thần Rừng",
    "nameEn": "Elderwood",
    "category": "origin",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_elderwood.png",
    "descriptionVi": "Nhận các cây Thần Rừng có thể đặt được.",
    "breakpoints": [
      3,
      5,
      7,
      9,
      11
    ],
    "tierEffects": [
      {
        "minUnits": 3,
        "style": "bronze",
        "descriptionVi": "1 Cây Vỏ Đá và 1 Hoa Sinh Mệnh"
      },
      {
        "minUnits": 5,
        "style": "silver",
        "descriptionVi": "Cây Vỏ Đá thứ hai & các Cây Vỏ Đá được tăng 200 Máu"
      },
      {
        "minUnits": 7,
        "style": "gold",
        "descriptionVi": "và Hộ Vệ Rừng"
      },
      {
        "minUnits": 9,
        "style": "gold",
        "descriptionVi": "Các cây trở thành 2 sao"
      },
      {
        "minUnits": 11,
        "style": "prismatic",
        "descriptionVi": "Các cây trở thành 3 sao và khu rừng được hình thành"
      }
    ],
    "emblemKey": "elderwood_emblem"
  },
  {
    "id": "DA_FloraFatalis18",
    "name": "Thực Vật",
    "nameEn": "Flora Fatalis",
    "category": "origin",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_florafatalis.png",
    "descriptionVi": "Các tướng Thực Vật thu hoạch kẻ địch khi tham gia hạ gục, nhận:",
    "breakpoints": [
      1,
      2
    ],
    "tierEffects": [
      {
        "minUnits": 1,
        "style": "bronze",
        "descriptionVi": "10 Năng Lượng"
      },
      {
        "minUnits": 2,
        "style": "gold",
        "descriptionVi": "đồng thời hồi lại 7% Máu tối đa cho đồng minh có lượng Máu thấp nhất."
      }
    ]
  },
  {
    "id": "DA_18_Coven",
    "name": "Tiên Hắc Ám",
    "nameEn": "Coven",
    "category": "origin",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_coven.png",
    "descriptionVi": "Nhận Tinh Hoa khi hạ gục tướng, và nhận thêm khi thua giao tranh người chơi. Bắt đầu từ mốc 40 Tinh Hoa, bạn có thể chọn chuyển đổi Tinh Hoa thành phần thưởng hoặc tiếp tục tích lũy. Mỗi phần thưởng yêu cầu lượng Tinh Hoa tăng dần.",
    "breakpoints": [
      3,
      4,
      5,
      7
    ],
    "tierEffects": [
      {
        "minUnits": 3,
        "style": "bronze",
        "descriptionVi": "2 Tinh Hoa mỗi mạng hạ gục, 22 Tinh Hoa mỗi lần thua"
      },
      {
        "minUnits": 4,
        "style": "silver",
        "descriptionVi": "2 mỗi mạng hạ gục, 28 mỗi lần thua"
      },
      {
        "minUnits": 5,
        "style": "silver",
        "descriptionVi": "3 mỗi mạng hạ gục, 35 mỗi lần thua"
      },
      {
        "minUnits": 7,
        "style": "gold",
        "descriptionVi": "10 mỗi mạng hạ gục, 60 mỗi lần thua"
      }
    ],
    "emblemKey": "coven_emblem"
  },
  {
    "id": "DA_18_Fae",
    "name": "Tiên Linh",
    "nameEn": "Fae",
    "category": "origin",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_fae.png",
    "descriptionVi": "Sát thương, hồi máu và tạo lá chắn của đội bạn sẽ thu hút các Pix. Mỗi Pix sẽ tăng Sức Mạnh Công Kích và Sức Mạnh Phép Thuật cho các tướng Tiên Linh, và sau khi họ tụt xuống dưới 50% Máu, họ sẽ hồi máu với mỗi Pix.",
    "breakpoints": [
      2,
      4
    ],
    "tierEffects": [
      {
        "minUnits": 2,
        "style": "bronze",
        "descriptionVi": "4.5% và 3% Hồi Máu."
      },
      {
        "minUnits": 4,
        "style": "gold",
        "descriptionVi": "7% và 5% Hồi Máu. Sau khi thu hút 7 Pix, bạn sẽ bắt đầu thu hút Pix Hoàng Kim, những Pix Hoàng Kim này sẽ cho vàng."
      }
    ],
    "emblemKey": "faerie_emblem"
  },
  {
    "id": "DA_18_Sprykin",
    "name": "Tinh Nghịch",
    "nameEn": "Sprykin",
    "category": "origin",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_sprykin.png",
    "descriptionVi": "Nhận Lông Xù Khổng Lồ. Thả một tướng Tinh Nghịch lên LXKL để chọn làm Kỵ Sĩ.",
    "breakpoints": [
      3,
      5,
      7
    ],
    "tierEffects": [
      {
        "minUnits": 3,
        "style": "bronze",
        "descriptionVi": "Kỵ Sĩ nhận được 15% Máu và 15% Tốc Đánh"
      },
      {
        "minUnits": 5,
        "style": "silver",
        "descriptionVi": "40% Máu 35% Tốc Đánh, và 50% Kỹ năng của LXKL sẽ áp dụng cho các tướng Tinh Nghịch của bạn."
      },
      {
        "minUnits": 7,
        "style": "gold",
        "descriptionVi": "55% Máu 55% Tốc Đánh, và 100% Kỹ năng của LXKL sẽ áp dụng cho các tướng Tinh Nghịch của bạn."
      }
    ],
    "emblemKey": "prankster_emblem"
  },
  {
    "id": "DA_Juggernaut18",
    "name": "Dũng Sĩ",
    "nameEn": "Juggernaut",
    "category": "class",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_juggernaut.png",
    "descriptionVi": "Đội của bạn nhận Chống Chịu. Tướng Dũng Sĩ nhận được nhiều hơn.",
    "breakpoints": [
      2,
      4,
      6
    ],
    "tierEffects": [
      {
        "minUnits": 2,
        "style": "bronze",
        "descriptionVi": "4% Chống Chịu hoặc 20% Chống Chịu"
      },
      {
        "minUnits": 4,
        "style": "silver",
        "descriptionVi": "6% Chống Chịu hoặc 30% Chống Chịu"
      },
      {
        "minUnits": 6,
        "style": "gold",
        "descriptionVi": "8% Chống Chịu hoặc 42% Chống Chịu"
      }
    ]
  },
  {
    "id": "DA_18_Executioner",
    "name": "Đao Phủ",
    "nameEn": "Executioner",
    "category": "class",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_executioner.png",
    "descriptionVi": "(2) Tướng Đao Phủ nhận được Chuẩn Xác và 15% Tỉ Lệ Chí Mạng. • (3) Ngoài ra, kẻ địch sẽ bị chảy máu, chịu thêm 25% sát thương chuẩn trong 3 giây. • (4) Sát thương chảy máu tăng thành 35%.",
    "breakpoints": [
      2,
      3,
      4
    ],
    "tierEffects": [
      {
        "minUnits": 2,
        "style": "bronze",
        "descriptionVi": "Tướng Đao Phủ nhận được Chuẩn Xác và 15% Tỉ Lệ Chí Mạng."
      },
      {
        "minUnits": 3,
        "style": "silver",
        "descriptionVi": "Ngoài ra, kẻ địch sẽ bị chảy máu, chịu thêm 25% sát thương chuẩn trong 3 giây."
      },
      {
        "minUnits": 4,
        "style": "gold",
        "descriptionVi": "Sát thương chảy máu tăng thành 35%."
      }
    ],
    "emblemKey": "executioner_emblem"
  },
  {
    "id": "DA_18_Brawler",
    "name": "Đấu Sĩ",
    "nameEn": "Brawler",
    "category": "class",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_brawler.png",
    "descriptionVi": "Đội của bạn nhận thêm 120 Máu tối đa. Tướng Đấu Sĩ nhận được nhiều hơn.",
    "breakpoints": [
      2,
      4,
      6
    ],
    "tierEffects": [
      {
        "minUnits": 2,
        "style": "bronze",
        "descriptionVi": "25% Máu"
      },
      {
        "minUnits": 4,
        "style": "silver",
        "descriptionVi": "40% Máu"
      },
      {
        "minUnits": 6,
        "style": "gold",
        "descriptionVi": "65% Máu"
      }
    ],
    "emblemKey": "bruiser_emblem"
  },
  {
    "id": "DA_18_Rapidfire",
    "name": "Liên Kích",
    "nameEn": "Rapidfire",
    "category": "class",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_rapidfire.png",
    "descriptionVi": "Đội của bạn nhận 10% Tốc Độ Đánh. Các tướng Liên Kích nhận thêm sau mỗi đòn đánh, tối đa 10 cộng dồn.",
    "breakpoints": [
      2,
      3,
      4,
      5
    ],
    "tierEffects": [
      {
        "minUnits": 2,
        "style": "bronze",
        "descriptionVi": "+3% Tốc Đánh mỗi Đòn Đánh"
      },
      {
        "minUnits": 3,
        "style": "silver",
        "descriptionVi": "+5% Tốc Đánh mỗi Đòn Đánh"
      },
      {
        "minUnits": 4,
        "style": "silver",
        "descriptionVi": "+7% Tốc Đánh mỗi Đòn Đánh"
      },
      {
        "minUnits": 5,
        "style": "gold",
        "descriptionVi": "+10% Tốc Đánh mỗi Đòn Đánh"
      }
    ],
    "emblemKey": "multistriker_emblem"
  },
  {
    "id": "DA_18_Slayer",
    "name": "Tàn Phá",
    "nameEn": "Ravager",
    "category": "class",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_ravager.png",
    "descriptionVi": "Tướng Tàn Phá nhận 10% Hút Máu Toàn Phần. Ngoài ra, tướng Tàn Phá sẽ gây thêm sát thương, tăng gấp đôi khi tấn công kẻ địch còn dưới 50% Máu.",
    "breakpoints": [
      2,
      4,
      6
    ],
    "tierEffects": [
      {
        "minUnits": 2,
        "style": "bronze",
        "descriptionVi": "12% Sát Thương Cộng Thêm"
      },
      {
        "minUnits": 4,
        "style": "silver",
        "descriptionVi": "25% Sát Thương Cộng Thêm"
      },
      {
        "minUnits": 6,
        "style": "gold",
        "descriptionVi": "40% Sát Thương Cộng Thêm"
      }
    ],
    "emblemKey": "blaster_emblem"
  },
  {
    "id": "DA_18_Adaptor",
    "name": "Thích Ứng",
    "nameEn": "Adaptor",
    "category": "class",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_adaptor.png",
    "descriptionVi": "Thiên Phú: Kỹ năng của tướng Thích Ứng sẽ thay đổi tùy theo việc Sức Mạnh Công Kích hay Sức Mạnh Phép Thuật của họ cao hơn. Tướng Thích Ứng nhận thêm Sức Mạnh Phép Thuật hoặc Sức Mạnh Công Kích, tùy vào chỉ số nào cao hơn.",
    "breakpoints": [
      2,
      3,
      4
    ],
    "tierEffects": [
      {
        "minUnits": 2,
        "style": "bronze",
        "descriptionVi": "25% SMCK hoặc SMPT"
      },
      {
        "minUnits": 3,
        "style": "silver",
        "descriptionVi": "35% SMCK hoặc SMPT"
      },
      {
        "minUnits": 4,
        "style": "gold",
        "descriptionVi": "50% SMCK hoặc SMPT"
      }
    ]
  },
  {
    "id": "DA_18_Hunter",
    "name": "Thợ Săn",
    "nameEn": "Hunter",
    "category": "class",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_hunter.png",
    "descriptionVi": "Tướng Thợ Săn nhận Sức Mạnh Công Kích. Nếu tướng Thợ Săn không đổi mục tiêu trong 3 giây, họ nhận thêm 10% Khuếch Đại Sát Thương.",
    "breakpoints": [
      2,
      3,
      4,
      5
    ],
    "tierEffects": [
      {
        "minUnits": 2,
        "style": "bronze",
        "descriptionVi": "20% SMCK"
      },
      {
        "minUnits": 3,
        "style": "silver",
        "descriptionVi": "30% SMCK"
      },
      {
        "minUnits": 4,
        "style": "silver",
        "descriptionVi": "45% SMCK"
      },
      {
        "minUnits": 5,
        "style": "gold",
        "descriptionVi": "60% SMCK"
      }
    ],
    "emblemKey": "hunter_emblem"
  },
  {
    "id": "DA_18_Invoker",
    "name": "Thuật Sĩ",
    "nameEn": "Invoker",
    "category": "class",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_invoker.png",
    "descriptionVi": "Đội của bạn được tăng Hồi Năng Lượng, tướng Thuật Sĩ nhận được nhiều hơn.",
    "breakpoints": [
      2,
      3,
      4,
      5
    ],
    "tierEffects": [
      {
        "minUnits": 2,
        "style": "bronze",
        "descriptionVi": "1 Hồi Năng Lượng | 3 Hồi Năng Lượng"
      },
      {
        "minUnits": 3,
        "style": "silver",
        "descriptionVi": "1 Hồi Năng Lượng | 4 Hồi Năng Lượng"
      },
      {
        "minUnits": 4,
        "style": "silver",
        "descriptionVi": "2 Hồi Năng Lượng | 6 Hồi Năng Lượng"
      },
      {
        "minUnits": 5,
        "style": "gold",
        "descriptionVi": "2 Hồi Năng Lượng | 8 Hồi Năng Lượng"
      }
    ],
    "emblemKey": "scholar_emblem"
  },
  {
    "id": "DA_18_Spellweaver",
    "name": "Thuật Sư",
    "nameEn": "Spellweaver",
    "category": "class",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_spellweaver.png",
    "descriptionVi": "Đội của bạn nhận 10% Sức Mạnh Phép Thuật. Các tướng Thuật Sư nhận được nhiều hơn, và nhận thêm Sức Mạnh Phép Thuật mỗi khi một tướng Thuật Sư thi triển Kỹ Năng.",
    "breakpoints": [
      2,
      4,
      6
    ],
    "tierEffects": [
      {
        "minUnits": 2,
        "style": "bronze",
        "descriptionVi": "10% SMPT, +1% SMPT mỗi lần thi triển"
      },
      {
        "minUnits": 4,
        "style": "silver",
        "descriptionVi": "30% SMPT, +1% SMPT mỗi lần thi triển"
      },
      {
        "minUnits": 6,
        "style": "gold",
        "descriptionVi": "55% SMPT, +2% SMPT mỗi lần thi triển"
      }
    ],
    "emblemKey": "mage_emblem"
  },
  {
    "id": "DA_18_Vanguard",
    "name": "Tiên Phong",
    "nameEn": "Vanguard",
    "category": "class",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_vanguard.png",
    "descriptionVi": "Khi Bắt Đầu Giao Tranh và khi xuống dưới 50% Máu, tướng Tiên Phong nhận Lá Chắn theo Máu tối đa trong 10 giây.",
    "breakpoints": [
      2,
      4,
      6
    ],
    "tierEffects": [
      {
        "minUnits": 2,
        "style": "bronze",
        "descriptionVi": "18% Máu tối đa"
      },
      {
        "minUnits": 4,
        "style": "silver",
        "descriptionVi": "30% Máu tối đa"
      },
      {
        "minUnits": 6,
        "style": "gold",
        "descriptionVi": "40% Máu tối đa. Tăng 5% Chống Chịu khi có Lá Chắn."
      }
    ],
    "emblemKey": "vanguard_emblem"
  },
  {
    "id": "DA_18_Summoner",
    "name": "Triệu Hồi",
    "nameEn": "Summoner",
    "category": "class",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_summoner.png",
    "descriptionVi": "Tướng Triệu Hồi cường hóa các đơn vị triệu hồi của mình theo nhiều cách khác nhau. Yorick: +30% Máu Azir: +20% Sát Thương Chim Mẹ: +45% Sát Thương Zyra: +4 Đòn Đánh Từ Cây",
    "breakpoints": [
      2,
      3
    ],
    "tierEffects": [
      {
        "minUnits": 2,
        "style": "bronze",
        "descriptionVi": "Cường Hóa Đơn Vị Triệu Hồi"
      },
      {
        "minUnits": 3,
        "style": "gold",
        "descriptionVi": "Tăng mỗi hiệu ứng thêm 50%"
      }
    ]
  },
  {
    "id": "DA_18_Defender",
    "name": "Vệ Quân",
    "nameEn": "Defender",
    "category": "class",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_defender.png",
    "descriptionVi": "Đội của bạn nhận 12 Giáp và Kháng Phép. Tướng Vệ Quân nhận được nhiều hơn.",
    "breakpoints": [
      2,
      4,
      6
    ],
    "tierEffects": [
      {
        "minUnits": 2,
        "style": "bronze",
        "descriptionVi": "+25 Giáp & Kháng Phép cho tướng Vệ Quân"
      },
      {
        "minUnits": 4,
        "style": "silver",
        "descriptionVi": "+60 Giáp & Kháng Phép cho tướng Vệ Quân"
      },
      {
        "minUnits": 6,
        "style": "gold",
        "descriptionVi": "+115 Giáp & Kháng Phép cho tướng Vệ Quân"
      }
    ]
  },
  {
    "id": "DA_18_Caustic",
    "name": "Ăn Mòn",
    "nameEn": "Caustic",
    "category": "unique",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_caustic.png",
    "descriptionVi": "Sát thương Ăn Mòn sẽ Cào Xé và Phân Tách kẻ địch 30% trong 4 giây. Cào Xé: giảm Kháng Phép Phân Tách: giảm Giáp",
    "breakpoints": [
      1
    ],
    "tierEffects": [
      {
        "minUnits": 1,
        "style": "gold",
        "descriptionVi": "Sát thương Ăn Mòn sẽ Cào Xé và Phân Tách kẻ địch 30% trong 4 giây. Cào Xé: giảm Kháng Phép Phân Tách: giảm Giáp"
      }
    ]
  },
  {
    "id": "DA_18_ApexPredator",
    "name": "Bá Chủ",
    "nameEn": "Apex Predator",
    "category": "unique",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_apexpredator.png",
    "descriptionVi": "Rồng Ngàn Tuổi chiếm 2 vị trí đội hình và tăng thêm 2 mốc vào tộc/hệ Quái Rừng.",
    "breakpoints": [
      1
    ],
    "tierEffects": [
      {
        "minUnits": 1,
        "style": "gold",
        "descriptionVi": "Rồng Ngàn Tuổi chiếm 2 vị trí đội hình và tăng thêm 2 mốc vào tộc/hệ Quái Rừng."
      }
    ]
  },
  {
    "id": "DA_18_Maokai_UniqueTrait",
    "name": "Cổ Thụ",
    "nameEn": "Old Growth",
    "category": "unique",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_oldgrowth.png",
    "descriptionVi": "Mỗi khi một kẻ địch trong 3 ô bị hạ gục, tướng Cổ Thụ mạnh nhất của bạn nhận 30 Máu tối đa vĩnh viễn.",
    "breakpoints": [
      1
    ],
    "tierEffects": [
      {
        "minUnits": 1,
        "style": "gold",
        "descriptionVi": "Mỗi khi một kẻ địch trong 3 ô bị hạ gục, tướng Cổ Thụ mạnh nhất của bạn nhận 30 Máu tối đa vĩnh viễn."
      }
    ]
  },
  {
    "id": "DA_18_Battlemage",
    "name": "Cự Thạch",
    "nameEn": "Monolith",
    "category": "unique",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_monolith.png",
    "descriptionVi": "Tướng Cự Thạch tăng 10 Giáp và Kháng Phép với mỗi kẻ địch đang nhắm vào họ.",
    "breakpoints": [
      1
    ],
    "tierEffects": [
      {
        "minUnits": 1,
        "style": "gold",
        "descriptionVi": "Tướng Cự Thạch tăng 10 Giáp và Kháng Phép với mỗi kẻ địch đang nhắm vào họ."
      }
    ]
  },
  {
    "id": "DA_AluneUniqueTrait18",
    "name": "Hòa Hợp",
    "nameEn": "Attuned",
    "category": "unique",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_attuned.png",
    "descriptionVi": "Alune mạnh nhất của bạn sẽ chuyển sang một pha trăng mới sau mỗi lần thi triển. Khi mặt trăng ở pha bán nguyệt hoặc khuyết hơn, đội của bạn nhận 5% Chống Chịu. Khi ở những pha còn lại, đội của bạn nhận 7% Khuếch Đại Sát Thương.",
    "breakpoints": [
      1
    ],
    "tierEffects": [
      {
        "minUnits": 1,
        "style": "gold",
        "descriptionVi": "Alune mạnh nhất của bạn sẽ chuyển sang một pha trăng mới sau mỗi lần thi triển. Khi mặt trăng ở pha bán nguyệt hoặc khuyết hơn, đội của bạn nhận 5% Chống Chịu. Khi ở những pha còn lại, đội của bạn nhận 7% Khuếch Đại Sát Thương."
      }
    ]
  },
  {
    "id": "DA_Emerald18",
    "name": "Lục Bảo",
    "nameEn": "Emerald Aspect",
    "category": "unique",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_emeraldaspect.png",
    "descriptionVi": "Kéo một đồng minh vào Taric mạnh nhất của bạn để ghép đôi họ, ban cho đồng minh các hiệu ứng mạnh mẽ từ Kỹ Năng của Taric.",
    "breakpoints": [
      1
    ],
    "tierEffects": [
      {
        "minUnits": 1,
        "style": "gold",
        "descriptionVi": "Kéo một đồng minh vào Taric mạnh nhất của bạn để ghép đôi họ, ban cho đồng minh các hiệu ứng mạnh mẽ từ Kỹ Năng của Taric."
      }
    ]
  },
  {
    "id": "DA_DravenUniqueTrait18",
    "name": "Săn Thưởng",
    "nameEn": "Bounty Seeker",
    "category": "unique",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_bountyseeker.png",
    "descriptionVi": "Chọn một nhiệm vụ. Draven mạnh nhất của bạn có thể hoàn thành nhiệm vụ săn thưởng để nhận phần thưởng tương ứng. Sau khi hoàn thành một nhiệm vụ săn thưởng, hãy chọn nhiệm vụ tiếp theo.",
    "breakpoints": [
      1
    ],
    "tierEffects": [
      {
        "minUnits": 1,
        "style": "gold",
        "descriptionVi": "Chọn một nhiệm vụ. Draven mạnh nhất của bạn có thể hoàn thành nhiệm vụ săn thưởng để nhận phần thưởng tương ứng. Sau khi hoàn thành một nhiệm vụ săn thưởng, hãy chọn nhiệm vụ tiếp theo."
      }
    ]
  },
  {
    "id": "DA_18_LuxUniqueTrait",
    "name": "Thế Thần",
    "nameEn": "Avatar",
    "category": "unique",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_avatar.png",
    "descriptionVi": "Sở hữu một tướng Thế Thần sẽ biến mọi tướng Thế Thần khác trong cửa hàng của bạn về Tộc/Hệ của tướng Thế Thần đó. Tộc/Hệ được chọn của tướng Thế Thần sẽ được tính gấp đôi cho các mốc thưởng Tộc/Hệ.",
    "breakpoints": [
      1
    ],
    "tierEffects": [
      {
        "minUnits": 1,
        "style": "gold",
        "descriptionVi": "Sở hữu một tướng Thế Thần sẽ biến mọi tướng Thế Thần khác trong cửa hàng của bạn về Tộc/Hệ của tướng Thế Thần đó. Tộc/Hệ được chọn của tướng Thế Thần sẽ được tính gấp đôi cho các mốc thưởng Tộc/Hệ."
      }
    ]
  },
  {
    "id": "DA_18_Greenfather",
    "name": "Thụ Thần",
    "nameEn": "Greenfather",
    "category": "unique",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_greenfather.png",
    "descriptionVi": "Nhận 1 hạt giống khi Ivern mạnh nhất của bạn thi triển, cộng thêm 3 mỗi giao tranh. Ivern dùng 5 hạt giống để nuôi lớn 1 ô trên bàn đấu của bạn, trao hiệu ứng cộng thêm cho đơn vị đứng trên ô đó.",
    "breakpoints": [
      1
    ],
    "tierEffects": [
      {
        "minUnits": 1,
        "style": "gold",
        "descriptionVi": "Nhận 1 hạt giống khi Ivern mạnh nhất của bạn thi triển, cộng thêm 3 mỗi giao tranh. Ivern dùng 5 hạt giống để nuôi lớn 1 ô trên bàn đấu của bạn, trao hiệu ứng cộng thêm cho đơn vị đứng trên ô đó."
      }
    ]
  },
  {
    "id": "DA_18_ZyraUniqueTrait",
    "name": "Vườn Gai",
    "nameEn": "Thornmaiden",
    "category": "unique",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_zyraorigin.png",
    "descriptionVi": "Đội của bạn nhận 5% Chống Chịu, tăng lên thành 10% nếu có tối thiểu 6 cây của Zyra đang còn sống.",
    "breakpoints": [
      1
    ],
    "tierEffects": [
      {
        "minUnits": 1,
        "style": "gold",
        "descriptionVi": "Đội của bạn nhận 5% Chống Chịu, tăng lên thành 10% nếu có tối thiểu 6 cây của Zyra đang còn sống."
      }
    ]
  }
];

export const TFT18_VERIFIED_WISPS: CodexWispMetadata[] = [
  {
    "id": "DA_18_Counterspell_Prismatic",
    "nameVi": "Phản Phép",
    "nameEn": "Counterspell",
    "tier": "prismatic",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Tăng Năng Lượng Tối Đa của tất cả kẻ địch thêm 150 cho đến lần tung chiêu tiếp theo của chúng."
  },
  {
    "id": "DA_18_Hummingbird_Prismatic",
    "nameVi": "Chim Ruồi",
    "nameEn": "Hummingbird",
    "tier": "prismatic",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "10 tướng có Tốc Độ Đánh cao nhất của bạn sẽ bị thu nhỏ, nhận thêm 100% Tốc Độ Đánh."
  },
  {
    "id": "DA_18_LightningStorm_Prismatic",
    "nameVi": "Bão Sét",
    "nameEn": "Lightning Storm",
    "tier": "prismatic",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Mỗi 0.2 giây, gây sát thương chuẩn bằng 5% Máu Tối Đa lên 1 kẻ địch."
  },
  {
    "id": "DA_18_TatteredArmor_Prismatic",
    "nameVi": "Giáp Tả Tơi",
    "nameEn": "Tattered Armor",
    "tier": "prismatic",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Gây Cào Xé và Phân Tách 90% lên kẻ địch trong 45 giây."
  },
  {
    "id": "DA_18_Tremors_Prismatic",
    "nameVi": "Động Đất",
    "nameEn": "Tremors",
    "tier": "prismatic",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Mỗi 3 giây, Làm Choáng kẻ địch trong 1.5 giây."
  },
  {
    "id": "DA_18_UltraAscension_Prismatic",
    "nameVi": "Siêu Thăng Hoa",
    "nameEn": "Ultra Ascension",
    "tier": "prismatic",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Sau 12 giây, đồng minh nhận được 300% Khuếch Đại Sát Thương."
  },
  {
    "id": "DA_Barrier18_Prismatic",
    "nameVi": "Lá Chắn",
    "nameEn": "Barrier",
    "tier": "prismatic",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Đồng minh nhận được 7500 Lá Chắn, giảm dần trong 30 giây."
  },
  {
    "id": "DA_Blaze18_Prismatic",
    "nameVi": "Bỏng",
    "nameEn": "Blaze",
    "tier": "prismatic",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Lan một ngọn lửa dữ dội trên khắp bàn đấu!"
  },
  {
    "id": "DA_CloneCompanion18_Prismatic",
    "nameVi": "Bản Sao Đồng Hành",
    "nameEn": "Clone Companion",
    "tier": "prismatic",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Nhân bản tướng gây sát thương cao nhất của bạn. Bản sao gây 100% sát thương."
  },
  {
    "id": "DA_Combust18_Prismatic",
    "nameVi": "Bốc Cháy",
    "nameEn": "Combust",
    "tier": "prismatic",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Tướng của bạn phát nổ khi bị hạ gục, gây sát thương phép bằng 100% Máu Tối Đa."
  },
  {
    "id": "DA_Downpour18_Prismatic",
    "nameVi": "Mưa Như Trút",
    "nameEn": "Downpour",
    "tier": "prismatic",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Đội của bạn nhận 15 Hồi Năng Lượng."
  },
  {
    "id": "DA_GiantsAura18_Prismatic",
    "nameVi": "Hào Quang Khổng Lồ",
    "nameEn": "Giant's Aura",
    "tier": "prismatic",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Đồng minh nhiều Máu nhất của bạn trở thành một mối đe dọa thực sự."
  },
  {
    "id": "DA_Hireling18_Prismatic",
    "nameVi": "Tay Sai",
    "nameEn": "Hireling",
    "tier": "prismatic",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "3 tướng 5 vàng 2 sao tạm thời với 2 trang bị khuyên dùng sẽ gia nhập đội của bạn."
  },
  {
    "id": "DA_Hugify18_Prismatic",
    "nameVi": "Khổng Lồ Hóa",
    "nameEn": "Hugify",
    "tier": "prismatic",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "10 tướng có lượng Máu cao nhất của bạn sẽ tăng trưởng, nhận thêm 2500 Máu."
  },
  {
    "id": "DA_LateBloomer18_Prismatic",
    "nameVi": "Lớn Muộn",
    "nameEn": "Late Bloomer",
    "tier": "prismatic",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Một biệt đội gồm 5 tướng 1 vàng 4 sao sẽ tạm thời gia nhập đội của bạn."
  },
  {
    "id": "DA_Lucky718_Prismatic",
    "nameVi": "Số 7 May Mắn",
    "nameEn": "Lucky 7",
    "tier": "prismatic",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Nhận 777 lượt đổi cửa hàng."
  },
  {
    "id": "DA_PhantomArmor18_Prismatic",
    "nameVi": "Giáp Bóng Ma",
    "nameEn": "Phantom Armor",
    "tier": "prismatic",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Nhận 6 Giáp Máu Warmog Ánh Sáng tạm thời và 5 Nam Châm Ma Thuật."
  },
  {
    "id": "DA_StandAlone18_Prismatic",
    "nameVi": "Đứng Một Mình",
    "nameEn": "Stand Alone",
    "tier": "prismatic",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Tướng đứng một mình một hàng nhận được 100% Máu và 150% Khuếch Đại Sát Thương."
  },
  {
    "id": "DA_TreetopArchers_Prismatic",
    "nameVi": "Cung Thủ Ngọn Cây",
    "nameEn": "Treetop Archers",
    "tier": "prismatic",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Một số lượng cung thủ nhiều đến khó tin bắn tên từ những tán cây."
  },
  {
    "id": "DA_18_AfterShock",
    "nameVi": "Dư Chấn",
    "nameEn": "Aftershock",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Sau 8 giây, làm choáng tất cả kẻ địch trong 1.5 giây."
  },
  {
    "id": "DA_18_AllFives",
    "nameVi": "Chỉ 5 Vàng",
    "nameEn": "All Fives",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Làm mới cửa hàng với toàn tướng 5 vàng."
  },
  {
    "id": "DA_18_AllFours",
    "nameVi": "Chỉ 4 Vàng",
    "nameEn": "All Fours",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Làm mới cửa hàng với toàn tướng 4 vàng."
  },
  {
    "id": "DA_18_AllOnes",
    "nameVi": "Chỉ 1 Vàng",
    "nameEn": "All Ones",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Làm mới cửa hàng với toàn tướng 1 vàng."
  },
  {
    "id": "DA_18_AllThrees",
    "nameVi": "Chỉ 3 Vàng",
    "nameEn": "All Threes",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Làm mới cửa hàng với toàn tướng 3 vàng."
  },
  {
    "id": "DA_18_AllTwos",
    "nameVi": "Chỉ 2 Vàng",
    "nameEn": "All Twos",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Làm mới cửa hàng với toàn tướng 2 vàng."
  },
  {
    "id": "DA_18_BackrowStar",
    "nameVi": "Ngôi Sao Hàng Sau",
    "nameEn": "Backrow Star",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Một tướng ngẫu nhiên ở hàng sau nhận 100% Tốc Độ Đánh trong 7 giây."
  },
  {
    "id": "DA_18_BarkArmor",
    "nameVi": "Giáp Vỏ Cây",
    "nameEn": "Bark Armor",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Các tướng của bạn nhận 150 lá chắn trong 10 giây."
  },
  {
    "id": "DA_18_BloodMoney",
    "nameVi": "Tài Lộc Từ Máu",
    "nameEn": "Blood Money",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Nhận 1 vàng cho mỗi tướng bạn hạ gục."
  },
  {
    "id": "DA_18_BronzeSpoon",
    "nameVi": "Thìa Đồng",
    "nameEn": "Bronze Spoon",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Nhận 4 XP."
  },
  {
    "id": "DA_18_CircleofElders",
    "nameVi": "Hội Đồng Trưởng Lão",
    "nameEn": "Circle of Elders",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Nhận một bản sao của mỗi tướng 5 vàng."
  },
  {
    "id": "DA_18_Counterspell",
    "nameVi": "Phản Phép",
    "nameEn": "Counterspell",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Tăng Năng Lượng Tối Đa của tất cả kẻ địch thêm 15 cho đến lần tung chiêu tiếp theo của chúng."
  },
  {
    "id": "DA_18_Drizzle",
    "nameVi": "Rả Rích",
    "nameEn": "Drizzle",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Sau 8 giây giao tranh, đội của bạn nhận 10 Năng Lượng."
  },
  {
    "id": "DA_18_EarlyFix",
    "nameVi": "Sửa Lỗi Sớm",
    "nameEn": "Early Fix",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Nhận 1 Búa Rèn Trang Bị."
  },
  {
    "id": "DA_18_Experienced",
    "nameVi": "Lên Kinh Nghiệm",
    "nameEn": "Experienced",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Nhận 2 XP."
  },
  {
    "id": "DA_18_Fellowship",
    "nameVi": "Tình Bằng Hữu",
    "nameEn": "Fellowship",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Tướng nhận Lá Chắn bằng 4% Máu Tối Đa và 4% Khuếch Đại Sát Thương với mỗi đồng minh liền kề."
  },
  {
    "id": "DA_18_Fertilize",
    "nameVi": "Phân Bón",
    "nameEn": "Fertilize",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Nhận 1 XP cho mỗi kẻ địch bị hạ gục."
  },
  {
    "id": "DA_18_ForestMage",
    "nameVi": "Pháp Sư Rừng Già",
    "nameEn": "Forest Mage",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Lấp đầy cửa hàng của bạn với các Tinh Linh. Bạn chỉ có thể mua 1 Tinh Linh."
  },
  {
    "id": "DA_18_Freeroller",
    "nameVi": "Quay Miễn Phí",
    "nameEn": "Freeroller",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Nhận 2 lượt đổi."
  },
  {
    "id": "DA_18_GiantGrowth",
    "nameVi": "Tăng Trưởng Khổng Lồ",
    "nameEn": "Giant Growth",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Đơn vị có lượng Máu cao nhất của bạn sẽ lớn lên, nhận thêm 800 Máu."
  },
  {
    "id": "DA_18_GroveArmor",
    "nameVi": "Giáp Cây",
    "nameEn": "Grove Armor",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Tướng nhiều Máu nhất của bạn nhận được 15 Giáp và 15 Kháng Phép."
  },
  {
    "id": "DA_18_HeatedRivalry",
    "nameVi": "Kình Địch Nảy Lửa",
    "nameEn": "Heated Rivalry",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Nhận 1 Rengar hoặc 1 Kha'Zix. Tướng này nhận 3 điểm hạ gục."
  },
  {
    "id": "DA_18_HeroicSacrifice",
    "nameVi": "Hy Sinh Anh Dũng",
    "nameEn": "Heroic Sacrifice",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "3 tướng mạnh nhất nhận SỨC MẠNH ANH HÙNG, các đồng minh khác bị hiến tế."
  },
  {
    "id": "DA_18_Hummingbird",
    "nameVi": "Chim Ruồi",
    "nameEn": "Hummingbird",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Tướng có Tốc Độ Đánh cao nhất của bạn sẽ bị thu nhỏ, nhận thêm 20% Tốc Độ Đánh."
  },
  {
    "id": "DA_18_Infliction",
    "nameVi": "Trừng Trị",
    "nameEn": "Infliction",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Gây Làm Chậm, Thiêu Đốt, Cào Xé và Phân Tách lên kẻ địch trong 8 giây."
  },
  {
    "id": "DA_18_KillingFrenzy",
    "nameVi": "Cuồng Nộ Sát Nhân",
    "nameEn": "Killing Frenzy",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Các Tướng Đấu Sĩ hành quyết mục tiêu khi mục tiêu còn dưới 12% Máu. Họ nhận 30% Tốc Độ Đánh khi hạ gục."
  },
  {
    "id": "DA_18_LifeDebt",
    "nameVi": "Món Nợ Sinh Mệnh",
    "nameEn": "Life Debt",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Nhận 1 vàng cho mỗi 12 Máu người chơi đã mất."
  },
  {
    "id": "DA_18_LightningStorm",
    "nameVi": "Bão Sét",
    "nameEn": "Lightning Storm",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Mỗi 1 giây, gây sát thương chuẩn bằng 5% Máu Tối Đa lên 1 kẻ địch."
  },
  {
    "id": "DA_18_LightningStrike",
    "nameVi": "Sét Đánh",
    "nameEn": "Lightning Strike",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Gây sát thương chuẩn bằng 10% Máu Tối Đa lên tất cả kẻ địch."
  },
  {
    "id": "DA_18_LostTravelers",
    "nameVi": "Lữ Khách Lạc Lối",
    "nameEn": "Lost Travelers",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Nhận các tướng ngẫu nhiên có tổng giá là 3 vàng."
  },
  {
    "id": "DA_18_MajorPolymorph",
    "nameVi": "Biến Hóa Để Đời",
    "nameEn": "Major Polymorph",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Một tướng 4 vàng ngẫu nhiên mà bạn sở hữu sẽ vĩnh viễn biến thành tướng 5 vàng."
  },
  {
    "id": "DA_18_MercenaryForce",
    "nameVi": "Ngoại Binh",
    "nameEn": "Mercenary Force",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Nhận 3% Khuếch Đại Sát Thương với mỗi 10 vàng bạn có."
  },
  {
    "id": "DA_18_MinorPolymorph",
    "nameVi": "Biến Hóa Cỡ Nhỏ",
    "nameEn": "Minor Polymorph",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Một tướng 1 vàng ngẫu nhiên mà bạn sở hữu sẽ vĩnh viễn biến thành tướng 2 vàng."
  },
  {
    "id": "DA_18_Mitosis",
    "nameVi": "Nguyên Phân",
    "nameEn": "Mitosis",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Nhận 1 Máy Sao Chép Tướng Tí Hon."
  },
  {
    "id": "DA_18_Moonrise",
    "nameVi": "Trăng Lên",
    "nameEn": "Moonrise",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Sau 8 giây, tăng hiệu ứng của Mặt Trăng thêm 100%."
  },
  {
    "id": "DA_18_Payday",
    "nameVi": "Hoàn Tất Phi Vụ",
    "nameEn": "Payday",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Với mỗi tướng đồng minh sống sót sau giao tranh, nhận 2 Vàng."
  },
  {
    "id": "DA_18_PocketChange",
    "nameVi": "Tiền Lẻ",
    "nameEn": "Pocket Change",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Tướng 1 sao của bạn sẽ rơi ra 1 vàng khi bị hạ gục."
  },
  {
    "id": "DA_18_Polymorph",
    "nameVi": "Biến Hóa",
    "nameEn": "Polymorph",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Một tướng 2 vàng ngẫu nhiên mà bạn sở hữu sẽ vĩnh viễn biến thành tướng 3 vàng."
  },
  {
    "id": "DA_18_Preppers",
    "nameVi": "Dự Phòng",
    "nameEn": "Preppers",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Các trang bị tích số của bạn được tích sẵn một phần khi bắt đầu giao tranh tiếp theo."
  },
  {
    "id": "DA_18_ProlificPower",
    "nameVi": "Sức Mạnh Dồi Dào",
    "nameEn": "Prolific Power",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Các tướng của bạn nhận 4% Sức Mạnh Công Kích và Sức Mạnh Phép Thuật."
  },
  {
    "id": "DA_18_Propagate",
    "nameVi": "Nhân Giống",
    "nameEn": "Propagate",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Nhận 1 bản sao của tướng đồng minh đầu tiên hy sinh."
  },
  {
    "id": "DA_18_Radiantize",
    "nameVi": "Ánh Sáng Hóa",
    "nameEn": "Radiantize",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Sau 8 giây, 1 trang bị ngẫu nhiên đang được trang bị sẽ tạm thời trở thành dạng Ánh Sáng."
  },
  {
    "id": "DA_18_Resistant",
    "nameVi": "Chống Chịu",
    "nameEn": "Resistant",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Tướng Đỡ Đòn được giảm 10 sát thương nhận vào mỗi lần nhận sát thương."
  },
  {
    "id": "DA_18_Starfall",
    "nameVi": "Vẫn Tinh",
    "nameEn": "Starfall",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "6 lần đầu bạn làm mới cửa hàng trong vòng này, tướng có giá thấp nhất sẽ trở thành 2 sao."
  },
  {
    "id": "DA_18_SunfireSorcery",
    "nameVi": "Dương Hỏa Thuật",
    "nameEn": "Sunfire Sorcery",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Gây Thiêu Đốt và Vết Thương Sâu lên kẻ địch trong 10 giây."
  },
  {
    "id": "DA_18_Supercritical",
    "nameVi": "Siêu Chí Mạng",
    "nameEn": "Supercritical",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Các đồng minh có Chuẩn Xác nhận 25% Sát Thương Chí Mạng."
  },
  {
    "id": "DA_18_TatteredArmor",
    "nameVi": "Giáp Tả Tơi",
    "nameEn": "Tattered Armor",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Gây Cào Xé và Phân Tách 30% lên kẻ địch trong 10 giây."
  },
  {
    "id": "DA_18_Tremors",
    "nameVi": "Động Đất",
    "nameEn": "Tremors",
    "tier": "standard",
    "icon_url": "https://raw.communitydragon.org/latest/game/assets/ux/tft/hud/zaps/wands/set18_mechanicicon.png",
    "descriptionVi": "Mỗi 8 giây, Làm Choáng kẻ địch trong 1 giây."
  }
];
