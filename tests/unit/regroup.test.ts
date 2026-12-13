import { afterEach, describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { players, vehicleOf, type PlayerRuntime } from '../../src/game/runtime';
import { regroupTarget, safeSpot, type Rapier } from '../../src/game/player/rescue';
import { useJourney, VILLAGE } from '../../src/game/islands/journey';

// Clear floor. A vehicle is a dynamic body, so the extra clearance has to come
// from the regroup logic, even without any static obstacles in the query.
const world = { intersectionsWithShape() {} } as unknown as Parameters<typeof safeSpot>[2];
const rapier = { Ball: class {}, QueryFilterFlags: { EXCLUDE_SENSORS: 1, EXCLUDE_DYNAMIC: 2 } } as unknown as Rapier;
const previous = useJourney.getState().island;
function child(slot: number, x: number, airborne = false) {
  const p = { slot, position: new Vector3(x, 1, 0), grounded: !airborne, isLaunched: () => airborne } as PlayerRuntime;
  players.set(slot, p);
  return p;
}
afterEach(() => {
  players.clear();
  useJourney.setState({ island: previous });
});

describe('calling a friend', () => {
  it('finds riders, ignores airborne children and keeps arrivals clear of occupied seats', () => {
    useJourney.setState({ island: VILLAGE });
    const caller = child(0, -20);
    const ride = {};
    vehicleOf.set(child(1, 0, true), ride);
    vehicleOf.set(child(2, 1, true), ride);
    child(3, -10, true);
    expect(regroupTarget(0)).toBe(1);
    const spot = safeSpot(0, caller.position, world, rapier);
    for (const slot of [1, 2]) {
      const seat = players.get(slot)!.position;
      expect(Math.hypot(spot.x - seat.x, spot.z - seat.z)).toBeGreaterThan(3.2);
    }
    expect(Math.hypot(spot.x, spot.z)).toBeCloseTo(4.5);
  });
  it('leaves room for simultaneous arrivals and stops offering a call when together', () => {
    useJourney.setState({ island: VILLAGE });
    const first = child(0, -20);
    const second = child(2, -20);
    child(1, 0);
    first.position.copy(safeSpot(0, first.position, world, rapier));
    first.grounded = false;
    second.position.copy(safeSpot(2, second.position, world, rapier));
    expect(first.position.distanceTo(second.position)).toBeGreaterThan(1.6);
    expect(regroupTarget(2)).toBeUndefined();
  });
});
