import { zones } from '../worldspace';

// Coordinates in the park, never in the current district or in a sky level.
// The open meadows and the bridges between rectangles remain walkable.
export function insideDistrict(x: number, z: number, inset = 0) {
  return zones.find(b => Math.abs(x - b.x) < b.w / 2 - inset && Math.abs(z - b.z) < b.h / 2 - inset);
}
