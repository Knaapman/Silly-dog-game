import { farmGoal, harvestGoal } from '../lands/farm-goal';
import { safariGoal } from '../lands/dino-goal';
import { gameClock } from '../clock';
export const parade = new WeakMap<object, number>();
import { lands, type Land } from '../lands/themes';
import { ISLANDS, YARD, DREAM, VILLAGE, resumeIsland, useJourney } from '../islands/journey';
import { useGame } from '../store';
import { useGuide } from '../guide';
import { getAudioState, playTap } from '../audio';
import { keepsakes, useBook, type Find } from './book';
import { canEnter, canFastTravel, isClassic, useCampaign, whyLocked } from '../campaign/state';
import { byId } from '../campaign/catalog';
import { requestTrip, returnFromSky } from '../player/rescue';
import { walkTo } from '../lands/access';
import { challenges, isTrip, trips, type Trip } from './trips';
import type { Vec2 } from '../layout';
import { debugInfo, players } from '../runtime';

export type Place = 'home' | 'islands' | 'park' | 'moon' | 'yard' | Trip;
export const places: Place[] = ['home', 'yard', 'forest', 'farm', 'beach', 'carnival', 'winter', 'dino', 'moon', 'islands', 'park'];
export const labels = { forest:'Springbos', home: 'De buurt', yard: 'Bouwplaats', moon: 'Dromenland', islands: 'Eilanden', park: 'Speelpark' };
export const placeName = (place: Place) => (place in labels ? labels[place as keyof typeof labels] : trips[place as Trip].name);
export function homeOf(id: Find): Place {
  if (isTrip(id)) return id;
  if (id === 'sled') return 'winter';
  if (id === 'prize') return 'carnival';
  if (id === 'castle') return 'beach';
  if (id === 'safari') return 'dino';
  if (id === 'harvest') return 'farm';
  if (id === 'crane' || id === 'tower' || id === 'truck') return 'yard';
  return id === 'float' || id === 'whale' || id === 'dream' ? 'moon' : 'home';
}

const spots: Partial<Record<Find, Vec2>> = {
  adopt: [-10, -12],
  treehouse: [-24, -10.4],
  egg: [12, 1],
  bear: [15.25, 4.7],
  firetruck: [16, 9],
  water: [16, 9],
  disco: [-21, 19],
  portrait: [-13, 0.7],
  winter: [-8, -4],
  sled: [7, -1],
  dino: [-6, -5],
  safari: [6, -4],
  carnival: [0, -5],
  prize: [0, -5],
  farm: [-10, -11],
  harvest: [11, -7],
  beach: [-11, -8],
  castle: [12, -4],
  crane: [-6, -2],
  truck: [5, 0],
  tower: [-6, -2],
  ice: [-5.5, 12],
  visitor: [7, 10.8],
  circus: [12, 1],
  herd: [-12, 16],
  cuddle: [-16, -8.4],
  wake: [-16, -10],
  wash: [-4, -9],
  decor: [-16, -15.5],
  roof: [-4, -9],
  cart: [6, -3],
  crash: [12, -8],
  freeze: [17.8, -11],
  taxi: [6, -3],
  bounce: [12, 1],
  ducks: [-12, 16],
  splash: [-12, 16],
  button: [13, 16],
  dig: [-5, 1],
  combo: [-12, 16],
  mud: [-21, 14],
  float: [10, 0],
  whale: [0, -6],
  dream: [-10, 0]
};
export const postman: Vec2 = [0, 0];
export function goal(id: Find, slot: number): Vec2 | undefined {
  if (id === 'forest' && useJourney.getState().island !== null) return [-11,-16];
  if (id === 'cat') return postman;

  if (id === 'safari') return safariGoal(slot);
  if (id === 'farm' && useJourney.getState().island !== null) return farmGoal(slot);
  if (id === 'harvest') return harvestGoal(slot);
  const pos = players.get(slot)?.position;
  if (pos && ['adopt', 'wash', 'wake', 'roof', 'decor', 'cuddle'].includes(id) && pos.z > -5.25) return [-10, -6.8];
  if (id === 'decor') return [-16 + slot * 4, -15.5];
  if (id === 'herd' && pos && (parade.get(players.get(slot)!) ?? 0) > gameClock.time) return [0, 18];
  if (id === 'firetruck' || id === 'water') {
    const engine = debugInfo.fireTruck as
      | { x: number; z: number; riders: unknown[]; blooms: { x: number; z: number; open: boolean }[] }
      | undefined;
    if (engine && Number.isFinite(engine.x)) {
      if (id === 'water' && pos && Math.hypot(pos.x - engine.x, pos.z - engine.z) < 2.7) {
        const dist = (b: { x: number; z: number }) => Math.hypot(b.x - engine.x, b.z - engine.z);
        const flower = engine.blooms.filter((b) => !b.open).sort((a, b) => dist(a) - dist(b))[0];
        if (flower) return [flower.x, flower.z];
      }
      return [engine.x, engine.z];
    }
  }
  if (id === 'cart' || id === 'taxi' || id === 'delivery') {
    const cart = debugInfo.cart as { x: number; z: number; riders: { slot: number }[] } | undefined;
    if (id === 'delivery' && cart?.riders.some((p) => p.slot === slot)) return;
    if (cart && Number.isFinite(cart.x)) return cart.riders.some((p) => p.slot === slot) ? [7.8, -11] : [cart.x, cart.z];
  }
  return useJourney.getState().island === null && isTrip(id)
    ? trips[id].goal
    : (spots[id] ?? (isTrip(id) ? trips[id].goal : undefined));
}

// Prefer a Dutch voice on the device. All clues also work with the sound off.
export function narrate(text: string) {
  const audio = getAudioState();
  if (audio.muted || !audio.volume || !('speechSynthesis' in window)) return;
  try {
    const speech = window.speechSynthesis;
    const voice = speech.getVoices().find((v) => v.localService && v.lang.toLowerCase().startsWith('nl'));
    if (!voice) return;
    const phrase = new SpeechSynthesisUtterance(text);
    phrase.lang = voice.lang;
    phrase.voice = voice;
    phrase.rate = 0.91;
    phrase.volume = audio.volume;
    speech.cancel();
    speech.speak(phrase);
  } catch {
    /* some embedded browsers do not support speech */
  }
}

export function districtFor(place: Place, walking = true) {
  if (place in lands) return lands[place as Land].id;
  if (place === 'forest' && walking) return -9;
  if (place === 'home') return VILLAGE;
  if (place === 'moon') return DREAM;
  if (place === 'yard') return YARD;
  return null;
}

export function travel(place: Place, target: Find | null = null, owner: number | null = null, wheel = false, slot?: number) {
  const b = useBook.getState();
  const journey = useJourney.getState();
  const walking = journey.island!==null && journey.island<0;
  if (walking && (place==='park'||place==='islands')) return;
  const island = place === 'islands' ? resumeIsland() : districtFor(place, walking);
  if (island !== null && island < 0 && !canEnter(island)) return narrate(whyLocked(island));
  const child = slot == null ? undefined : players.get(slot);
  const walk = island !== null && island < 0 && !canFastTravel(island);
  if (walk && !walking) return;
  const arrival = wheel ? 'carnival' : island === null && place in trips ? (place as Trip) : undefined;
  const hint = wheel ? null : target ?? (place in trips && !b.found.includes(place as Trip) ? (place as Trip) : null);
  useGuide.getState().stop();
  const away = island !== null && island < 0 && [...players.values()].some(p => !p.bot && Math.hypot(p.position.x, p.position.z) > 21);
  if (walk && island !== null) {
    for (const p of players.values()) if (!p.bot && !p.asleep && (!child || p === child)) {
      returnFromSky(p);
      walkTo.delete(p);
      const {active, progress} = useCampaign.getState().players[p.slot];
      // Selecting the destination of your current adventure should leave
      // its own guide and checkpoint running, even on a first visit.
      if (active && (isClassic(active) || byId.get(active)?.steps[progress[active] ?? 0]?.area === island)) continue;
      walkTo.set(p, island);
    }
  } else if (child && walking && island !== null) {
    walkTo.delete(child);
    requestTrip(child, island, (wheel ? -27 : 0) + [0,1.9,-1.9,0][child.slot], (wheel ? -15 : 3) + (child.slot === 3 ? 2 : 0));
  } else if (away || arrival || journey.island !== island || journey.arrival !== (arrival ?? null)) {
    journey.visit(island, arrival);
  }
  useBook.setState({ page: 'places', target: hint, owner: child?.slot ?? owner, last: null });
  useGame.getState().setMapOpen(false);
  playTap();
  narrate(walk ? 'Volg de pijl naar ' + placeName(place) : wheel ? 'Loop naar de pijl om mee te gaan in het reuzenrad!' : hint ? keepsakes[hint][1] : placeName(place));
}

export function parkHop(id: keyof typeof challenges) {
  const spot = challenges[id];
  const journey = useJourney.getState();

  journey.visit(null, id);
  useGuide.getState().start(spot.sticker);
  useGame.getState().setMapOpen(false);
  playTap();
  narrate(spot.name);
}

export function islandHop(index: number) {
  const j = useJourney.getState();
  if (!ISLANDS[index] || index > j.passport.cleared) return;
  useGuide.getState().stop();
  if (index !== j.island || j.won) {
    j.visit(index);
    if (index === j.island) useGame.getState().resetPark();
  }
  useGame.getState().setMapOpen(false);
  playTap();
  narrate(ISLANDS[index].name);
}
