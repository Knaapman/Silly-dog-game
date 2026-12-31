import { describe, expect, it } from 'vitest';
import { edgePoint, type EdgePoint } from '../../src/ui/arrow-layout';

describe('friend arrows', () => {
  it('uses the screen direction in a tall viewport', () => {
    const p = edgePoint(1, 1, 400, 800, [])!;
    expect(p.angle).toBeCloseTo(Math.atan2(-800, 400));
    expect(p.x).toBe(367);
    expect(p.y).toBeGreaterThanOrEqual(101);
  });

  it('keeps friends in a line separate, clear of the divider and HUD', () => {
    const seen: EdgePoint[] = [];
    for (let i=0; i<3; i++) {
      const p = edgePoint(10+i, 0, 480, 270, seen)!;
      expect(p.x).toBe(447);
      expect(p.y).toBeGreaterThanOrEqual(81);
      expect(p.y).toBeLessThanOrEqual(195);
      expect(seen.every(s => Math.abs(s.y-p.y) >= 43)).toBe(true);
      seen.push(p);
    }
  });

  it('never draws into a neighbouring pane when there is no space', () => {
    expect(edgePoint(0, 1, 480, 140, [])).toBeUndefined();
    expect(edgePoint(NaN, 1, 480, 270, [])).toBeUndefined();
  });
});
