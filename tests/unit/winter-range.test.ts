import { it, expect } from 'vitest';
import { mountain, elevation, courseX, resort, caveRoof, cave, chair } from '../../src/game/lands/winter-range';

it('matches the walkable mountainside to the chair and both sled lanes', () => {
  const { geo, vertices, faces } = mountain();
  for (let n = 0; n < vertices.length; n += 3) {
    expect(vertices[n + 1]).toBeCloseTo(elevation(vertices[n], vertices[n + 2]), 4);
    expect(geo.attributes.normal.getY(n / 3)).toBeGreaterThan(0);
  }
  expect(faces.length).toBe(42 * 38 * 6);
  expect(elevation(26, -42)).toBe(10);
  expect(elevation(26, -10)).toBe(0);
  expect(courseX(24, -1)).toBe(27);
  expect(courseX(24, 1)).toBe(41);
  for (const z of [-42, 0, 43]) expect(courseX(z, -1)).toEqual(courseX(z, 1));
  geo.dispose();
});

it('keeps the mountain and play structures inside the district and away from the border', () => {
  for (const build of [resort, caveRoof, cave, chair]) {
    const geometry = build();
    geometry.computeBoundingBox();
    const bounds = geometry.boundingBox!;
    for (const axis of ['x', 'z'] as const) {
      expect(bounds.min[axis]).toBeGreaterThan(-51);
      expect(bounds.max[axis]).toBeLessThan(51);
    }
    geometry.dispose();
  }
});
