import { DREAM, VILLAGE, resumeIsland, useJourney } from '../islands/journey';
import { useGame } from '../store';
import { useGuide } from '../guide';
import { getAudioState, playTap } from '../audio';
import { dreamOpen, keepsakes, useBook, type Find } from './book';
import { isTrip, trips, type Trip } from './trips';
import type { Vec2 } from '../layout';
import { debugInfo, players } from '../runtime';

export type Place = 'home' | 'islands' | 'park' | 'moon' | Trip;
export const places: Place[] = ['home', 'forest', 'farm', 'beach', 'carnival', 'winter', 'dino', 'moon', 'islands', 'park'];
export const labels = { home: 'De buurt', moon: 'Dromenland', islands: 'Eilanden', park: 'Speelpark' };
export const placeName = (place: Place) => (place in labels ? labels[place as keyof typeof labels] : trips[place as Trip].name);
export function homeOf(id: Find): Place {
  if (isTrip(id)) return id;
  return id === 'float' || id === 'whale' || id === 'dream' ? 'moon' : 'home';
}

const spots: Partial<Record<Find, Vec2>> = {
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
  if (id === 'cat') return postman;
  const pos = players.get(slot)?.position;
  if (pos && ['wash', 'wake', 'roof', 'decor'].includes(id) && pos.z > -5.25) return [-10, -6.8];
  if (id === 'decor') return [-16 + slot * 4, -15.5];
  if (id === 'cart' || id === 'taxi') {
    const cart = debugInfo.cart as { x: number; z: number; riders: { slot: number }[] } | undefined;
    if (cart && Number.isFinite(cart.x)) return cart.riders.some((p) => p.slot === slot) ? [7.8, -11] : [cart.x, cart.z];
  }
  return isTrip(id) ? trips[id].goal : spots[id];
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

export function travel(place: Place, target: Find | null = null) {
  const b = useBook.getState();
  if (place === 'moon' && !dreamOpen()) return;
  const journey = useJourney.getState();
  const island = place === 'home' ? VILLAGE : place === 'moon' ? DREAM : place === 'islands' ? resumeIsland() : null;
  const arrival = place in trips ? (place as Trip) : undefined;
  const hint = target ?? (arrival && !b.found.includes(arrival) ? arrival : null);
  useGuide.getState().stop();
  if (journey.island !== island || journey.arrival !== (arrival ?? null)) journey.visit(island, arrival);
  useBook.setState({ page: 'places', target: hint, last: null });
  useGame.getState().setMapOpen(false);
  playTap();
  narrate(hint ? keepsakes[hint][1] : placeName(place));
}
