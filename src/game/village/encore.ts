import type { Vector3 } from 'three';

// Spawn once per visit. Never move an occupied cart when the first flip is earned.
export const cartStart = (flip: boolean) => (flip ? { x: 8.6, z: -2.35, yaw: Math.PI / 4 } : { x: 6, z: -3, yaw: -0.75 });

type Visitor = { bot: boolean; asleep: boolean; position: Vector3 };

// A visit to the chair always takes priority over a decorative encore.
export function waitingAtCart(people: Iterable<Visitor>, home: Vector3, riders: number) {
  for (const p of people) {
    if (p.bot || p.asleep) continue;
    if (Math.hypot(p.position.x - home.x, p.position.z - home.z) < 9) return 'home';
  }
  return riders ? 'ride' : 'wave';
}
