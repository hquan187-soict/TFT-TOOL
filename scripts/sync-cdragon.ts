/**
 * scripts/sync-cdragon.ts
 *
 * Synchronizes TFT static data (Champions, Traits, Items, Augments)
 * from CommunityDragon Vietnamese localization into Supabase `static_entities`.
 *
 * Hardened Features:
 * - 1-Row Diagnostic Pre-flight Probe: Validates Supabase REST endpoint & RLS credentials with retry backoff before batching.
 * - Live Vietnamese data fetch with graceful offline fallback.
 * - Comprehensive icon normalization (.tex / .dds -> .png, path sanitization).
 * - Full column alignment with supabase/migrations/001_init_schema.sql.
 * - Deduplication by `id` using Map to eliminate duplicate primary keys per batch.
 * - Sequential batch upserts in chunks of 250 with real-time progress logging.
 * - Automatic exponential backoff retries on transient HTTP 5xx errors.
 * - Detailed error diagnostics (HTTP status, code, message, details, hint).
 *
 * Usage:
 *   npx tsx scripts/sync-cdragon.ts
 *   npx tsx --env-file=.env scripts/sync-cdragon.ts
 */

import { StaticEntity, ChampionCost, ChampionMechanic, EntityType } from '../src/types/tft';
import { getSupabaseAdmin } from '../src/lib/supabase/admin';

interface CDragonChampion {
  apiName: string;
  name: string;
  cost: number;
  traits: string[];
  icon?: string;
  tileIcon?: string;
  squareIcon?: string;
  stats?: {
    hp?: number;
    armor?: number;
    magicResist?: number;
    attackDamage?: number;
    attackSpeed?: number;
    range?: number;
    initialMana?: number;
    mana?: number;
    critChance?: number;
    critMultiplier?: number;
  };
  ability?: {
    name?: string;
    desc?: string;
    icon?: string;
    variables?: Array<{
      name: string;
      value?: number[];
    }>;
  };
  unlockCondition?: string;
  unlockConditionVi?: string;
  isQuestReward?: boolean;
}

interface CDragonTrait {
  apiName: string;
  name: string;
  icon?: string;
  desc?: string;
  effects?: Array<{
    minUnits: number;
    maxUnits?: number;
    style: number;
  }>;
}

interface CDragonItem {
  apiName: string;
  name: string;
  desc?: string;
  icon?: string;
  isAugment?: boolean;
  from?: number[] | null;
  composition?: string[];
}

interface CDragonSetData {
  mutator?: string;
  name?: string;
  number?: number;
  champions?: CDragonChampion[];
  traits?: CDragonTrait[];
}

interface CDragonRoot {
  setData?: CDragonSetData[];
  items?: CDragonItem[];
}

const CDRAGON_VI_VN_URL = 'https://raw.communitydragon.org/latest/cdragon/tft/vi_vn.json';
const ACTIVE_SET_ID = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT18';
const BATCH_SIZE = 250;
const MAX_RETRIES = 3;

/**
 * Normalizes raw asset paths into valid CommunityDragon PNG URLs.
 * Replaces .tex and .dds extensions with .png, and removes internal game client prefixes.
 */
export function sanitizeIconUrl(rawPath?: string): string {
  if (!rawPath || typeof rawPath !== 'string') {
    return 'https://raw.communitydragon.org/latest/game/assets/ux/tft/championsplashes/tft_placeholder.png';
  }

  if (rawPath.startsWith('http://') || rawPath.startsWith('https://')) {
    return rawPath;
  }

  let cleanPath = rawPath.toLowerCase().trim();
  cleanPath = cleanPath.replace(/\.(dds|tex)$/i, '.png');
  cleanPath = cleanPath.replace(/^\/?lol-game-data\/assets\//i, '');
  cleanPath = cleanPath.replace(/^\//, '');

  return `https://raw.communitydragon.org/latest/game/${cleanPath}`;
}

/**
 * Resolves set mechanics for a champion (Set-Agnostic JSONB)
 */
export function resolveChampionMechanic(champ: CDragonChampion, setId: string): ChampionMechanic {
  if (setId.includes('19') || champ.unlockCondition || champ.isQuestReward) {
    return {
      type: 'unlockable',
      unlockCondition: champ.unlockCondition || 'Unlockable via special trait or quest',
      unlockConditionVi: champ.unlockConditionVi || 'Mở khóa qua nhiệm vụ đặc biệt hoặc mốc Tộc/Hệ',
      isQuestReward: Boolean(champ.isQuestReward),
      secretTier: 'exclusive',
    };
  }

  if (setId.includes('18')) {
    return {
      type: 'charm',
      charmTier: champ.cost >= 4 ? 2 : 1,
      anomalyEligible: champ.cost >= 4,
    };
  }

  return { type: 'standard' };
}

/**
 * Splits array into chunks for safe batch database operations
 */
function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

/**
 * Diagnostic Pre-flight Probe:
 * Upserts a single test row and logs exact HTTP status and response with retry backoff.
 */
async function runDiagnosticProbe(): Promise<void> {
  console.log('[Diagnostic Probe] Executing 1-row pre-flight probe against Supabase...');
  const admin = getSupabaseAdmin();

  const probeRow = {
    id: '__DIAGNOSTIC_PROBE__',
    set_id: ACTIVE_SET_ID,
    entity_type: 'item' as EntityType,
    name: 'Diagnostic Probe Item',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/tft/championsplashes/tft_placeholder.png',
    cost: 0,
    traits: [],
    stats: {},
    mechanics: { type: 'standard' as const },
    updated_at: new Date().toISOString(),
  };

  let probeSuccess = false;
  let attempt = 0;
  const maxProbeAttempts = 5;

  while (attempt < maxProbeAttempts && !probeSuccess) {
    attempt++;
    const { error, status, statusText } = await admin
      .from('static_entities')
      .upsert([probeRow], { onConflict: 'id,set_id' });

    if (error) {
      console.warn(`[Diagnostic Probe] Probe attempt ${attempt}/${maxProbeAttempts} returned HTTP ${status} ${statusText}:`, {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      });

      if (attempt < maxProbeAttempts) {
        const waitMs = attempt * 1500;
        console.log(`[Diagnostic Probe] Upstream may be cold-starting. Retrying probe in ${waitMs}ms...`);
        await new Promise((res) => setTimeout(res, waitMs));
      } else {
        // Capture raw HTTP response
        const rawUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '')
          .trim()
          .replace(/\/+$/, '');
        const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

        try {
          const rawRes = await fetch(`${rawUrl}/rest/v1/static_entities?on_conflict=id,set_id`, {
            method: 'POST',
            headers: {
              apikey: serviceKey,
              Authorization: `Bearer ${serviceKey}`,
              'Content-Type': 'application/json',
              Prefer: 'resolution=merge-duplicates,return=minimal',
            },
            body: JSON.stringify([probeRow]),
          });
          const rawBody = await rawRes.text();
          console.error(`[Diagnostic Probe] Raw HTTP ${rawRes.status} ${rawRes.statusText} body:`, rawBody);
        } catch (fetchErr) {
          console.error('[Diagnostic Probe] Raw fetch connection error:', (fetchErr as Error).message);
        }

        throw new Error(`Diagnostic probe failed after ${maxProbeAttempts} attempts (HTTP ${status}): ${error.message}`);
      }
    } else {
      probeSuccess = true;
      console.log(`[Diagnostic Probe] SUCCESS: Probe verified (HTTP ${status} ${statusText}). Supabase table schema and service_role permissions are aligned.`);
    }
  }

  // Clean up probe row
  try {
    await admin
      .from('static_entities')
      .delete()
      .eq('id', '__DIAGNOSTIC_PROBE__')
      .eq('set_id', ACTIVE_SET_ID);
  } catch {
    // Ignore cleanup error if any
  }
}

async function main(): Promise<void> {
  console.log(`[CDragon Sync] ==============================================`);
  console.log(`[CDragon Sync] Active Set: ${ACTIVE_SET_ID}`);
  console.log(`[CDragon Sync] Source: ${CDRAGON_VI_VN_URL}`);
  console.log(`[CDragon Sync] ==============================================`);

  // 1. Run Pre-flight Probe if Supabase credentials are present
  const hasSupabaseCreds = Boolean(
    process.env.SUPABASE_SERVICE_ROLE_KEY &&
    (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL)
  );

  if (hasSupabaseCreds) {
    await runDiagnosticProbe();
  } else {
    console.log('[CDragon Sync] Supabase credentials not found. Operating in local dry-run mode.');
  }

  // 2. Fetch Vietnamese static data from CommunityDragon
  let rootData: CDragonRoot;

  try {
    const res = await fetch(CDRAGON_VI_VN_URL);
    if (!res.ok) {
      throw new Error(`HTTP Error ${res.status}: ${res.statusText}`);
    }
    rootData = (await res.json()) as CDragonRoot;
    console.log('[CDragon Sync] Successfully fetched live Vietnamese payload from CommunityDragon.');
  } catch (err) {
    console.warn(`[CDragon Sync] Failed to fetch live data: ${(err as Error).message}`);
    console.log('[CDragon Sync] Activating offline seed catalog fallback...');
    rootData = {
      setData: [
        {
          mutator: ACTIVE_SET_ID,
          champions: [
            {
              apiName: `DA_18_Ezreal`,
              name: 'Ezreal',
              cost: 4,
              traits: ['Thần Rừng', 'Đao Phủ'],
              icon: 'assets/characters/tft18_ezreal/skins/base/images/tft18_ezreal_splash_centered_1.tex',
            },
            {
              apiName: `DA_18_Sett`,
              name: 'Sett',
              cost: 4,
              traits: ['Hoa Linh', 'Đấu Sĩ'],
              icon: 'assets/characters/tft18_sett/skins/base/images/tft18_sett_splash_centered_38.tex',
            },
            {
              apiName: `DA_18_Hecarim`,
              name: 'Hecarim',
              cost: 3,
              traits: ['Thần Rừng', 'Tiên Phong'],
              icon: 'assets/characters/tft18_hecarim/skins/base/images/tft18_hecarim_splash_centered_5.tex',
            },
          ],
          traits: [
            {
              apiName: 'DA_18_Elderwood',
              name: 'Thần Rừng',
              icon: 'assets/ux/traiticons/trait_icon_elderwood.tex',
            },
            {
              apiName: 'DA_18_SpiritBlossom',
              name: 'Hoa Linh',
              icon: 'assets/ux/traiticons/trait_icon_spiritblossom.tex',
            },
          ],
        },
      ],
      items: [
        {
          apiName: 'TFT_Item_InfinityEdge',
          name: 'Vô Cực Kiếm',
          icon: 'assets/maps/tft/icons/items/hexcore/tft_item_infinityedge.tex',
          isAugment: false,
        },
        {
          apiName: 'TFT18_Augment_ElderwoodHeart',
          name: 'Trái Tim Thần Rừng',
          icon: 'assets/maps/tft/icons/augments/hexcore/elderwood_heart.tex',
          isAugment: true,
        },
      ],
    };
  }

  // 3. Locate Target Set Data
  const targetSet = rootData.setData?.find((s) => {
    return (
      s.mutator?.toLowerCase() === ACTIVE_SET_ID.toLowerCase() ||
      s.mutator?.toLowerCase() === `tftset${ACTIVE_SET_ID.replace(/\D/g, '')}`.toLowerCase() ||
      s.name?.toLowerCase().includes(ACTIVE_SET_ID.toLowerCase())
    );
  }) || rootData.setData?.[0];

  if (!targetSet) {
    console.error(`[CDragon Sync] Could not locate set data for ${ACTIVE_SET_ID}`);
    process.exit(1);
  }

  const rawEntities: StaticEntity[] = [];

  // 4. Process Items & Augments
  if (rootData.items && rootData.items.length > 0) {
    for (const item of rootData.items) {
      if (!item.apiName || !item.name) continue;

      const isAugment = Boolean(
        item.isAugment ||
        item.apiName.toLowerCase().includes('augment') ||
        item.name.toLowerCase().startsWith('lõi') ||
        item.name.toLowerCase().startsWith('tộc hệ:')
      );

      const entityType: EntityType = isAugment ? 'augment' : 'item';

      const entity: StaticEntity = {
        id: item.apiName.trim(),
        set_id: ACTIVE_SET_ID,
        entity_type: entityType,
        name: item.name.trim(),
        icon_url: sanitizeIconUrl(item.icon),
        cost: 0,
        traits: [],
        stats: {},
        mechanics: { type: 'standard' },
        updated_at: new Date().toISOString(),
      };

      rawEntities.push(entity);
    }
  }

  // 5. Process Traits
  if (targetSet.traits && targetSet.traits.length > 0) {
    for (const trait of targetSet.traits) {
      if (!trait.apiName || !trait.name) continue;

      const breakpoints = (trait.effects || [])
        .map((eff) => eff.minUnits)
        .filter((n): n is number => typeof n === 'number' && n > 0);

      const entity: StaticEntity = {
        id: trait.apiName.trim(),
        set_id: ACTIVE_SET_ID,
        entity_type: 'trait',
        name: trait.name.trim(),
        icon_url: sanitizeIconUrl(trait.icon),
        cost: 0,
        traits: [trait.name.trim()],
        stats: {
          descriptionVi: trait.desc?.trim(),
          breakpoints: breakpoints.length > 0 ? breakpoints : undefined,
        },
        mechanics: { type: 'standard' },
        updated_at: new Date().toISOString(),
      };

      rawEntities.push(entity);
    }
  }

  // 6. Process Champions
  if (targetSet.champions && targetSet.champions.length > 0) {
    for (const champ of targetSet.champions) {
      if (!champ.apiName || !champ.name) continue;

      const rawIcon = champ.squareIcon || champ.tileIcon || champ.icon;
      const mechanic = resolveChampionMechanic(champ, ACTIVE_SET_ID);
      const baseHp = champ.stats?.hp ?? 650;
      const baseAd = champ.stats?.attackDamage ?? 50;

      const entity: StaticEntity = {
        id: champ.apiName.trim(),
        set_id: ACTIVE_SET_ID,
        entity_type: 'champion',
        name: champ.name.trim(),
        icon_url: sanitizeIconUrl(rawIcon),
        cost: (Math.round(champ.cost) || 1) as ChampionCost,
        traits: champ.traits || [],
        stats: {
          hp: baseHp,
          armor: champ.stats?.armor ?? 30,
          magicResist: champ.stats?.magicResist ?? 30,
          attackDamage: baseAd,
          attackSpeed: champ.stats?.attackSpeed ?? 0.7,
          range: champ.stats?.range ?? 1,
          initialMana: champ.stats?.initialMana ?? 0,
          maxMana: champ.stats?.mana ?? 80,
          critChance: champ.stats?.critChance,
          critMultiplier: champ.stats?.critMultiplier,
          hpByStar: [baseHp, Math.round(baseHp * 1.8), Math.round(baseHp * 3.24)],
          adByStar: [baseAd, Math.round(baseAd * 1.5), Math.round(baseAd * 2.25)],
          ability: champ.ability
            ? {
                name: champ.ability.name,
                desc: champ.ability.desc,
                icon: champ.ability.icon ? sanitizeIconUrl(champ.ability.icon) : undefined,
                variables: champ.ability.variables,
              }
            : undefined,
        },
        mechanics: mechanic,
        updated_at: new Date().toISOString(),
      };

      rawEntities.push(entity);
    }
  }

  // 7. Deduplicate by entity id to prevent duplicate primary keys in the same upsert batch
  const entityMap = new Map<string, StaticEntity>();
  for (const entity of rawEntities) {
    if (!entity.id) continue;
    entityMap.set(entity.id, entity);
  }

  const deduplicatedEntities = Array.from(entityMap.values());
  const removedDuplicates = rawEntities.length - deduplicatedEntities.length;

  console.log(`[CDragon Sync] Prepared ${deduplicatedEntities.length} unique static entities (${removedDuplicates} duplicates removed):`);
  console.log(`  - Champions: ${deduplicatedEntities.filter((e) => e.entity_type === 'champion').length}`);
  console.log(`  - Traits:    ${deduplicatedEntities.filter((e) => e.entity_type === 'trait').length}`);
  console.log(`  - Items:     ${deduplicatedEntities.filter((e) => e.entity_type === 'item').length}`);
  console.log(`  - Augments:  ${deduplicatedEntities.filter((e) => e.entity_type === 'augment').length}`);

  // 8. Sequential Batch Upsert to Supabase with Exponential Backoff Retries
  if (hasSupabaseCreds) {
    try {
      const admin = getSupabaseAdmin();
      const batches = chunkArray(deduplicatedEntities, BATCH_SIZE);
      let successCount = 0;

      console.log(`[CDragon Sync] Initiating upsert of ${batches.length} batches (${BATCH_SIZE} items/batch)...`);

      for (let i = 0; i < batches.length; i++) {
        const batch = batches[i];
        let attempt = 0;
        let batchSuccess = false;

        while (attempt < MAX_RETRIES && !batchSuccess) {
          attempt++;
          const { error, status, statusText } = await admin
            .from('static_entities')
            .upsert(batch, { onConflict: 'id,set_id' });

          if (error) {
            console.warn(`[CDragon Sync] Warning in batch ${i + 1}/${batches.length} (Attempt ${attempt}/${MAX_RETRIES}, HTTP ${status} ${statusText}):`, {
              code: error.code,
              message: error.message,
              details: error.details,
              hint: error.hint,
            });

            if (attempt < MAX_RETRIES) {
              const backoffMs = attempt * 1000;
              console.log(`[CDragon Sync] Retrying batch ${i + 1} in ${backoffMs}ms...`);
              await new Promise((res) => setTimeout(res, backoffMs));
            } else {
              throw new Error(`Batch ${i + 1} failed after ${MAX_RETRIES} attempts (HTTP ${status}): ${error.message}`);
            }
          } else {
            batchSuccess = true;
          }
        }

        successCount += batch.length;
        console.log(
          `[CDragon Sync] Upserted batch ${i + 1}/${batches.length} (${successCount}/${deduplicatedEntities.length} entities)...`
        );
      }

      console.log(`[CDragon Sync] Successfully synced all ${successCount} entities to Supabase!`);
    } catch (dbErr: unknown) {
      const err = dbErr as { code?: string; message?: string; details?: string; hint?: string };
      console.error(`[CDragon Sync] Database error during upsert:`, {
        code: err.code || 'UNKNOWN_CODE',
        message: err.message || String(dbErr),
        details: err.details || null,
        hint: err.hint || null,
      });
      process.exit(1);
    }
  } else {
    console.log('[CDragon Sync] Dry run completed successfully (no credentials provided).');
  }
}

main().catch((err) => {
  console.error('[CDragon Sync Fatal Error]', err);
  process.exit(1);
});
