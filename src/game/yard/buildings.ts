import { clearLot, lotBlocks } from './lot';
import { resetTown, bench, useTown, columnX } from './workshop';
import { create } from 'zustand';
import { loadJson, removeKey, saveJson } from '../storage';

const key = 'yard:street:v1';
// A stable site index is also its save slot. Completing a house never locks a child out.
export const sites = [
  { x: 34, z: -35, color: '#fc6358' },
  { x: 34, z: -17, color: '#11b4a1' },
  { x: 34, z: 8, color: '#ab7ceb' },
  { x: 34, z: 26, color: '#218ed5' }
];
export const pits = [-32, 22];
export const bridges = [-29, 29];

export function readStreet(raw: unknown) {
  return sites.map((_, i) => {
    const n = Array.isArray(raw) ? raw[i] : undefined;
    return Number.isInteger(n) && n >= 0 && n <= 3 ? (n as number) : 0;
  });
}
export const useStreet = create<{ floors: number[] }>(() => ({ floors: readStreet(loadJson(key)) }));
export function resetBuildings() {
  clearLot();
  resetTown();
  removeKey(key);
  useStreet.setState({ floors: readStreet(null) });
}

export function buildAt(i: number) {
  const floors = useStreet.getState().floors.slice();
  if (!sites[i] || floors[i] === 3) return false;
  floors[i]++;
  useStreet.setState({ floors });
  saveJson(key, floors);
  return true;
}

// The same cross section drives the model, walking colliders and truck suspension.
export const deckHeight = 2.8;
export function deckAt(x: number, z: number) {
  if (Math.abs(Math.abs(z) - 29) > 2.65 || Math.abs(x - 14) > 10) return 0;
  return Math.min(1, (10 - Math.abs(x - 14)) / 7) * deckHeight;
}
export function blocked(x: number, z: number) {
  return (
    lotBlocks(x, z) ||
    (Math.abs(z - bench.z) < 2.4 && useTown.getState().town.some((stack, i) => stack.length && Math.abs(x - columnX(i)) < 2.33)) ||
    sites.some((h) => Math.abs(x - h.x) < 4.25 && Math.abs(z - h.z) < 3.12) ||
    pits.some((p) => Math.hypot(x + 31, z - p) < 3.1) ||
    (deckAt(x, z) > 0.26 && Math.abs(Math.abs(z) - 29) > 2.36)
  );
}
