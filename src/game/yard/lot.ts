import { create } from 'zustand';
import { loadJson, removeKey, saveJson } from '../storage';
import { bench, hammer, height } from './workshop';

const key = 'yard:playground:v1';
export const plots = Array.from({ length: 20 }, (_, i) => ({ x: -38 + (i % 5) * bench.pitch, z: 4 + Math.floor(i / 5) * bench.pitch }));
export const paintX = (i: number) => -33.84 + (i - 2.5) * 2.46;
export const paintZ = 13.7;

export const special = (k: number | undefined) => k !== undefined && k > hammer && k <= hammer + 8;
export function readLot(value: unknown) {
  return plots.map((_, i) => {
    const a = Array.isArray(value) ? value[i] : null;
    if (!Array.isArray(a)) return i === 0 ? [0, 1] : i === 1 ? [2] : [];
    const stack: number[] = [];
    for (const k of a.slice(0, height)) {
      if (!Number.isInteger(k) || k < 0 || k === hammer || k > hammer + 8) continue;
      stack.push(k);
      if (special(k)) break;
    }
    return stack;
  });
}
export const useLot = create<{ cells: number[][] }>(() => ({ cells: readLot(loadJson(key)) }));
export function clearLot() {
  removeKey(key);
  useLot.setState({ cells: readLot(null) });
}
export function lotBlocks(x: number, z: number) {
  if (x > -26 || z < 1 || z > 13) return false;
  const { cells } = useLot.getState();
  return plots.some(
    (a, i) =>
      cells[i].length > 0 && !special(cells[i].length === 1 ? cells[i][0] : undefined) && Math.abs(x - a.x) < 2.4 && Math.abs(z - a.z) < 2.4
  );
}

// Point with the same stick used for walking. A truck needs a longer reach
// because its front bumper stops short of an existing wall.
export function lotTarget(x: number, z: number, yaw: number, truck = false) {
  const reach = truck ? 3.2 : 2.22;
  const tx = x + Math.sin(yaw) * reach,
    tz = z + Math.cos(yaw) * reach;
  if (tx < -40 || tx > -27.8 || tz < 2 || tz > 12.2) return -1;
  let best = 1.68,
    index = -1;
  plots.forEach((tile, i) => {
    const d = Math.hypot(tile.x - tx, tile.z - tz);
    if (d < best) {
      best = d;
      index = i;
    }
  });
  return index;
}

export function changeLot(index: number, kind: number) {
  const cells = useLot.getState().cells.slice(),
    stack = cells[index];
  if (!stack || !Number.isInteger(kind) || kind < 0 || kind > hammer + 8) return false;
  if (kind === hammer ? !stack.length : stack.length >= height || special(stack.at(-1))) return false;
  cells[index] = kind === hammer ? [] : [...stack, kind];
  useLot.setState({ cells });
  saveJson(key, cells);
  return true;
}

export function groundPiece(x: number, z: number) {
  if (x > -27 || z < 2 || z > 12) return -1;
  const cells = useLot.getState().cells;
  const i = plots.findIndex((p) => Math.abs(p.x - x) < 1.07 && Math.abs(p.z - z) < 1.07);
  return i >= 0 && cells[i].length === 1 ? cells[i][0] - hammer - 1 : -1;
}
