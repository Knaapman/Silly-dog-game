import { Vector3 } from 'three';
import type { PropEntry } from '../runtime';
import { worldPoint } from '../worldspace';

export const meals = 3;
export type Companion = { resident?:number; joined: number; color: string; fed: number };
export type Family = Map<number, Companion>;
export type Pet = {roll?:number; friend: Companion; entry: PropEntry; slot: number; eating: number };

// Only the eldest wears a saddle. New eggs can still hatch without replacing it.
export const pets = new Set<Pet>();

export function hungryNear(slot: number, position: Vector3, time: number) {
  const pos = worldPoint(position);
  let nearest: Pet | undefined;
  let best = Infinity;
  for (const pet of pets) {
    if (pet.friend.fed >= meals || pet.eating > time || !pet.entry.enabled || pet.entry.heldBy !== null) continue;
    const point = pet.entry.getBody()?.translation();
    if (!point) continue;
    const distance = Math.hypot(pos.x - point.x, pos.y - point.y, pos.z - point.z);
    const score = distance + (pet.slot === slot ? 0 : 10);
    if (distance < 9 && score < best) {
      nearest = pet;
      best = score;
    }
  }
  return nearest;
}
