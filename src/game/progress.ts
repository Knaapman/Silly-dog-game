import { create } from 'zustand';
import { loadJson, removeKey, saveJson } from './storage';

const KEY = 'progress:v1';

type ProgressStore = {
  starsEver: number;
  /** Count one found star without replacing the child's chosen hat. */
  addStar: () => void;
  reset: () => void;
};

function load(): number {
  const saved = loadJson<{ starsEver?: unknown }>(KEY);
  const n = saved?.starsEver;
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
}

export const useProgress = create<ProgressStore>((set, get) => ({
  starsEver: load(),
  addStar: () => {
    const starsEver = get().starsEver + 1;
    set({ starsEver });
    saveJson(KEY, { starsEver });
  },
  reset: () => {
    set({ starsEver: 0 });
    removeKey(KEY);
  }
}));
