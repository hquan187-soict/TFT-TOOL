'use client';

import React, { useState, useMemo } from 'react';
import Image from 'next/image';
import { StaticEntity, TraitEffectTier } from '@/types/tft';
import { TFT18_CODEX_TRAITS, CodexTraitMetadata } from '@/lib/data/tft18-codex';
import { SET19_TRAITS } from '@/lib/adapters/set19-ground-truth';
import { TFT18_TRAIT_BREAKPOINTS, SET19_TRAIT_BREAKPOINTS } from '@/lib/traits';
import {
  buildTraitEntityMap,
  normalizeTraitKey,
  resolveTraitEntity,
  TRAIT_KEY_ALIASES,
} from '@/lib/adapters/trait-resolver';
import {
  TFT_EMBLEM_ITEMS,
  TFT_BASE_COMPONENTS,
  COMPONENT_NAME_TO_ID,
  ItemMeta,
} from '@/lib/items';
import { getCostBorderColor } from '@/lib/utils';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { Search, X, Hexagon } from 'lucide-react';

interface TraitsCodexTabProps {
  traits: StaticEntity[];
  champions: StaticEntity[];
  activeSetId?: string;
  onInspectChampion: (championId: string) => void;
}

function canonicalTraitGroupKey(raw: string): string {
  const norm = normalizeTraitKey(raw);
  return TRAIT_KEY_ALIASES[norm] || norm;
}

type TraitCategoryFilter = 'all' | 'origin' | 'class' | 'unique' | 'craftable_emblem';

interface ResolvedTraitEntry {
  id: string;
  name: string;
  nameEn?: string;
  category: 'origin' | 'class' | 'unique';
  icon_url: string;
  descriptionVi: string;
  breakpoints: number[];
  tierEffects: TraitEffectTier[];
  emblem?: ItemMeta;
  champions: StaticEntity[];
}

function isCleanTraitText(str?: string): boolean {
  if (!str || !str.trim()) return false;
  return !/[@{}<>]|%i:/i.test(str);
}

function findEmblemForTrait(
  traitName: string,
  emblemKey?: string
): ItemMeta | undefined {
  if (emblemKey && TFT_EMBLEM_ITEMS[emblemKey]) {
    return TFT_EMBLEM_ITEMS[emblemKey];
  }
  const clean = traitName.trim().toLowerCase();
  for (const item of Object.values(TFT_EMBLEM_ITEMS)) {
    const n = item.name.toLowerCase();
    if (n === `ấn ${clean}` || n.replace(/^ấn\s+/, '') === clean) {
      return item;
    }
  }
  return undefined;
}

function getComponentIconByName(compName: string): string {
  const compId = COMPONENT_NAME_TO_ID[compName];
  const found = TFT_BASE_COMPONENTS.find(
    (c) => c.id === compId || c.name === compName
  );
  return found?.iconUrl || compName;
}

function getTierStyleClasses(style: TraitEffectTier['style']): string {
  switch (style) {
    case 'prismatic':
      return 'bg-sky-500/15 text-sky-800 dark:text-sky-200 border-sky-500/40';
    case 'gold':
      return 'bg-amber-500/15 text-amber-800 dark:text-amber-200 border-amber-500/40';
    case 'silver':
      return 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)]';
    case 'bronze':
    default:
      return 'bg-orange-500/15 text-orange-800 dark:text-orange-200 border-orange-500/35';
  }
}

function TraitCard({
  trait,
  onInspectChampion,
}: {
  trait: ResolvedTraitEntry;
  onInspectChampion: (championId: string) => void;
}) {
  const [iconErr, setIconErr] = useState(false);

  const categoryBadge =
    trait.category === 'origin'
      ? { label: 'TỘC', cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30' }
      : trait.category === 'class'
      ? { label: 'HỆ', cls: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30' }
      : { label: 'ĐỘC NHẤT', cls: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30' };

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] rounded-lg p-4 flex flex-col justify-between gap-3.5 transition-colors">
      <div className="space-y-3">
        {/* Header: Trait Icon + Name + Category + Breakpoint Summary + Emblem Recipe */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-[var(--bg-slot)] border border-[var(--border-strong)] flex items-center justify-center shrink-0 overflow-hidden">
              {!iconErr && trait.icon_url && !trait.icon_url.includes('placeholder') ? (
                <Image
                  src={trait.icon_url}
                  alt={trait.name}
                  width={26}
                  height={26}
                  className="w-6 h-6 object-contain invert dark:invert-0"
                  unoptimized
                  onError={() => setIconErr(true)}
                />
              ) : (
                <Hexagon className="w-5 h-5" style={{ color: 'var(--tier-b)' }} />
              )}
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] tracking-tight">
                  {trait.name}
                </h3>
                {trait.nameEn && trait.nameEn !== trait.name && (
                  <span className="text-xs font-mono text-[var(--text-muted)]">
                    ({trait.nameEn})
                  </span>
                )}
                <span
                  className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded border ${categoryBadge.cls}`}
                >
                  {categoryBadge.label}
                </span>
                <span className="text-[11px] font-mono font-bold text-[var(--text-secondary)] bg-[var(--bg-slot)] border border-[var(--border-subtle)] px-2 py-0.5 rounded tabular-nums">
                  Mốc: {trait.breakpoints.join(' / ')}
                </span>
              </div>
              <div className="text-[11px] text-[var(--text-muted)] mt-0.5 font-mono tabular-nums">
                {trait.champions.length} tướng thuộc {trait.name}
              </div>
            </div>
          </div>

          {/* Matching Emblem Recipe Pill */}
          {trait.emblem && (
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-[var(--bg-slot)] border border-[var(--border-strong)] shrink-0 self-start">
              {trait.emblem.recipe ? (
                <div className="flex items-center gap-1.5">
                  <ItemIcon
                    item={getComponentIconByName(trait.emblem.recipe[0])}
                    name={trait.emblem.recipe[0]}
                    size={20}
                    showTooltip
                  />
                  <span className="text-[11px] font-mono text-[var(--text-muted)]">+</span>
                  <ItemIcon
                    item={getComponentIconByName(trait.emblem.recipe[1])}
                    name={trait.emblem.recipe[1]}
                    size={20}
                    showTooltip
                  />
                  <span className="text-[11px] font-mono text-[var(--text-muted)]">→</span>
                  <ItemIcon
                    item={trait.emblem.id}
                    name={trait.emblem.name}
                    size={22}
                    showTooltip
                  />
                  <span className="text-[11px] font-bold" style={{ color: 'var(--tier-a)' }}>
                    {trait.emblem.name}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <ItemIcon
                    item={trait.emblem.id}
                    name={trait.emblem.name}
                    size={20}
                    showTooltip
                  />
                  <div className="leading-tight">
                    <div className="text-[11px] font-bold text-[var(--text-primary)]">
                      {trait.emblem.name}
                    </div>
                    <div className="text-[9px] text-[var(--text-muted)]">
                      Không ghép được
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Vietnamese Description */}
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          {trait.descriptionVi}
        </p>

        {/* Activation Breakpoints Detail Rows */}
        {trait.tierEffects.length > 0 && (
          <div className="rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)]">
            {trait.tierEffects.map((eff) => (
              <div
                key={eff.minUnits}
                className="px-2.5 py-1.5 flex items-center gap-2.5 text-xs"
              >
                <span
                  className={`w-7 py-0.5 rounded text-center font-mono font-black text-[11px] border tabular-nums shrink-0 ${getTierStyleClasses(
                    eff.style
                  )}`}
                >
                  ({eff.minUnits})
                </span>
                <span className="text-[11px] text-[var(--text-primary)] leading-snug">
                  {eff.descriptionVi}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Associated Champions with Mandatory 2px Cost Borders */}
      <div className="pt-2.5 border-t border-[var(--border-subtle)]">
        <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2 tabular-nums">
          Tướng Thuộc Hệ ({trait.champions.length}) — Nhấp Để Xem Kỹ Năng &amp; Đồ Chuẩn
        </div>

        {trait.champions.length > 0 ? (
          <div className="flex items-center gap-2 flex-wrap">
            {trait.champions.map((champ) => {
              const borderColor = getCostBorderColor(champ.cost);
              return (
                <button
                  key={champ.id}
                  type="button"
                  onClick={() => onInspectChampion(champ.id)}
                  className="group flex items-center gap-1.5 pr-2 rounded-md bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors"
                  title={`Xem chi tiết ${champ.name} (${champ.cost} Vàng)`}
                >
                  <TraitUnitAvatar
                    iconUrl={champ.icon_url}
                    name={champ.name}
                    borderColor={borderColor}
                  />
                  <div className="text-left py-0.5">
                    <div className="text-[11px] font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] leading-tight">
                      {champ.name}
                    </div>
                    <div
                      className="text-[9px] font-mono font-bold tabular-nums leading-tight"
                      style={{ color: borderColor }}
                    >
                      {champ.cost}g
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <span className="text-[11px] text-[var(--text-muted)]">
            Đang đồng bộ danh sách tướng của mốc tộc/hệ này.
          </span>
        )}
      </div>
    </div>
  );
}

function TraitUnitAvatar({
  iconUrl,
  name,
  borderColor,
}: {
  iconUrl: string;
  name: string;
  borderColor: string;
}) {
  const [err, setErr] = useState(false);
  return (
    <div
      className="w-8 h-8 rounded-l-md overflow-hidden bg-[var(--bg-slot)] shrink-0 champion-cost-border"
      style={{ border: `2px solid ${borderColor}` }}
    >
      {!err && iconUrl ? (
        <Image
          src={iconUrl}
          alt={name}
          width={32}
          height={32}
          className="w-full h-full object-cover"
          unoptimized
          onError={() => setErr(true)}
        />
      ) : (
        <div
          className="w-full h-full flex items-center justify-center text-[10px] font-bold bg-[var(--bg-slot)]"
          style={{ color: borderColor }}
        >
          {name.slice(0, 2)}
        </div>
      )}
    </div>
  );
}

export const TraitsCodexTab: React.FC<TraitsCodexTabProps> = ({
  traits,
  champions,
  activeSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19',
  onInspectChampion,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<TraitCategoryFilter>('all');

  // Merge live Supabase traits + active-set ground-truth codex + champion associations
  const resolvedTraits = useMemo((): ResolvedTraitEntry[] => {
    const isSet19 = activeSetId.toUpperCase().includes('19');

    // Group champions by both exact trait name and normalized canonical key (handles EN/VI variants)
    const champsByTrait = new Map<string, StaticEntity[]>();
    const champsByCanonicalKey = new Map<string, StaticEntity[]>();
    for (const champ of champions) {
      if (champ.cost < 1 || champ.cost > 7) continue;
      for (const rawT of champ.traits || []) {
        const tName = rawT.trim();
        if (!tName) continue;
        const list = champsByTrait.get(tName) || [];
        if (!list.some((existing) => existing.id === champ.id)) {
          list.push(champ);
        }
        champsByTrait.set(tName, list);

        const canonKey = canonicalTraitGroupKey(tName);
        if (canonKey) {
          const canonList = champsByCanonicalKey.get(canonKey) || [];
          if (!canonList.some((existing) => existing.id === champ.id)) {
            canonList.push(champ);
          }
          champsByCanonicalKey.set(canonKey, canonList);
        }
      }
    }
    for (const list of champsByTrait.values()) {
      list.sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name, 'vi'));
    }
    for (const list of champsByCanonicalKey.values()) {
      list.sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name, 'vi'));
    }

    const seenNames = new Set<string>();
    const seenCanonKeys = new Set<string>();
    const merged: ResolvedTraitEntry[] = [];

    const dbByName = new Map<string, StaticEntity>();
    for (const dbTrait of traits) {
      if (dbTrait.name && !dbTrait.name.startsWith('tft_')) {
        dbByName.set(dbTrait.name.toLowerCase(), dbTrait);
      }
    }

    const resolvedTraitMap = buildTraitEntityMap(traits, activeSetId);

    if (isSet19) {
      for (const st of SET19_TRAITS) {
        const dbMatch =
          dbByName.get(st.name.toLowerCase()) ||
          resolveTraitEntity(st.name, resolvedTraitMap) ||
          resolveTraitEntity(st.nameEn, resolvedTraitMap) ||
          resolveTraitEntity(st.id, resolvedTraitMap);

        seenNames.add(st.name.toLowerCase());
        const canonKey = canonicalTraitGroupKey(st.name);
        if (canonKey) seenCanonKeys.add(canonKey);

        const bp =
          dbMatch?.stats?.breakpoints && dbMatch.stats.breakpoints.length > 0
            ? dbMatch.stats.breakpoints
            : st.breakpoints;

        const category: 'origin' | 'class' | 'unique' =
          st.type === 'unique' ? 'unique' : st.type === 'class' ? 'class' : 'origin';

        const associated =
          champsByTrait.get(st.name) ||
          (canonKey ? champsByCanonicalKey.get(canonKey) : undefined) ||
          [];

        merged.push({
          id: dbMatch?.id || st.id,
          name: st.name,
          nameEn:
            (dbMatch as (StaticEntity & { name_en?: string }) | undefined)?.name_en ||
            dbMatch?.mechanics?.name_en ||
            st.nameEn,
          category,
          icon_url:
            dbMatch?.icon_url &&
            !dbMatch.icon_url.includes('placeholder') &&
            !/\.(tex|dds)$/i.test(dbMatch.icon_url)
              ? dbMatch.icon_url
              : st.iconUrl,
          descriptionVi: isCleanTraitText(dbMatch?.stats?.descriptionVi)
            ? dbMatch!.stats.descriptionVi!
            : st.descriptionVi,
          breakpoints: bp,
          tierEffects:
            dbMatch?.stats?.traitEffects && dbMatch.stats.traitEffects.length > 0
              ? dbMatch.stats.traitEffects
              : bp.map((count, idx) => ({
                  minUnits: count,
                  style:
                    bp.length === 1
                      ? 'gold'
                      : idx === bp.length - 1 && bp.length >= 3
                      ? 'prismatic'
                      : idx >= 2 || idx === bp.length - 1
                      ? 'gold'
                      : idx === 1
                      ? 'silver'
                      : 'bronze',
                  descriptionVi: `Kích hoạt mốc ${count} ${st.name}`,
                })),
          emblem: findEmblemForTrait(st.name),
          champions: associated,
        });
      }
    } else {
      const codexByName = new Map<string, CodexTraitMetadata>();
      for (const ct of TFT18_CODEX_TRAITS) {
        codexByName.set(ct.name.toLowerCase(), ct);
        codexByName.set(ct.id.toLowerCase(), ct);
      }

      for (const ct of TFT18_CODEX_TRAITS) {
        const dbMatch =
          dbByName.get(ct.name.toLowerCase()) ||
          resolveTraitEntity(ct.name, resolvedTraitMap) ||
          resolveTraitEntity(ct.id, resolvedTraitMap);
        seenNames.add(ct.name.toLowerCase());
        const canonKey = canonicalTraitGroupKey(ct.name);
        if (canonKey) seenCanonKeys.add(canonKey);

        merged.push({
          id: dbMatch?.id || ct.id,
          name: ct.name,
          nameEn:
            (dbMatch as (StaticEntity & { name_en?: string }) | undefined)?.name_en ||
            ct.nameEn,
          category: ct.category,
          icon_url:
            dbMatch?.icon_url &&
            !dbMatch.icon_url.includes('placeholder') &&
            !/\.(tex|dds)$/i.test(dbMatch.icon_url)
              ? dbMatch.icon_url
              : ct.icon_url,
          descriptionVi: isCleanTraitText(dbMatch?.stats?.descriptionVi)
            ? dbMatch!.stats.descriptionVi!
            : ct.descriptionVi,
          breakpoints:
            dbMatch?.stats?.breakpoints && dbMatch.stats.breakpoints.length > 0
              ? dbMatch.stats.breakpoints
              : ct.breakpoints,
          tierEffects: ct.tierEffects,
          emblem: findEmblemForTrait(ct.name, ct.emblemKey),
          champions:
            champsByTrait.get(ct.name) ||
            (canonKey ? champsByCanonicalKey.get(canonKey) : undefined) ||
            [],
        });
      }
    }

    // 2. Append any additional live DB traits not already in active codex
    for (const dbTrait of traits) {
      const cleanName = dbTrait.name?.trim();
      if (!cleanName || cleanName.startsWith('tft_') || seenNames.has(cleanName.toLowerCase())) {
        continue;
      }
      const canonKey = canonicalTraitGroupKey(cleanName);
      if (canonKey && seenCanonKeys.has(canonKey)) continue;

      const associated =
        champsByTrait.get(cleanName) ||
        (canonKey ? champsByCanonicalKey.get(canonKey) : undefined) ||
        [];
      if (associated.length === 0) continue;

      seenNames.add(cleanName.toLowerCase());
      if (canonKey) seenCanonKeys.add(canonKey);

      const bp =
        dbTrait.stats?.breakpoints ||
        (isSet19 ? SET19_TRAIT_BREAKPOINTS[cleanName] : TFT18_TRAIT_BREAKPOINTS[cleanName]) ||
        (associated.length === 1 ? [1] : [2, 4, 6]);

      const emblem = findEmblemForTrait(cleanName);
      const inferredCategory: 'origin' | 'class' | 'unique' =
        bp.length === 1 && bp[0] === 1
          ? 'unique'
          : emblem?.recipe?.[0] === 'Chảo Vàng'
          ? 'class'
          : 'origin';

      merged.push({
        id: dbTrait.id,
        name: cleanName,
        nameEn: dbTrait.name_en || dbTrait.mechanics?.name_en,
        category: inferredCategory,
        icon_url: dbTrait.icon_url,
        descriptionVi: isCleanTraitText(dbTrait.stats?.descriptionVi)
          ? dbTrait.stats!.descriptionVi!
          : `Kích hoạt mốc ${bp.join(' / ')} tướng ${cleanName} để mở khóa hiệu ứng hiệp lực đặc trưng cho đội hình.`,
        breakpoints: bp,
        tierEffects: bp.map((count, idx) => ({
          minUnits: count,
          style:
            bp.length === 1
              ? 'gold'
              : idx === bp.length - 1 && bp.length >= 3
              ? 'prismatic'
              : idx >= 2 || idx === bp.length - 1
              ? 'gold'
              : idx === 1
              ? 'silver'
              : 'bronze',
          descriptionVi: `Kích hoạt mốc ${count} ${cleanName}`,
        })),
        emblem,
        champions: associated,
      });
    }

    return merged;
  }, [traits, champions, activeSetId]);

  const filteredTraits = useMemo(() => {
    const q = search.trim().toLowerCase();
    return resolvedTraits.filter((t) => {
      if (categoryFilter === 'origin' && t.category !== 'origin') return false;
      if (categoryFilter === 'class' && t.category !== 'class') return false;
      if (categoryFilter === 'unique' && t.category !== 'unique') return false;
      if (categoryFilter === 'craftable_emblem' && !t.emblem?.recipe) return false;

      if (q) {
        const nameMatch =
          t.name.toLowerCase().includes(q) ||
          (t.nameEn || '').toLowerCase().includes(q);
        const descMatch = t.descriptionVi.toLowerCase().includes(q);
        const emblemMatch = t.emblem?.name.toLowerCase().includes(q);
        const unitMatch = t.champions.some((c) => c.name.toLowerCase().includes(q));
        return nameMatch || descMatch || Boolean(emblemMatch) || unitMatch;
      }
      return true;
    });
  }, [resolvedTraits, categoryFilter, search]);

  const CATEGORY_PILLS: Array<{ id: TraitCategoryFilter; labelVi: string }> = [
    { id: 'all', labelVi: 'Tất Cả' },
    { id: 'origin', labelVi: 'Tộc (Origins)' },
    { id: 'class', labelVi: 'Hệ (Classes)' },
    { id: 'unique', labelVi: 'Độc Nhất (5 Vàng)' },
    { id: 'craftable_emblem', labelVi: 'Có Ấn Ghép Được (Xẻng / Chảo)' },
  ];

  return (
    <div className="space-y-4">
      {/* ── Filter Bar ── */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-3.5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên tộc/hệ, hiệu ứng kích hoạt, công thức ấn hoặc tên tướng..."
              className="w-full h-8 pl-8 pr-8 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-md text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <span className="font-mono font-bold text-xs text-[var(--text-primary)] tabular-nums px-2.5 py-1 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] self-start sm:self-auto">
            {filteredTraits.length}/{resolvedTraits.length} tộc &amp; hệ
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {CATEGORY_PILLS.map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setCategoryFilter(pill.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors ${
                categoryFilter === pill.id
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                  : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              {pill.labelVi}
            </button>
          ))}
        </div>
      </div>

      {/* ── Traits Grid ── */}
      {filteredTraits.length === 0 ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg py-16 text-center space-y-2">
          <p className="text-sm font-semibold text-[var(--text-secondary)]">
            Không tìm thấy Tộc/Hệ nào khớp với từ khóa.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategoryFilter('all');
            }}
            className="px-3 py-1.5 rounded-md bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/35 text-xs font-semibold"
          >
            Xem toàn bộ Tộc &amp; Hệ
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {filteredTraits.map((trait) => (
            <TraitCard
              key={trait.id}
              trait={trait}
              onInspectChampion={onInspectChampion}
            />
          ))}
        </div>
      )}
    </div>
  );
};
