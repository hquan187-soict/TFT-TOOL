# Graph Report - Toàn bộ thông tin mùa 19.pdf  (2026-12-01)

## Corpus Check
- 1 files · ~23,863 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 20 nodes · 23 edges · 4 communities
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: semantic extraction totals unavailable

## Community Hubs (Navigation)
- Augments and Prismatic Quests
- Traits and Music
- Champion Stats and Portraits
- Champion Unlocks and Chase Units

## God Nodes (most connected - your core abstractions)
1. `Set 19 champion roster` - 7 edges
2. `Set 19 Prismatic Tour` - 4 edges
3. `Set 19 traits` - 4 edges
4. `Set 19 augment catalog` - 4 edges
5. `Malzahar` - 3 edges
6. `Baron Nashor` - 3 edges
7. `Sona` - 3 edges
8. `Heartsteel` - 3 edges
9. `Unlockable champions` - 2 edges
10. `Five Mystical Instruments` - 2 edges

## Surprising Connections (you probably didn't know these)
- `Set 19 Prismatic Tour` --references--> `Set 19 traits`  [EXTRACTED]
  D:/Downloads/Toàn bộ thông tin mùa 19.pdf → D:/Downloads/Toàn bộ thông tin mùa 19.pdf  _Bridges community 0 → community 1_
- `Set 19 Prismatic Tour` --references--> `Set 19 champion roster`  [EXTRACTED]
  D:/Downloads/Toàn bộ thông tin mùa 19.pdf → D:/Downloads/Toàn bộ thông tin mùa 19.pdf  _Bridges community 0 → community 2_
- `Set 19 champion roster` --references--> `Malzahar`  [EXTRACTED]
  D:/Downloads/Toàn bộ thông tin mùa 19.pdf → D:/Downloads/Toàn bộ thông tin mùa 19.pdf  _Bridges community 2 → community 3_
- `Set 19 champion roster` --references--> `Sona`  [EXTRACTED]
  D:/Downloads/Toàn bộ thông tin mùa 19.pdf → D:/Downloads/Toàn bộ thông tin mùa 19.pdf  _Bridges community 2 → community 1_

## Communities (4 total, 0 thin omitted)

### Community 0 - "Augments and Prismatic Quests"
Cohesion: 0.33
Nodes (6): Augment icon artwork, Augment offering stages, Set 19 augment catalog, Prismatic Tour cosmetics, Prismatic trait quest augments, Set 19 Prismatic Tour

### Community 1 - "Traits and Music"
Cohesion: 0.40
Nodes (6): Heartsteel Bias selection, Trait breakpoints, Collab, Heartsteel, Sona, Set 19 traits

### Community 2 - "Champion Stats and Portraits"
Cohesion: 0.50
Nodes (4): Champion ability scaling, Champion base mana, Champion portrait thumbnails, Set 19 champion roster

### Community 3 - "Champion Unlocks and Chase Units"
Cohesion: 0.67
Nodes (4): Baron Nashor, Five Mystical Instruments, Malzahar, Unlockable champions

## Knowledge Gaps
- **9 isolated node(s):** `Champion base mana`, `Champion ability scaling`, `Champion portrait thumbnails`, `Trait breakpoints`, `Augment icon artwork` (+4 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 9 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Set 19 champion roster` connect `Champion Stats and Portraits` to `Augments and Prismatic Quests`, `Traits and Music`, `Champion Unlocks and Chase Units`?**
  _High betweenness centrality (0.617) - this node is a cross-community bridge._
- **What connects `Champion base mana`, `Champion ability scaling`, `Champion portrait thumbnails` to the rest of the system?**
  _9 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Why does `Set 19 Prismatic Tour` connect `Augments and Prismatic Quests` to `Traits and Music`, `Champion Stats and Portraits`?**
  _High betweenness centrality (0.526) - this node is a cross-community bridge._