import { getCachedCollabPayload } from '@/lib/data/collab-payload';
import { getDatabaseReferencePayload } from '@/lib/data/catalog/database-payload';
import { IS_SET_19 } from '@/lib/config/set';
import { compactMetaCompForShell, compactStaticEntityForShell } from '@/lib/data/compact-entities';

export type FloatingToolsData =
  | { source: 'collab'; payload: Awaited<ReturnType<typeof getCachedCollabPayload>> }
  | { source: 'reference'; payload: Awaited<ReturnType<typeof getReferenceTools>> };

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

  return Response.json({ error: 'Unknown tool source for the active set' }, { status: 404, headers });
}
