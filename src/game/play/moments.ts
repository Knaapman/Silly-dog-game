import { reportFault } from '../faults';
import type { Sketch } from '../drawing/sketch';
import type { PlayerRuntime } from '../runtime';

// A clip owns a copy of the picture, never a link into an editable gallery.
export type SketchFrame = Sketch;
type Listener = (kind: string, player: PlayerRuntime, sketch?: SketchFrame) => void;
const listeners = new Set<Listener>();

export function onMoment(listener: Listener) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function markMoment(kind: string, player: PlayerRuntime, sketch?: SketchFrame) {
  if (!player || player.bot || player.asleep) return;
  for (const listener of listeners) {
    try {
      listener(kind, player, sketch);
    } catch (error) {
      reportFault('film moment', error);
    }
  }
}
