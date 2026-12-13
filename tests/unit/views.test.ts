import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { vehicleOf, type PlayerRuntime } from '../../src/game/runtime';
import { cameraGroups, views, viewFor, type View, layoutRects, JOIN_AT, SPLIT_AT } from '../../src/game/views';

describe('split screen layout', () => {
  it('fills the whole screen with no overlaps, whatever the number of children', () => {
    for (let n = 1; n <= 4; n += 1) {
      const rects = layoutRects(n);
      expect(rects).toHaveLength(n);
      // every part on the screen, and together they cover it exactly
      let area = 0;
      rects.forEach((r) => {
        expect(r.x).toBeGreaterThanOrEqual(0);
        expect(r.y).toBeGreaterThanOrEqual(0);
        expect(r.x + r.w).toBeLessThanOrEqual(1 + 1e-9);
        expect(r.y + r.h).toBeLessThanOrEqual(1 + 1e-9);
        area += r.w * r.h;
      });
      expect(area).toBeCloseTo(1, 9);
      for (let i = 0; i < n; i += 1)
        for (let j = i + 1; j < n; j += 1) {
          const a = rects[i];
          const b = rects[j];
          const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
          const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
          expect(ox <= 1e-9 || oy <= 1e-9).toBe(true);
        }
    }
  });

  it('two side by side; four in a grid; three with the third along the bottom', () => {
    expect(layoutRects(2)).toEqual([
      { x: 0, y: 0, w: 0.5, h: 1 },
      { x: 0.5, y: 0, w: 0.5, h: 1 }
    ]);
    expect(layoutRects(3)[2]).toEqual({ x: 0, y: 0.5, w: 1, h: 0.5 });
    expect(new Set(layoutRects(4).map((r) => `${r.w}x${r.h}`))).toEqual(new Set(['0.5x0.5']));
  });

  it('joins up again closer than it splits (no flicking back and forth)', () => {
    expect(JOIN_AT).toBeLessThan(SPLIT_AT);
  });
});

describe('shared rides', () => {
  function kid(slot: number, x: number, ride?: object) {
    const player = { slot, position: new Vector3(x, 0, 0), isLaunched: () => !!ride } as PlayerRuntime;
    if (ride) vehicleOf.set(player, ride);
    return player;
  }
  it('keeps riders together without merging unrelated rides or passing children', () => {
    const ride = {};
    const kids = [kid(0, 0, ride), kid(1, 1, {}), kid(2, 2, ride), kid(3, 3)];
    expect(cameraGroups(kids, []).map((g) => g.map((p) => p.slot))).toEqual([[0, 2], [1], [3]]);
    expect(cameraGroups([kids[0], kids[2]], [])).toHaveLength(1);
  });
  it('keeps walking companions on screen together through small changes of distance', () => {
    const kids = [kid(0, 0), kid(1, 2), kid(2, 32)];
    expect(cameraGroups(kids, [])).toHaveLength(2);
    kids[1].position.x = 5;
    expect(cameraGroups(kids, [[0, 1], [2]])).toHaveLength(2);
    expect(cameraGroups(kids, [[0, 1], [2]], 2.2)).toHaveLength(3);
    expect(cameraGroups(kids, [])).toHaveLength(3);
    kids[1].position.x = 9;
    expect(cameraGroups(kids, [[0, 1], [2]])).toHaveLength(3);
  });
  it('projects both children into the same viewport and clears the lookup after joining', () => {
    const previous = { ...views };
    try {
      const pair = { slot: 1, members: [1, 2] } as View;
      views.split = true;
      views.list = [{ slot: 0, members: [0] } as View, pair];
      expect(viewFor(2)).toBe(pair);
      expect(viewFor(1)).toBe(pair);
      expect(viewFor(0)).not.toBe(pair);
      views.split = false;
      expect(viewFor(2)).toBeUndefined();
    } finally {
      Object.assign(views, previous);
    }
  });
});
