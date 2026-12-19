import { gameClock } from '../clock';
import { recordPlay } from '../playStats';
import { create } from 'zustand';
import { loadJson, saveJson, removeKey } from '../storage';

export const hubX = 600;
export const lift = { x: 36, z: -6 };
export const adventures = [
  { id: -9, name: 'Boomtoppen', hue: '#35805d', x: 900 },
  { id: -7, name: 'Getijdentempel', hue: '#02aabc', x: 1200 },
  { id: -5, name: 'Appelspoor', hue: '#dfa526', x: 1500 },
  { id: -8, name: 'Draaimolen', hue: '#e44983', x: 1800 }
];
export const titleFor = (id: number) => adventures.find((a) => a.id === id)?.name ?? 'Wolkenhaven';
export const levels = [1, 2, 3] as const;
export const scoreKey = (id: number, level: number) => id - (level - 1) * 10;
export const levelX = (x: number, level: number) => x + (level - 1) * 1200;
export const levelAt = (x: number) => (x >= 3150 ? 3 : x >= 1950 ? 2 : 1);
export const laneFor = (dx: number, count: number) => Math.min(count, Math.max(1, 1 + Math.floor(((dx + 2.06) * count) / 4.12)));
export const unlocked = (scores: Scores, id: number) => (scores[scoreKey(id, 2)] ? 3 : scores[id] ? 2 : 1);
export function skyAt(x: number) {
  if (x < 500) return;
  return Math.abs(x - hubX) < 50 ? -1 : adventures.find((a) => Math.abs(levelX(a.x, levelAt(x)) - x) < 50)?.id;
}
export type Run = {
  startedAt: number;
  retries: number;
  id: number;
  level: number;
  checkpoint: number;
  mask: number;
  secret: boolean;
  finished: boolean;
};
export const fresh = (id: number, level = 1): Run => ({
  startedAt: gameClock.time,
  retries: 0,
  id,
  level,
  checkpoint: 0,
  mask: 0,
  secret: false,
  finished: false
});
export function stars(r: Run) {
  return !r.finished ? 0 : r.mask !== 7 ? 1 : r.secret ? 3 : 2;
}
const key = 'sky-stars';
type Scores = Record<number, number>;
const saved = loadJson<Scores>(key);
const best: Scores = {};
for (const a of adventures)
  for (const level of levels) {
    const id = scoreKey(a.id, level);
    const n = saved?.[id];
    if (n && Number.isInteger(n) && n > 0 && n <= 3) best[id] = n;
  }
export const useSky = create<{ slots: Record<number, Run>; best: Scores }>(() => ({ slots: {}, best }));
export const runTitle = (run: Run) => titleFor(run.id) + ' ' + run.level;
export function setRun(slot: number, run?: Run) {
  const s = useSky.getState(),
    slots = { ...s.slots };
  const previous = s.slots[slot];
  const changed = previous?.id !== run?.id || previous?.level !== run?.level;
  if (changed && previous && previous.id !== -1 && !previous.finished) recordPlay(runTitle(previous), 'leave');
  if (run && run.id !== -1) {
    const title = runTitle(run);
    if (changed) recordPlay(title, 'start');
    if (!changed && run.checkpoint > previous.checkpoint) recordPlay(title, 'checkpoint', run.checkpoint);
    if (run.finished && !previous?.finished) {
      const elapsed = gameClock.time - run.startedAt;
      recordPlay(title, 'finish');
      recordPlay(title, 'finishSeconds', Math.max(1, Math.round(elapsed)));
      if (elapsed < 15) recordPlay(title, 'short');
      if (!run.retries) recordPlay(title, 'clean');
      recordPlay(title, stars(run) === 3 ? 'star3' : stars(run) === 2 ? 'star2' : 'star1');
    }
    if (run.secret && !previous?.secret) recordPlay(title, 'find');
  }
  if (run) slots[slot] = run;
  else delete slots[slot];
  const id = run ? scoreKey(run.id, run.level) : 0;
  if (run && stars(run) > (s.best[id] ?? 0)) {
    const best = { ...s.best, [id]: stars(run) };
    saveJson(key, best);
    useSky.setState({ slots, best });
  } else useSky.setState({ slots });
}
export function clearSky() {
  removeKey(key);
  useSky.setState({ slots: {}, best: {} });
}
