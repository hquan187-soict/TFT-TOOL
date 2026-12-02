export interface FloatingToolsBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type FloatingToolsSide = 'left' | 'right';

export const FLOATING_TOOLS_MIN_WIDTH = 768;
export const FLOATING_TOOLS_DOCK_MIN_WIDTH = 1024;

export function findFloatingToolsDock(
  start: FloatingToolsBounds,
  dx: number,
  viewportWidth: number,
): FloatingToolsSide | null {
  if (viewportWidth < FLOATING_TOOLS_DOCK_MIN_WIDTH) return null;
  const edge = 24;
  const x = start.x + dx;
  if (dx < 0 && x <= edge) return 'left';
  if (dx > 0 && x + start.width >= viewportWidth - edge) return 'right';
  return null;
}

export function fitFloatingTools(
  bounds: FloatingToolsBounds,
  viewport: Pick<FloatingToolsBounds, 'width' | 'height'>,
): FloatingToolsBounds {
  const margin = 8;
  const maxWidth = Math.max(1, Math.min(760, viewport.width - 2 * margin));
  const maxHeight = Math.max(1, Math.min(720, viewport.height - 2 * margin));
  const width = Math.max(Math.min(320, maxWidth), Math.min(bounds.width, maxWidth));
  const height = Math.max(Math.min(300, maxHeight), Math.min(bounds.height, maxHeight));

  return {
    x: Math.max(margin, Math.min(bounds.x, viewport.width - width - margin)),
    y: Math.max(margin, Math.min(bounds.y, viewport.height - height - margin)),
    width,
    height,
  };
}
