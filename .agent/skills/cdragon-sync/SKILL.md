---
name: cdragon-sync
description: Synchronizes TFT champions, traits, items, and augments from CommunityDragon into Supabase static_entities with Vietnamese localization.
---

# Skill: CommunityDragon Static Data Synchronizer

## Purpose
Fetches, sanitizes, and normalizes complete TFT static assets (champions, traits, items, augments) from CommunityDragon into Supabase `static_entities` using Vietnamese localization.

## Source Endpoints
- **Primary Vietnamese JSON:**
  `https://raw.communitydragon.org/latest/cdragon/tft/vi_vn.json`
- **Asset Base URL (Icons & Splash Arts):**
  `https://raw.communitydragon.org/latest/game/`
  *(Note: Asset paths starting with `/lol-game-data/assets/` map to lowercase paths on CommunityDragon).*

## Execution CLI
```bash
npm run sync:static
# or: npx tsx scripts/sync-live-static.ts --dry-run
```

## Schema Transformation Workflow
1. **Download & Filter Set Data:**
   - Locate `setData` array in CDragon payload.
   - Filter by active set identifier specified by `process.env.NEXT_PUBLIC_ACTIVE_SET_ID` (e.g. `TFTSet18`, `TFTSet19`).
2. **Normalize Champion Data:**
   - Extract:
     - `id`: Internal champion key (e.g., `TFT18_Corki`, `TFT19_Silco`).
     - `name`: Vietnamese name (e.g., `Corki`, `Silco`).
     - `cost`: Numeric cost (1 to 5).
     - `traits`: Array of trait names matching Vietnamese localization.
     - `stats`: Object with base HP, Armor, MR, Attack Damage, Attack Speed, Range, Mana.
3. **Set-Agnostic Mechanic Mapping (`mechanics` JSONB):**
   - For Set 18:
     ```json
     {
       "type": "charm",
       "charmTier": 1,
       "anomalyEligible": true
     }
     ```
   - For Set 19 (Unlockable Champions / Nhiệm Vụ Mở Khóa):
     ```json
     {
       "type": "unlockable",
       "unlockCondition": "Activate 4 Chem-Baron and reach level 8",
       "unlockConditionVi": "Kích hoạt 4 Trùm Hóa Kỹ và đạt cấp độ 8",
       "isQuestReward": true,
       "secretTier": "exclusive"
     }
     ```
   - Standard Champions:
     ```json
     {
       "type": "standard"
     }
     ```
4. **Upsert to Supabase `static_entities`:**
   - Perform batch upsert on conflict `(id, set_id)` using Supabase service-role client.
