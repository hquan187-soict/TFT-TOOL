# Product Requirements Document (PRD) — TFT Tool

## 1. Executive Summary & Product Vision
**TFT Tool** is a lightweight, zero-cost ($0/month), cloud-native Teamfight Tactics (TFT) meta analytics and situational utility web application designed for a close-knit group of ~20 competitive Vietnamese TFT players. It continuously aggregates high-ELO match data (Challenger & Grandmaster) from 4 global regions (`vn2`, `kr`, `na1`, `euw1`), clusters winning team compositions, and pairs cold statistical analytics with actionable, Vietnamese-localized strategic advice.

## 2. Target Users & Operating Principles
- **Primary Users:** A private community of ~20 high-frequency Vietnamese TFT climbers needing real-time meta intel and fast tactical decisions during matches.
- **Platform:** Web application accessible on desktop and mobile browsers.
- **Zero Anti-Cheat / Vanguard Risk:** Strictly browser-based. No desktop `.exe`, memory reading, injection, or in-game overlay that could trigger Riot Vanguard false positives.
- **Infrastructure Budget:** Strictly **$0/month**:
  - Hosting: Vercel Hobby Tier.
  - Database: Supabase Free Tier (PostgreSQL with RLS + 500MB storage budget).
  - Background Workers: GitHub Actions free runner minutes (cron every 30m).
- **Access Control:** Public read-only for players; lightweight secret-key `/admin` portal for curating Vietnamese tips, pinning comps, and overriding tier rankings.

## 3. Core Feature Roadmap (Prioritized)

### P1: Hybrid Meta Tier List (Core Value)
- Auto-clustered from Top 4 Challenger/GM matches across 4 regions via Jaccard similarity ($\ge 70\%$).
- Best-in-Slot (BiS) item trio calculated from equipment frequencies per carry/tank champion.
- **"Bài Dị Leo Rank" (Spicy Off-Meta) Detector:** Highlights niche boards with low play rate ($< 3\%$) and outstanding average placement ($< 3.60$).
- Two-tier accordion card: collapsed glanceable stats (Avg Placement, Top 4%, BiS items) $\rightarrow$ expanded 28-hex positioning board, early game transition, and Vietnamese pro tips.

### P2: Smart Item Flex ("Xoay Bài Theo Mảnh Đồ")
- Interactive bench component selector (2 to 4 components).
- Instantly lists all craftable completed items and matches them against the top 3 highest-performing meta compositions that utilize those completed items.

### P3: Set-Agnostic Encyclopedia
- Searchable directory of Champions, Traits, Items, and Augments synchronized from CommunityDragon's Vietnamese localization feed.
- Dynamic mechanic rendering (e.g., Set 18 Charms/Anomalies, Set 19 Unlockable Champions).

### P4: Player Lookup & URL-Encoded Team Builder (Sprint 2)
- VN2 summoner match history lookup with 5-minute Supabase/ISR caching.
- Interactive 28-hex drag-and-drop board builder with shareable URL state.

## 4. Non-Functional Requirements
- **Performance:** Sub-second page loads via Next.js Edge ISR caching (`revalidate = 300`).
- **Language Policy:** UI labels and TFT terminology in natural Vietnamese; code, comments, schema, and AI governance in crisp English.
- **Future-Proofing:** Complete set-agnostic architecture driven by `NEXT_PUBLIC_ACTIVE_SET_ID` and PostgreSQL `JSONB` mechanics columns.
