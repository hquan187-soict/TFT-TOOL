import { encodeBoardState } from '@/lib/builder-codec';
import type { FlexCatalog } from './catalog';
import type { FlexBoard } from './solver';
import type { BoardUnit } from '@/types/tft';

export function encodeFlexBoard(catalog: FlexCatalog, board: FlexBoard, title: string) {
  let front = 0;
  let back = 0;
  const units: BoardUnit[] = board.ids.flatMap((id) => {
    const unit = catalog.champions.find((entry) => entry.id === id);
    if (!unit) return [];
    const frontline = board.tanks.includes(id) || unit.range <= 2;
    const position = frontline ? front++ : back++;
    return [{
      champion_id: id, name: unit.name, cost: unit.cost, traits: unit.traits, icon_url: unit.icon,
      row: frontline ? Math.floor(position / 7) : 3 - Math.floor(position / 7), col: position % 7,
      star_level: board.stars[id] as BoardUnit['star_level'],
      items: board.emblems.filter((item) => item.holder === id).map((item) => item.id),
    }];
  });
  const { producerTraitId, collabIds } = board;
  return encodeBoardState(title, units, producerTraitId || collabIds.length ? {
    traitConfig: {
      ...(producerTraitId && { sonaBand: producerTraitId }),
      ...(collabIds.length && { collabChampionIds: collabIds }),
    },
  } : {});
}
