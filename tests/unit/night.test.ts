import { describe, expect, it } from 'vitest';
import { cycleSeconds, Daylight } from '../../src/game/night/daylight';
import { OwlTrail, shortcuts } from '../../src/game/night/trails';

describe('shared daylight', () => {
  it('moves smoothly through a 120/40/100/40 second day', () => {
    const c = new Daylight();
    c.tick(119, 'auto');
    expect(c).toMatchObject({ phase: 'day', level: 0 });
    c.tick(29, 'auto');
    expect(c).toMatchObject({ phase: 'sunset', dusk: 1, level: .5 });
    c.tick(12, 'auto');
    expect(c).toMatchObject({ phase: 'night', level: 1 });
    c.tick(100, 'auto');
    expect(c).toMatchObject({ phase: 'sunrise', level: 1 });
    c.tick(12, 'auto');
    expect(c.level).toBe(.5);
    c.tick(28, 'auto');
    expect(c).toMatchObject({ age: cycleSeconds, phase: 'day', dusk: 0, level: 0 });
  });
  it('allows fixed light or a pause without losing the position of the moving sun', () => {
    const c = new Daylight();
    c.tick(193, 'auto');
    c.tick(450, 'day');
    expect(c.level).toBe(0);
    c.tick(200, 'night');
    expect(c.level).toBe(1);
    c.tick(0, 'auto');
    expect(c).toMatchObject({ phase: 'night', age: 193 });
  });
});

for (const route of shortcuts) {
  it('shares each firefly once and keeps the owl route through dawn in ' + route.id, () => {
    const trail = new OwlTrail(route);
    expect(trail.available(false, 1)).toBe(false);
    expect(trail.visit(...route.bugs[1], 0, 1)).toBe('firefly');
    expect(trail.visit(...route.bugs[1], 0, 1)).toBeUndefined();
    expect(trail.available(false, 3)).toBe(true);
    expect(trail.visit(...route.bugs[2], 0, 4)).toBe('firefly');
    expect(trail.visit(...route.bugs[0], 0, 5)).toBe('wake');
    for (const point of route.path) trail.visit(...point, 0, 10);
    expect(trail.done).toBe(true);
    expect(trail.available(false, 16.1)).toBe(false);
    expect(trail.mask).toBe(0);
  });
}
