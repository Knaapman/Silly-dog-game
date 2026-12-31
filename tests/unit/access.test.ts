import { describe, expect, it } from 'vitest';
import { chapters } from '../../src/game/campaign/catalog';
import { insideDistrict } from '../../src/game/lands/access';
import { districtGates, crossing } from '../../src/game/lands/gates';
import { makeCompass } from '../../src/game/lands/park-guide';
import { levels, levelX, skyAt } from '../../src/game/sky/state';
import { zone } from '../../src/game/worldspace';

describe('routes in each chapter', () => {
  for (let n = 1; n <= chapters.length; n++) {
    const areas = chapters.slice(0, n).flat();
    it('can walk all ' + areas.length ** 2 + ' open routes in chapter ' + n + ' without crossing a closed district', () => {
      for (const from of areas) for (const to of areas) {
        const a = zone(from), b = zone(to);
        const destination = { x: b.x - a.x, z: b.z - a.z };
        const heading = makeCompass(a, destination, id => areas.includes(id));
        const p = { x: 0, z: 0 };
        let crossed: string | null = null;
        const distance = () => Math.hypot(p.x - destination.x, p.z - destination.z);
        for (let i = 0; i < 1450 && distance() > 2; i++) {
          const angle = heading(p);
          p.x += .5 * Math.sin(angle);
          p.z += .5 * Math.cos(angle);
          const passing = insideDistrict(p.x + a.x, p.z + a.z);
          if (passing && !areas.includes(passing.id)) crossed = passing.name;
        }
        const route = a.name + ' → ' + b.name;
        expect.soft(crossed, route).toBeNull();
        expect.soft(distance(), route).toBeLessThanOrEqual(2);
      }
    });
  }
  it('points away from the closed mountain towards each open starting area', () => {
    const village = zone(-1);
    for (const id of chapters[0]) {
      const arrow = makeCompass(village, zone(id), area => chapters[0].includes(area));
      expect(Math.cos(arrow({ x: 0, z: -70 }))).toBeGreaterThan(0);
    }
  });
  it('checks the last few metres to a moving target around the mountain corner', () => {
    const p = {x:57,z:-76};
    const compass = makeCompass(zone(-1),{x:50,z:-68},id => chapters[0].includes(id));
    const angle = compass(p,{x:50,z:-69});
    expect(Math.cos(angle)).toBeGreaterThan(.9);
    expect(compass(p,{x:60,z:-76})).toBeCloseTo(Math.PI/2);
  });
  it.each([
    [1, -60, -130, 0, 0],   // between Dromenland and Sneeuwberg
    [1, 57, -180, 0, 110],  // outside Sneeuwberg's eastern edge
    [1, -128, -55, 128, 0], // north of Dinovallei
    [1, 57, -76, 50, -69],  // both points near the same corner, under 12 m apart
    [2, 67, 46, 0, 0],      // between the forest spur and the road to the bay
    [2, 19, 100, -128, 110], // between two farm lanes
    [3, 82, -87, 0, 0],     // western edge of the fair
    [3, 178, -129, 116, 102]
  ])('chapter %i guides a child off the path at (%i,%i) to (%i,%i) around the hedges', (n, x, z, tx, tz) => {
    const areas = chapters.slice(0, n).flat();
    const anchor = zone(-5);
    const heading = makeCompass(anchor, { x: tx - anchor.x, z: tz - anchor.z }, id => areas.includes(id));
    const distance = () => Math.hypot(x - tx, z - tz);
    for (let i = 0; i < 1450 && distance() > 1.65; i++) {
      const angle = heading({ x: x - anchor.x, z: z - anchor.z });
      x += .5 * Math.sin(angle);
      z += .5 * Math.cos(angle);
      const district = insideDistrict(x, z, -.6); // body clearance at the physical hedge
      if (district && !areas.includes(district.id)) throw Error('Crossed ' + district.name + ' at ' + x + ', ' + z);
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
