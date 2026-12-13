import type { PlayerRuntime } from '../runtime';

export const stageX = -24,
  stageZ = -13.45,
  buttonZ = -10.4;
export const spots = [
  [-11.9, -10],
  [-8.1, -10],
  [-10, -12],
  [stageX, buttonZ]
];

export function nearestSpot(p: PlayerRuntime) {
  let nearest = -1,
    distance = 1.62;
  for (let i = 0; i < spots.length; i++) {
    // Keep takeoff clear of the underside of the deck.
    if (i === 3 && p.position.z < -11.12) continue;
    const [px, pz] = spots[i];
    const d = Math.hypot(px - p.position.x, pz - p.position.z);
    if (d < distance) {
      nearest = i;
      distance = d;
    }
  }
  return nearest;
}
