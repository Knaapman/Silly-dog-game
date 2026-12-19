import { getInput, type SourceId } from '../input';
import { canBoard, type PlayerRuntime } from '../runtime';
import { useSettings } from '../settings';
import { useGame } from '../store';
import { type Run, useSky } from './state';

// Keep the hold on the finished run, never on a controller or a shared camera.
const progress = new WeakMap<Run, number>();
export function canReplay(p: PlayerRuntime) {
  const { slots } = useSky.getState();
  const run = slots[p.slot];
  if (!run?.finished || !canBoard(p)) return false;
  return useSettings.getState().split || useGame.getState().players.every((child) => {
    const other = slots[child.slot];
    return child.bot || child.asleep || (!child.picking && other?.finished && other.id === run.id && other.level === run.level);
  });
}

export function replayCharge(slot: number) {
  return progress.get(useSky.getState().slots[slot]) ?? 0;
}

export function requestReplay(p: PlayerRuntime, run: Run, dt: number) {
  const input = getInput(p.source as SourceId);
  if (!input.held.noise || !canReplay(p)) {
    progress.delete(run);
    return false;
  }
  // An ordinary call or a button already held before landing can't restart the course.
  if (!progress.has(run) && !input.pressed.noise) return false;
  const amount = (progress.get(run) ?? 0) + dt / 0.8;
  if (amount < 0.9999) {
    progress.set(run, amount);
    return false;
  }
  progress.delete(run);
  return true;
}
