import { create } from 'zustand';
import { MAX_PLAYERS } from '../config';
import { album, useGallery } from '../drawing/gallery';
import { loadJson, removeKey, saveJson } from '../storage';
import { useHome } from '../village/home-state';
import { zone, type Point } from '../worldspace';
import { home, useGardens } from './Companions';

export type PetMode = 'follow' | 'wait' | 'daycare';
const key = (slot: number) => 'play:daycare:v1:' + slot;
const waiting = new Map<number, Point & { yaw: number }>();

// Prefer the pet with a saddle (a drawing before the resident dinosaur),
// then the little friend from the heart basket.
export function selectedPet(slot: number) {
  const a = album(slot);
  if (a.drawings[a.active]) return 'drawing:' + a.active;
  const h = home(slot);
  if (h.residents[h.active]) return 'dino:' + h.active;
  const kind = useHome.getState().pets[slot];
  return kind ? 'home:' + kind : null;
}

export const useCompanions = create<{ modes: PetMode[] }>(() => ({
  modes: Array.from({ length: MAX_PLAYERS }, (_, slot) => {
    const saved = loadJson<string>(key(slot));
    return saved && saved === selectedPet(slot) ? 'daycare' : 'follow';
  })
}));
export const petMode = (slot: number) => useCompanions.getState().modes[slot];

export function setPetMode(slot: number, mode: PetMode) {
  const previous = petMode(slot);
  if (previous === mode) return;
  const pet = selectedPet(slot);
  if (mode !== 'follow' && !pet) return;
  waiting.delete(slot);
  if (mode === 'daycare') saveJson(key(slot), pet);
  else if (previous === 'daycare') removeKey(key(slot));
  const modes = useCompanions.getState().modes.slice();
  modes[slot] = mode;
  useCompanions.setState({ modes });
}

// Capture the pet itself, once. Store park coordinates so a trip that
// moves the physics origin doesn't bring the waiting friend along.
export function waitPose(slot: number, anchor: number, position: Point, yaw: number) {
  const origin = zone(anchor);
  let pose = waiting.get(slot);
  if (!pose) {
    pose = { x: position.x + origin.x, y: position.y, z: position.z + origin.z, yaw };
    waiting.set(slot, pose);
  }
  return { ...pose, x: pose.x - origin.x, z: pose.z - origin.z };
}

// Choosing a different pet or replacing a portrait starts a fresh walk.
// Feeding, changing hats, editing a draft and travelling keep the old mode.
useGallery.subscribe(({ albums }, previous) => {
  albums.forEach((a, slot) => {
    const before = previous.albums[slot];
    if (a.drawings[a.active] !== before.drawings[before.active]) setPetMode(slot, 'follow');
  });
});
useGardens.subscribe(({ homes }, previous) => {
  homes.forEach((h, slot) => {
    if (h.active !== previous.homes[slot].active && album(slot).active < 0) setPetMode(slot, 'follow');
  });
});
useHome.subscribe(({ pets }, previous) => {
  pets.forEach((kind, slot) => {
    if (kind !== previous.pets[slot] && album(slot).active < 0 && home(slot).active < 0) setPetMode(slot, 'follow');
  });
});
