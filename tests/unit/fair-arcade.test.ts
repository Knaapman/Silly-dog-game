import { describe, it, expect } from 'vitest';
import { bumperCourt, bumperCar, cabinet, grip, finger, teddy } from '../../src/game/lands/fair-arcade-art';
import { bump, clawAim, limit, parked, rebound, rubber, steer } from '../../src/game/lands/fair-arcade';
import { gateAt, starGates } from '../../src/game/lands/fair-rail';

describe('fairground arcade', () => {
  it('resolves even coincident cars and transfers the impact between drivers', () => {
    const a = parked(0),
      b = parked(0);
    a.vx = 9;
    b.vx = -5;
    expect(bump(a, b)).toBeCloseTo(14);
    expect(b.x - a.x).toBeCloseTo(2 * rubber);
    expect(b.vx).toBeGreaterThan(7);
    expect(a.vx).toBeLessThan(-3);
    expect(bump(a, b)).toBe(0);
  });
  it('keeps boosting cars inside the rubber skirt regardless of frame time', () => {
    for (const hz of [20, 30, 60, 120]) {
      const car = parked(2);
      for (let i = 0; i < 5 * hz; i++) {
        steer(car, 1, -1, 1 / hz, i % hz === 0);
        rebound(car);
        expect(Math.max(Math.abs(car.x), Math.abs(car.z))).toBeLessThanOrEqual(limit);
      }
    }
  });
  it('always offers a reachable catch, including every moving prize', () => {
    for (const round of [0, 1, 2]) {
      const samples = (expert: boolean, misses = 0) =>
        Array.from({ length: 600 }, (_, i) => clawAim(i / 60, round, expert, misses)).filter((a) => a.aligned).length;
      expect(samples(true)).toBeGreaterThan(20);
      expect(samples(true)).toBeLessThan(samples(false));
      expect(samples(false, 3)).toBeGreaterThan(samples(false));
      expect(samples(true, 3)).toBe(samples(true));
    }
  });
  it('allows just one arch at a time and never a free hit at the station', () => {
    expect(gateAt(0)).toBe(-1);
    expect(gateAt(1)).toBe(-1);
    starGates.forEach((g, i) => {
      expect(gateAt(g / 80 - 0.04)).toBe(i);
      expect(gateAt(g / 80 + 0.02)).toBe(i);
      expect(gateAt(g / 80 + 0.04)).toBe(-1);
    });
  });
});

it('merges detailed cabinets and cars into finite, vertex-coloured geometry', () => {
  for (const model of [bumperCourt(), bumperCar('#ff6688'), cabinet(true), cabinet(false), grip(), finger(), teddy('#ff6688')]) {
    model.computeBoundingSphere();
    expect(model.boundingSphere?.radius).toBeLessThan(14);
    expect(model.attributes.color.count).toBe(model.attributes.position.count);
    model.dispose();
  }
});
