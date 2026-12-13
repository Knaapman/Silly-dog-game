import { FLOOR_PATCHES } from '../layout';
import { lands } from '../lands/themes';

export type Footing = 'dry' | 'mud' | 'water' | 'snow' | 'sand';

export function footing(region: number | null, x: number, z: number, mud: boolean, swimming: boolean): Footing {
  if (swimming) return 'water';
  if (mud) return 'mud';
  if (region === lands.winter.id || region === 2) return 'snow';
  if (region === lands.beach.id) return 'sand';
  if (region === null) {
    for (const patch of FLOOR_PATCHES) {
      if (patch.kind !== 'snow' && patch.kind !== 'sand') continue;
      if ((patch.center[0] - x) ** 2 + (patch.center[1] - z) ** 2 < patch.radius ** 2) return patch.kind;
    }
  }
  return 'dry';
}

// One beat of compression, followed by a slower, smaller rebound. Sample by
// elapsed game time so a slow frame never stretches the pose or affects movement.
export function landingBeat(elapsed: number) {
  if (elapsed < 0 || elapsed >= 0.39) return 0;
  if (elapsed < 0.12) return Math.sin(Math.PI * elapsed / 0.12);
  return -0.46 * Math.sin(Math.PI * (elapsed - 0.12) / 0.27);
}

export function landingWeight(impact: number) {
  return Math.min(1, Math.max(0, (impact - 4.5) / 8));
}

export function shakeBeat(elapsed: number) {
  if (elapsed < 0 || elapsed >= 0.5) return 0;
  return Math.sin(elapsed * Math.PI * 12) * Math.sin(elapsed * Math.PI * 2);
}
