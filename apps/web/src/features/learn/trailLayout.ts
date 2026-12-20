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

const LABEL_GAP = 10;

export interface LabelLayout {
  /** The label sits on the side with more room, away from the trail's edge. */
  side: 'left' | 'right';
  /** Width left for the label between the node and the trail's edge. */
  maxWidth: number;
}

/** Where a lesson's visible title goes, next to its node at `x`. */
export function labelLayout(x: number): LabelLayout {
  const side = x > 0 ? 'left' : 'right';
  const room = TRAIL_WIDTH / 2 + (side === 'left' ? x : -x) - NODE_SIZE / 2 - LABEL_GAP;
  return { side, maxWidth: Math.max(room, 0) };
}

/** Smooth S-curve between two node centers, for an SVG `d` attribute. */
export function connectorPath(from: NodePoint, to: NodePoint): string {
  const midY = (from.y + to.y) / 2;
  return `M ${from.x} ${from.y} C ${from.x} ${midY}, ${to.x} ${midY}, ${to.x} ${to.y}`;
}
