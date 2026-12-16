import { zone } from '../worldspace';
import type { Vec2 } from '../layout';

// Each doorway lives off the through road. Positions here, on the walking map,
// in the renderer and in the crossing test are all in park metres.
export type Doorway = { x: number; z: number; to: number; exitX: number; exitZ: number; aimX: number; aimZ: number };
export const gates: Doorway[] = [];
export const gatePaths: Vec2[][] = [];
function link(id: number, hx: number, hz: number, dx: number, dz: number, lookX: number, lookZ: number, trail: Vec2[]) {
  const b = zone(id),
    x = b.x + dx,
    z = b.z + dz;
  gates.push(
    { x: hx, z: hz, to: id, exitX: x, exitZ: z, aimX: b.x + lookX, aimZ: b.z + lookZ },
    { x, z, to: -1, exitX: hx, exitZ: hz, aimX: 0, aimZ: 0 }
  );
  gatePaths.push([[x, z], ...trail.map(([u, v]): Vec2 => [b.x + u, b.z + v])]);
}
link(-2, -50, -6, -17, 13, 0, 0, [
  [-10, 10],
  [0, 10]
]);
link(-6, -36, -6, -11, 32, -1, 0, [
  [-8, 28],
  [-1, 27]
]);
link(-8, 36, -6, -41, -26, -27, -24, [
  [-40, -20],
  [-35, -16],
  [-27, -15]
]);
link(-9, 50, -6, -24, 31, -11, -17, [
  [-19, 29],
  [-12, 23]
]);
link(-4, -50, 23, 19, 10, 1, 1, [
  [15, 8],
  [11, 5]
]);
link(-3, -36, 23, -14, 37, -9, 4, [
  [-12, 33],
  [-12, 28]
]);
link(-5, 36, 23, -3, 23, 9, -9, [
  [-3, 26],
  [-3, 28]
]);
link(-7, 50, 23, 7, 17, 0, -1, [
  [5, 15],
  [0, 15]
]);
for (const k of [-1, 1]) {
  gatePaths.push(
    [
      [36 * k, -6],
      [38 * k, -1],
      [43 * k, 1],
      [48 * k, -1],
      [50 * k, -6]
    ],
    [
      [43 * k, 1],
      [43 * k, 8],
      [43 * k, 16]
    ],
    [
      [36 * k, 23],
      [38 * k, 18],
      [43 * k, 16],
      [48 * k, 18],
      [50 * k, 23]
    ]
  );
}
export function crossing(px: number, pz: number, x: number, z: number, y: number, dream: boolean) {
  if (Math.hypot(x - px, z - pz) > 2.5 || z === pz || y > 4.25 || y < 0) return;
  return gates.find((g) => {
    if (g.to === -2 && !dream) return false;
    if (z > pz ? pz >= g.z || z < g.z : pz <= g.z || z > g.z) return false;
    const hit = px + ((x - px) * (g.z - pz)) / (z - pz);
    return Math.abs(hit - g.x) < 2.06 && (hit - g.x) ** 2 + Math.max(0, y - 2.1) ** 2 < 4.64;
  });
}
