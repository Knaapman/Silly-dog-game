import { createContext, useContext } from "react";
import { Vector3 } from "three";
import type { PlayerRuntime } from "./runtime";

export type Zone = {
  id: number;
  x: number;
  z: number;
  w: number;
  h: number;
  name: string;
  hue: string;
  floor: string;
  emblem: string;
};
// Coordinates are in metres, relative to the village fountain.
export const zones: Zone[] = [
  {
    id: -1,
    x: 0,
    z: 0,
    w: 60,
    h: 48,
    name: "De buurt",
    hue: "#ff6951",
    floor: "#95d563",
    emblem: "house",
  },
  {
    id: -2,
    x: -128,
    z: -126,
    w: 120,
    h: 120,
    name: "Dromenland",
    hue: "#9a66db",
    floor: "#bca5ed",
    emblem: "star",
  },
  {
    id: -3,
    x: -128,
    z: 110,
    w: 90,
    h: 90,
    name: "Bouwplaats",
    hue: "#f59324",
    floor: "#f2c888",
    emblem: "block",
  },
  {
    id: -4,
    x: -128,
    z: 0,
    w: 110,
    h: 100,
    name: "Dinovallei",
    hue: "#4f9e4b",
    floor: "#afdf65",
    emblem: "egg",
  },
  {
    id: -5,
    x: 0,
    z: 110,
    w: 100,
    h: 90,
    name: "Boerderij",
    hue: "#dfa526",
    floor: "#b9e675",
    emblem: "carrot",
  },
  {
    id: -6,
    x: 0,
    z: -126,
    w: 110,
    h: 110,
    name: "Sneeuwberg",
    hue: "#408cdb",
    floor: "#e8fafa",
    emblem: "snow",
  },
  {
    id: -7,
    x: 128,
    z: 0,
    w: 120,
    h: 90,
    name: "Spetterbaai",
    hue: "#02aabc",
    floor: "#ffe5a0",
    emblem: "sun",
  },
  {
    id: -8,
    x: 128,
    z: -126,
    w: 90,
    h: 80,
    name: "Kermis",
    hue: "#e44983",
    floor: "#ffcccb",
    emblem: "balloon",
  },
  {
    id: -9,
    x: 116,
    z: 102,
    w: 120,
    h: 102,
    name: "Springbos",
    hue: "#35805d",
    floor: "#8fd86a",
    emblem: "tree",
  },
];
export const zone = (id: number) => zones[-id - 1];
export type Point = { x: number; y: number; z: number };
export type Spot = { x: number; z: number };
export type District = Spot & { id: number; anchor: number };
export const WorldContext = createContext<District | null>(null);
const zero = { x: 0, z: 0, id: 0, anchor: 0 };
export const useWorldOffset = () => useContext(WorldContext) ?? zero;
export let active: District | null = null;
export const worldPoint = (p: Point) =>
  active ? { x: p.x + active.x, y: p.y, z: p.z + active.z } : p;
export const localPoint = (p: Point) =>
  active ? { x: p.x - active.x, y: p.y, z: p.z - active.z } : p;
export function globalVector(v: Vector3) {
  const copy = v.clone();
  if (active) {
    copy.x += active.x;
    copy.z += active.z;
  }
  return copy;
}
export function district(anchor: number, id: number): District {
  const a = zone(anchor),
    b = zone(id);
  return { id, anchor, x: b.x - a.x, z: b.z - a.z };
}
export function distanceToZone(x: number, z: number, b: Zone) {
  return Math.max(0, Math.abs(x - b.x) - b.w / 2, Math.abs(z - b.z) - b.h / 2);
}
export function location(anchor: number | null, p: Spot) {
  if (anchor === null || anchor >= 0) return { id: anchor, x: p.x, z: p.z };
  if (active) return { id: active.id, x: p.x, z: p.z };
  const a = zone(anchor),
    x = p.x + a.x,
    z = p.z + a.z;
  let nearest = a,
    best = Infinity;
  for (const b of zones) {
    const d = distanceToZone(x, z, b);
    if (d < best) {
      nearest = b;
      best = d;
      if (!best) break;
    }
  }
  return { id: nearest.id, x: x - nearest.x, z: z - nearest.z };
}
type Group = Map<number, PlayerRuntime>;
let registry: (group?: Group) => Group;
export function registerRoster(fn: typeof registry) {
  registry = fn;
}
const scoped = new Map<number, PlayerRuntime>();
const positions: Vector3[] = [];
const originals: Vector3[] = [];
// Game callbacks are synchronous. Preserve runtime identity (seat ownership,
// weak maps, powers) and expose the local positions only during the callback.
export function within<T>(space: District | null, fn: () => T): T {
  if (!space || !registry || active) return fn();
  const all = registry();
  scoped.clear();
  for (const [slot, p] of all) {
    if (location(space.anchor, p.position).id !== space.id) continue;
    scoped.set(slot, p);
    originals[slot] = p.position;
    const v = (positions[slot] ??= new Vector3()).copy(p.position);
    v.x -= space.x;
    v.z -= space.z;
    p.position = v;
  }
  active = space;
  registry(scoped);
  try {
    return fn();
  } finally {
    for (const [slot, p] of scoped) p.position = originals[slot];
    registry(all);
    active = null;
  }
}

export type Crossing = {
  a: Zone;
  b: Zone;
  east: boolean;
  ax: number;
  az: number;
  bx: number;
  bz: number;
  len: number;
  yaw: number;
};
export const crossings: Crossing[] = [];
for (const [i, j] of [
  [2, 6],
  [6, 8],
  [4, 1],
  [1, 7],
  [3, 5],
  [2, 4],
  [4, 3],
  [6, 1],
  [1, 5],
  [8, 7],
  [5, 9],
  [7, 9],
]) {
  const a = zone(-i),
    b = zone(-j),
    east = a.z === b.z || i === 5;
  const ax = a.x + (east ? a.w / 2 : 0),
    az = a.z + (east ? (i === 1 ? 9 : 0) : a.h / 2);
  const bx = j === 9 && !east ? ax : b.x - (east ? b.w / 2 : j === 1 ? 5 : 0),
    bz = j === 9 && east ? az : b.z - (east ? (j === 1 ? -9 : 0) : b.h / 2);
  const len = Math.hypot(bx - ax, bz - az),
    yaw = Math.atan2(bx - ax, bz - az);
  crossings.push({ a, b, east, ax, az, bx, bz, len, yaw });
}
export function onLand(anchor: number, p: Spot, margin = 0) {
  const origin = zone(anchor);
  const x = p.x + origin.x,
    z = p.z + origin.z;
  return Math.abs(x) <= 190 + margin && z >= -189 - margin && z <= 160 + margin;
}
