import type { PlayerRuntime } from '../runtime';

// Keep sprint and playground membership separate. A child running past the
// playground can leave one activity while still taking part in the other.
export const racing = new WeakSet<PlayerRuntime>();
export const inPlaySession = new WeakSet<PlayerRuntime>();
