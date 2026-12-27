import { create } from 'zustand';
import { loadJson, removeKey, saveJson } from '../storage';

export const club = { x: -38, z: -5 };
export const cups = ['story1', 'story2', 'silly', 'weather', 'park'] as const;
export const treasures = ['apple', 'carrot', 'bear', 'ball', 'balloon', 'bucket', 'block', 'snow'] as const;
export const furniture = ['sofa', 'table', 'plant', 'lamp', 'drum', 'bed'] as const;
export type Cup = typeof cups[number];
export type Treasure = typeof treasures[number];
export type Piece = typeof furniture[number] | Treasure | Cup;
export type Room = { theme: number; cabinet: (Cup | Treasure)[]; spots: (Piece | null)[] };
const key = 'play:club:v1';
export const themes = ['#15aeaa', '#9771dc', '#f05668', '#3b83df'];
const defaults: (Piece | null)[] = ['plant', null, null, 'lamp', null, 'sofa', 'table', null];
const collectibles: readonly (Cup | Treasure)[] = [...cups, ...treasures];

export function readRoom(saved?: Partial<Room> | null): Room {
  const cabinet = collectibles.filter(k => Array.isArray(saved?.cabinet) && saved.cabinet.includes(k));
  const available: readonly Piece[] = [...furniture, ...cabinet];
  const spots = defaults.map((fallback, i) => {
    const k = Array.isArray(saved?.spots) ? saved.spots[i] : undefined;
    return k === null || (k && available.includes(k)) ? k : fallback;
  });
  const theme = saved?.theme;
  return { theme: Number.isInteger(theme) && theme >= 0 && theme < themes.length ? theme : 0, cabinet, spots };
}

export const useClub = create<Room>(() => readRoom(loadJson(key)));
function save(change: Partial<Room>) {
  useClub.setState(change);
  saveJson(key, useClub.getState());
}

export function earnTrophy(cup: Cup) {
  const { cabinet } = useClub.getState();
  if (!cabinet.includes(cup)) save({ cabinet: [...cabinet, cup] });
}

export function paintClub() {
  save({ theme: (useClub.getState().theme + 1) % themes.length });
}

export function choosePiece(index: number) {
  const { cabinet, spots } = useClub.getState();
  const choices: (Piece | null)[] = [null, ...furniture, ...cabinet];
  const next = choices[(choices.indexOf(spots[index]) + 1) % choices.length];
  save({ spots: spots.map((old, i) => i === index ? next : old) });
}

export function displayTreasure(index: number, toy: Treasure) {
  const { cabinet, spots } = useClub.getState();
  save({
    cabinet: cabinet.includes(toy) ? cabinet : [...cabinet, toy],
    spots: spots.map((piece, i) => i === index ? toy : piece)
  });
}

// Keep the original in storage until the second tap. If a sibling changes a
// piece before it is put down, their edit wins and the stale move is cancelled.
export function movePiece(from: number, to: number, piece: Piece) {
  const { spots } = useClub.getState();
  if (spots[from] !== piece || from === to || to < 0 || to >= spots.length) return false;
  const next = spots.slice();
  [next[from], next[to]] = [spots[to], piece];
  save({ spots: next });
  return true;
}

export function clearClub() {
  removeKey(key);
  useClub.setState(readRoom());
}
