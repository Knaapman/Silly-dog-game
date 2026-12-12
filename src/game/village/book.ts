import { create } from 'zustand';
import { gameNow } from '../clock';
import { loadJson, removeKey, saveJson } from '../storage';
import { playCollect, playFanfare } from '../audio';
import { useProgress } from '../progress';
import type { Species } from '../config';

export const DREAM_COST = 6;
export const keepsakes = {
  cat: ['Post voor jou!', 'Vang de poes met de brief op straat.'],
  wake: ['Opa is wakker!', 'Maak geluid bij opa in de stoel.'],
  wash: ['In de was!', 'Kruip in de wasmachine.'],
  decor: ['Mijn bed!', 'Spring op je eigen bed.'],
  roof: ['Op het dak!', 'Kun je op het dak landen?'],
  cart: ['Boodschappen!', 'Stap in het winkelwagentje.'],
  crash: ['Meloenensoep!', 'Rijd tegen de stapel meloenen.'],
  freeze: ['IJskoud!', 'Kruip in de blauwe vriezer.'],
  taxi: ['Samen op pad!', 'Haal een vriendje op met je kar.'],
  bounce: ['Hoger en hoger!', 'Spring op de trampoline.'],
  ducks: ['Eendenfamilie!', 'Ga naar de eendjes in het water.'],
  splash: ['Kletsnat!', 'Maak geluid in de vijver.'],
  button: ['Oeps!', 'Druk drie keer op de rode knop.'],
  dig: ['Begraven schat!', 'Blaf bij een bot in de grond.'],
  magic: ['Toverkracht!', 'Maak geluid met je eenhoornschaap.'],
  combo: ['Dubbele pret!', 'Maak samen geluid. Of blaat als een nat schaap.'],
  mud: ['Modderbad!', 'Rol door de modder naast het water.'],
  float: ['Ik zweef!', 'Spring tussen de sterren.'],
  whale: ['Op een walvis!', 'Klim op de grote walvis.'],
  dream: ['Sterrenfeest!', 'Maak de maan wakker met geluid.'],
  farm: ['Kippenvel!', 'Jaag de kippen terug naar hun hok.'],
  forest: ['Springveer!', 'Spring op een grote paddenstoel.'],
  beach: ['Plons!', 'Zoek de grote waterglijbaan.'],
  carnival: ['Botsauto!', 'Bots tegen een andere auto.'],
  winter: ['Sneeuwpret!', 'Maak een sneeuwpop.'],
  dino: ['Een baby!', 'Laat een dinosaurus uit het ei komen.']
} as const;
export type Find = keyof typeof keepsakes;
export const finds = Object.keys(keepsakes) as Find[];
export const friends: Partial<Record<Find, Species>> = { cat: 'cat', ducks: 'duck', crash: 'cow', whale: 'unicorn' };
export const key = 'village:v1';
export function readFinds(value: unknown): Find[] {
  return Array.isArray(value) ? [...new Set(value.filter((x): x is Find => typeof x === 'string' && finds.includes(x as Find)))] : [];
}

type Moment = { id: Find; slot: number; at: number; unlocked: boolean };
type Book = {
  found: Find[];
  last: Moment | null;
  target: Find | null;
  page: 'places' | 'photos';
  reset: () => void;
};
export const useBook = create<Book>((set) => ({
  found: readFinds(loadJson(key)),
  last: null,
  target: null,
  page: 'places',
  reset: () => {
    removeKey(key);
    removeKey('quilt:v1');
    for (const id of finds) removeKey('memory:' + id);
    pending.length = 0;
    set({ found: [], last: null, target: null, page: 'places' });
  }
}));

export const dreamOpen = () => useBook.getState().found.length >= DREAM_COST;
const pending: Moment[] = [];
export function discover(id: Find, slot: number) {
  const b = useBook.getState();
  if (b.found.includes(id)) {
    if (b.target === id) useBook.setState({ target: null });
    return false;
  }
  const found = [...b.found, id];
  const last = { id, slot, at: gameNow(), unlocked: found.length === DREAM_COST };
  useBook.setState({ found, last, target: b.target === id ? null : b.target });
  saveJson(key, found);
  if (found.length % 3 === 0) useProgress.getState().addStar();
  if (last.unlocked) playFanfare();
  else playCollect();
  pending.push(last);
  return true;
}

// Small local postcards from the actual game frame, without UI or player data.
// A missed snapshot (e.g. moving straight to another world) never costs a discovery.
export function captureMemory(
  src: HTMLCanvasElement,
  view: (slot: number) => { x: number; y: number; w: number; h: number } | undefined
) {
  const m = pending[0];
  if (!m || gameNow() - m.at < 340) return;
  pending.shift();
  if (gameNow() - m.at > 1900 || !src.width || !src.height) return;
  const rect = view(m.slot) ?? { x: 0, y: 0, w: 1, h: 1 };
  const cropW = src.width * rect.w,
    cropH = src.height * rect.h;
  const w = Math.min(cropW, cropH * 1.35),
    h = w / 1.35;
  try {
    const card = document.createElement('canvas');
    card.width = 270;
    card.height = 200;
    const ctx = card.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(src, src.width * rect.x + (cropW - w) / 2, src.height * rect.y + (cropH - h) / 2, w, h, 0, 0, 270, 200);
    saveJson('memory:' + m.id, card.toDataURL('image/jpeg', 0.77));
  } catch {
    /* a printed illustration is used when canvas export is unavailable */
  }
}

export function forgetPendingPhotos() {
  pending.length = 0;
}
