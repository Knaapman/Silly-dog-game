import { expect, it } from 'vitest';
import { fieldObstacle, farmMud, gates, trail, trees, animals, loft, ramp } from '../../src/game/lands/farm-fields';

it('allows a full tractor loop through all the farm gates', () => {
  expect(trail.at(-1)).toEqual(trail[0]);
  const checkpoints = new Set<number>();
  for (let i = 1; i < trail.length; i++) {
    const [x, z] = trail[i - 1],
      [u, v] = trail[i];
    for (let n = 0; n < 100; n++) {
      const a = x + ((u - x) * n) / 100,
        b = z + ((v - z) * n) / 100;
      if (fieldObstacle(a, b)) throw new Error('Blocked at ' + a + ', ' + b);
      gates.forEach(([gx, gz], i) => {
        if (Math.hypot(a - gx, b - gz) < 2.57) checkpoints.add(i);
      });
    }
  }
  expect(checkpoints.size).toEqual(gates.length);
});

it('has fruit within a short walk of every pasture and a ramp to the loft', () => {
  for (const a of animals) {
    expect(trees.some(([x, z]) => Math.hypot(x - a.x, z + 1.9 - a.z) < 14)).toBe(true);
  }
  expect(farmMud(31, 19)).toBe(true);
  expect(farmMud(31, 8)).toBe(false);
  expect(Math.sin(ramp.angle) * ramp.length).toBeCloseTo(loft[2]);
  expect(ramp.x - (Math.cos(ramp.angle) * ramp.length) / 2).toBeCloseTo(loft[0] + 6);
});
