import { expect, it } from 'vitest';
import { routeCue } from '../../src/game/sky/routeCue';

// Local x positions of the three diamonds and pink star in each course.
const courses = [
  { id: -9, level: 1, gold: [14, -14, 14], pink: -21, section: 2 },
  { id: -9, level: 2, gold: [-12, 12, -12], pink: 19, section: 2 },
  { id: -9, level: 3, gold: [7.85, -9.45, 8.7], pink: -15.7, section: 2 },
  { id: -7, level: 1, gold: [9, 9, 9], pink: -11, section: 2 },
  { id: -7, level: 2, gold: [10, 10, 10], pink: -10.5, section: 2 },
  { id: -7, level: 3, gold: [10, 10, 10], pink: -10.5, section: 2 },
  { id: -5, level: 1, gold: [9, 10, 11.5], pink: -20, section: 3 },
  { id: -5, level: 2, gold: [10, 10, 10], pink: 15.8, section: 2 },
  { id: -5, level: 3, gold: [10, 10, 10], pink: -13.65, section: 2 },
  { id: -8, level: 1, gold: [9, 9, 9], pink: -14, section: 2 },
  { id: -8, level: 2, gold: [9.7, 9.7, 9.7], pink: 15.5, section: 2 },
  { id: -8, level: 3, gold: [10, 6.8, 6.3], pink: 12.8, section: 2 }
];
const side = (x: number) => x < 0 ? 'links' : 'rechts';

it.each(courses)('points to uncollected prizes in course $id level $level', ({ id, level, gold, pink, section }) => {
  gold.forEach((x, checkpoint) => {
    const run = { id, level, checkpoint, mask: 0, secret: false, finished: false };
    const hidden = checkpoint + 1 === section ? side(pink) : null;
    expect(routeCue(run, false)).toEqual({ gold: side(x), pink: level === 1 ? hidden : null });
    expect(routeCue(run, true)).toEqual({ gold: side(x), pink: hidden });
    expect(routeCue({ ...run, mask: 1 << checkpoint }, true)).toEqual({ gold: null, pink: hidden });
    expect(routeCue({ ...run, secret: true }, true)).toEqual({ gold: side(x), pink: null });
    expect(routeCue({ ...run, finished: true }, true)).toEqual({ gold: null, pink: null });
  });
});
