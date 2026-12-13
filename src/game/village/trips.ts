import type { Find } from './book';
import type { Vec2 } from '../layout';

// Each express stop is a real location in the original contiguous park.
// Stand a few metres back from the toy so a child can see how to get on.
export const trips = {
  farm: { name: 'Boerderij', at: [-46, 40], goal: [-41, 46] },
  forest: { name: 'Springbos', at: [-45, 17], goal: [-45, 12] },
  beach: { name: 'Spetterbaai', at: [16, 33], goal: [16, 40] },
  carnival: { name: 'Kermis', at: [-48, -13], goal: [-48, -21] },
  winter: { name: 'Sneeuwberg', at: [19, -50], goal: [21, -54] },
  dino: { name: 'Dinovallei', at: [51, 4], goal: [51, -1] }
} satisfies Partial<Record<Find, { name: string; at: Vec2; goal: Vec2 }>>;
export type Trip = keyof typeof trips;
export const stops = Object.keys(trips) as Trip[];
export function isTrip(id: Find): id is Trip {
  return stops.includes(id as Trip);
}

// These are shortcuts into the big park, not additional album pages.
export const challenges = {
  coop: { name: 'Kippen naar huis', at: trips.farm.at, sticker: 'chickens' },
  sky: { name: 'Wolkenpad', at: [-61, -42.1], sticker: 'course' },
  xylo: { name: 'Speel de melodie', at: [52.5, 40.7], sticker: 'tune' },
  sled: { name: 'Ringslee', at: [-3, -53.5], sticker: 'sled' }
} as const;
export type Arrival = Trip | keyof typeof challenges;
export const arrivals = { ...trips, ...challenges };
