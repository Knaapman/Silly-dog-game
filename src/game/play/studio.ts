import { useLayoutEffect, useRef } from 'react';
import { create } from 'zustand';
import { reportFault } from '../faults';
import { finaleOn } from '../finale';
import { getInput, NO_INPUT, padIdOf, setInputFrame, type InputFrame, type SourceId } from '../input';
import { useJourney } from '../islands/journey';
import { actionLabels } from '../padProfile';
import { players, vehicleOf, type PlayerRuntime } from '../runtime';
import { isPaused, useGame } from '../store';

export type Studio = { editing: number[]; watching: number[] };
export const useStudio = create<Studio>(() => ({ editing: [], watching: [] }));
type Control = (frame: InputFrame, dt: number) => void;
const controls = new Map<number, Control>();
const seats = new Map<number, { player: PlayerRuntime; joined: number; visit: number; reset: number }>();
const released = new Set<SourceId>();

export function studioLabels(slot: number): readonly [string, string, string, string] {
  const source = useGame.getState().players.find(p => p.slot === slot)?.source;
  if (source === 'kb1') return ['Spatie', 'E', 'Q', 'R'];
  if (source === 'kb2') return ['Enter', 'Shift', 'Ctrl', '/'];
  if (!source || source === 'touch') return ['✓', '↩', '↶', '✎'];
  return actionLabels(padIdOf(source));
}

export function useStudioControls(slot: number, handle: Control) {
  const current = useRef(handle);
  useLayoutEffect(() => { current.current = handle; });
  useLayoutEffect(() => {
    const handler: Control = (input, dt) => current.current(input, dt);
    controls.set(slot, handler);
    return () => { if (controls.get(slot) === handler) controls.delete(slot); };
  }, [slot]);
}

export function enterStudio(p: PlayerRuntime, mode: keyof Studio) {
  const game = useGame.getState();
  const info = game.players.find(child => child.slot === p.slot);
  if (!info || info.picking || info.asleep || info.bot || seats.has(p.slot) || isPaused(game)) return;
  const seat = { player: p, joined: info.joinedAt, visit: useJourney.getState().visitId, reset: game.resetToken };
  seats.set(p.slot, seat);
  p.hold(p.position, false, Math.PI, seat);
  setInputFrame(info.source, NO_INPUT);
  useStudio.setState(s => ({ [mode]: [...s[mode], p.slot] }));
}

export function leaveStudio(slot: number) {
  const seat = seats.get(slot);
  if (!seat) return;
  const p = seat.player;
  seats.delete(slot);
  if (vehicleOf.get(p) === seat) p.hold(null);
  released.add(p.source as SourceId);
  useStudio.setState(s => ({
    editing: s.editing.filter(n => n !== slot),
    watching: s.watching.filter(n => n !== slot)
  }));
}

export function closeStudio() {
  for (const slot of seats.keys()) leaveStudio(slot);
}

// After controller polling, before the rest of the park. Keep global Start,
// map and disconnect handling in InputSystem. Only capture occupied seats.
export function routeStudioInput(dt: number) {
  if (!seats.size && !released.size) return;
  const game = useGame.getState();
  for (const source of released) {
    const f = getInput(source);
    if (!f.held.jump && !f.held.bonk && !f.held.noise && !f.held.lick) released.delete(source);
    else setInputFrame(source, NO_INPUT);
  }
  const host = useStudio.getState().watching[0];
  for (const [slot, seat] of seats) {
    const p = seat.player, child = game.players.find(k => k.slot === slot);
    if (game.phase !== 'play' || !child || child.asleep || child.picking || child.joinedAt !== seat.joined ||
      players.get(slot) !== p || vehicleOf.get(p) !== seat || game.resetToken !== seat.reset ||
      useJourney.getState().visitId !== seat.visit || finaleOn()) {
      leaveStudio(slot);
      continue;
    }
    const frame = getInput(child.source);
    setInputFrame(child.source, NO_INPUT);
    if (!dt || isPaused(game)) continue;
    if (slot !== host && useStudio.getState().watching.includes(slot)) {
      if (frame.pressed.jump || frame.pressed.bonk) leaveStudio(slot);
      continue;
    }
    try {
      controls.get(slot)?.(frame, dt);
    } catch (error) {
      leaveStudio(slot);
      reportFault('club controls', error);
    }
  }
}
