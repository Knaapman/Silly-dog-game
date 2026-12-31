import { adventures, hubX, lift } from '../sky/state';
import type { Vec2 } from '../layout';

export type Doorway = { x: number; z: number; to: number; exitX: number; exitZ: number; aimX: number; aimZ: number };
export const gates: Doorway[] = [];
// The ground entrances are separate from Wolkenhaven. A gate id identifies
// a course, and its origin decides whether the return goes to a park or hub.
// Keep all three lanes clear of the pirate deck and the apple trees.
const doors: Record<number, Vec2> = { [-9]: [149, 123], [-7]: [99, -8], [-5]: [38, 82], [-8]: [150, -91] };
export const districtGates: Doorway[] = adventures.map(({ id, x }) => ({
  x: doors[id][0], z: doors[id][1], to: id, exitX: x, exitZ: 3, aimX: x, aimZ: -12
}));
export const gatePaths: Vec2[][] = [
  [
    [lift.x, lift.z],
    [36, 1],
    [35, 9]
  ]
];
adventures.forEach(({ id, x }, i) => {
  const door = hubX - 12 + i * 8;
  gates.push(
    { x: door, z: -6, to: id, exitX: x, exitZ: 3, aimX: x, aimZ: -12 },
    { x, z: 3, to: -1, exitX: door, exitZ: -6, aimX: hubX, aimZ: -4 }
  );
});
export function crossing(px: number, pz: number, x: number, z: number, y: number, doors = gates) {
  if (Math.hypot(x - px, z - pz) > 2.5 || z === pz || y > 4.25 || y < 0) return;
  return doors.find((g) => {
    if (g.to === -1 ? z < pz : z > pz) return false;
    if (z > pz ? pz >= g.z || z < g.z : pz <= g.z || z > g.z) return false;
    const hit = px + ((x - px) * (g.z - pz)) / (z - pz);
    return Math.abs(hit - g.x) < 2.06 && (hit - g.x) ** 2 + Math.max(0, y - 2.1) ** 2 < 4.64;
  });
}
