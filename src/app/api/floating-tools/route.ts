import { getDataPatch } from '@/lib/sync/sync-status';
import { getFloatingChampionBuilds } from '@/lib/champion-builds/queries';
import { getBuildCatalog } from '@/lib/champion-builds/catalog';
import { getCachedCollabPayload } from '@/lib/data/collab-payload';
import { getDatabaseReferencePayload } from '@/lib/data/catalog/database-payload';
import { ACTIVE_SET_ID, IS_SET_19 } from '@/lib/config/set';
import { compactMetaCompForShell, compactStaticEntityForShell } from '@/lib/data/compact-entities';
import { getCachedShellData, type ShellData } from '@/lib/data/shell-payload';

export type FloatingToolsData =
  | { source: 'collab'; payload: Awaited<ReturnType<typeof getCachedCollabPayload>> }
  | { source: 'reference'; payload: Awaited<ReturnType<typeof getReferenceTools>> }
  | { source: 'shell'; payload: ShellData }
  | { source: 'builds'; payload: Awaited<ReturnType<typeof getFloatingChampionBuilds>> };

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
  const { searchParams } = new URL(request.url);
  const source = searchParams.get('source');
  const headers = { 'Cache-Control': 'no-store' };

  if (source === 'builds') {
    const id = searchParams.get('champion');
    const { units } = await getBuildCatalog();
    if (!id || !Object.hasOwn(units, id)) {
      return Response.json({ error: 'Unknown champion for the active set' }, { status: 404, headers });
    }
    const payload = await getFloatingChampionBuilds(ACTIVE_SET_ID, units[id].id);
    return Response.json({ source, payload } satisfies FloatingToolsData, { headers });
  }
  if (source === 'collab' && IS_SET_19) {
    const payload = await getCachedCollabPayload();
    return Response.json({ source, payload } satisfies FloatingToolsData, { headers });
  }
  if (source === 'reference') {
    const payload = await getReferenceTools();
    return Response.json({ source, payload } satisfies FloatingToolsData, { headers });
  }
  if (source === 'shell') {
    const payload = await getCachedShellData(ACTIVE_SET_ID, await getDataPatch(ACTIVE_SET_ID));
    return Response.json(
      { source, payload } satisfies FloatingToolsData,
      { headers: { 'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600' } }
    );
  }

  return Response.json({ error: 'Unknown tool source for the active set' }, { status: 404, headers });
}
