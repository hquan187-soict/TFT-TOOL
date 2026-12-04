import { getCachedCollabPayload } from '@/lib/data/collab-payload';
import { getDatabaseReferencePayload } from '@/lib/data/catalog/database-payload';
import { ACTIVE_SET_ID, IS_SET_19, getConfiguredPatch } from '@/lib/config/set';
import { compactMetaCompForShell, compactStaticEntityForShell } from '@/lib/data/compact-entities';
import { getCachedShellData, type ShellData } from '@/lib/data/shell-payload';

export type FloatingToolsData =
  | { source: 'collab'; payload: Awaited<ReturnType<typeof getCachedCollabPayload>> }
  | { source: 'reference'; payload: Awaited<ReturnType<typeof getReferenceTools>> }
  | { source: 'shell'; payload: ShellData };

async function getReferenceTools() {
  const { champions, catalogItems, catalogAugments, metaComps } =
    await getDatabaseReferencePayload();
  return {
    champions: champions.map(compactStaticEntityForShell),
    items: catalogItems.map(compactStaticEntityForShell),
    augments: catalogAugments.map(compactStaticEntityForShell),
    metaComps: metaComps.map((comp) => ({
      ...compactMetaCompForShell(comp),
      board_positioning: comp.board_positioning,
    })),
  };
}

export async function GET(request: Request) {
  const source = new URL(request.url).searchParams.get('source');
  const headers = { 'Cache-Control': 'no-store' };

  if (source === 'collab' && IS_SET_19) {
    const payload = await getCachedCollabPayload();
    return Response.json({ source, payload } satisfies FloatingToolsData, { headers });
  }
  if (source === 'reference') {
    const payload = await getReferenceTools();
    return Response.json({ source, payload } satisfies FloatingToolsData, { headers });
  }
  if (source === 'shell') {
    const payload = await getCachedShellData(ACTIVE_SET_ID, getConfiguredPatch(ACTIVE_SET_ID));
    return Response.json(
      { source, payload } satisfies FloatingToolsData,
      { headers: { 'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600' } }
    );
  }

  return Response.json({ error: 'Unknown tool source for the active set' }, { status: 404, headers });
}
