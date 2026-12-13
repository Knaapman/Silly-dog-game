import { expect, test } from 'vitest';
import { Vector3 } from 'three';
import { bunny, canopy, garden, islands, ramp, slope, turrets, wing } from '../../src/game/village/dream-gardens';

test('Dreamland scenery batches have finite geometry and fit inside the park boundary', () => {
  for (const build of [() => garden().geometry, canopy, turrets, bunny, wing]) {
    const geometry = build();
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox!;
    expect(Math.max(-min.x, -min.z, max.x, max.z)).toBeLessThan(56);
    expect(geometry.attributes.color.count).toBe(geometry.attributes.position.count);
    geometry.dispose();
  }
});
test('Cloud islands leave all four walking paths clear and both ends of the rainbow sit flush', () => {
  for (const [x, , z, r] of islands) expect(Math.min(Math.abs(x), Math.abs(z)) - r).toBeGreaterThan(3);
  const lip = (sign: number) =>
    new Vector3(0, 0.16, (sign * Math.hypot(19, 6)) / 2).applyAxisAngle(new Vector3(1, 0, 0), slope).add(new Vector3(...ramp));
  expect(lip(1).y).toBeCloseTo(0);
  expect(lip(-1).y).toBeCloseTo(islands[0][1]);
  expect(lip(-1).z).toBeCloseTo(-26);
});

test('Fading a cloud on each side keeps one complete index stream and restores batching on departure', () => {
  const { geometry, fade } = garden();
  expect(geometry.groups).toHaveLength(1);
  fade(1 | (1 << 6));
  expect(geometry.groups.filter((group) => group.materialIndex === 1)).toHaveLength(2);
  expect(geometry.groups.reduce((n, group) => n + group.count, 0)).toEqual(geometry.index?.count);
  fade(0);
  expect(geometry.groups).toHaveLength(1);
  geometry.dispose();
});
