import { create } from 'zustand';
import { MAX_PLAYERS } from '../config';
import { loadJson } from '../storage';

export const homeKey = 'home:v1';
export type Home = { stage: number; pieces: number[]; pets: number[] };

export function restore(saved?: Partial<Home> | null): Home {
  function read(value: unknown, max: number) {
    return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= max ? value : 0;
  }
  return {
    stage: read(saved?.stage, 3),
    pieces: [0, 1].map((i) => read(saved?.pieces?.[i], 4)),
    pets: Array.from({ length: MAX_PLAYERS }, (_, slot) => read(saved?.pets?.[slot], 3))
  };
}

// Keep the home across trips even in a browser with storage blocked.
export const useHome = create<Home>(() => restore(loadJson<Home>(homeKey)));
