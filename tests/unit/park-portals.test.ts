import { fresh, stars, skyAt, scoreKey, laneFor, levelX, unlocked, adventures, levels } from '../../src/game/sky/state';
import { describe, it, expect } from 'vitest';
import { gates, crossing } from '../../src/game/lands/gates';
import { lanes } from '../../src/game/lands/park-plan';
import { GrottoSong } from '../../src/game/lands/echo';

describe('the park doorways', () => {
  it('has a partner for every window and leaves all through roads open', () => {
    expect(gates).toHaveLength(8);
    for (const g of gates) {
      const x = g.x,
        z = g.z;
      expect(gates.find((d) => d.x === g.exitX && d.z === g.exitZ)).toMatchObject({ exitX: x, exitZ: z });
      expect(Math.min(...lanes.flat().map(([a, b]) => Math.hypot(a - x, b - z))), String(g.to)).toBeGreaterThan(6);
      expect(crossing(x, z - 1, x, z + 0.25, 1)).toBe(g.to === -1 ? g : undefined);
      expect(crossing(x, z + 1, x, z - 0.25, 1)).toBe(g.to !== -1 ? g : undefined);
      expect(crossing(x + 3, z - 1, x + 3, z + 1, 1)).toBeUndefined();
      expect(crossing(x, z - 1, x, z + 1, 5)).toBeUndefined();
      expect(crossing(x, z - 60, x, z + 1, 1)).toBeUndefined();
      expect(crossing(x, z, x, z, 1)).toBeUndefined();
    }
  });
  it('keeps old stars, offers only unlocked lanes and separates all twelve courses', () => {
    const keys = new Set<number>();
    for (const { id, x } of adventures) {
      expect(scoreKey(id, 1)).toBe(id);
      expect(unlocked({}, id)).toBe(1);
      expect(unlocked({ [id]: 1 }, id)).toBe(2);
      expect(unlocked({ [id]: 1, [scoreKey(id, 2)]: 1 }, id)).toBe(3);
      for (const level of levels) {
        keys.add(scoreKey(id, level));
        expect(skyAt(levelX(x, level))).toBe(id);
        for (let lane = 1; lane <= level; lane++) {
          expect(laneFor((lane - 0.5) * 4.12 / level - 2.06, level)).toBe(lane);
        }
      }
    }
    expect(keys.size).toBe(12);
  });
  it('only links the floating station and exclusive courses', () => {
    for (const g of gates) {
      expect(skyAt(g.x) === -1).toBe(g.to !== -1);
      expect(skyAt(g.exitX)).toBe(g.to);
      expect(g.to).not.toBe(-2);
    }
  });
  it('requires a finish, the full gold route and then the secret', () => {
    const r = fresh(-8);
    expect(stars({ ...r, mask: 7, secret: true })).toBe(0);
    r.finished = true;
    expect(stars({ ...r, mask: 5, secret: true })).toBe(1);
    expect(stars({ ...r, mask: 7 })).toBe(2);
    expect(stars({ ...r, mask: 7, secret: true })).toBe(3);
  });
});
it('repeats a missed cue without taking a note away, then teaches the longer song', () => {
  const s = new GrottoSong();
  expect(s.tick(0, false)).toBeUndefined();
  expect(s.tick(1, true)).toBe('jump');
  expect(s.reply(true, 1.3)).toBe(true);
  expect(s.tick(2.2, true)).toBe('call');
  expect(s.reply(true, 2.7)).toBe(false);
  expect(s.progress).toBe(1);
  expect(s.tick(3.2, true)).toBe('call');
  expect(s.reply(false, 3.8)).toBe(true);
  expect(s.tick(5, true)).toBe('jump');
  expect(s.reply(true, 5.5)).toBe(true);
  expect(s.won).toBe(true);
  expect(s.tick(12, true)).toBe('call');
  expect(s.size).toBe(5);
});
