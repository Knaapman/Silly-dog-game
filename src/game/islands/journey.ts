import { lands } from '../lands/themes';
import { forgetPendingPhotos, useBook } from '../village/book';
import { canFastTravel } from '../campaign/state';
import type { Arrival } from '../village/trips';

// Nonnegative numbers are the original islands. Null is the big park.
export const VILLAGE = -1;
export const DREAM = -2;
export const YARD = -3;
import { create } from 'zustand';
import { loadJson, removeKey, saveJson } from '../storage';
import { useProgress } from '../progress';
import type { Vec2 } from '../layout';

export const CX = -8.5;
export const EDGE = 13;
export const BONUS: Vec2 = [0, -8.1];
export const ISLANDS: {
  name: string;
  icon: string;
  task: string;
  finish: string;
  prize: string;
  stops: Vec2[];
  pad: Vec2;
  landing: Vec2;
}[] = [
  {
    name: 'Appelweide',
    icon: '🍎',
    task: 'Pak de appels',
    finish: 'Spring op de paddenstoel',
    prize: 'Reuzenpret!',
    stops: [
      [-1.85, 4.45],
      [-5, 1.4],
      [1.9, -2.6]
    ],
    pad: [5, 1],
    landing: [-5, -4]
  },
  {
    name: 'Eendenbaai',
    icon: '🐥',
    task: 'Zoek de kuikens',
    finish: 'Breng ze naar mama',
    prize: 'Eendenfeest!',
    stops: [
      [1.8, 4],
      [6.8, -1.5],
      [-2, -6.5]
    ],
    pad: [-6, 1],
    landing: [1, -2]
  },
  {
    name: 'Sneeuwtop',
    icon: '⭕',
    task: 'Ren door de ringen',
    finish: 'Pak de raket',
    prize: 'Sneeuwkampioen!',
    stops: [
      [1.65, 4.2],
      [-6.7, 0],
      [1, -5]
    ],
    pad: [6, -2],
    landing: [-4, 3]
  }
];

const KEY = 'islands:v1';
export type Passport = { completed: number[]; collected: number[][]; bonus: number[] };

function indices(raw: unknown, length: number): number[] {
  return Array.isArray(raw) ? [...new Set(raw.filter(i => Number.isInteger(i) && i >= 0 && i < length))] : [];
}

export function readPassport(raw: unknown): Passport {
  const data = raw as Partial<Passport> & { cleared?: number } | undefined;
  // Older saves recorded a consecutive run and just the next island's pickups.
  const n = data?.cleared;
  const legacy = typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= ISLANDS.length;
  const completed = legacy ? ISLANDS.slice(0, n).map((_, i) => i) : indices(data?.completed, ISLANDS.length);
  const collected = ISLANDS.map(({ stops }, i) => {
    if (completed.includes(i)) return [];
    const items = legacy ? (i === n ? data?.collected : []) : data?.collected?.[i];
    return indices(items, stops.length);
  });
  const bonus = indices(data?.bonus, ISLANDS.length).filter(i => completed.includes(i));
  return { completed, collected, bonus };
}

type Stop = Arrival | 'lift' | 'club';
type Journey = {
  island: number | null;
  arrival: Stop | null;
  visitId:number;
  passport: Passport;
  found: number[];
  won: boolean;
  visit: (id: number | null, arrival?: Stop) => void;
  find: (i: number) => boolean;
  win: () => boolean;
  party: boolean;
  startParty: () => void;
  surprise: () => void;
  reset: () => void;
};

export const useJourney = create<Journey>((set, get) => ({
  // Compile the actual starting village behind the title. Historic park
  // fixtures can still request their original playground explicitly.
  island: typeof window !== 'undefined' && !new URLSearchParams(window.location.search).has('classic') ? VILLAGE : null,
  arrival:null,visitId:0,
  passport: readPassport(loadJson(KEY)),
  found: [],
  won: false,
  party: false,
  startParty: () => {
    if (get().won) set({ party: true });
  },
  surprise: () => {
    const { island, passport, party } = get();
    if (island === null || island<0 || !party || passport.bonus.includes(island)) return;
    const updated = { ...passport, bonus: [...passport.bonus, island] };
    saveJson(KEY, updated);
    set({ passport: updated });
    useProgress.getState().addStar();
  },
  visit: (island,arrival) => {
    if (island !== null && (island < 0 ? !canFastTravel(island) : !ISLANDS[island])) return;
    const { passport } = get();
    forgetPendingPhotos();
    useBook.setState({page:'places',last:null,target:null,owner:null});
    const atStop = (island === null && arrival !== 'lift' && arrival !== 'club') ||
      (island === lands.carnival.id && arrival === 'carnival') || (island === VILLAGE && (arrival === 'lift' || arrival === 'club'));
    set({ island, visitId: get().visitId + 1, arrival: atStop ? arrival ?? null : null, party: false,
      found: island !== null ? passport.collected[island] ?? [] : [], won: false });
  },
  find: (i) => {
    const { island, found, passport } = get();
    if (island === null || !ISLANDS[island]?.stops[i] || found.includes(i)) return false;
    const next = [...found, i];
    const updated = passport.completed.includes(island) ? passport : {
      ...passport, collected: passport.collected.map((items, i) => i === island ? next : items)
    };
    saveJson(KEY, updated);
    set({ found: next, passport: updated });
    return true;
  },
  win: () => {
    const { island, found, passport, won } = get();
    if (won || island === null || island<0 || found.length !== ISLANDS[island].stops.length) return false;
    const first = !passport.completed.includes(island);
    const updated = first ? {
      ...passport, completed: [...passport.completed, island],
      collected: passport.collected.map((items, i) => i === island ? [] : items)
    } : passport;
    saveJson(KEY, updated);
    set({ won: true, passport: updated });
    if (first) useProgress.getState().addStar();
    return true;
  },
  reset: () => {
    removeKey(KEY);
    const current=get().island;
    const island=current===null?null:current<0?VILLAGE:0;
    set({party:false,island,arrival:null,passport:readPassport(null),found:[],won:false});
  }
}));

export const inAdventure = () => useJourney.getState().island !== null;
export function resumeIsland() {
  const { completed, collected } = useJourney.getState().passport;
  const partial = collected.findIndex(items => items.length > 0);
  if (partial >= 0) return partial;
  const next = ISLANDS.findIndex((_, i) => !completed.includes(i));
  return next >= 0 ? next : ISLANDS.length - 1;
}
