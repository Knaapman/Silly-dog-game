import type { PlayerRuntime } from '../runtime';

// A timestamp lets the hen react to real trampoline launches, even if a child's
// own jump button wasn't pressed. No event queue survives a change of scene.
export const lastBounce = new WeakMap<PlayerRuntime, number>();
