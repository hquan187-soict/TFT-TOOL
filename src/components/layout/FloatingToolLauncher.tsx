'use client';

import { Gift, Hexagon, PanelsTopLeft, Shuffle, Swords } from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';
import { IS_SET_19 } from '@/lib/config/set';

const tools = [
  { id: 'collab', icon: Shuffle, vi: 'Xoay bài Collab', en: 'Collab Flex' },
  { id: 'rewards', icon: Gift, vi: 'Thưởng tộc/hệ', en: 'Trait Rewards' },
  { id: 'augments', icon: Hexagon, vi: 'Lõi nâng cấp', en: 'Augments' },
  { id: 'items', icon: Swords, vi: 'Đồ theo tướng', en: 'Champion Builds' },
] as const;

export type FloatingTool = (typeof tools)[number]['id'];
export const floatingTools = tools.filter((tool) =>
  IS_SET_19 || tool.id === 'augments' || tool.id === 'items',
);

export function FloatingToolLauncher({ active, compact, onOpen }: {
  active: FloatingTool | null;
  compact: boolean;
  onOpen: (tool: FloatingTool, button: HTMLButtonElement) => void;
}) {
  const { language } = usePreferences();
  const label = language === 'en' ? 'Quick reference' : 'Tra cứu nhanh';

  return (
    <aside aria-label={label} className={compact ? 'hidden min-w-0 md:block' : 'hidden min-w-0 md:block xl:sticky xl:top-[4.75rem] xl:self-start'}>
      <div className="overflow-hidden rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        {!compact && <h2 className="hidden items-center gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-slot)] px-2.5 py-2.5 text-xs font-bold text-[var(--text-primary)] xl:flex">
          <PanelsTopLeft size={15} className="text-[var(--accent-primary)]" aria-hidden />
          {label}
        </h2>}
        <div className={compact
          ? 'grid grid-cols-2 divide-x divide-[var(--border-subtle)] sm:grid-cols-4'
          : 'grid grid-cols-2 divide-x divide-[var(--border-subtle)] sm:flex sm:flex-wrap xl:grid xl:grid-cols-1 xl:divide-x-0 xl:p-1'}>
          {floatingTools.map(({ id, icon: Icon, ...labels }) => (
            <button
              key={id}
              type="button"
              aria-controls={active === id ? 'floating-tools' : undefined}
              aria-expanded={active === id}
              onClick={(event) => onOpen(id, event.currentTarget)}
              className="group flex min-h-10 min-w-0 items-center gap-2 px-2 py-1.5 text-left text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] focus-visible:outline focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent-primary)] aria-expanded:bg-[var(--accent-subtle)] aria-expanded:text-[var(--accent-primary)] xl:rounded-sm"
            >
              <Icon size={14} className="shrink-0" aria-hidden />
              <span className="min-w-0 flex-1">{labels[language]}</span>
              <PanelsTopLeft size={12} className="shrink-0 text-[var(--text-muted)] group-hover:text-[var(--accent-primary)]" aria-hidden />
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
