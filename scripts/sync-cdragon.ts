/**
 * scripts/sync-cdragon.ts
 *
 * Synchronizes TFT static data (Champions, Traits, Items, Augments)
 * from CommunityDragon Vietnamese localization into Supabase `static_entities`.
 *
 * Usage:
 *   npx tsx scripts/sync-cdragon.ts
 */

import { StaticEntity, ChampionCost, ChampionMechanic } from '../src/types/tft';
import { getSupabaseAdmin } from '../src/lib/supabase/admin';

interface CDragonChampion {
  apiName: string;
  name: string;
  cost: number;
  traits: string[];
  icon?: string;
  tileIcon?: string;
  stats?: {
    hp?: number;
    armor?: number;
    magicResist?: number;
    attackDamage?: number;
    attackSpeed?: number;
    range?: number;
    initialMana?: number;
    mana?: number;
  };
  // Future set mechanics support
  unlockCondition?: string;
  unlockConditionVi?: string;
  isQuestReward?: boolean;
}

interface CDragonSetData {
  mutator?: string;
  name?: string;
  number?: number;
  champions?: CDragonChampion[];
  traits?: Array<{
    apiName: string;
    name: string;
    icon?: string;
    effects?: Array<{
      minUnits: number;
      maxUnits?: number;
      style: number;
    }>;
  }>;
}

interface CDragonRoot {
  setData?: CDragonSetData[];
  items?: Array<{
    apiName: string;
    name: string;
    desc?: string;
    icon?: string;
    from?: number[];
  }>;
}

const CDRAGON_VI_VN_URL = 'https://raw.communitydragon.org/latest/cdragon/tft/vi_vn.json';
const ACTIVE_SET_ID = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT18';

function sanitizeIconUrl(rawPath?: string): string {
  if (!rawPath) return '/placeholder.png';
  if (rawPath.startsWith('http://') || rawPath.startsWith('https://')) {
    return rawPath;
  }
  // Remove dds extension and prefix with CDragon base
  const cleanPath = rawPath.toLowerCase().replace('.dds', '.png').replace('/lol-game-data/assets/', '');
  return `https://raw.communitydragon.org/latest/game/${cleanPath}`;
}

function resolveChampionMechanic(champ: CDragonChampion, setId: string): ChampionMechanic {
  // Check if champion has unlock condition (Set 19 Unlockable Mechanic)
  if (setId.includes('19') || champ.unlockCondition || champ.isQuestReward) {
    return {
      type: 'unlockable',
      unlockCondition: champ.unlockCondition || 'Unlockable via special trait or quest',
      unlockConditionVi: champ.unlockConditionVi || 'Mở khóa qua nhiệm vụ đặc biệt hoặc mốc Tộc/Hệ',
      isQuestReward: Boolean(champ.isQuestReward),
      secretTier: 'exclusive',
    };
  }

  // Check Set 18 Charms / Anomaly
  if (setId.includes('18')) {
    return {
      type: 'charm',
      charmTier: champ.cost >= 4 ? 2 : 1,
      anomalyEligible: champ.cost >= 4,
    };
  }

  return { type: 'standard' };
}

async function main(): Promise<void> {
  console.log(`[CDragon Sync] Starting static synchronization for active set: ${ACTIVE_SET_ID}`);
  console.log(`[CDragon Sync] Fetching: ${CDRAGON_VI_VN_URL}`);

  let rootData: CDragonRoot;
  try {
    const res = await fetch(CDRAGON_VI_VN_URL);
    if (!res.ok) {
      throw new Error(`HTTP Error ${res.status}: ${res.statusText}`);
    }
    rootData = (await res.json()) as CDragonRoot;
  } catch (err) {
    console.warn(`[CDragon Sync] Failed to fetch live CDragon data: ${(err as Error).message}`);
    console.log('[CDragon Sync] Falling back to offline seed catalog mode...');
    rootData = {
      setData: [
        {
          mutator: ACTIVE_SET_ID,
          champions: [
            {
              apiName: `${ACTIVE_SET_ID}_Corki`,
              name: 'Corki',
              cost: 4,
              traits: ['Tái Chế', 'Pháo Thủ'],
              icon: 'https://raw.communitydragon.org/latest/game/assets/characters/tft_corki/hud/tft_corki_square.png',
            },
            {
              apiName: `${ACTIVE_SET_ID}_Silco`,
              name: 'Silco',
              cost: 4,
              traits: ['Trùm Hóa Kỹ', 'Thống Trị'],
              icon: 'https://raw.communitydragon.org/latest/game/assets/characters/tft_silco/hud/tft_silco_square.png',
            },
            {
              apiName: `${ACTIVE_SET_ID}_Powder`,
              name: 'Powder',
              cost: 1,
              traits: ['Gia Đình', 'Phế Liệu'],
              icon: 'https://raw.communitydragon.org/latest/game/assets/characters/tft_powder/hud/tft_powder_square.png',
            },
            {
              apiName: `${ACTIVE_SET_ID}_Warwick`,
              name: 'Warwick',
              cost: 5,
              traits: ['Trùm Hóa Kỹ', 'Thí Nghiệm'],
              unlockCondition: 'Reach 4 Chem-Baron and 50 Stacks',
              unlockConditionVi: 'Kích hoạt 4 Trùm Hóa Kỹ và tích lũy 50 điểm Hóa Kỹ',
              isQuestReward: true,
              icon: 'https://raw.communitydragon.org/latest/game/assets/characters/tft_warwick/hud/tft_warwick_square.png',
            },
          ],
        },
      ],
    };
  }

  // Find set matching ACTIVE_SET_ID
  const targetSet = rootData.setData?.find((s) => {
    return s.mutator?.toLowerCase().includes(ACTIVE_SET_ID.toLowerCase()) ||
           (s.name && s.name.toLowerCase().includes(ACTIVE_SET_ID.toLowerCase()));
  }) || rootData.setData?.[0];

  if (!targetSet || !targetSet.champions) {
    console.error(`[CDragon Sync] Could not locate set data for ${ACTIVE_SET_ID}`);
    process.exit(1);
  }

  const entitiesToUpsert: StaticEntity[] = [];

  for (const champ of targetSet.champions) {
    if (!champ.apiName || !champ.name) continue;

    const mechanic = resolveChampionMechanic(champ, ACTIVE_SET_ID);
    const entity: StaticEntity = {
      id: champ.apiName,
      set_id: ACTIVE_SET_ID,
      entity_type: 'champion',
      name: champ.name,
      icon_url: sanitizeIconUrl(champ.tileIcon || champ.icon),
      cost: (champ.cost || 1) as ChampionCost,
      traits: champ.traits || [],
      stats: {
        hp: champ.stats?.hp ?? 650,
        armor: champ.stats?.armor ?? 30,
        magicResist: champ.stats?.magicResist ?? 30,
        attackDamage: champ.stats?.attackDamage ?? 50,
        attackSpeed: champ.stats?.attackSpeed ?? 0.7,
        range: champ.stats?.range ?? 1,
        initialMana: champ.stats?.initialMana ?? 0,
        maxMana: champ.stats?.mana ?? 80,
      },
      mechanics: mechanic,
    };

    entitiesToUpsert.push(entity);
  }

  console.log(`[CDragon Sync] Prepared ${entitiesToUpsert.length} champions for ${ACTIVE_SET_ID}`);

  // Upsert to Supabase if credentials available
  if (process.env.SUPABASE_SERVICE_ROLE_KEY && (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL)) {
    try {
      const admin = getSupabaseAdmin();
      const { error } = await admin
        .from('static_entities')
        .upsert(entitiesToUpsert, { onConflict: 'id,set_id' });

      if (error) {
        throw error;
      }
      console.log(`[CDragon Sync] Successfully synced ${entitiesToUpsert.length} entities to Supabase!`);
    } catch (dbErr) {
      console.error(`[CDragon Sync] Database error during upsert: ${(dbErr as Error).message}`);
    }
  } else {
    console.log('[CDragon Sync] SUPABASE_SERVICE_ROLE_KEY not configured. Dry run completed successfully.');
  }
}

main().catch((err) => {
  console.error('[CDragon Sync Fatal Error]', err);
  process.exit(1);
});
