'use client';

import type { ReactNode } from 'react';
import { GitFork, Gift, Hexagon, Layers, Shuffle, Swords } from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';
import { translations } from '@/lib/i18n';
import { IS_SET_19 } from '@/lib/config/set';

const tools = [
  { id: 'collab', icon: Shuffle, vi: 'Xoay bài Collab', en: 'Collab Flex' },
  { id: 'flex', icon: GitFork, vi: translations.vi.nav_flex_traits, en: translations.en.nav_flex_traits },
  { id: 'rewards', icon: Gift, vi: 'Thưởng tộc/hệ', en: 'Trait Rewards' },
  { id: 'augments', icon: Hexagon, vi: 'Lõi nâng cấp', en: 'Augments' },
  { id: 'items', icon: Swords, vi: 'Đồ theo tướng', en: 'Champion Builds' },
] as const;

export type FloatingTool = (typeof tools)[number]['id'];
export const floatingTools = tools.filter((tool) =>
  IS_SET_19 || tool.id === 'augments' || tool.id === 'items',
);

const DOCK_BUTTON =
  'group relative flex station-target items-center justify-center rounded-md text-[var(--text-secondary)] transition-colors duration-[120ms] hover:bg-[var(--bg-highest)] hover:text-[var(--text-primary)] focus-visible:outline-offset-0 aria-expanded:bg-[var(--route-tint)] aria-expanded:text-[var(--route-text)] aria-expanded:ring-2 aria-expanded:ring-[var(--route-text)]';

/** Label shown to the right on hover and keyboard focus; the button itself carries the aria-label. */
function DockLabel({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute left-full top-1/2 z-50 ml-2 -translate-y-1/2 whitespace-nowrap rounded-md border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2 py-1 text-label font-medium text-[var(--text-primary)] opacity-0 transition-opacity duration-[120ms] group-hover:opacity-100 group-focus-visible:opacity-100"
    >
      {children}
    </span>
  );
}

/** Icon dock: opens the floating reference windows and the utilities drawer (md and up). */
export function FloatingToolLauncher({ active, onOpen, utilityOpen, onToggleUtility, pinnedCount }: {
  active: FloatingTool | null;
  onOpen: (tool: FloatingTool, button: HTMLButtonElement) => void;
  utilityOpen: boolean;
  onToggleUtility: () => void;
  pinnedCount: number;
}) {
  const { language } = usePreferences();
  const utilitiesLabel = language === 'en' ? 'Quick utilities' : 'Tiện ích nhanh';

  return (
    <aside
      aria-label={language === 'en' ? 'Quick reference' : 'Tra cứu nhanh'}
      className="hidden md:block md:sticky md:z-40 min-w-0 md:top-[calc(var(--header-h)+12px)] md:self-start"
    >
      <div className="flex flex-col items-center gap-1 rounded-lg border-2 border-[var(--edge)] bg-[var(--bg-surface)] py-1.5">
        {floatingTools.map(({ id, icon: Icon, ...labels }) => (
          <button
            key={id}
            type="button"
            aria-label={labels[language]}
            aria-controls={active === id ? 'floating-tools' : undefined}
            aria-expanded={active === id}
            onClick={(event) => onOpen(id, event.currentTarget)}
            className={DOCK_BUTTON}
          >
            <Icon size={18} strokeWidth={1.75} aria-hidden />
            <DockLabel>{labels[language]}</DockLabel>
          </button>
        ))}
        <div role="separator" className="my-0.5 h-px w-6 bg-[var(--border-subtle)]" />
        <button
          type="button"
          aria-label={pinnedCount > 0 ? `${utilitiesLabel} (${pinnedCount})` : utilitiesLabel}
          aria-expanded={utilityOpen}
          onClick={onToggleUtility}
          className={DOCK_BUTTON}
        >
          <Layers size={18} strokeWidth={1.75} aria-hidden />
          {pinnedCount > 0 && (
            <span
              aria-hidden="true"
              className="absolute -right-0.5 -top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-xs bg-[var(--route-tint)] px-1 text-micro font-semibold tabular-nums text-[var(--route-text)]"
            >
              {pinnedCount}
            </span>
          )}
          <DockLabel>{utilitiesLabel}</DockLabel>
        </button>
      </div>
    </aside>
  );
}
