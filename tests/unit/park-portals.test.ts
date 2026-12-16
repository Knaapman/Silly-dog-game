import { describe, it, expect } from 'vitest';
import { gates, crossing } from '../../src/game/lands/gates';
import { lanes } from '../../src/game/lands/park-plan';
import { GrottoSong } from '../../src/game/lands/echo';

describe('the park doorways', () => {
  it('has a partner for every window and leaves all through roads open', () => {
    expect(gates).toHaveLength(16);
    for (const g of gates) {
      const x = g.x,
        z = g.z;
      expect(gates.find((d) => d.x === g.exitX && d.z === g.exitZ)).toMatchObject({ exitX: x, exitZ: z });
      expect(Math.min(...lanes.flat().map(([a, b]) => Math.hypot(a - x, b - z))), String(g.to)).toBeGreaterThan(6);
      expect(crossing(x, z - 1, x, z + 0.25, 1, true)).toBe(g);
      expect(crossing(x, z + 1, x, z - 0.25, 1, true)).toBe(g);
      expect(crossing(x + 3, z - 1, x + 3, z + 1, 1, true)).toBeUndefined();
      expect(crossing(x, z - 1, x, z + 1, 5, true)).toBeUndefined();
      expect(crossing(x, z - 60, x, z + 1, 1, true)).toBeUndefined();
      expect(crossing(x, z, x, z, 1, true)).toBeUndefined();
    }
  });
  it('keeps Dromenland closed in either direction of approach', () => {
    const { x, z } = gates.find((g) => g.to === -2)!;
    for (const k of [-1, 1]) expect(crossing(x, z - k, x, z + k, 1, false)).toBeUndefined();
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
