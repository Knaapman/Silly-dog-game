import { expect, it } from 'vitest';
import { lanes, bridges, riverZ } from '../../src/game/lands/park-plan';
import { makeCompass } from '../../src/game/lands/park-guide';
import { crossings, zone } from '../../src/game/worldspace';
import { bridgeStars } from '../../src/game/lands/BridgeStars';

it('keeps stars on the signed routes and centres each bridge on a path', () => {
  expect(lanes).toHaveLength(crossings.length);
  for (const [i, c] of crossings.entries()) {
    for (const { x, z } of bridgeStars(c)) {
      const gap = Math.min(...lanes[i].map(([a, b]) => Math.hypot(a - x, b - z)));
      expect(gap, 'road ' + i).toBeLessThan(2.5);
    }
  }
  for (const x of bridges) {
    expect(Math.min(...lanes.flat().map(([a, b]) => Math.hypot(a - x, b - riverZ(x))))).toBeLessThan(1.15);
  }
});
it('sends a child through the square before turning towards the bay, also after a bus ride', () => {
  for (const origin of [zone(-1), zone(-5), zone(-6)]) {
    const relative = (x: number, z: number) => ({ x: x - origin.x, z: z - origin.z });
    const bearing = makeCompass(origin, relative(168.5, -22.67));
    expect(bearing(relative(0, -19))).toBeCloseTo(0);
    expect(bearing(relative(0, 9))).toBeCloseTo(Math.PI / 2);
  }
});
it('can follow the arrows along the village lane, across the central deck and back without circling a junction', () => {
  const origin = zone(-1);
  for (const dir of [-1, 1]) {
    const p = { x: 0, z: dir > 0 ? -32 : 97 },
      end = dir > 0 ? { x: -7, z: 103 } : { x: 0, z: -21 };
    const bearing = makeCompass(origin, end);
    for (let i = 0; i < 350 && Math.hypot(p.x - end.x, p.z - end.z) > 1.65; i++) {
      const a = bearing(p);
      p.x += 0.5 * Math.sin(a);
      p.z += 0.5 * Math.cos(a);
      if (p.z < 65) expect(Math.abs(p.x)).toBeLessThan(1.2);
    }
    expect(Math.hypot(p.x - end.x, p.z - end.z)).toBeLessThan(1.65);
  }
});
