/** Geometry of the vertical lesson trail. Pure functions so the layout is testable. */

export const TRAIL_WIDTH = 320;
export const NODE_SIZE = 64;
export const ROW_HEIGHT = 104;
const AMPLITUDE = 64;
/** Horizontal swing of consecutive nodes, as a fraction of the amplitude. */
const SWING = [0, 0.7, 1, 0.7, 0, -0.7, -1, -0.7] as const;

export interface NodePoint {
  /** Center x, relative to the trail's horizontal center. */
  x: number;
  /** Center y, from the top of the trail. */
  y: number;
}

/** `firstIndex` continues the zigzag across stages instead of restarting it. */
export function nodePoints(count: number, firstIndex = 0): NodePoint[] {
  return Array.from({ length: count }, (_, index) => ({
    x: Math.round((SWING[(firstIndex + index) % SWING.length] ?? 0) * AMPLITUDE),
    y: index * ROW_HEIGHT + ROW_HEIGHT / 2,
  }));
}

export function trailHeight(count: number): number {
  return count * ROW_HEIGHT;
}

/** Smooth S-curve between two node centers, for an SVG `d` attribute. */
export function connectorPath(from: NodePoint, to: NodePoint): string {
  const midY = (from.y + to.y) / 2;
  return `M ${from.x} ${from.y} C ${from.x} ${midY}, ${to.x} ${midY}, ${to.x} ${to.y}`;
}
