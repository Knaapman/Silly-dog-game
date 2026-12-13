import { expect, it } from 'vitest';
import { footing, landingBeat, landingWeight, shakeBeat } from '../../src/game/player/reactions';
import { lands } from '../../src/game/lands/themes';
import { FLOOR_PATCHES } from '../../src/game/layout';

it('ignores steps, responds to jump height, and caps a very high landing', () => {
  expect(landingWeight(-8)).toBe(0);
  expect(landingWeight(4.5)).toBe(0);
  expect(landingWeight(8)).toBeGreaterThan(0);
  expect(landingWeight(8)).toBeLessThan(landingWeight(12));
  expect(landingWeight(100)).toBe(1);
});

it('compresses, rebounds, shakes both ways, and settles at 20, 30 and 60 fps', () => {
  for (const fps of [20, 30, 60]) {
    const times = Array.from({ length: fps }, (_, i) => i / fps);
    const landing = times.map(landingBeat);
    expect(Math.max(...landing)).toBeGreaterThan(0.9);
    expect(Math.min(...landing)).toBeLessThan(-0.4);
    expect(Math.min(...times.map(shakeBeat))).toBeLessThan(-0.7);
    expect(Math.max(...times.map(shakeBeat))).toBeGreaterThan(0.7);
    expect(landing.at(-1)).toBe(0);
    expect(shakeBeat(0.5)).toBe(0);
  }
});

it('uses local terrain in the park, themed outings and water or mud on contact', () => {
  for (const kind of ['snow', 'sand']) {
    const patch = FLOOR_PATCHES.find(p => p.kind === kind)!;
    expect(footing(null, ...patch.center, false, false)).toBe(kind);
    expect(footing(-1, ...patch.center, false, false)).toBe('dry');
  }
  expect(footing(lands.winter.id, 0, 0, false, false)).toBe('snow');
  expect(footing(lands.beach.id, 0, 0, false, false)).toBe('sand');
  expect(footing(lands.beach.id, 0, 0, false, true)).toBe('water');
  expect(footing(-1, 0, 0, true, false)).toBe('mud');
});
