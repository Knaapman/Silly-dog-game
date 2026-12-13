import { expect, it, afterEach } from 'vitest';
import { blocked, buildAt, deckAt, readStreet, resetBuildings, useStreet } from '../../src/game/yard/buildings';

afterEach(resetBuildings);

it('loads only valid building stages and keeps every other plot intact', () => {
  expect(readStreet([3, '1', -1, 4, 1])).toEqual([3, 0, 0, 0]);
  expect(readStreet(null)).toEqual([0, 0, 0, 0]);
  expect(readStreet([1.3, 1, 2, Infinity])).toEqual([0, 1, 2, 0]);
  expect(buildAt(7)).toBe(false);
  for (const i of [1, 2, 1, 1]) expect(buildAt(i)).toBe(true);
  expect(buildAt(1)).toBe(false);
  expect(useStreet.getState().floors).toEqual([0, 3, 1, 0]);
  resetBuildings();
  expect(useStreet.getState().floors).toEqual([0, 0, 0, 0]);
});

it('keeps both main roads passable and the two ramps continuous', () => {
  for (const z of [-29, 29]) {
    for (let x = 0; x <= 26; x += 0.25) {
      expect(blocked(x, z)).toBe(false);
      expect(Math.abs(deckAt(x, z) - deckAt(x + 0.25, z))).toBeLessThan(0.11);
    }
    expect(deckAt(4, z)).toBe(0);
    expect(deckAt(14, z)).toBe(2.8);
    expect(deckAt(24, z)).toBe(0);
  }
  for (let x = -40; x <= 40; x++) expect(blocked(x, 0) || blocked(0, x)).toBe(false);
});

import * as art from '../../src/game/yard/works-art';

it('builds valid geometry at every stage, including the roof', () => {
  const parts = [
    art.arm(),
    art.cab(),
    art.bucket(),
    art.quarry(),
    art.hammer(),
    art.banks(),
    art.viaduct(-29),
    ...[0, 1, 2, 3].map((n) => art.cottage('#ea6e57', n))
  ];
  for (const mesh of parts) {
    mesh.computeBoundingSphere();
    expect(mesh.boundingSphere?.radius).toBeGreaterThan(0);
    expect(mesh.attributes.position.count).toBe(mesh.attributes.color.count);
    mesh.dispose();
  }
});
