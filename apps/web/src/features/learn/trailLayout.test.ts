import { describe, expect, it } from 'vitest';
import { connectorPath, labelLayout, nodePoints, ROW_HEIGHT, TRAIL_WIDTH, trailHeight } from './trailLayout.ts';

describe('trail layout', () => {
  it('places nodes one row apart in an even zigzag: center, right, center, left', () => {
    const points = nodePoints(6);
    expect(points.map((point) => point.y)).toEqual([0, 1, 2, 3, 4, 5].map((row) => row * ROW_HEIGHT + ROW_HEIGHT / 2));
    const [a, b, c, d, e, f] = points.map((point) => point.x);
    expect([a, c, e]).toEqual([0, 0, 0]);
    expect(b).toBeGreaterThan(0);
    expect(d).toBe(-(b ?? 0));
    expect(f).toBe(b);
  });

  it('puts each label on the roomier side, inside the trail', () => {
    expect(labelLayout(0).side).toBe('right');
    expect(labelLayout(-64).side).toBe('right');
    expect(labelLayout(64).side).toBe('left');
    expect(labelLayout(64).maxWidth).toBe(labelLayout(-64).maxWidth);
    for (const { x } of nodePoints(8)) {
      expect(labelLayout(x).maxWidth).toBeGreaterThan(100);
      expect(labelLayout(x).maxWidth).toBeLessThan(TRAIL_WIDTH);
    }
  });

  it('sizes the trail and draws curves between points', () => {
    expect(trailHeight(3)).toBe(3 * ROW_HEIGHT);
    expect(connectorPath({ x: 0, y: 10 }, { x: 20, y: 110 })).toBe('M 0 10 C 0 60, 20 60, 20 110');
  });
});
