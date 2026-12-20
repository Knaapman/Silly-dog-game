import { dreamCourse } from './dream-course';
import { yardCourse } from './yard-course';
import { dinoCourse } from './dino-course';
import { farmCourse } from './farm-course';
import { winterCourse } from './winter-course';
import { beachCourse } from './beach-course';
import { fairCourse } from './fair-course';
import { loadJson, saveJson, removeKey } from '../storage';
import { playStatsEnabled, playStatsGeneration, recordPlay } from '../playStats';

export type Gate = readonly [number, number, number, number];
export type GameKind = 'hatch' | 'robot' | 'choir' | 'comets' | 'bowling' | 'flock' | 'tide';
export type Course = {
  game: GameKind;
  name: string;
  revision?: string;
  forks?: Readonly<Record<number, Gate>>;
  seconds: number;
  points: readonly Gate[];
};
export const courses: Record<number, Course> = {
  '-2': dreamCourse,
  '-3': yardCourse,
  '-4': dinoCourse,
  '-5': farmCourse,
  '-6': winterCourse,
  '-7': beachCourse,
  '-8': fairCourse
};
const key = 'sprints:v1';
const saved = loadJson<Record<string, number>>(key);
let records: Record<string, number> = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
export function clearSprints() {
  records = {};
  removeKey(key);
}
function recordKey(id: number, slot: number) {
  const revision = courses[id]?.revision;
  return id + '/' + slot + (revision ? '/' + revision : '');
}
export function bestTime(id: number, slot: number) {
  const value = records[recordKey(id, slot)];
  return Number.isFinite(value) && value > 0 ? value : Infinity;
}
export function finish(id: number, slot: number, seconds: number) {
  const time = Math.max(1, Math.round(seconds * 10)) / 10,
    best = time < bestTime(id, slot);
  if (best) {
    records[recordKey(id, slot)] = time;
    saveJson(key, records);
  }
  return { time, best, gold: time <= courses[id].seconds };
}
// The archive can contain both editions. Never average their finish times together.
export function sprintLabel(course: Course) {
  return 'Sprint · ' + course.name + (course.revision ? ' · ' + course.revision : '');
}
// Runner-local bookkeeping only. Share the course totals, never the slot or personal best.
export function sprintStats(course: Course) {
  const key = sprintLabel(course);
  let active: number | undefined;
  function end(score?: Pick<ReturnType<typeof finish>, 'time' | 'gold'>) {
    const counted = active === playStatsGeneration();
    active = undefined;
    if (!counted) return;
    if (!score) return recordPlay(key, 'leave');
    recordPlay(key, 'finish');
    recordPlay(key, 'finishSeconds', Math.max(1, Math.round(score.time)));
    if (score.gold) recordPlay(key, 'goal');
  }
  function start() {
    end(); // Crossing the start again ends the previous attempt.
    if (!playStatsEnabled()) return;
    active = playStatsGeneration();
    recordPlay(key, 'start');
  }
  return { start, end };
}
export function inside([a, b, c, r]: Gate, { x, y, z }: { x: number; y: number; z: number }) {
  return Math.abs(y - b) < 1.2 && (x - a) ** 2 + (z - c) ** 2 <= r * r;
}
