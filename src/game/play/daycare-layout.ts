import { club } from './club-rewards';

// Keep the entire garden inside the village district, clear of the main
// road and of the drawing easel on the west wall of the clubhouse.
export const yard = { x: club.x - 10.15, z: club.z };
export const gate = { x: yard.x, z: yard.z + 4.62 };
export const atGate = (x: number, z: number) => Math.hypot(x - gate.x, z - gate.z) <= 1.65;

type Activity = 'eat' | 'drink' | 'play' | 'rest';
const circuit: [number, number, number, Activity][] = [
  [-1.76, -1.42, -2.86, 'eat'],
  [0, -1.51, 0.06, 'rest'],
  [1.76, -1.42, 2.86, 'drink'],
  [1.61, 0.37, 0.38, 'play'],
  [1.58, 2.56, 0.41, 'play'],
  [0, 2.33, -0.09, 'rest'],
  [-1.58, 2.56, -0.48, 'play'],
  [-1.47, 0.47, 0.35, 'play']
];
const ease = (n: number) => n * n * (3 - 2 * n);
const turn = (a: number, b: number, t: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * ease(t);

// Equal spacing on one circuit prevents two pets reaching the same bowl
// together. No timers to reset when the neighbourhood streams in again.
export function daycarePose(slot: number, t: number) {
  const phase = t / 4.2 + 1 + slot * 2;
  const index = Math.floor(phase) % circuit.length;
  const [x, z, yaw, activity] = circuit[index];
  const [nx, nz, nextYaw] = circuit[(index + 1) % circuit.length];
  const u = Math.max(0, ((phase % 1) - 0.55) / 0.45);
  const heading = Math.atan2(nx - x, nz - z);
  const action: Activity | 'walk' = u > 0 ? 'walk' : activity;
  return {
    x: yard.x + x + (nx - x) * ease(u),
    y: 0.084,
    z: yard.z + z + (nz - z) * ease(u),
    yaw: u < .5 ? turn(yaw, heading, Math.min(1, u * 3)) : turn(heading, nextYaw, Math.max(0, u * 3 - 2)),
    action
  };
}
