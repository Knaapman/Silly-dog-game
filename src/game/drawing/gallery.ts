import { create } from 'zustand';
import { loadJson, removeKey, saveJson } from '../storage';
import { cloneSketch, hasPaint, isSketch, type Sketch } from './sketch';

export const places = 6;
type Album = { drawings: Sketch[]; active: number; draft: Sketch | null };
const slots = [0, 1, 2, 3];
const key = (slot: number) => 'drawing:v1:' + slot;
const births = new Map<number, Sketch>();

export function readAlbum(data?: Partial<Album> | null): Album {
  const raw = Array.isArray(data?.drawings) ? data.drawings.slice(0, places) : [];
  const drawings = raw.filter(d => isSketch(d) && hasPaint(d));
  const selected = raw[data?.active ?? -1];
  return {
    drawings,
    active: drawings.indexOf(selected),
    draft: isSketch(data?.draft) && hasPaint(data.draft) ? data.draft : null
  };
}
export const useGallery = create(() => ({
  albums: slots.map(slot => readAlbum(loadJson<Album>(key(slot))))
}));
export function album(slot: number) {
  return useGallery.getState().albums[slot];
}
export function activeDrawing(slot: number) {
  const a = album(slot);
  return a.drawings[a.active];
}
function save(slot: number, patch: Partial<Album>) {
  const albums = useGallery.getState().albums.slice();
  albums[slot] = { ...albums[slot], ...patch };
  useGallery.setState({ albums });
  saveJson(key(slot), albums[slot]);
}
export function saveDraft(slot: number, sketch: Sketch) {
  save(slot, { draft: hasPaint(sketch) ? cloneSketch(sketch) : null });
}
// The gallery never silently evicts an old friend. A full book needs an
// explicit choice of which portrait to replace in this child's own panel.
export function bringToLife(slot: number, sketch: Sketch, index = album(slot).drawings.length) {
  const drawings = album(slot).drawings.slice();
  if (!isSketch(sketch) || !hasPaint(sketch) || !Number.isInteger(index) ||
      index < 0 || index > drawings.length || index >= places) return false;
  const copy = cloneSketch(sketch);
  drawings[index] = copy;
  births.set(slot, copy);
  save(slot, { drawings, draft: null, active: index });
  return true;
}
export function chooseDrawing(slot: number, index: number) {
  if (index !== -1 && !album(slot).drawings[index]) return;
  births.delete(slot);
  save(slot, { active: index });
}
// Travelling remounts the park. Only the birth gets a new movie moment.
export function takeBirth(slot: number, sketch: Sketch) {
  if (births.get(slot) !== sketch) return false;
  births.delete(slot);
  return true;
}
export function clearDrawings() {
  births.clear();
  for (const slot of slots) removeKey(key(slot));
  useGallery.setState({ albums: slots.map(() => readAlbum()) });
}
