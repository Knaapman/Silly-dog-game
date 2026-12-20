import { create } from 'zustand';
import { loadJson, removeKey, saveJson } from './storage';

// Local to a seat. No account, scores, or comparison between children. A good
// run eases the extra help out gradually, never below the original controls.
const initial = 0.3;
const support = [initial, initial, initial, initial];

export function assistance(slot: number): number {
  return support[slot] ?? initial;
}

export function practice(slot: number, outcome: 'retry' | 'success') {
  if (!Number.isInteger(slot) || slot < 0 || slot >= support.length) return;
  const previous = support[slot];
  support[slot] = outcome === 'retry' ? Math.min(1, previous + 0.24) : Math.max(0, previous - 0.045);
}

export function resetAssistance(slot?: number) {
  if (slot === undefined) support.fill(initial);
  else if (Number.isInteger(slot) && slot >= 0 && slot < support.length) support[slot] = initial;
}

// One touch player. Only the occupied mount can hide the temporary exit button.
export const useTouchFlight = create<'whale' | 'hare' | null>(() => null);

// These are grown-up preferences, unlike adaptive help. Keep them between visits.
const key = 'simple-controls:v1';
const saved = loadJson<unknown>(key);
const simple = support.map((_, slot) => Array.isArray(saved) && saved[slot] === true);

export function simpleControls(slot: number): boolean {
  return simple[slot] === true;
}

export function setSimpleControls(slot: number, enabled: boolean) {
  if (!Number.isInteger(slot) || slot < 0 || slot >= simple.length) return;
  simple[slot] = enabled;
  saveJson(key, simple);
}

export function resetSimpleControls() {
  simple.fill(false);
  removeKey(key);
}

// On easier attempts an early press can still launch a jump on touchdown,
// and a late press just after leaving a ledge still counts as a first jump.
export const bufferSeconds = (help: number) => 0.19 + 0.16 * help;
export const ledgeSeconds = (help: number) => 0.14 + 0.12 * help;

// Keep an intended, normally reachable target ahead of any new candidates.
// Only toys and food get extended reach; dragging a sibling stays deliberate.
export function grabScore(distance: number, facing: number, size: number, help: number): number {
  const reach = 2.6 * Math.max(1, size * 0.8);
  const score = Math.max(0, distance - facing + 1);
  if (distance <= reach && (facing >= 0.15 || distance <= 0.8)) return score;
  if (distance > reach + help * 1.15 || (facing < 0.15 - help * 0.3 && distance > 0.8)) return -1;
  return score + 10;
}
