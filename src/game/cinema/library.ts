import { create } from 'zustand';
import { startedOver } from '../storage';
import { gameClock } from '../clock';
import { useJourney } from '../islands/journey';
import { nightLight } from '../night/daylight';
import { onMoment } from '../play/moments';
import { useStudio } from '../play/studio';
import { location } from '../worldspace';
import { loadFavorites, storeFavorites } from './archive';
import { half, History, sampleAt, stride } from './poses';
import { highlights, type Clip } from './reel';

type Library = {
  recent: Clip[];
  favorites: Clip[][];
  program: Clip[];
  current: Clip | null;
  paused: boolean;
  ended: boolean;
  temporary: boolean;
};
export const useCinema = create<Library>(() => ({
  recent: [], favorites: [], program: [], current: null, paused: false, ended: false, temporary: false
}));
export const playback = { time: 0 };
export const tapes = [new History(), new History(), new History(), new History()];

let revision = 0;
if (startedOver) save([]);
else void loadFavorites().then(favorites => {
  if (!revision) useCinema.setState({ favorites });
});
function save(favorites: Clip[][]) {
  const task = ++revision;
  useCinema.setState({ favorites });
  void storeFavorites(favorites).then(ok => {
    if (task === revision) useCinema.setState({ temporary: !ok });
  });
}
export function sameFilm(a: Clip[], b: Clip[]) {
  return a.length === b.length && a.every((clip, i) => b[i].id === clip.id);
}
export function toggleHeart(program: Clip[]) {
  const { favorites } = useCinema.getState();
  if (!program.length) return;
  if (favorites.some(film => sameFilm(film, program))) save(favorites.filter(film => !sameFilm(film, program)));
  else if (favorites.length < 3) save([...favorites, program]);
}

export function project(program: Clip[]) {
  playback.time = 0;
  useCinema.setState({ current: program[0] ?? null, program, paused: false, ended: false });
}
export function premiere() {
  const { recent, favorites } = useCinema.getState();
  project(recent.length ? highlights(recent) : favorites[0] ?? []);
}
export function advanceFilm() {
  const { current, program } = useCinema.getState();
  const next = program[program.indexOf(current!) + 1];
  if (next) {
    playback.time = 0;
    useCinema.setState({ current: next });
  } else useCinema.setState({ ended: true });
}

type Cue = Omit<Clip, 'id' | 'cast'> & { tick: number; slot: number };
const pending: Cue[] = [];
const last = new Map<string, number>();
let id = 0;
onMoment((kind, p, sketch) => {
  if (p.bot || p.asleep || !tapes[p.slot]) return;
  const { watching, editing } = useStudio.getState();
  if (watching.includes(p.slot) || editing.includes(p.slot)) return;
  const tick = sampleAt(gameClock.time);
  const key = kind + p.slot;
  if (tick - (last.get(key) ?? -1000) < half * 2) return;
  // Two children can land in unison, or trigger the same celebration.
  const here = location(useJourney.getState().island, p.position);
  const area = here.id ?? 0;
  if (pending.some(q => q.area === area && tick - q.tick < 10 && (q.slot === p.slot || q.kind === kind))) return;
  last.set(key, tick);
  pending.push({ tick, kind, slot: p.slot, night: nightLight.level > 0.5, area,
    ...(sketch ? { sketch: { ...sketch, pixels: sketch.pixels.slice(), colors: sketch.colors.slice() } } : {}) });
});

export function finishTakes(tick: number) {
  // Wait one extra sample so every player, including the last slot, has
  // completed their animation before the final frame is copied.
  while (pending.length && tick > pending[0].tick + half) {
    const { tick: at, slot, ...shot } = pending.shift()!;
    const origin = tapes[slot].at(at);
    if (!origin) continue;
    const lead = tapes[slot].cut(at, origin);
    if (!lead || lead.poses.length < stride * 10) continue;
    const cast = [lead];
    for (const tape of tapes) {
      if (tape === tapes[slot]) continue;
      const friend = tape.cut(at, origin);
      if (friend && friend.poses.length >= stride * 10) cast.push(friend);
    }
    id = Math.max(Date.now(), id + 1);
    const clip = { ...shot, cast, id };
    useCinema.setState(s => ({ recent: [...s.recent.slice(-7), clip] }));
  }
}

export function endCinemaSession() {
  for (const tape of tapes) tape.clear();
  pending.length = 0;
  last.clear();
  project([]);
  useCinema.setState({ recent: [] });
}
export function clearCinema() {
  endCinemaSession();
  save([]);
}
