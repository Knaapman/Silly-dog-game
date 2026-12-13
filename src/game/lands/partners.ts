import type { PlayerRuntime } from '../runtime';

// Only show the call button while another child can actually answer.
export const canCatchPail = new WeakSet<PlayerRuntime>();

export type Bed<Kid> = { wet: number; gardener: Kid | null; golden: boolean };

// Keep the original gardener until the plant wilts. Walking through a friend's
// sprout roots it for the rest of the round, even if the group goes exploring.
export function tend<Kid>(bed: Bed<Kid>, kid: Kid, now: number, duration: number, touching: boolean) {
  if (bed.golden) return false;
  if (bed.wet <= now) bed.gardener = kid;
  if (touching && bed.gardener !== kid) {
    bed.golden = true;
    bed.wet = Infinity;
    return true;
  }
  bed.wet = Math.max(bed.wet, now + duration);
  return false;
}

export function relayDistance(dist: number) {
  return dist > 4.4 && dist <= 13;
}
