import type { Metadata, Viewport } from 'next';
import { unstable_cache } from 'next/cache';
import './globals.css';
import { AppShell } from '@/components/layout/AppShell';
import { PreferencesProvider } from '@/context/PreferencesContext';
import { PinnedCompsProvider } from '@/contexts/PinnedCompsContext';
import { ACTIVE_SET_ID, getConfiguredPatch } from '@/lib/config/set';
import { OPTIONAL_FONT_LINK_ID, OPTIONAL_FONT_SPECS } from '@/lib/fonts';
import { getSupabaseClient } from '@/lib/supabase/client';
import { getSystemSyncStatuses, resolveLiveRankedSource } from '@/lib/sync/sync-status';
import { getDailyTierList } from '@/lib/meta/daily-tier-list';
import { selectDisplayComps } from '@/lib/comps/select-comps';
import { enrichSet19CompSpecialItems, getBaselineComps } from '@/lib/data/baseline-comps';
import { equipmentForSet } from '@/lib/data/catalog/equipment';
import { referenceAugments } from '@/lib/data/catalog/database-reference';
import {
  compactMetaCompForShell,
  compactStaticEntityForShell,
} from '@/lib/data/compact-entities';
import { EntityTelemetry, MetaComp, StaticEntity } from '@/types/tft';

interface ShellData {
  staticEntities: StaticEntity[];
  metaComps: MetaComp[];
  entityTelemetry: EntityTelemetry[];
  patchLabel: string;
}

/** Adds catalog augments that comps recommend but the entity list lacks, so guides show names, not raw ids. */
function withReferencedAugments(activeSetId: string, entities: StaticEntity[], comps: MetaComp[]): StaticEntity[] {
  const known = new Set(entities.map((entity) => entity.id.toLowerCase()));
  const refs = comps.flatMap((comp) => comp.guide_notes?.recommended_augments ?? []);
  return [...entities, ...referenceAugments(activeSetId, refs).filter((augment) => !known.has(augment.id.toLowerCase()))];
}

const getCachedShellData = unstable_cache(
  async (activeSetId: string, patchLabel: string): Promise<ShellData> => {
    const fallbackComps = getBaselineComps(activeSetId);

    const supabase = getSupabaseClient();
    if (!supabase) {
      return {
        staticEntities: withReferencedAugments(activeSetId, equipmentForSet(activeSetId, []), fallbackComps).map(compactStaticEntityForShell),
        metaComps: fallbackComps,
        entityTelemetry: [],
        patchLabel,
      };
    }

    let staticEntities: StaticEntity[] = [];
    let rawComps: MetaComp[] = fallbackComps;
    let entityTelemetry: EntityTelemetry[] = [];
    let matchCount = 0;
    let dailyTierList: Awaited<ReturnType<typeof getDailyTierList>> = null;

    try {
      const fetchAllStaticEntities = async (): Promise<StaticEntity[]> => {
        const all: StaticEntity[] = [];
        const pageSize = 1000;
        let offset = 0;
        while (true) {
          const { data, error } = await supabase
            .from('static_entities')
            .select('id, set_id, entity_type, name, icon_url, cost, traits, stats, mechanics')
            .eq('set_id', activeSetId)
            .order('id', { ascending: true })
            .range(offset, offset + pageSize - 1);
          if (error || !Array.isArray(data) || data.length === 0) break;
          all.push(...(data as StaticEntity[]));
          if (data.length < pageSize) break;
          offset += pageSize;
        }
        return all;
      };

      const [allEntities, compsRes, syncStatus, fetchedDailyTierList] = await Promise.all([
        fetchAllStaticEntities(),
        supabase
          .from('meta_comps')
          .select('*')
          .eq('set_id', activeSetId)
          .order('is_pinned', { ascending: false })
          .order('avg_placement', { ascending: true }),
        getSystemSyncStatuses(),
        getDailyTierList(activeSetId, patchLabel),
      ]);

      staticEntities = allEntities;
      dailyTierList = fetchedDailyTierList;
      matchCount = resolveLiveRankedSource(syncStatus?.byJob, activeSetId, patchLabel)?.matchCount ?? 0;

      if (!compsRes.error && Array.isArray(compsRes.data) && compsRes.data.length > 0) {
        rawComps = compsRes.data as MetaComp[];
      }
    } catch {
      // Fall back gracefully to baseline comps when DB is unreachable
    }

    const metaComps = selectDisplayComps(rawComps, {
      patchLabel,
      matchCount,
      dailyTierList,
      activeSetId,
    }).comps;

    try {
      const telemetryRes = await supabase
        .from('entity_telemetry')
        .select('*')
        .eq('set_id', activeSetId)
        .limit(500);

      if (!telemetryRes.error && Array.isArray(telemetryRes.data)) {
        entityTelemetry = telemetryRes.data as EntityTelemetry[];
      }
    } catch {
      // Migration 002 may not be applied yet; gracefully return []
      entityTelemetry = [];
    }

    return {
      staticEntities: withReferencedAugments(activeSetId, [
        ...staticEntities.filter((entity) => entity.entity_type !== 'item'),
        ...equipmentForSet(activeSetId, staticEntities),
      ], metaComps).map(compactStaticEntityForShell),
      metaComps: metaComps.map((comp) => compactMetaCompForShell(enrichSet19CompSpecialItems(comp, staticEntities))),
      entityTelemetry,
      patchLabel,
    };
  },
  ['app-shell-data-v6'],
  { revalidate: 3600, tags: ['shell-data', 'meta-comps', 'curated-tiers'] }
);

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://tft.vn'),
  title: 'TFT Tool — Phân tích meta ĐTCL',
  description:
    'Hệ thống phân tích meta Đấu Trường Chân Lý (TFT) từ rank Thách Đấu các máy chủ VN2, KR, NA1, EUW1. Gom cụm tự động, xếp bài chuẩn xác, cập nhật liên tục.',
  keywords: ['TFT', 'TFT Tool', 'Đấu Trường Chân Lý', 'Meta TFT', 'DTCL', 'Đội hình TFT'],
  icons: {
    icon: [
      { url: '/brand/logo-mark.png', type: 'image/png' },
      { url: '/icon.png', type: 'image/png' },
    ],
    shortcut: '/brand/logo-mark.png',
    apple: '/apple-icon.png',
  },
  openGraph: {
    title: 'TFT Tool — Phân tích meta ĐTCL',
    description:
      'Hệ thống phân tích meta Đấu Trường Chân Lý (TFT) từ rank Thách Đấu các máy chủ VN2, KR, NA1, EUW1. Gom cụm tự động, xếp bài chuẩn xác, cập nhật liên tục.',
    images: ['/brand/logo-mark.png'],
    type: 'website',
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const shellData = await getCachedShellData(ACTIVE_SET_ID, getConfiguredPatch());

  return (
    <html
      lang="vi"
      className="dark"
      data-theme="dark"
      data-font-scale="md"
      data-font-family="tactical-hud"
      data-set={ACTIVE_SET_ID.toUpperCase()}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var saved = localStorage.getItem('tft_user_preferences');
                  if (saved) {
                    var p = JSON.parse(saved);
                    if (p && typeof p === 'object') {
                      if (p.theme === 'light') {
                        document.documentElement.setAttribute('data-theme', 'light');
                        document.documentElement.classList.add('light');
                        document.documentElement.classList.remove('dark');
                      } else {
                        document.documentElement.setAttribute('data-theme', 'dark');
                        document.documentElement.classList.add('dark');
                        document.documentElement.classList.remove('light');
                      }
                      if (p.fontScale === 'sm' || p.fontScale === 'md' || p.fontScale === 'lg') {
                        document.documentElement.setAttribute('data-font-scale', p.fontScale);
                      }
                      if (p.fontFamily === 'tactical-hud' || p.fontFamily === 'be-vietnam-pro' || p.fontFamily === 'plus-jakarta-sans' || p.fontFamily === 'jetbrains-mono') {
                        document.documentElement.setAttribute('data-font-family', p.fontFamily);
                        var fonts = ${JSON.stringify(OPTIONAL_FONT_SPECS)};
                        if (fonts[p.fontFamily]) {
                          var l = document.createElement('link');
                          l.id = '${OPTIONAL_FONT_LINK_ID}';
                          l.rel = 'stylesheet';
                          l.href = 'https://fonts.googleapis.com/css2?family=' + fonts[p.fontFamily] + '&display=swap';
                          document.head.appendChild(l);
                        }
                      }
                    }
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body
        className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)] antialiased selection:bg-[var(--season-accent)] selection:text-white transition-colors duration-150"
      >
        <PreferencesProvider>
          <PinnedCompsProvider>
            <AppShell
              staticEntities={shellData.staticEntities}
              metaComps={shellData.metaComps}
              entityTelemetry={shellData.entityTelemetry}
              patchLabel={shellData.patchLabel}
            >
              {children}
            </AppShell>
          </PinnedCompsProvider>
        </PreferencesProvider>
      </body>
    </html>
  );
}
