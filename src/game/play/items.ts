import { Vector3 } from 'three';
import type { PlayerRuntime } from '../runtime';
export const kinds = ['apple', 'carrot', 'ball', 'block', 'snow', 'bucket', 'bear', 'balloon', 'plate', 'square', 'round', 'rescue'] as const;
export type Kind = (typeof kinds)[number];
export type Carrier = { x: number; z: number; yaw: number; driver?: PlayerRuntime | null; riders?: PlayerRuntime[] };
export type Wagon = { unit: Carrier; capacity: number; offset: { x: number; z: number }; id: string; rear: number };
export const wagons = new Set<Wagon>();
export function center(w: Wagon) {
  const { unit: u, offset: o } = w;
  return new Vector3(u.x + o.x, 1, u.z + o.z);
}
export function bay(w: Wagon, i: number) {
  const { unit: u, capacity: n } = w;
  const row = Math.floor(i / 3),
    side = ((i % 3) - 1) * 0.58;
  const r = w.rear + row * 0.65;
  const a = Math.sin(u.yaw),
    b = Math.cos(u.yaw);
  return center(w).add(new Vector3(side * b - a * r, n === 6 ? 0.87 : 0.24, -side * a - b * r));
}
export function toy(kind: Kind, home: Vector3) {
  return {
    kind,
    original: kind,
    home,
    pos: home.clone(),
    holder: null as PlayerRuntime | null,
    car: null as Wagon | null,
    index: 0,
    last: 0,
    by: -1,
    ready: 0,
    full: false,
    size: 1,
    tied: null as ReturnTypeBase | null,
    flight: 0,
    velocity: new Vector3(),
    moving: false
  };
}
type ReturnTypeBase = { pos: Vector3; ready: number; car: Wagon | null; holder: PlayerRuntime | null };
export type Item = ReturnType<typeof toy>;
export const toys = new Set<Item>();
export function carried(p: PlayerRuntime) {
  for (const i of toys) if (i.holder === p) return i;
}
export function load(item: Item, w: Wagon) {
  const busy = new Set<number>();
  for (const i of toys) if (i.car === w) busy.add(i.index);
  let n = 0;
  while (busy.has(n)) n++;
  if (n >= w.capacity) return false;
  item.holder = null;
  item.car = w;
  item.index = n;
  item.moving = false;
  item.pos.copy(bay(w, n));
  return true;
}

export function recycle(i: Item, t: number, wait = 5) {
  i.kind = i.original;
  i.holder = null;
  i.car = null;
  i.ready = t + wait;
  i.moving = false;
  i.tied = null;
  i.full = false;
  i.pos.copy(i.home);
  i.size = 1;
  i.flight = 0;
  i.by = -1;
}
export function launch(i: Item, p: PlayerRuntime, x: number, z: number, t: number, dist = 10) {
  i.car = null;
  i.holder = null;
  i.moving = true;
  i.last = t;
  i.by = p.slot;
  i.flight = t + 2;
  i.velocity.set(x * dist, 5, z * dist);
}
export function nearestItem(pos: Vector3, r: number, filter: (i: Item) => boolean = () => true) {
  let best: Item | undefined;
  for (const i of toys) {
    if (i.holder || i.car || i.ready || i.tied || !filter(i)) continue;
    const d = i.pos.distanceTo(pos);
    if (d < r) {
      r = d;
      best = i;
    }
  }
  return best;
}
export type Use = { point: Vector3; apply: () => void };
export const targets = new Set<(i: Item, p: PlayerRuntime) => Use | undefined>();
