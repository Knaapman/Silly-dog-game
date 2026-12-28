import type { PlayerRuntime } from '../runtime';

// Pedal cars use the normal character collider and steering. The key is
// the runtime so a second child reusing the controller never inherits a ride.
export const pedalling = new WeakMap<PlayerRuntime, number>();
export function pedalSpeed(p: PlayerRuntime | undefined, dismount: boolean) {
  if (!p || !pedalling.has(p)) return 1;
  if (dismount) {
    pedalling.delete(p);
    return 1;
  }
  return 1.18 + .07 * pedalling.get(p)!;
}
