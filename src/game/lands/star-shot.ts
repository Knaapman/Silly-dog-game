import type { Species } from '../config';

// The second round has a non-blocking bonus melody. A miss or another
// child's throw in a different lane never resets the shared note.
export const melody = [-3.6, 3.6, 0] as const;
export type Song = { note: number; last: Species | null; duet: boolean };
export const newSong = (): Song => ({ note: 0, last: null, duet: false });
export function onStar(song: Song, x: number, z: number) {
  return song.note < melody.length && Math.hypot(x - melody[song.note], z + 5.7) <= 1.11;
}
export function chime(song: Song, note: number, species: Species) {
  if (note !== song.note || note >= melody.length) return false;
  song.duet ||= song.last !== null && species !== song.last;
  song.last = species;
  song.note++;
  return true;
}
