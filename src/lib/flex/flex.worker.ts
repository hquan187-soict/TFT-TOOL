import type { FlexCatalog } from './catalog';
import { findFlexBoards, type FlexOptions } from './solver';

self.onmessage = (event: MessageEvent<{ catalog: FlexCatalog; options: FlexOptions }>) => {
  try {
    self.postMessage({ result: findFlexBoards(event.data.catalog, event.data.options) });
  } catch {
    self.postMessage({ error: true });
  }
};
