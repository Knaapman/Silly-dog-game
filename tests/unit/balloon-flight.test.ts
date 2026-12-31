import { Vector3 } from 'three';
import { expect, it } from 'vitest';
import { clearOfAttractions } from '../../src/game/festival/clearings';
import { interval, railPoint, stations, terminus } from '../../src/game/festival/rail';
import { balloonField, drift, flightPlan, flyHome, steerBalloon } from '../../src/game/world/balloon-flight';
import { zones } from '../../src/game/worldspace';

it('keeps the launch field free of trees, platforms, overhead rail and supports', () => {
  const { x, z } = balloonField;
  expect(clearOfAttractions(x, z, 0)).toBe(false);
  for (const i of stations.keys()) {
    const next = terminus(i), length = interval(i, next);
    let nearest = Infinity;
    for (let d = 0; d <= length; d += .5) {
      const p = railPoint(i, next, d / length);
      nearest = Math.min(nearest, Math.hypot(p.x - x, p.z - z));
    }
    expect(nearest).toBeGreaterThan(8);
  }
});

it('flies from the same field regardless of starting district and always comes back above it', () => {
  for (const origin of zones) {
    const plan = flightPlan(origin);
    const [x, z] = plan.pad;
    expect([x + origin.x, z + origin.z]).toEqual([balloonField.x, balloonField.z]);
    const pos = new Vector3(x, plan.height, z), v = new Vector3();
    for (const dir of [-1, 1]) {
      for (let i = 0; i < 800; i++) {
        drift(v, dir, -dir, plan.speed, .05);
        steerBalloon(pos, v, plan, .05);
      }
      expect(pos.x + origin.x).toBe(dir * 182);
      expect(pos.z + origin.z).toBe(dir > 0 ? -181 : 152);
      expect(v.length()).toBe(0);
      for (let i = 0; i < 600 && !flyHome(pos, v, plan, .05); i++) {}
      expect(pos.toArray()).toEqual([x, plan.height, z]);
    }
  }
});

it('ignores a resting stick and slows down after a turn, even at low frame rates', () => {
  for (const dt of [1 / 60, 1 / 20]) {
    const plan = flightPlan();
    const pos = new Vector3(41, plan.height, 14), v = new Vector3();
    for (let i = 0; i < 1 / dt; i++) {
      drift(v, 1, 1, plan.speed, dt);
      steerBalloon(pos, v, plan, dt);
    }
    expect(v.length()).toBeLessThanOrEqual(plan.speed);
    expect(pos.x).toBeGreaterThan(45);
    for (let i = 0; i < 1 / dt; i++) drift(v, -.1, .1, plan.speed, dt);
    expect(v.length()).toBeLessThan(.1);
  }
});
