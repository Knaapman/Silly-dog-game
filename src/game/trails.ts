import { ZONES, type Vec2 } from './layout';

// Row-major order matches the map, so one push of the stick moves one place.
export const STOPS = [
  { zone: 'carnival', icon: '🎡', name: 'Kermis' },
  { zone: 'winter', icon: '⛄', name: 'Sneeuwberg' },
  { zone: 'sports', icon: '⚽', name: 'Sportveld' },
  { zone: 'forest', icon: '🌲', name: 'Bos' },
  { zone: 'hub', icon: '⛲', name: 'Fontein' },
  { zone: 'dino', icon: '🦕', name: 'Dinopark' },
  { zone: 'farm', icon: '🚜', name: 'Boerderij' },
  { zone: 'beach', icon: '🏖️', name: 'Strand' },
  { zone: 'playground', icon: '🛝', name: 'Speeltuin' }
] as const;

export type Stop = typeof STOPS[number];
export type Trail = { stops: Stop[]; index: number };
export const locationOf = (stop: Stop): Vec2 => ZONES[stop.zone];

// Each starting point has its own lap. No time limit or order to unlock them in.
const nextStops = [[3, 6], [2, 5], [5, 8], [0, 1], [7, 8], [2, 1], [7, 4], [6, 3], [5, 4]];
export function trailFrom(start: number): Trail {
  return { stops: [start, ...nextStops[start]].map((i) => STOPS[i]), index: 0 };
}

export function reached(stop: Stop, p: { bot: boolean; asleep: boolean; position: { x: number; z: number } }) {
  const [x, z] = locationOf(stop);
  return !p.bot && !p.asleep && Math.hypot(p.position.x - x, p.position.z - z) <= 6;
}
