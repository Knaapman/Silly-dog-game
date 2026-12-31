import { MathUtils, Vector3 } from 'three';
import { WORLD_HALF_X, WORLD_HALF_Z } from '../config';
import { BALLOON, type Vec2 } from '../layout';

// In the open park, take off on the grass beyond the playing field.
// Reserve this same patch for the landing and the exit on every trip.
export const balloonField = { x: 48, z: 27 };

export function flightPlan(origin?: { x: number; z: number }) {
  if (!origin) return {
    ...BALLOON, tourSpeed: 3.5, speed: 10,
    west: 7 - WORLD_HALF_X, east: WORLD_HALF_X - 7,
    north: 7 - WORLD_HALF_Z, south: WORLD_HALF_Z - 7
  };
  const { x, z } = origin;
  const pad: Vec2 = [balloonField.x - x, balloonField.z - z];
  const route: Vec2[] = [pad, [29 - x, 11 - z], [-8 - x, 1 - z],
    [-25 - x, 30 - z], [2 - x, 44 - z], [30 - x, 42 - z], pad];
  return { pad, route, height: 23, tourSpeed: 4.5, speed: 14,
    west: -182 - x, east: 182 - x, north: -181 - z, south: 152 - z };
}

type Plan = ReturnType<typeof flightPlan>;
export function drift(v: Vector3, x: number, z: number, speed: number, dt: number) {
  const size = Math.hypot(x, z);
  const factor = size > .21 ? speed / Math.max(1, size) : 0;
  const ease = 1 - Math.exp(-(factor ? 3.8 : 5) * dt);
  v.x += (x * factor - v.x) * ease;
  v.z += (z * factor - v.z) * ease;
}

export function steerBalloon(pos: Vector3, v: Vector3, plan: Plan, dt: number) {
  pos.addScaledVector(v, dt);
  const x = MathUtils.clamp(pos.x, plan.west, plan.east);
  const z = MathUtils.clamp(pos.z, plan.north, plan.south);
  if (pos.x !== x) v.x = 0;
  if (pos.z !== z) v.z = 0;
  pos.set(x, pos.y, z);
  // Over the north plateau of the original park, clear the treetops and
  // the sky course. Level out gradually before descending over the pad.
  if (plan.height === BALLOON.height)
    pos.y = plan.height + 7 * MathUtils.smoothstep(-z, 4, 30);
}

// Fly back at altitude and slow down above the field. Never start the
// descent over a roof, a tree or a track.
export function flyHome(pos: Vector3, v: Vector3, plan: Plan, dt: number) {
  const [x, z] = plan.pad;
  const d = Math.hypot(x - pos.x, z - pos.z);
  if (d < .12) {
    pos.set(x, plan.height, z);
    v.set(0, 0, 0);
    return true;
  }
  const rate = Math.min(plan.speed * 1.25 / d, 2.2);
  v.set((x - pos.x) * rate, 0, (z - pos.z) * rate);
  steerBalloon(pos, v, plan, dt);
  return false;
}
