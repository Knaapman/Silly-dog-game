import { create } from 'zustand';
import { loadJson, saveJson, removeKey } from '../storage';

export type Resident = { color: string; fed: number; hat: number };
export type Garden = { residents: Resident[]; active: number; plots: number[]; shelf: number; paint: number };
export const pieces = 20;
export const gardenKey = (slot: number) => 'play:garden:v1:' + slot;
export const cells = Array.from({ length: 15 }, (_, i) => ({ x: ((i % 5) - 2) * 1.95, z: -24.5 + Math.floor(i / 5) * 2.12 }));
const index = (x: unknown, n: number, fallback = 0) => (typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < n ? x : fallback);
export function readGarden(raw?: Partial<Garden> | null): Garden {
  const residents = Array.isArray(raw?.residents)
    ? raw.residents
        .slice(0, 3)
        .filter((a) => a && typeof a.color === 'string' && /^#[a-f0-9]{6}$/i.test(a.color))
        .map((a) => ({ color: a.color, fed: index(a.fed, 4), hat: index(a.hat, 4) }))
    : [];
  const plots = cells.map((_, i) => (raw?.plots ? index(raw.plots[i], pieces, -1) : i === 4 ? 15 : i === 9 ? 16 : i === 14 ? 17 : -1));
  return {
    plots,
    residents,
    active: index(raw?.active, residents.length, -1),
    shelf: index(raw?.shelf, pieces),
    paint: index(raw?.paint, 6)
  };
}
const slots = [0, 1, 2, 3];
export const useGardens = create<{ homes: Garden[] }>(() => ({ homes: slots.map((i) => readGarden(loadJson(gardenKey(i)))) }));
export function home(slot: number) {
  return useGardens.getState().homes[slot];
}
export function saveHome(slot: number, patch: Partial<Garden>) {
  const homes = useGardens.getState().homes.slice();
  homes[slot] = { ...homes[slot], ...patch };
  useGardens.setState({ homes });
  saveJson(gardenKey(slot), homes[slot]);
}
export function clearHomes() {
  slots.forEach((i) => removeKey(gardenKey(i)));
  useGardens.setState({ homes: slots.map(() => readGarden()) });
}
export function adopt(slot: number, color: string) {
  const h = home(slot);
  if (h.residents.length >= 3) return;
  const residents = [...h.residents, { color, fed: 0, hat: 0 }];
  saveHome(slot, { residents, active: h.active < 0 ? residents.length - 1 : h.active });
}
export function care(slot: number, n: number, patch: Partial<Resident>) {
  const residents = home(slot).residents.slice();
  if (!residents[n]) return;
  residents[n] = { ...residents[n], ...patch };
  saveHome(slot, { residents });
}
export function place(slot: number, from: number, to: number, kind: number) {
  const h = home(slot),
    plots = h.plots.slice();
  if ((from >= 0 && plots[from] !== kind) || (to >= 0 && plots[to] !== -1 && from !== to)) return false;
  if (from >= 0) plots[from] = -1;
  if (to >= 0) plots[to] = kind;
  saveHome(slot, { plots });
  return true;
}
