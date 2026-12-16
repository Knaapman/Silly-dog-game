import { describe, expect, it } from 'vitest';
import { nextItem, nextPicture, readRoom, roomStation, roomX, roomZ, stations, unlocks } from '../../src/game/village/bedroom-plan';

describe('Personal bedrooms', () => {
  it('accepts a saved selection without retaining bad fields or a duplicate photograph', () => {
    const saved = { paint: 2, furniture: 3, plush: 4, photo: 173100902 };
    expect(readRoom(JSON.parse(JSON.stringify(saved)))).toEqual(saved);
    expect(readRoom(null)).toEqual({ paint: 0, furniture: 0, plush: 0, photo: null });
    expect(readRoom({ paint: -1, furniture: 4, plush: 2.5, photo: -1 })).toEqual(readRoom());
    expect(readRoom({ paint: 3, photo: Infinity })).toEqual({ ...readRoom(), paint: 3 });
  });
  it('mixes real snapshots and personal cards, skipping missed captures', () => {
    const next = (current: number | string | null) =>
      nextPicture(current, [{ id: 12 }, { id: 23 }], ['ducks', 'bear', 'egg'], (id) => id !== 'bear');
    expect([next(null), next(23), next('egg'), next(12), next('ducks')]).toEqual([23, 'egg', 12, 'ducks', null]);
    expect(readRoom({ photo: 'ducks' }).photo).toBe('ducks');
    expect(readRoom({ photo: 'memory:1:egg' }).photo).toBeNull();
  });
  it('offers two items immediately and earns the rest without losing the starter items', () => {
    for (const item of ['paint', 'plush', 'furniture'] as const) {
      expect(nextItem(item, 0, 0)).toBe(1);
      expect(nextItem(item, 1, 0)).toBe(0);
      for (const [index, count] of unlocks[item].entries()) {
        if (index < 2) continue;
        expect(nextItem(item, index - 1, count - 1)).toBe(0);
        expect(nextItem(item, index - 1, count)).toBe(index);
      }
      expect(nextItem(item, unlocks[item].length - 1, 99)).toBe(0);
    }
  });
  it('offers every decoration from the floor only to the matching player', () => {
    for (const [slot, center] of roomX.entries()) {
      for (const s of stations) {
        const location = { x: center + s.x, y: 0.75, z: roomZ + s.z };
        expect(roomStation(slot, location)).toBe(s);
        expect(roomStation(slot, { ...location, y: 4 })).toBeUndefined();
        for (const owner of roomX.keys()) if (slot !== owner) expect(roomStation(owner, location)).toBeUndefined();
      }
      expect(roomStation(slot, { x: 0, y: 0.75, z: roomZ })).toBeUndefined();
      expect(roomStation(slot, { x: center, y: 0.75, z: -24.5 })).toBeUndefined();
    }
  });
});

it('builds every room and soft toy as one finite, coloured mesh per moving part', async () => {
  const { floor, wall, plush, themeFor, signpost } = await import('../../src/game/village/bedroom-art');
  const rooms = roomX.flatMap((_, slot) => {
    const theme = themeFor(slot, 0);
    return [floor(slot, theme, slot * 4), wall(theme, slot)];
  });
  for (const model of [signpost(), ...rooms, ...unlocks.plush.map((_, i) => plush(i, 0))]) {
    expect(model.getAttribute('position').count).toBe(model.getAttribute('color').count);
    model.computeBoundingSphere();
    expect(Number.isFinite(model.boundingSphere.radius)).toBe(true);
    expect(model.boundingSphere.radius).toBeGreaterThan(0);
    model.dispose();
  }
});
