export interface DisconnectedOrbSlot {
  id: string;
  name: string;
  /** Counter-clockwise index starting from 0 (Elise at 12:00). */
  index: number;
  clock: string;
  directionVi: string;
  directionEn: string;
}

/**
 * Exact 14-unit Set 19 "Kết Nối Gián Đoạn" (Disconnected) loot-orb spawn ring.
 * Spawns counter-clockwise in alphabetical order starting with Elise at 12:00
 * (excludes unlockable 1-cost Kobuko).
 */
export const SET19_DISCONNECTED_SLOTS: readonly DisconnectedOrbSlot[] = [
  {
    id: 'TFT19_Elise',
    name: 'Elise',
    index: 0,
    clock: '12:00',
    directionVi: 'Đỉnh giữa',
    directionEn: 'Top center',
  },
  {
    id: 'TFT19_Gnar',
    name: 'Gnar',
    index: 1,
    clock: '11:10',
    directionVi: 'Trên trái',
    directionEn: 'Top-left',
  },
  {
    id: 'TFT19_Katarina',
    name: 'Katarina',
    index: 2,
    clock: '10:15',
    directionVi: 'Góc trên trái',
    directionEn: 'Upper-left',
  },
  {
    id: 'TFT19_Kayn',
    name: 'Kayn',
    index: 3,
    clock: '9:25',
    directionVi: 'Trái trên',
    directionEn: 'Left-upper',
  },
  {
    id: 'TFT19_Kennen',
    name: 'Kennen',
    index: 4,
    clock: '8:35',
    directionVi: 'Trái dưới',
    directionEn: 'Left-lower',
  },
  {
    id: 'TFT19_Lillia',
    name: 'Lillia',
    index: 5,
    clock: '7:45',
    directionVi: 'Góc dưới trái',
    directionEn: 'Lower-left',
  },
  {
    id: 'TFT19_Neeko',
    name: 'Neeko',
    index: 6,
    clock: '6:50',
    directionVi: 'Đáy trái',
    directionEn: 'Bottom-left',
  },
  {
    id: 'TFT19_Olaf',
    name: 'Olaf',
    index: 7,
    clock: '6:00',
    directionVi: 'Đáy giữa',
    directionEn: 'Bottom center',
  },
  {
    id: 'TFT19_Sett',
    name: 'Sett',
    index: 8,
    clock: '5:10',
    directionVi: 'Đáy phải',
    directionEn: 'Bottom-right',
  },
  {
    id: 'TFT19_Taric',
    name: 'Taric',
    index: 9,
    clock: '4:15',
    directionVi: 'Góc dưới phải',
    directionEn: 'Lower-right',
  },
  {
    id: 'TFT19_Varus',
    name: 'Varus',
    index: 10,
    clock: '3:25',
    directionVi: 'Phải dưới',
    directionEn: 'Right-lower',
  },
  {
    id: 'TFT19_Yunara',
    name: 'Yunara',
    index: 11,
    clock: '2:35',
    directionVi: 'Phải trên',
    directionEn: 'Right-upper',
  },
  {
    id: 'TFT19_Ziggs',
    name: 'Ziggs',
    index: 12,
    clock: '1:45',
    directionVi: 'Góc trên phải',
    directionEn: 'Upper-right',
  },
  {
    id: 'TFT19_Zoe',
    name: 'Zoe',
    index: 13,
    clock: '12:50',
    directionVi: 'Trên phải',
    directionEn: 'Top-right',
  },
] as const;

export interface DisconnectedOrbCoords {
  xPct: number;
  yPct: number;
  angleDeg: number;
}

/**
 * Computes percentage coordinates on the arena oval in counter-clockwise order
 * starting at 12:00 (-90 deg).
 */
export function getDisconnectedOrbCoords(
  index: number,
  total = SET19_DISCONNECTED_SLOTS.length,
  rx = 41,
  ry = 38.5,
  cx = 50,
  cy = 47.5
): DisconnectedOrbCoords {
  const angle = -Math.PI / 2 - (index * 2 * Math.PI) / total;
  return {
    xPct: Number((cx + rx * Math.cos(angle)).toFixed(3)),
    yPct: Number((cy + ry * Math.sin(angle)).toFixed(3)),
    angleDeg: Number(((angle * 180) / Math.PI).toFixed(2)),
  };
}
