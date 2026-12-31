import { describe, expect, it } from 'vitest';
import { insideDistrict } from '../../src/game/lands/access';
import { districtGates, crossing } from '../../src/game/lands/gates';
import { makeCompass } from '../../src/game/lands/park-guide';
import { levels, levelX, skyAt } from '../../src/game/sky/state';
import { zone, zones } from '../../src/game/worldspace';

describe('free travel', () => {
  it('guides a new player between all nine areas', () => {
    expect(zones).toHaveLength(9);
    for (const a of zones) for (const b of zones) {
      const destination = { x: b.x - a.x, z: b.z - a.z };
      const heading = makeCompass(a, destination);
      const p = { x: 0, z: 0 };
      const distance = () => Math.hypot(p.x - destination.x, p.z - destination.z);
      for (let i = 0; i < 1450 && distance() > 2; i++) {
        const angle = heading(p);
        p.x += .5 * Math.sin(angle);
        p.z += .5 * Math.cos(angle);
      }
      const route = a.name + ' → ' + b.name;
      expect.soft(distance(), route).toBeLessThanOrEqual(2);
    }
  });
  it('points straight into Sneeuwberg and directly to a moving target at its corner', () => {
    const compass = makeCompass(zone(-1), zone(-6));
    expect(Math.cos(compass({ x: 0, z: -70 }))).toBeLessThan(-.9);
    expect(compass({x:57,z:-76}, {x:50,z:-69})).toBeCloseTo(-Math.PI/4);
  });
  it.each([
    [-60, -130, 0, 0],   // between Dromenland and Sneeuwberg
    [57, -180, 0, 110],  // outside Sneeuwberg's eastern edge
    [-128, -55, 128, 0], // north of Dinovallei
    [57, -76, 50, -69],  // both points near the same corner, under 12 m apart
    [67, 46, 0, 0],      // between the forest spur and the road to the bay
    [19, 100, -128, 110], // between two farm lanes
    [82, -87, 0, 0],     // western edge of the fair
    [178, -129, 116, 102]
  ])('guides a child off the path at (%i,%i) to (%i,%i)', (x, z, tx, tz) => {
    const anchor = zone(-5);
    const heading = makeCompass(anchor, { x: tx - anchor.x, z: tz - anchor.z });
    const distance = () => Math.hypot(x - tx, z - tz);
    for (let i = 0; i < 1450 && distance() > 1.65; i++) {
      const angle = heading({ x: x - anchor.x, z: z - anchor.z });
      x += .5 * Math.sin(angle);
      z += .5 * Math.cos(angle);
    }
    expect(distance()).toBeLessThanOrEqual(1.65);
  });
  it('keeps four district entrances beside all twelve optional courses', () => {
    expect(districtGates).toHaveLength(4);
    for (const door of districtGates) {
      const {x, z, to} = door;
      expect(insideDistrict(x,z)?.id).toBe(to);
      expect(crossing(x,z+1,x,z-.1,1,districtGates)).toBe(door);
      expect(crossing(x,z-.1,x,z+1,1,districtGates)).toBeUndefined();
      for (const level of levels) expect(skyAt(levelX(door.exitX, level))).toBe(to);
    }
  });
});
