import { expect, test } from 'vitest';
import { courses, inside, finish, bestTime, clearSprints } from '../../src/game/lands/courses';
import { zone } from '../../src/game/worldspace';
import { labels } from '../../src/ui/padLabels';

test('paths stay inside each district and every course asks for a real climb', () => {
  expect(Object.keys(courses)).toHaveLength(7);
  for (const [id, c] of Object.entries(courses)) {
    const land = zone(+id);
    expect(c.points.length).toBeGreaterThanOrEqual(7);
    expect(c.points.some(([x, y, z, r]) => y > 2 && !inside([x, y, z, r], { x, y: 0.65, z }))).toBe(true);
    for (const [x, y, z, r] of c.points) {
      expect(Math.abs(x) + r).toBeLessThan(land.w / 2);
      expect(Math.abs(z) + r).toBeLessThan(land.h / 2);
      expect(inside([x, y, z, r], { x, y, z })).toBe(true);
    }
  }
});
test('a late finish still counts and each colour keeps its fastest time in each district', () => {
  clearSprints();
  expect(finish(-4, 0, 20)).toEqual({ best: true, gold: false, time: 20 });
  expect(finish(-4, 0, 14)).toEqual({ best: true, gold: true, time: 14 });
  expect(finish(-4, 0, 15).best).toBe(false);
  expect(bestTime(-4, 0)).toBe(14);
  expect(bestTime(-4, 1)).toBe(Infinity);
  expect(bestTime(-5, 0)).toBe(Infinity);
  clearSprints();
  expect(bestTime(-4, 0)).toBe(Infinity);
});
test('labels follow each device including standard and raw Switch controllers', () => {
  for (const id of [
    'HORIPAD mini',
    'HORIPAD S',
    'Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)',
    'Switch Pro Controller'
  ])
    expect(labels(id)).toEqual(['B', 'A', 'Y', 'X']);
  expect(labels('Xbox Wireless Controller')).toEqual(['A', 'B', 'X', 'Y']);
  expect(labels('USB Joystick')).toEqual(['↓', '→', '←', '↑']);
});
