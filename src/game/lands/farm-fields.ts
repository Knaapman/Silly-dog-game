import { pen } from './farm-herding';
import type { Vec2 } from '../layout';

// Keep the orchard, grazing meadows and the animal trail outside the original chicken yard.
export const trees: Vec2[] = [
  [20, -16],
  [26, -20],
  [36, -22],
  [42, -14],
  [17, -36],
  [25, -36],
  [35, -35],
  [42, -30],
  [-21, -17],
  [-42, -13],
  [-17, 18],
  [-40, 24],
  [19, 20],
  [42, 10]
];
export const pools = [
  [31, 19, 6, 5],
  [19, 32, 5, 3.8],
  [39, 31, 4, 3.5]
];
export function farmMud(x: number, z: number) {
  return pools.some(([a, b, w, d]) => ((x - a) / w) ** 2 + ((z - b) / d) ** 2 < 1);
}
export const animals = [
  { kind: 'calf', x: 35, z: -11 },
  { kind: 'pig', x: 26, z: 15 },
  { kind: 'lamb', x: -32, z: 19 },
  { kind: 'calf', x: -35, z: -14 }
] as const;
export type Resident = (typeof animals)[number]['kind'];
export const flowerRows: Vec2[] = [
  [-24, 22],
  [-20, 22],
  [-16, 22],
  [-12, 22],
  [-8, 22],
  [-24, 34],
  [-20, 34],
  [-16, 34],
  [-12, 34],
  [-8, 34]
];
export const trail: Vec2[] = [
  [-31, -8],
  [-31, -23],
  [-22, -28],
  [12, -28],
  [25, -28],
  [31, -23],
  [31, 8],
  [31, 23],
  [25, 28],
  [-12, 28],
  [-25, 28],
  [-31, 23],
  [-31, -8]
];
export const gates = [
  [-31, -8, 0],
  [12, -28, Math.PI / 2],
  [31, 8, 0],
  [-12, 28, Math.PI / 2]
];
// Children can either run up the long east ramp or jump along the hay bales.
export const bales = [
  [-43, -26, 1],
  [-43, -29.4, 2],
  [-42, -33, 3],
  [-39, -35, 4]
];
export const loft = [-32, -36, 4.5];
export const ramp = { x: -20, z: -36, angle: Math.atan2(4.5, 12), length: Math.hypot(4.5, 12) };
export const stones = [
  [34, 22, 0.42],
  [36, 20, 0.74],
  [34, 18, 0.46],
  [36, 15, 0.25]
];
const solidSteps = [...bales, ...stones];
export function fieldObstacle(x: number, z: number) {
  return (
    (Math.abs(x - pen.x) < 6.5 &&
      z > pen.gate - 1.6 &&
      z < pen.bed + 4 &&
      (Math.abs(x - pen.x) > pen.width - 1.6 || z > pen.bed + 1)) ||
    (x > -39.4 && x < -12.7 && Math.abs(z + 36) < 5.2) ||
    solidSteps.some(([a, b]) => Math.abs(x - a) < 2.26 && Math.abs(z - b) < 2.26) ||
    trees.some(([a, b]) => Math.hypot(x - a, z - b) < 1.76)
  );
}
