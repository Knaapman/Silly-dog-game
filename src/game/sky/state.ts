import { create } from 'zustand';
import { loadJson, saveJson, removeKey } from '../storage';

export const hubX = 600;
export const lift = { x: 36, z: -6 };
export const adventures = [
  { id: -9, name: 'Boomtoppen', hue: '#35805d', x: 900 },
  { id: -7, name: 'Getijdentempel', hue: '#02aabc', x: 1200 },
  { id: -5, name: 'Appelspoor', hue: '#dfa526', x: 1500 },
  { id: -8, name: 'Draaimolen', hue: '#e44983', x: 1800 }
];
export const titleFor = (id: number) => adventures.find((a) => a.id === id)?.name ?? 'Wolkenhaven';
export function skyAt(x: number) {
  if (x < 500) return;
  return Math.abs(x - hubX) < 50 ? -1 : adventures.find((a) => Math.abs(a.x - x) < 50)?.id;
}
export type Run = { id: number; checkpoint: number; mask: number; secret: boolean; finished: boolean };
export const fresh = (id: number): Run => ({ id, checkpoint: 0, mask: 0, secret: false, finished: false });
export function stars(r: Run) {
  return !r.finished ? 0 : r.mask !== 7 ? 1 : r.secret ? 3 : 2;
}
const key = 'sky-stars';
type Scores = Record<number, number>;
const saved = loadJson<Scores>(key);
const best: Scores = {};
for (const { id } of adventures) {
  const n = saved?.[id];
  if (n && Number.isInteger(n) && n > 0 && n <= 3) best[id] = n;
}
export const useSky = create<{ slots: Record<number, Run>; best: Scores }>(() => ({ slots: {}, best }));
export function setRun(slot: number, run?: Run) {
  const s = useSky.getState(),
    slots = { ...s.slots };
  if (run) slots[slot] = run;
  else delete slots[slot];
  if (run && stars(run) > (s.best[run.id] ?? 0)) {
    const best = { ...s.best, [run.id]: stars(run) };
    saveJson(key, best);
    useSky.setState({ slots, best });
  } else useSky.setState({ slots });
}
export function clearSky() {
  removeKey(key);
  useSky.setState({ slots: {}, best: {} });
}
