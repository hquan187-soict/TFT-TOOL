---
name: riot-meta-crawler
description: Crawls high-ELO TFT matches across 4 regions, groups comps via Jaccard similarity clustering, and flags Spicy off-meta boards.
---

# Skill: Riot API Meta Crawler & Clustering Engine

## Purpose
Automates match data collection from Riot Games API across 4 global regions, filters competitive high-ELO matches (Challenger & Grandmaster), and groups top-placing boards into distinct meta compositions using Jaccard Similarity clustering.

## 4-Region Round-Robin Strategy
To avoid exceeding regional rate limits and ensure balanced global meta representation, the crawler alternates across 4 routing regions:

| Platform Routing | Regional Routing | Primary Server Target | Queue Type |
|---|---|---|---|
| `vn2` | `sea` | Vietnam | `RANKED_TFT` |
| `kr` | `asia` | South Korea | `RANKED_TFT` |
| `na1` | `americas` | North America | `RANKED_TFT` |
| `euw1` | `europe` | Europe West | `RANKED_TFT` |

### Crawl Cycle Order:
1. `vn2` (Challenger top 50 summoners) -> match list via `sea.api.riotgames.com`
2. `kr` (Challenger top 50 summoners) -> match list via `asia.api.riotgames.com`
3. `na1` (Challenger top 50 summoners) -> match list via `americas.api.riotgames.com`
4. `euw1` (Challenger top 50 summoners) -> match list via `europe.api.riotgames.com`

## Deduplication & Storage
- Matches are tracked in `processed_matches` by `(match_id)`.
- If `match_id` exists, the match is skipped to save API calls and bandwidth.
- Only Top 4 boards (`placement <= 4`) are fed into the clustering pipeline.

## Jaccard Similarity Clustering Algorithm
Compositions are clustered based on the overlap of core champions:

1. **Unit Set Definition:**
   For a board with units $U = \{u_1, u_2, ..., u_k\}$, we filter for primary units (ignoring 1-star synergy filler without items).
2. **Jaccard Distance Calculation:**
   $$J(A, B) = \frac{|A \cap B|}{|A \cup B|}$$
3. **Cluster Threshold:**
   If $J(A, B) \ge 0.70$ (70% shared core units), board $B$ is merged into cluster $A$.
4. **Signature Generation:**
   Sort top 4 most frequent 3+ cost units in the cluster alphabetically to form the stable `comp_signature` (e.g., `corki-rumble-gangplank-vi`).
5. **Item Aggregation:**
   Track the top 3 most frequently equipped items per carry unit to compute the Best-in-Slot (BiS) item trio.

## Spicy Off-Meta ("Bài Dị") Identification
A composition is automatically flagged with `is_spicy = true` if it meets both criteria:
- **Playrate:** Below 3% of total sampled games (niche / unexpected).
- **Average Placement:** Outstanding performance, strictly $< 3.60$.
- Marked in UI with the Vietnamese label **"Bài Dị Leo Rank"** and a distinct glowing visual accent.
