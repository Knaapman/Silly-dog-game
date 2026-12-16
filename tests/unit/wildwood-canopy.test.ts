import { expect, it } from 'vitest';
import { MOVE, GRAVITY } from '../../src/game/config';
import { lanes, sidePaths } from '../../src/game/lands/park-plan';
import { zone } from '../../src/game/worldspace';
import { trees } from '../../src/game/lands/wildwood-art';
import {
  spans,
  spanEnd,
  spanStart,
  perches,
  footing,
  makeFamily,
  nextStep,
  netHeight,
  trunks,
  visit
} from '../../src/game/lands/wildwood-canopy';

it('keeps the portal, climbing path and both paths under the span clear', () => {
  const origin = zone(-9),
    paths = [...lanes, ...sidePaths].flat();
  for (const [x, z] of [...trees, ...trunks]) {
    expect(Math.hypot(x + 24, z - 31)).toBeGreaterThan(7.5);
    expect(
      paths.some(([u, v]) => Math.hypot(x + origin.x - u, z + origin.z - v) < 1.5),
      [x, z].join(',')
    ).toBe(false);
  }
  expect(spans[0]).toMatchObject({ x: spanStart, lo: 6 });
  expect(spans.at(-1)).toMatchObject({ x: spanEnd - 2, hi: 6 });
  for (const [i, s] of spans.entries()) {
    if (i > 0) expect(s.lo).toBe(spans[i - 1].hi);
    expect(s.lo).toBeGreaterThan(4.5);
    expect(Math.abs(s.tilt)).toBeLessThan(0.16);
  }
});
it('every leaf is recoverable from the net with a single jump', () => {
  const maxRise = MOVE.jumpVelocity ** 2 / (-2 * GRAVITY);
  perches.forEach(({ x, y, z }, i) => {
    expect(y - netHeight).toBeLessThan(maxRise - 0.22);
    expect(footing(x, y, z)).toBe(i);
    expect(footing(x, netHeight, z)).toBe(-1);
  });
});
it('children share chicks even after misses, but cannot combine their streaks to earn a crown', () => {
  const f = makeFamily();
  visit(f, 0, 'home', 0);
  visit(f, 1, 'home', 0);
  expect(visit(f, 0, 0, 1)).toBe('wake');
  expect(visit(f, 0, 0, 1.1)).toBeUndefined();
  visit(f, 0, -1, 2);
  visit(f, 1, 4, 3);
  visit(f, 1, 3, 4);
  visit(f, 1, 2, 5);
  visit(f, 0, 1, 6);
  expect(visit(f, 1, 'home', 7)).toBe('family');
  expect(f.crowned).toBe(false);
  expect(visit(f, 0, 'home', 8)).toBeUndefined();
  expect(f.wake).toEqual([1, 6, 5, 4, 3]);
});
it('both directions work, only landing on each leaf once in sequence earns the bonus', () => {
  for (const order of [
    [0, 1, 2, 3, 4],
    [4, 3, 2, 1, 0]
  ]) {
    const f = makeFamily();
    visit(f, 1, 'home', 0);
    order.forEach((pad, i) => {
      visit(f, 1, pad, i + 1);
      visit(f, 0, -1, i + 1);
      visit(f, 1, pad, i + 1.3);
    });
    expect(visit(f, 1, 'home', 7)).toBe('crown');
    expect(f.returned).toBe(true);
    expect(visit(f, 1, 'home', 8)).toBeUndefined();
  }
});

it('guides each child to the next leaf or back home after a miss', () => {
  const f = makeFamily();
  visit(f, 0, 'home', 0);
  visit(f, 1, 'home', 0);
  expect(nextStep(f, 0)).toBe('either');
  visit(f, 0, 0, 1);
  visit(f, 1, 4, 1);
  expect(nextStep(f, 0)).toBe(1);
  expect(nextStep(f, 1)).toBe(3);
  visit(f, 1, -1, 2);
  expect(nextStep(f, 1)).toBe('home');
  expect(nextStep(f, 0)).toBe(1);
});
