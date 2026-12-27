import { clearHomes } from '../play/Companions';
import { clearClub } from '../play/club-rewards';
import { clearDrawings } from '../drawing/gallery';
import { closeStudio } from '../play/studio';
import { clearCinema } from '../cinema/library';
import { resetStories } from '../quests/StoryProgress';
import {recordPlay} from '../playStats';
import {clearSky} from '../sky/state';
import { resetBeacon } from '../quests/BeaconProgress';
import { resetChick } from '../quests/ChickProgress';
import { clearSprints } from '../lands/courses';
import {resetBuildings} from '../yard/buildings';
import { useVillageMemory } from './memory';
import { rumble, type SourceId } from '../input';
import { players } from '../runtime';
import { create } from 'zustand';
import { gameNow } from '../clock';
import { loadJson, removeKey, saveJson } from '../storage';
import { playCollect, playFanfare } from '../audio';
import { useProgress } from '../progress';
import type { Species } from '../config';

export const DREAM_COST = 6;
export const keepsakes = {
  cat: ['Post voor jou!', 'Vang de poes met de brief op straat.'],
  wake: ['Opa is wakker!', 'Loop naar opa in zijn stoel.'],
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
  farm: ['Kippenvel!', 'Breng de kuikens naar hun hok.'],
  forest: ['Bosbel!', 'Klim naar de bel in de boomhut.'],
  beach: ['Plons!', 'Zoek de grote waterglijbaan.'],
  carnival: ['Raak!', 'Loop opzij en gooi als de ring groen is.'],
  winter: ['Sneeuwpret!', 'Verzamel sneeuwballen of maak geluid bij de sneeuwpop.'],
  crane: ['Aan de haak!', 'Roep op de gele knop als de ring groen is.'],
  truck: ['Kiepwagen!', 'Stap in de kiepwagen.'],
  tower: ['Wolkenkrabber!', 'Roep als de ring groen is. Stapel drie blokken.'],
  delivery: ['Picknick!', 'Gooi vanuit de kar appels in drie manden.'],
  cuddle: ['Knuffel van opa!', 'Roep naast opa voor een knuffel.'],
  ice: ['IJspret!', 'Haal een ijsje bij de ijscowagen.'],
  visitor: ['Poolvriendje!', 'Knuffel de pinguïn op straat.'],
  circus: ['Sterrenstunt!', 'Spring vanaf de trampoline door een sterrenring.'],
  herd: ['Optocht!', 'Neem de eendjes mee naar de regenboog.'],
  harvest: ['Wortelfeest!', 'Laat alle wortels tegelijk bloeien.'],
  sled: ['Bellenrit!', 'Raak op de slee drie bellen. Stuur naar links en rechts.'],
  safari: ['Bloemensafari!', 'Pak op de dino drie grote bloemen.'],
  castle: ['Zandpaleis!', 'Breng een emmertje naar het zandkasteel.'],
  prize: ['Hoofdprijs!', 'Mik op alle vijf eendjes. Roep één keer per worp.'],
  adopt: ['Nieuw maatje!', 'Roep bij de mand met het hartje.'],
  treehouse: ['Boomhut!', 'Roep drie keer bij de hamer in de tuin.'],
  egg: ['Een springei!', 'Roep op de trampoline voor de kip.'],
  bear: ['Goedemorgen!', 'Roep bij de slapende beer.'],
  firetruck: ['Brandweer!', 'Stap in de rode brandweerwagen.'],
  water: ['Bloemenfeest!', 'Roep in de brandweer om te sproeien.'],
  disco: ['Kampvuurfeest!', 'Roep bij het kampvuur om te dansen.'],
  portrait: ['Op de foto!', 'Roep onder de regenboog bij de camera.'],
  dino: ['Een baby!', 'Laat een dinosaurus uit het ei komen.']
} as const;
export type Find = keyof typeof keepsakes;
export const finds = Object.keys(keepsakes) as Find[];
export const friends: Partial<Record<Find, Species>> = { cat: 'cat', ducks: 'duck', crash: 'cow', whale: 'unicorn' };
export const key = 'village:v1';
export function readFinds(value: unknown): Find[] {
  return Array.isArray(value) ? [...new Set(value.filter((x): x is Find => typeof x === 'string' && finds.includes(x as Find)))] : [];
}

const albumKey = 'village:personal:v1';
export function readAlbums(raw: unknown): Record<number, Find[]> {
  const source = raw && typeof raw === 'object' ? (raw as Record<number, unknown>) : {};
  return Object.fromEntries([0, 1, 2, 3].map((i) => [i, readFinds(source[i])]));
}
type Moment = { id: Find; slot: number; slots:number[]; at: number; unlocked: boolean; shared: boolean };
type Book = {
  found: Find[];
  personal: Record<number, Find[]>;
  owner: number | null;
  last: Moment | null;
  target: Find | null;
  page: 'places' | 'photos';
  reset: () => void;
};
export const useBook = create<Book>((set) => ({
  found: readFinds(loadJson(key)),
  personal: readAlbums(loadJson(albumKey)),
  owner: null,
  last: null,
  target: null,
  page: 'places',
  reset: () => {
    removeKey(key);
    useVillageMemory.getState().reset();
    resetBuildings();
    clearHomes();
    clearClub();
    closeStudio();
    clearDrawings();
    clearCinema();
    removeKey(albumKey);
    for (let i = 0; i < 4; i++) for (const id of finds) removeKey('memory:' + i + ':' + id);
    removeKey('quilt:v1');
    clearSprints();
    clearSky();
    resetBeacon();
    resetChick();
    resetStories();
    removeKey('home:v1');
    for (const id of finds) removeKey('memory:' + id);
    pending.length = 0;
    set({ personal: readAlbums(null), owner: null, found: [], last: null, target: null, page: 'places' });
  }
}));

export const dreamOpen = () => useBook.getState().found.length >= DREAM_COST;
const pending: Moment[] = [];
export function discover(id: Find, slot: number) {
  const b = useBook.getState();
  const album = b.personal[slot];
  if (!album) return false;
  const clear = b.target === id && (b.owner === null || b.owner === slot);
  const shared = !b.found.includes(id);
  if (!shared && album.includes(id)) {
    if (clear) useBook.setState({ target: null, owner: null });
    return false;
  }
  recordPlay('Foto · '+keepsakes[id][0],'find');
  const found = shared ? [...b.found, id] : b.found;
  const personal = { ...b.personal, [slot]: [...album, id] };
  const at=gameNow();
  const previous=b.last;
  // Show one celebration even if all four seats are credited by the same event.
  // Keep the original timestamp so additional helpers don't prolong the banner.
  const together=previous && previous.id===id && at>=previous.at && at-previous.at<450;
  const shot={id,slot,at,unlocked:shared && found.length===DREAM_COST,shared,slots:[slot]};
  const last=together ? {...previous,slots:[...previous.slots,slot]} : shot;
  useBook.setState({ found, personal, last, ...(clear ? { target: null, owner: null } : {}) });
  saveJson(albumKey, personal);
  if (shared) {
    saveJson(key, found);
    if (found.length % 3 === 0) useProgress.getState().addStar();
  }
  if (!together) {
    if (last.unlocked) playFanfare();
    else playCollect();
  }
  const player = players.get(slot);
  if (player && !player.bot) rumble(player.source as SourceId, 0.08, 0.23, 85);
  pending.push(shot);
  return shared;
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
    const image = card.toDataURL('image/jpeg', 0.73);
    // Keep a single copy of the first child's photo. Others get their own shot.
    const dest = 'memory:' + m.slot + ':' + m.id;
    if (saveJson(dest, image) && m.shared) saveJson('memory:' + m.id, m.slot);
  } catch {
    /* a printed illustration is used when canvas export is unavailable */
  }
}

export function forgetPendingPhotos() {
  pending.length = 0;
}
