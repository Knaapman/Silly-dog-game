import { describe, expect, it } from 'vitest';
import { districtNames, mapObstacles, placeMapBadges } from '../../src/ui/walking-layout';

type Box = typeof mapObstacles[number];

function clear(boxes: Box[]) {
  for (const [i, a] of boxes.entries()) {
    for (const b of boxes.slice(i + 1)) {
      expect(Math.abs(a.x - b.x) >= a.halfWidth + b.halfWidth ||
        Math.abs(a.y - b.y) >= a.halfHeight + b.halfHeight).toBe(true);
    }
  }
}

describe('walking map labels', () => {
  it('keeps names, gates, the lift, title and back button apart', () => {
    clear(mapObstacles);
  });

  it('separates three unfinished rounds and four walkers in one neighbourhood', () => {
    const village = { x: 315, y: 236 };
    const events = placeMapBadges([village, village, village], mapObstacles, 21);
    const blocked = [...mapObstacles, ...events.map(e => e.box)];
    for (const point of [...districtNames, village, { x: 0, y: 0 }, { x: 800, y: 520 }]) {
      const badges = placeMapBadges([point, point, point, point], blocked, 18, 24);
      clear([...blocked, ...badges.map(p => p.box)]);
      for (const { item, box } of badges) {
        expect(item).toBe(point);
        expect(box.x).toBeGreaterThanOrEqual(34);
        expect(box.y).toBeGreaterThanOrEqual(34);
        expect(box.x).toBeLessThanOrEqual(766);
        expect(box.y).toBeLessThanOrEqual(486);
      }
    }
  });
});
