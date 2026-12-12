import type { Vec2 } from '../layout';

export const safari = {
  mount: [6, -4] as Vec2,
  seats: new Set<number>(),
  flower: [0, -10] as Vec2
};
export function safariGoal(slot: number) {
  return safari.seats.has(slot) ? safari.flower : safari.mount;
}
