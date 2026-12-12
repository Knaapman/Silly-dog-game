import type { Vec2 } from '../layout';

// Hints follow each child's own chick. Redirect only once it has caught up.
export const coop: Vec2 = [-10, -10.65];
export const farmHints = {
  chick: null as null | ((slot: number) => Vec2),
  carrot: null as null | ((slot: number) => Vec2)
};
export const farmGoal = (slot: number): Vec2 => farmHints.chick?.(slot) ?? [-3, 1];
export const harvestGoal = (slot: number): Vec2 => farmHints.carrot?.(slot) ?? [7, -5];
