import { create } from 'zustand';
import { loadJson, saveJson, removeKey } from '../storage';

export const beaconHints = [
  '',
  'Toeter boven op de vuurtoren',
  'Toeter bij het spokenkoor op de kermis',
  'Toeter op de vulkaan in Dinovallei',
  'Alle drie de lichten stralen!'
];
type Progress = { stage: number; paused: boolean };
const key = 'beacon-v1';
const saved = loadJson<Progress>(key);
export const useBeacon = create<Progress>(() => ({
  stage: saved && [1, 2, 3, 4].includes(saved.stage) ? saved.stage : 0,
  paused: saved?.paused === true
}));
export function beaconActive({ stage, paused }: Progress) {
  return !paused && stage > 0 && stage < 4;
}
function update(stage: number, paused = false) {
  useBeacon.setState({ stage, paused });
  if (stage) saveJson(key, { stage, paused });
  else removeKey(key);
}
export function startBeacon() {
  const { stage } = useBeacon.getState();
  update(stage > 0 && stage < 4 ? stage : 1);
}
export function resetBeacon() {
  update(0);
}
export function pauseBeacon(paused: boolean) {
  const s = useBeacon.getState();
  if (s.stage && s.paused !== paused) update(s.stage, paused);
}

// Reject stale frame callbacks, including a second simultaneous horn.
export function advanceBeacon(stage: number) {
  const current = useBeacon.getState();
  if (current.paused || current.stage !== stage || stage < 1 || stage > 3) return;
  update(stage + 1);
}
