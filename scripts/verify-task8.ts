/**
 * scripts/verify-task8.ts
 *
 * Automated verification suite for Task 8:
 * 1. Resilient Item Entity Resolution & 0 wrong Infinity Edge fallbacks.
 * 2. Raw LaTeX elimination in Player Summary (`Mới nhất → Cũ hơn`).
 * 3. Instant navigation with Next.js prefetch & loading skeletons.
 * 4. Zero broken assets across Supabase `public.meta_comps`.
 *
 * Usage:
 *   npx tsx --env-file=.env scripts/verify-task8.ts
 */

import fs from 'fs';
import path from 'path';
import { resolveItemEntity, buildItemEntityMap, normalizeItemKey } from '../src/lib/adapters/item-resolver';
import { TFT_STANDARD_ITEMS, resolveItem } from '../src/lib/items';
import { getSupabaseAdmin } from '../src/lib/supabase/admin';

let passedAssertions = 0;
let totalAssertions = 0;

function assert(condition: boolean, message: string) {
  totalAssertions++;
  if (condition) {
    passedAssertions++;
    console.log(`  ✓ ${message}`);
  } else {
    console.error(`  ✗ FAIL: ${message}`);
  }
}

async function run() {
  console.log('===============================================================');
  console.log('  TASK 8 VERIFICATION SUITE');
  console.log('===============================================================\n');

  // ── TEST 1: Item ID Resolution & CDragon Asset Guarantee ───────────────
  console.log('[Test 1] Resilient Item Entity & Icon Resolution:');

  const testCases = [
    { input: 'TFT_Item_InfinityEdge', expectedIcon: 'tft_item_infinityedge.png', expectedName: 'Vô Cực Kiếm' },
    { input: 'DA_GargoyleStoneplate', expectedIcon: 'tft_item_gargoylestoneplate.png', expectedName: 'Thú Tượng Thạch Giáp' },
    { input: 'DA_DragonsClaw', expectedIcon: 'tft_item_dragonsclaw.png', expectedName: 'Vuốt Rồng' },
    { input: 'DA_JeweledGauntlet', expectedIcon: 'tft_item_jeweledgauntlet.png', expectedName: 'Găng Bảo Thạch' },
    { input: 'DA_StrikersFlail', expectedIcon: 'tft_item_powergauntlet.png', expectedName: 'Chùy Đoản Côn' },
    { input: 'DA_HextechGunblade', expectedIcon: 'tft_item_hextechgunblade.png', expectedName: 'Kiếm Súng Hextech' },
    { input: 'DA_SteadfastHeart', expectedIcon: 'tft_item_nightharvester.png', expectedName: 'Trái Tim Kiên Định' },
    { input: 'TFT_Item_SteadfastHeart', expectedIcon: 'tft_item_nightharvester.png', expectedName: 'Trái Tim Kiên Định' },
    { input: 'steadfast_heart', expectedIcon: 'tft_item_nightharvester.png', expectedName: 'Trái Tim Kiên Định' },
    { input: 'TFT18_Item_InfinityEdge', expectedIcon: 'tft_item_infinityedge.png', expectedName: 'Vô Cực Kiếm' },
    { input: 'https://raw.communitydragon.org/latest/game/assets/items/tft/da_gargoylestoneplate.png', expectedIcon: 'tft_item_gargoylestoneplate.png', expectedName: 'Thú Tượng Thạch Giáp' },
  ];

  for (const tc of testCases) {
    const res = resolveItemEntity(tc.input);
    assert(
      res.icon_url.includes(tc.expectedIcon),
      `Input "${tc.input}" resolves to icon containing "${tc.expectedIcon}"`
    );
    assert(
      res.name === tc.expectedName,
      `Input "${tc.input}" resolves to Vietnamese name "${tc.expectedName}"`
    );
    assert(
      !res.icon_url.includes('assets/items/tft/'),
      `Input "${tc.input}" eliminates broken "assets/items/tft/" path`
    );
  }

  // Verify TFT_STANDARD_ITEMS steadfast_heart URL
  const steadfast = TFT_STANDARD_ITEMS.steadfast_heart;
  assert(
    Boolean(steadfast && steadfast.icon_url.includes('tft_item_nightharvester.png')),
    'TFT_STANDARD_ITEMS.steadfast_heart points to valid tft_item_nightharvester.png'
  );

  // Verify resolveItem does NOT default unknown items to Infinity Edge
  const unknownRes = resolveItem('unknown_custom_item_xyz');
  assert(
    !unknownRes.icon_url.includes('tft_item_infinityedge.png'),
    'Unknown item does not falsely default to Infinity Edge icon'
  );

  // ── TEST 2: Raw LaTeX Bug Elimination ──────────────────────────────────
  console.log('\n[Test 2] Raw LaTeX Bug Fix in /player:');
  const histogramPath = path.resolve('src/components/player/PlacementHistogramCard.tsx');
  const histogramContent = fs.readFileSync(histogramPath, 'utf-8');
  assert(
    !histogramContent.includes('\\rightarrow'),
    'src/components/player/PlacementHistogramCard.tsx has no literal \\rightarrow'
  );
  assert(
    histogramContent.includes('Mới nhất → Cũ hơn'),
    'src/components/player/PlacementHistogramCard.tsx renders clean Unicode arrow "Mới nhất → Cũ hơn"'
  );

  // ── TEST 3: Navigation Speed & Instant Skeletons ─────────────────────────
  console.log('\n[Test 3] Instant Navigation & Skeletons:');
  const navbarPath = path.resolve('src/components/layout/Navbar.tsx');
  const navbarContent = fs.readFileSync(navbarPath, 'utf-8');
  assert(
    navbarContent.includes('prefetch={true}'),
    'Navbar links specify explicit prefetch={true} for instant routing'
  );

  const homeLoading = fs.existsSync(path.resolve('src/app/loading.tsx'));
  const itemsLoading = fs.existsSync(path.resolve('src/app/items/loading.tsx'));
  const playerLoading = fs.existsSync(path.resolve('src/app/player/loading.tsx'));
  const builderLoading = fs.existsSync(path.resolve('src/app/builder/loading.tsx'));

  assert(homeLoading, 'src/app/loading.tsx exists for instant Home transitions');
  assert(itemsLoading, 'src/app/items/loading.tsx exists for instant Items transitions');
  assert(playerLoading, 'src/app/player/loading.tsx exists for instant Player transitions');
  assert(builderLoading, 'src/app/builder/loading.tsx exists for instant Builder transitions');

  // ── TEST 4: Database Cleanliness ────────────────────────────────────────
  console.log('\n[Test 4] Supabase meta_comps Asset Verification:');
  const admin = getSupabaseAdmin();
  const { data: comps } = await admin
    .from('meta_comps')
    .select('comp_signature, core_units, board_positioning');

  let brokenCount = 0;
  for (const c of comps || []) {
    for (const u of c.core_units || []) {
      for (const item of u.bis_items || []) {
        if (item.includes('assets/items/tft/')) brokenCount++;
      }
    }
  }

  assert(
    brokenCount === 0,
    `Supabase meta_comps has 0 broken "assets/items/tft/" URLs (inspected ${comps?.length || 0} comps)`
  );

  console.log('\n===============================================================');
  console.log(`  SUMMARY: ${passedAssertions}/${totalAssertions} assertions passed (${Math.round((passedAssertions / totalAssertions) * 100)}%)`);
  console.log('===============================================================\n');

  if (passedAssertions !== totalAssertions) {
    process.exit(1);
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
