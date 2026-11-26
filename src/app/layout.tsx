import type { Metadata, Viewport } from 'next';
import { unstable_cache } from 'next/cache';
import './globals.css';
import { AppShell } from '@/components/layout/AppShell';
import { PreferencesProvider } from '@/context/PreferencesContext';
import { PinnedCompsProvider } from '@/contexts/PinnedCompsContext';
import { ACTIVE_SET_ID } from '@/lib/config/set';
import { getSupabaseClient } from '@/lib/supabase/client';
import { getBaselineComps } from '@/lib/data/baseline-comps';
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

const OUTDATED_MOCK_SIGNATURES = new Set([
  'corki-rumble-gangplank-vi',
  'silco-sevika-singed-warwick',
]);

const getCachedShellData = unstable_cache(
  async (activeSetId: string): Promise<ShellData> => {
    const defaultPatch = activeSetId.toUpperCase().includes('19')
      ? (process.env.CURRENT_PATCH || '19.1 PBE')
      : '18.1';
    const fallbackComps = getBaselineComps(activeSetId);

    const supabase = getSupabaseClient();
    if (!supabase) {
      return {
        staticEntities: [],
        metaComps: fallbackComps,
        entityTelemetry: [],
        patchLabel: defaultPatch,
      };
    }

    let staticEntities: StaticEntity[] = [];
    let metaComps: MetaComp[] = fallbackComps;
    let entityTelemetry: EntityTelemetry[] = [];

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

      const [allEntities, compsRes] = await Promise.all([
        fetchAllStaticEntities(),
        supabase
          .from('meta_comps')
          .select('*')
          .eq('set_id', activeSetId)
          .order('is_pinned', { ascending: false })
          .order('avg_placement', { ascending: true })
          .limit(40),
      ]);

      staticEntities = allEntities;

      if (!compsRes.error && Array.isArray(compsRes.data) && compsRes.data.length > 0) {
        const filtered = (compsRes.data as MetaComp[]).filter(
          (c) => !OUTDATED_MOCK_SIGNATURES.has(c.comp_signature)
        );
        if (filtered.length > 0) {
          metaComps = filtered;
        }
      }
    } catch {
      // Fall back gracefully to baseline comps when DB is unreachable
    }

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

    const rawPatch = metaComps[0]?.patch?.trim();
    const patchLabel = rawPatch && rawPatch !== '14.23' ? rawPatch : defaultPatch;

    return {
      staticEntities: staticEntities.map(compactStaticEntityForShell),
      metaComps: metaComps.map(compactMetaCompForShell),
      entityTelemetry,
      patchLabel,
    };
  },
  ['app-shell-data-v3'],
  { revalidate: 300, tags: ['shell-data', 'meta-comps', 'curated-tiers'] }
);

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://tft.vn'),
  title: 'TFT Tool — Phân Tích Meta & Telemetry ĐTCL',
  description:
    'Hệ thống phân tích meta Đấu Trường Chân Lý (TFT) từ rank Thách Đấu các máy chủ VN2, KR, NA1, EUW1. Gom cụm tự động, xếp bài chuẩn xác, cập nhật liên tục.',
  keywords: ['TFT', 'Đấu Trường Chân Lý', 'Meta TFT', 'DTCL', 'Đội hình TFT', 'TFT Tool'],
  icons: {
    icon: [
      { url: '/brand/logo-mark.png', type: 'image/png' },
      { url: '/icon.png', type: 'image/png' },
    ],
    shortcut: '/brand/logo-mark.png',
    apple: '/apple-icon.png',
  },
  openGraph: {
    title: 'TFT Tool — Phân Tích Meta & Telemetry ĐTCL',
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
  const shellData = await getCachedShellData(ACTIVE_SET_ID);

  return (
    <html
      lang="vi"
      className="dark"
      data-theme="dark"
      data-font-scale="md"
      data-font-family="be-vietnam-pro"
      data-surface-clarity="frosted"
      suppressHydrationWarning
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap"
        />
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
                      if (p.fontFamily === 'be-vietnam-pro' || p.fontFamily === 'plus-jakarta-sans' || p.fontFamily === 'jetbrains-mono') {
                        document.documentElement.setAttribute('data-font-family', p.fontFamily);
                      }
                      if (p.language === 'vi' || p.language === 'en') {
                        document.documentElement.setAttribute('lang', p.language);
                      }
                      if (p.surfaceClarity === 'frosted' || p.surfaceClarity === 'translucent' || p.surfaceClarity === 'solid') {
                        document.documentElement.setAttribute('data-surface-clarity', p.surfaceClarity);
                      }
                      if (typeof p.starfieldEnabled === 'boolean') {
                        document.documentElement.setAttribute('data-starfield', p.starfieldEnabled ? 'on' : 'off');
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
        className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)] antialiased selection:bg-[var(--accent-subtle)] selection:text-[var(--accent-primary)] transition-colors duration-150"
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
