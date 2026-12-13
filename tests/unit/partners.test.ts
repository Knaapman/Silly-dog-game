import { expect, it } from 'vitest';
import { relayDistance, tend, type Bed } from '../../src/game/lands/partners';

it('keeps a carrot in bloom for the round only when another child touches it', () => {
  const bed: Bed<number> = { gardener: null, wet: 0, golden: false };
  expect(tend(bed, 0, 0, 9, true)).toBe(false);
  expect(tend(bed, 0, 2, 9, true)).toBe(false);
  expect(tend(bed, 1, 4, 9, false)).toBe(false);
  expect(bed.wet).toBe(13);
  expect(tend(bed, 1, 8, 9, true)).toBe(true);
  expect(bed.wet).toBe(Infinity);
  expect(tend(bed, 1, 90, 9, true)).toBe(false);
});

it('forgets the old gardener when a different child revives a wilted plant', () => {
  const bed: Bed<number> = { gardener: 0, wet: 9, golden: false };
  expect(tend(bed, 1, 10, 9, true)).toBe(false);
  expect(bed.gardener).toBe(1);
});

it('allows a pass from all four pail locations without intercepting direct delivery', () => {
  for (const [x, z] of [
    [4.591, 0.674],
    [11.68, 3.94],
    [13.17, -14.14],
    [5.386, -9]
  ])
    expect(relayDistance(Math.hypot(x - 12, z + 7))).toBe(true);
  expect(relayDistance(4.39)).toBe(false);
  expect(relayDistance(25)).toBe(false);
});
