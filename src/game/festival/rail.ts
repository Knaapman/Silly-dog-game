import { Vector3 } from 'three';
import { zone } from '../worldspace';

// Each new segment becomes rideable immediately. After the last one, the
// farm becomes a junction between the outer ring and the village shuttle.
export const stations = [
  [-1, 4, 29], [-5, 6, -38], [-3, 34, -34], [-4, 28, 34],
  [-2, 36, 34], [-6, -34, 33], [-8, -39, 35], [-7, -39, -7], [-9, -36, -25]
].map(([id, dx, dz]) => {
  const {x, z, hue, name} = zone(id);
  return {id, x: x + dx, z: z + dz, hue, name};
});

export function route(rail: number) {
  const n = Math.min(9, Math.max(0, Math.trunc(rail)));
  const open = stations.slice(0, n + 1).map((_, i) => i);
  // With an unfinished line the driver returns the way they came.
  return n === 9 ? [...open, 1] : [...open, ...open.slice(1, -1).reverse()];
}

export const terminus = (edge: number) => edge === 8 ? 1 : edge + 1;
export const interval = (from: number, to: number) =>
  Math.hypot(stations[from].x - stations[to].x, stations[from].z - stations[to].z);

// The low station floor rises into a suspended railway. Both ends are
// horizontal. Sampling the same curve for scenery and riders prevents drift.
export function railPoint(from: number, to: number, fraction: number, out = new Vector3()) {
  const a = stations[from], b = stations[to];
  const f = Math.max(0, Math.min(1, fraction));
  const ramp = Math.min(1, Math.min(f, 1 - f) * interval(from, to) / 22);
  const h = 0.13 + 7.3 * ramp * ramp * (3 - 2 * ramp);
  return out.set(a.x + (b.x - a.x) * f, h, a.z + (b.z - a.z) * f);
}
