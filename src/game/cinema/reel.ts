import { half, hz, stride, validActor, type Actor } from './poses';
import { isSketch, type Sketch } from '../drawing/sketch';

export type Clip = {
  id: number;
  kind: string;
  area: number;
  night: boolean;
  cast: Actor[]; // principal actor first
  sketch?: Sketch;
};

export function validClip(value: unknown): value is Clip {
  const c = value as Clip;
  return !!c && Number.isSafeInteger(c.id) && c.id > 0 &&
    typeof c.kind === 'string' && /^[a-zA-Z0-9-]{1,25}$/.test(c.kind) &&
    Number.isInteger(c.area) && typeof c.night === 'boolean' &&
    Array.isArray(c.cast) && c.cast.length > 0 && c.cast.length <= 4 && c.cast.every(validActor) &&
    (c.sketch === undefined || isSketch(c.sketch));
}

export function highlights(clips: Clip[]) {
  const choices = [...clips].reverse(), result: Clip[] = [];
  while (choices.length && result.length < 3) {
    let best = -1, index = 0;
    choices.forEach((clip, i) => {
      let score = clip.cast.length + (clip.sketch ? 2 : 0);
      if (!result.some(c => c.kind === clip.kind)) score += 12;
      if (!result.some(c => c.cast[0].slot === clip.cast[0].slot)) score += 5;
      if (clip.cast[0].poses.length / stride > 3 * hz) score += 3;
      if (score > best) {
        index = i;
        best = score;
      }
    });
    result.push(...choices.splice(index, 1));
  }
  return result.reverse();
}

// 1.6 s lead-in, 35% speed across the stunt, a tiny freeze, then
// play that same action from a second angle, through to the landing.
export const duration = 6.6;
export const cut = 4;
export const impact = 1.6 + 0.4 / 0.35;
export function playhead(seconds: number) {
  if (seconds < 1.6) return seconds * hz;
  if (seconds < cut) return Math.min(2.36, 1.6 + (seconds - 1.6) * 0.35) * hz;
  return Math.min(half * 2, (1.6 + seconds - cut) * hz);
}
