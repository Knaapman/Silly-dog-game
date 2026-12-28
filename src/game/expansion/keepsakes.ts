import { create } from 'zustand';
import { loadJson, removeKey, saveJson } from '../storage';

const key = 'neighbourhood:v1';
export const slots = [0, 1, 2, 3];
export const swatches = ['#fa596f', '#3789e9', '#26c697', '#ffb733', '#a96df4'];
export const suitColours = ['#f45866', '#30bca5', '#ffc646', '#9d78ff'];
export const fishColours = ['#ff9142', '#ffd13f', '#ca81ff'];
export const reef = [[21,-33], [29,-36], [36,-36]] as const;
export function underwater(x: number, z: number) {
  return ((x-28)/13) ** 2 + ((z+35)/5.68) ** 2 < 1;
}
export const gems = [[-33,17],[-27,15],[-21,16]] as const;
export type Room = { chair: number; outfit: number; paint: number; toy: number; tree: number };
type Street = { rooms: Room[]; fish: number; gems: number };
function choice(n: number | undefined, limit: number, fallback = 0) {
  return typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < limit ? n : fallback;
}
export function readStreet(data?: Partial<Street> | null): Street {
  return {
    rooms: slots.map(slot => {
      const room = data?.rooms?.[slot];
      return {
        chair: choice(room?.chair, 4), outfit: choice(room?.outfit, 5),
        paint: choice(room?.paint, swatches.length, slot), toy: choice(room?.toy, 3),
        tree: choice(room?.tree, 4, slot)
      };
    }),
    fish: choice(data?.fish, 8), gems: choice(data?.gems, 8)
  };
}
export const useStreet = create<Street>(() => readStreet(loadJson(key)));
function store(patch: Partial<Street>) {
  useStreet.setState(patch);
  saveJson(key, useStreet.getState());
}
export function resetStreet() {
  removeKey(key);
  useStreet.setState(readStreet());
}
// All earned items are reusable. Turning a reward off and back on is free.
export function gifts(count: number) {
  return {
    outfits: [1, 4, 8, 15].filter(threshold => count >= threshold).length,
    garage: count >= 2, pool: count >= 3, toys: 1 + Number(count >= 5) + Number(count >= 10),
    car: count >= 12 ? 2 : count >= 6 ? 1 : 0
  };
}
export function cycle(slot: number, kind: keyof Room, count: number) {
  const limits: Room = { chair: 4, outfit: 1 + gifts(count).outfits, paint: swatches.length, toy: gifts(count).toys, tree: 4 };
  const rooms = useStreet.getState().rooms.slice();
  const next = (rooms[slot][kind] + 1) % limits[kind];
  rooms[slot] = { ...rooms[slot], [kind]: next };
  store({ rooms });
  return next;
}
// Each reef or cave pickup is shared; simultaneous callbacks only write once.
export function collect(kind: 'fish' | 'gems', i: number) {
  const mask = useStreet.getState()[kind];
  if (!Number.isInteger(i) || i < 0 || i > 2 || mask & (1 << i)) return false;
  store({ [kind]: mask | (1 << i) });
  return true;
}
