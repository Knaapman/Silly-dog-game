import { create } from 'zustand';
import { loadJson, removeKey, saveJson } from '../storage';

export const bench = { x: -35, z: -10, pitch: 2.08, rise: 1.08, pads: -5.8, paints: -1.65 };
export const columns = 7,
  height = 5,
  hammer = 5;
export const goals = [
  { column: 0, levels: 2 },
  { column: 3, levels: 4 },
  { column: 6, levels: 5 }
];
export const columnX = (i: number) => bench.x + (i - 3) * bench.pitch;
export const sampleX = (i: number) => bench.x + (i - 2.5) * 2.46;

export function station(x: number, z: number) {
  const cell = Math.round((x - bench.x) / bench.pitch) + 3;
  const sample = Math.round((x - bench.x) / 2.46 + 2.5);
  return {
    column: Math.abs(z - bench.pads) < 1.32 && cell >= 0 && cell < columns ? cell : -1,
    brush: sample >= 0 && sample <= hammer && Math.hypot(x - sampleX(sample), z - bench.paints) < 1.1 ? sample : -1
  };
}

export function readTown(raw: unknown): number[][] {
  return Array.from({ length: columns }, (_, i) => {
    const col = Array.isArray(raw) ? raw[i] : null;
    return Array.isArray(col) ? col.slice(0, height).filter((k) => Number.isInteger(k) && k >= 0 && k < hammer) : [];
  });
}

const key = 'yard:playtown:v1';
export const useTown = create<{ town: number[][] }>(() => ({ town: readTown(loadJson(key)) }));
export function resetTown() {
  removeKey(key);
  useTown.setState({ town: readTown(null) });
}

// One tap changes exactly one piece. Read the live stack so two builders
// playing the same key on the same frame don't discard each other's edits.
export function editTown(i: number, brush: number) {
  const town = useTown.getState().town.slice(),
    old = town[i];
  if (!old || !Number.isInteger(brush) || brush < 0 || brush > hammer) return false;
  if (brush === hammer ? !old.length : old.length >= height) return false;
  town[i] = brush === hammer ? old.slice(0, -1) : [...old, brush];
  useTown.setState({ town });
  saveJson(key, town);
  return true;
}

type Walker = { x: number; y: number; z: number };
export function occupies(i: number, p: Walker, size: number) {
  const radius = size * 0.64 + 0.12;
  return (
    Math.abs(p.x - columnX(i)) < 1.01 + radius &&
    Math.abs(p.z - bench.z) < 1.08 + radius &&
    p.y <= (useTown.getState().town[i].length + 1) * bench.rise + radius
  );
}

export function onRoof(goal: number, p: Walker) {
  const { column, levels } = goals[goal];
  const n = useTown.getState().town[column].length;
  return n >= levels && Math.abs(p.x - columnX(column)) < 1.04 && Math.abs(p.z - bench.z) < 1.1 && p.y > n * bench.rise + 0.1;
}

// Coordinate of the tip of a bucket pivoting off-centre. Use the same
// projection to place both the painted target and the moving sight.
export const machineX = -31;
export function tip(angle: number) {
  return [machineX + 0.64 * Math.cos(angle) + 4.22 * Math.sin(angle), -0.64 * Math.sin(angle) + 4.22 * Math.cos(angle)] as const;
}
export function crystalAngle(index: number, score: number, t: number) {
  const n = score % 3,
    dir = index === 0 ? -1 : 1;
  return dir * ([0.82, -1.34, 2.52][n] + [0, 0.28, 0.59][n] * Math.sin(t * [0, 1.3, 1.76][n] + index));
}
export function aimed(angle: number, target: number, help: number) {
  return Math.cos(angle - target) >= Math.cos(0.29 + 0.27 * help);
}
