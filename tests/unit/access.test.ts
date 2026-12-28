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
