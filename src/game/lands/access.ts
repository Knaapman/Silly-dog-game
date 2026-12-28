import { canEnter } from '../campaign/state';
import { zone, zones } from '../worldspace';
import type { PlayerRuntime } from '../runtime';

// Optional directions to an unvisited district belong to the child who
// selected the postcard. A new play session gets fresh player objects.
export const walkTo = new WeakMap<PlayerRuntime, number>();

// Coordinates in the park, never in the current district or in a sky level.
// The open meadows and the bridges between rectangles remain walkable.
export function insideDistrict(x: number, z: number, inset = 0) {
  return zones.find(b => Math.abs(x - b.x) < b.w / 2 - inset && Math.abs(z - b.z) < b.h / 2 - inset);
}

export function openGround(anchor: number, x: number, z: number, margin = 0) {
  const a = zone(anchor);
  const b = insideDistrict(x + a.x, z + a.z, -margin);
  return !b || canEnter(b.id);
}
