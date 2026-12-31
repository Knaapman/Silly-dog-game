import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { vehicleOf, type PlayerRuntime } from '../../src/game/runtime';
import { cameraGroups, views, viewFor, type View, layoutRects, JOIN_AT, SPLIT_AT, WalkerPairs, PAIR_AFTER } from '../../src/game/views';
import { blendWindow, clearWindow, startOpening } from '../../src/game/view-transition';

describe('split screen layout', () => {
  it('fills the whole screen with no overlaps, whatever the number of children', () => {
    for (const groups of [
      [[0]], [[0], [1]], [[0], [1], [2]], [[0], [1], [2], [3]],
      [[0, 1, 2], [3]], [[0], [1, 2, 3]], [[0, 1], [2, 3]],
      [[0, 1], [2], [3]], [[0], [1, 2], [3]], [[0], [1], [2, 3]]
    ]) {
      const n = groups.length;
      const rects = layoutRects(n, groups);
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

  it('gives three friends 60% and a pair a full half beside two solo players', () => {
    expect(layoutRects(2, [[0], [1, 2, 3]]).map(r => r.w)).toEqual([.4, .6]);
    expect(layoutRects(2, [[0, 1, 2], [3]]).map(r => r.w)).toEqual([.6, .4]);
    expect(layoutRects(3, [[0], [1, 2], [3]]).map(r => r.w * r.h)).toEqual([.25, .5, .25]);
  });

  it('keeps both solo children in their corners when a pair separates, including for the HUD', () => {
    const groups = [[0, 3], [1], [2]];
    const rects = layoutRects(3, groups);
    const seats = groups.map((members, i) => ({ members, rect: rects[i] }));
    const next = [[0], [1], [2], [3]];
    const split = layoutRects(4, next, seats);
    expect(split[1]).toEqual(rects[1]);
    expect(split[2]).toEqual(rects[2]);
    expect(split[0].x).toBe(rects[0].x);
    expect(split[3].x).toBe(rects[0].x);
    expect(layoutRects(4, next)).toBe(split);
  });
});

describe('camera transitions', () => {
  it('matches the shared picture exactly as the panes rejoin, then restores the normal lens', () => {
    const source = new PerspectiveCamera(60, 16 / 9, .1, 100);
    const child = new PerspectiveCamera(50, source.aspect, .1, 100);
    const point = new Vector3(3, -2, -10);
    const projected = point.clone().project(source);
    blendWindow(child, source, layoutRects(4)[3], child.aspect, 1);
    child.updateMatrixWorld();
    const local = point.clone().project(child);
    expect(local.x).toBeCloseTo(projected.x * 2 - 1);
    expect(local.y).toBeCloseTo(projected.y * 2 + 1);
    // A second split can interrupt an earlier transition.
    const sub = child.clone();
    blendWindow(sub, child, layoutRects(2)[0], child.aspect / 2, 1);
    sub.updateMatrixWorld();
    const subPoint = point.clone().project(sub);
    expect(subPoint.x).toBeCloseTo(local.x * 2 + 1);
    expect(subPoint.y).toBeCloseTo(local.y);
    clearWindow(child);
    expect(child.zoom).toBe(1);
    expect(child.view?.enabled).toBe(false);
    expect(source.view).toBeNull();
  });

  it('starts on the correct child even when they ran to the other side of the screen', () => {
    const shared = new PerspectiveCamera(60, 16 / 9, .1, 100);
    const pane = layoutRects(2)[0];
    const point = new Vector3(4, 0, -10);
    const opening = startOpening(shared, layoutRects(1)[0], pane, point)!;
    const cam = shared.clone();
    blendWindow(cam, opening.source, opening.crop, shared.aspect / 2, 1);
    cam.updateMatrixWorld();
    expect(point.clone().project(cam).x).toBeCloseTo(0);
    expect(startOpening(shared, layoutRects(1)[0], pane, new Vector3(200, 0, -10))).toBeUndefined();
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
  it('ignores a short crossing and restarts the reunion timer when walkers come back', () => {
    const kids = [kid(0, 0), kid(1, 2), kid(2, 32)];
    const pairs = new WalkerPairs();
    const groups = () => cameraGroups(kids, [[0], [1], [2]], 8, pairs);
    pairs.update(kids, 8, PAIR_AFTER * .8);
    expect(groups()).toHaveLength(3);
    kids[1].position.x = 7;
    pairs.update(kids, 8, .1);
    kids[1].position.x = 2;
    pairs.update(kids, 8, PAIR_AFTER * .5);
    expect(groups()).toHaveLength(3);
    pairs.update(kids, 8, PAIR_AFTER * .6);
    expect(groups().map(g => g.map(p => p.slot))).toEqual([[0, 1], [2]]);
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
