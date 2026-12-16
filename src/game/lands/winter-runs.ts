import { MathUtils } from 'three';

export type Chime = readonly [offset: number, z: number, high?: boolean, swing?: number];
export interface Run {
  id: 'green' | 'blue' | 'black';
  colour: string;
  rank: number;
  startZ: number;
  seconds: number;
  reach: number;
  bells: readonly Chime[];
  centre: (z: number) => number;
}

export function courseX(z: number, fork: number) {
  if (z <= 6 || z >= 42) return 34;
  return 34 + fork * 7 * Math.sin((Math.PI * (z - 6)) / 36) ** 2;
}

export const chimes: Chime[] = [
  [0, -34],
  [1.87, -25],
  [-1.95, -15],
  [0, -6],
  [-1.9, 12],
  [1.94, 24],
  [0, 37]
];
const smooth = MathUtils.smoothstep;
export const easy: Run = {
  id: 'green',
  colour: '#009e6a',
  rank: 1,
  startZ: -42,
  seconds: 9.6,
  reach: 1.55,
  bells: chimes,
  centre: (z) => 34 + ((courseX(z, 1) - 34) * 5.5) / 7 + 3.25 * smooth(z, -42, -34) * (1 - smooth(z, -8, 3))
};
export const slalom: Run = {
  id: 'blue',
  colour: '#2462ee',
  rank: 2,
  startZ: -35,
  seconds: 8.8,
  reach: 1.33,
  bells: [
    [-1.6, -29],
    [1.84, -20],
    [-1.7, -10],
    [0, -3, true],
    [1.89, 10],
    [-1.87, 18],
    [0, 27, true],
    [1.84, 33]
  ],
  centre: (z) =>
    30.9 +
    1.5 * smooth(z, -35, -29) -
    8.2 * smooth(z, -8, 8) +
    4.1 * smooth(z, 8, 18) -
    3.4 * smooth(z, 18, 26) +
    9.1 * smooth(z, 26, 42)
};
// Leave space beside green through the last bell, then bank into the common arch.
// Ease into a 45-degree diagonal over 4m and level out over the final 3m.
function bank(z: number) {
  const d = MathUtils.clamp(z - 28, 0, 15);
  if (d < 4) return (d * d) / 8;
  if (d > 12) return 11.5 - (15 - d) ** 2 / 6;
  return d - 2;
}
export const expert: Run = {
  id: 'black',
  colour: '#282343',
  rank: 3,
  startZ: -42,
  seconds: 8.2,
  reach: 1.14,
  bells: [
    [1.65, -36],
    [-1.3, -29, true],
    [0, -21, false, 1.87],
    [1.9, -13],
    [-1.6, -3, true],
    [0, 10, false, 1.92],
    [-1.9, 18],
    [1.55, 27, true],
    [0, 35, false, 1.85]
  ],
  centre: (z) =>
    41.5 +
    1.1 * smooth(z, -42, -31) -
    0.5 * smooth(z, -31, -19) +
    2.2 * smooth(z, -19, -6) -
    3.5 * smooth(z, -6, 5) +
    4.7 * smooth(z, 5, 20) -
    bank(z)
};
export const runs = [easy, slalom, expert];
export function sledZ(run: Run, elapsed: number) {
  const u = MathUtils.clamp(elapsed / run.seconds, 0, 1);
  return run.startZ + (43 - run.startZ) * u * (0.52 + 0.48 * u);
}

// The whole sled hops together. The painted take-off arrows precede the high bells
// by half this arc, using each lane's actual speed rather than a fixed distance.
export const hopTime = 0.85;
export function hopHeight(elapsed: number) {
  const u = MathUtils.clamp(elapsed / hopTime, 0, 1);
  return 2.32 * 4 * u * (1 - u);
}
export function takeOff(run: Run, z: number) {
  const f = (z - run.startZ) / (43 - run.startZ);
  const u = (Math.sqrt(0.52 * 0.52 + 4 * 0.48 * f) - 0.52) / 0.96;
  return sledZ(run, u * run.seconds - hopTime / 2);
}
export function targetX(run: Run, [offset, z, , swing = 0]: Chime, time: number) {
  return run.centre(z) + offset + swing * Math.sin(time * 2.35 + z);
}
export function catches(run: Run, bell: Chime, time: number, x: number, z: number, height: number) {
  return (
    Math.abs(z - bell[1]) < 1.12 && Math.abs(x - targetX(run, bell, time)) < run.reach && (bell[2] ? height > 1.46 : height < 1.48)
  );
}
