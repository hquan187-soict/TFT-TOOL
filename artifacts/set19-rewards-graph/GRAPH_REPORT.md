# Graph Report - tft-rewards-graph  (2026-11-24)

## Corpus Check
- 20 files · ~78,803 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 282 nodes · 457 edges · 14 communities
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- DatabaseHubClient.tsx
- ChampionInspectorTab.tsx
- ItemCodexTab.tsx
- TraitsCodexTab.tsx
- page.tsx
- Navbar.tsx
- tft.ts
- traits.ts
- i18n.ts
- set19-reward-tables.ts
- item-resolver.ts
- set19-ground-truth.ts
- trait-resolver.ts
- set19-specials.ts

## God Nodes (most connected - your core abstractions)
1. `DatabaseHubClient()` - 9 edges
2. `resolveItemEntity()` - 9 edges
3. `ChampionInspectorTab()` - 8 edges
4. `TraitsCodexTab()` - 8 edges
5. `getSet19EmblemVisual()` - 8 edges
6. `ItemCodexTab()` - 8 edges
7. `fetchDatabasePayload()` - 8 edges
8. `TraitCard()` - 7 edges
9. `OddsAndMechanicsTab()` - 7 edges
10. `normalizeItemKey()` - 6 edges

## Surprising Connections (you probably didn't know these)
- `DatabaseHubClient()` --calls--> `ChampionInspectorTab()`  [EXTRACTED]
  src/components/database/DatabaseHubClient.tsx → src/components/database/ChampionInspectorTab.tsx
- `DatabaseHubClient()` --calls--> `ItemCodexTab()`  [EXTRACTED]
  src/components/database/DatabaseHubClient.tsx → src/components/database/ItemCodexTab.tsx
- `DatabaseHubClient()` --calls--> `TraitsCodexTab()`  [EXTRACTED]
  src/components/database/DatabaseHubClient.tsx → src/components/database/TraitsCodexTab.tsx
- `resolveItem()` --calls--> `resolveItemEntity()`  [EXTRACTED]
  src/lib/items.ts → src/lib/adapters/item-resolver.ts
- `DatabaseHubClient()` --calls--> `ChampionDetailDrawer()`  [EXTRACTED]
  src/components/database/DatabaseHubClient.tsx → src/components/database/ChampionDetailDrawer.tsx

## Import Cycles
- None detected.

## Communities (14 total, 0 thin omitted)

### Community 0 - "DatabaseHubClient.tsx"
Cohesion: 0.09
Nodes (33): BuildRowCard(), BuildSectionKey, ChampionDetailDrawer(), ChampionDetailDrawerProps, DamageTypeBadge(), SET19_NAME_EN_BY_ID, SET19_TRAITS_EN_BY_ID, DatabaseHubClient() (+25 more)

### Community 1 - "ChampionInspectorTab.tsx"
Cohesion: 0.13
Nodes (21): AkaliPairCallout(), ASSASSIN_ROLE_TRAITS, ChampionGridTile(), ChampionInspectorTab(), ChampionInspectorTabProps, COST_FILTERS, deriveChampionRole(), FIGHTER_ROLE_TRAITS (+13 more)

### Community 2 - "ItemCodexTab.tsx"
Cohesion: 0.14
Nodes (21): buildUnifiedCodexItems(), CodexItemGroup, COMPONENT_BONUS_BY_NAME, COMPONENT_BONUS_EN_BY_VI, COMPONENT_EN_BY_ID, COMPONENT_NAME_VI_TO_EN, EMBLEM_EN_BY_ID, getComponentEntityId() (+13 more)

### Community 3 - "TraitsCodexTab.tsx"
Cohesion: 0.14
Nodes (20): BandMechanicCardData, canonicalTraitGroupKey(), COMPONENT_VI_TO_EN, EMBLEM_BY_TRAIT_ID, getComponentEntityId(), getComponentIconByName(), getTierStyleClasses(), isCleanTraitText() (+12 more)

### Community 4 - "page.tsx"
Cohesion: 0.29
Nodes (12): DatabaseLoading(), buildSet19AugmentFallbacks(), buildSet19ChampionFallbacks(), buildSet19TraitFallbacks(), DatabasePage(), fetchDatabasePayload(), isValidPngUrl(), mergeSet19Augments() (+4 more)

### Community 5 - "Navbar.tsx"
Cohesion: 0.17
Nodes (9): DESKTOP_NAV_ITEMS, DesktopNavItem, DropdownLinkDef, MOBILE_NAV_TABS, MobileNavTab, Navbar(), NavbarProps, NavKey (+1 more)

### Community 6 - "tft.ts"
Cohesion: 0.06
Nodes (36): BilingualEntityMetadata, BoardObjectType, BoardUnit, BuilderSpecialState, ChampionAbility, ChampionAbilityScaling, ChampionCost, ChampionMechanic (+28 more)

### Community 7 - "traits.ts"
Cohesion: 0.25
Nodes (5): CalculatedTraitSynergy, SET19_TRAIT_BREAKPOINTS, TFT18_TRAIT_BREAKPOINTS, TraitBreakpoint, TraitStyle

### Community 8 - "i18n.ts"
Cohesion: 0.40
Nodes (3): Language, TranslationKey, translations

### Community 9 - "set19-reward-tables.ts"
Cohesion: 0.22
Nodes (6): SET19_REWARD_POOLS, SET19_REWARD_TABLES, Set19RewardGroup, Set19RewardPool, Set19RewardRow, Set19RewardTable

### Community 10 - "item-resolver.ts"
Cohesion: 0.10
Nodes (33): buildDynamicItemRecipes(), buildItemEntityMap(), CANONICAL_FULL_ICON_URLS, CANONICAL_HEXCORE_ICONS, classifyItemHolderRole(), computeSet19ItemTopHolders(), DynamicRecipeEntry, DynamicRecipeMatrix (+25 more)

### Community 11 - "set19-ground-truth.ts"
Cohesion: 0.08
Nodes (29): getSet19ChampionTelemetry(), normalizeSet19LookupSlug(), RAW_SET19_CHAMPIONS, SET19_AUGMENTS, SET19_BASELINE_COMPS, SET19_CHAMPION_TELEMETRY_BY_ID, SET19_CHAMPIONS, SET19_EMBLEMS (+21 more)

### Community 12 - "trait-resolver.ts"
Cohesion: 0.21
Nodes (15): SET19_TRAITS, buildTraitEntityMap(), CANONICAL_SET18_TRAITS, CANONICAL_SET19_TRAITS, CanonicalTraitSeed, DEFAULT_FALLBACK_MAPS, enrichCoreTraits(), foldUnicode() (+7 more)

### Community 13 - "set19-specials.ts"
Cohesion: 0.40
Nodes (4): SET19_SPECIAL_PATCH, SET19_SPECIALS, Set19Special, Set19SpecialGroup

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `resolveItemEntity()` connect `item-resolver.ts` to `set19-ground-truth.ts`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Should `DatabaseHubClient.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08879492600422834 - nodes in this community are weakly interconnected._
- **Why does `ItemCodexTab()` connect `ItemCodexTab.tsx` to `DatabaseHubClient.tsx`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Should `ChampionInspectorTab.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.12987012987012986 - nodes in this community are weakly interconnected._
- **Why does `TraitsCodexTab()` connect `TraitsCodexTab.tsx` to `DatabaseHubClient.tsx`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Should `ItemCodexTab.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.13852813852813853 - nodes in this community are weakly interconnected._
- **Should `TraitsCodexTab.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._