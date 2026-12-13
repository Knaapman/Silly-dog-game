import { create } from 'zustand';
import { loadJson, removeKey, saveJson } from '../storage';

// This is a story beat, independent of the taxi postcard and camera storage.
// A full camera, a deleted photo or a quick return home shouldn't make Opa forget.
const key = 'village:flip:v1';
export function readFlip() {
  return loadJson<unknown>(key) === true;
}

export const useVillageMemory = create<{ flip: boolean; rememberFlip: () => void; reset: () => void }>((set, get) => ({
  flip: readFlip(),
  rememberFlip: () => {
    if (get().flip) return;
    set({ flip: true });
    saveJson(key, true);
  },
  reset: () => {
    set({ flip: false });
    removeKey(key);
  }
}));
