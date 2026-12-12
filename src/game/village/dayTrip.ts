import { players } from '../runtime';
import { useGame } from '../store';
import { discover } from './book';
import { trips, type Trip } from './trips';

// Shared constructions and herding can involve everyone. Photograph the nearest child.
export function dayTrip(id: Trip, slot: number | null) {
  const [x, z] = trips[id].goal;
  const kids = [...players.values()].filter(
    (p) => !p.bot && !p.asleep && !useGame.getState().players.find((k) => k.slot === p.slot)?.picking
  );
  const nearest = kids.sort(
    (a, b) => Math.hypot(a.position.x - x, a.position.z - z) - Math.hypot(b.position.x - x, b.position.z - z)
  )[0];
  const winner = kids.find((p) => p.slot === slot) ?? nearest;
  if (winner && (slot === null || id === 'carnival' || winner.slot === slot)) discover(id, winner.slot);
}
