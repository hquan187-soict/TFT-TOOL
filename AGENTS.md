# AGENTS.md — TFT Tool Master Router & AI Operational Guide

## Project Overview
"TFT Tool" is a zero-cost, cloud-native Teamfight Tactics (TFT) meta analytics & utility web application designed for Vietnamese TFT players. It aggregates high-tier match data across 4 global regions, clusters meta team compositions, and presents actionable analytics with zero infrastructure cost ($0/month).

## Tech Stack
- **Framework:** Next.js 15+ (App Router) with React 19
- **Language:** TypeScript 5+ (Strict Mode enforced, `no any`)
- **Styling:** Tailwind CSS + Lucide React (High-contrast dark mode)
- **Database:** Supabase (PostgreSQL with RLS + JSONB mechanics)
- **Automation:** GitHub Actions cron workers (Crawler & CDragon sync)
- **Hosting:** Vercel Hobby + Supabase Free + GitHub Actions Free

## Critical Rule: Read Types First
> [!IMPORTANT]
> ANY AI agent working on data logic, backend queries, crawler jobs, or UI components **MUST READ** `src/types/tft.ts` before modifying code. This is the single source of truth for all TFT data contracts.

## Agent Routing Rules
When working on specific domains, inspect the corresponding rules and skills:
1. **Backend & Database Architecture:**
   - Read: `.agent/rules/01-architecture.md`
   - Covers: Rate limits, RLS, secret management, set-agnostic schema, JSONB mechanics.
2. **Frontend & UI/UX Design:**
   - Read: `.agent/rules/02-ui-ux-design.md`
   - Covers: Theme colors (`#0B0F19`, `#131B2E`), tier borders, champion cost colors, Vietnamese localization, accordion layout, mobile responsiveness.
3. **Data Ingestion & CommunityDragon Sync:**
   - Read: `.agent/skills/cdragon-sync/SKILL.md`
   - Covers: CDragon vi_vn schema mapping, set mechanic extraction (Set 18 charms, Set 19 unlockables).
4. **Riot API Match Crawler & Clustering:**
   - Read: `.agent/skills/riot-meta-crawler/SKILL.md`
   - Covers: 4-region round-robin scheduling, Jaccard similarity comp clustering (>= 70%), spicy off-meta detection.

## Internationalization & Terminology Policy
- **Code & Comments:** English only.
- **UI Text & TFT Terminology:** Vietnamese only (e.g., *Đội Hình Meta*, *Xoay Bài Theo Đồ*, *Tướng*, *Tộc/Hệ*, *Bài Dị*).
- **Set Agnosticism:** Never hardcode set-specific mechanics or set numbers into components. Read `process.env.NEXT_PUBLIC_ACTIVE_SET_ID` or database `set_id`.
