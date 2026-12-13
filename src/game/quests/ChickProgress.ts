import { beaconActive, useBeacon } from './BeaconProgress';
import { create } from 'zustand';
import { loadJson, saveJson, removeKey } from '../storage';

export const chickHints = [
  'Zoek moeder Kip op de boerderij',
  'Ga naar moeder Kip op de boerderij',
  'Spring naar de veer bij de buurt',
  'Spring twee keer naar de hoge veer',
  'Roep het kuiken op de sneeuwtop',
  'Spring met je kuiken bij de buurt',
  'Breng het kuiken naar moeder Kip'
];

export const trail = [
  [-5, -7, 0, -7],
  [-5, -7, 0, -7],
  [-1, 0, 2, 20],
  [-1, -5, 3.55, -19],
  [-6, 30, 10, -43],
  [-1, 0, 2, 20],
  [-5, -7, 0, -7]
];

export function reached(stage: number, distance: number, height: number, called: boolean) {
  if (stage === 4) return called && distance <= 3.5 && Math.abs(height - 10.5) < 2;
  if (stage === 2 || stage === 3 || stage === 5) return distance <= 1.7 && Math.abs(height - trail[stage][2]) < 0.58;
  return distance <= 2.4 && Math.abs(height - 0.5) < 1.6;
}

const key = 'chick-path-1';
type Progress = { stage: number; done: boolean };
export function restore(p?: Progress): Progress {
  return { stage: p && Number.isInteger(p.stage) && p.stage >= 0 && p.stage < trail.length ? p.stage : 0, done: p?.done === true };
}
const saved = loadJson<Progress & { paused?: boolean }>(key);
export const useChick = create(() => ({ ...restore(saved), paused: saved?.paused === true }));
export function pauseChick(paused: boolean) {
  if (useChick.getState().paused === paused) return;
  useChick.setState({ paused });
  saveJson(key, useChick.getState());
}
export function resetChick() {
  removeKey(key);
  useChick.setState({ ...restore(), paused: false });
}
export function advanceChick() {
  const { stage, done, paused } = useChick.getState();
  if (paused || beaconActive(useBeacon.getState()) || (!stage && done)) return;
  const next = { stage: stage === 6 ? 0 : stage === 0 ? 2 : stage + 1, done: done || stage === 6 };
  saveJson(key, next);
  useChick.setState(next);
}
export function startChick() {
  const { stage, done } = useChick.getState();
  const next = { stage: stage || 1, done };
  saveJson(key, next);
  useChick.setState({ ...next, paused: false });
}
