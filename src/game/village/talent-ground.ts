export const PUDDLE = { x: -21, z: 14, rx: 2.6, rz: 1.7 };
export const DIG_SPOTS = [
  { x: -5, z: 1, treat: 'giant' },
  { x: 5, z: 13, treat: 'beans' }
] as const;

export function inPond(x: number, z: number) {
  return ((x + 12) / 6) ** 2 + ((z - 16) / 4) ** 2 <= 1;
}

export function inPuddle(x: number, z: number) {
  return ((x - PUDDLE.x) / PUDDLE.rx) ** 2 + ((z - PUDDLE.z) / PUDDLE.rz) ** 2 <= 1;
}
