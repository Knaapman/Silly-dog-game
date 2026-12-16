import {personalTrip} from '../lands/Portals';
import {location} from '../worldspace';
import { useEffect } from 'react';
import { useGameFrame } from '../clock';
import { getInput, type SourceId } from '../input';
import { players, type PlayerRuntime, canBoard } from '../runtime';
import { useGame } from '../store';
import { DREAM, useJourney } from '../islands/journey';
import { travel } from './places';
import { playTwinkle } from '../audio';

const progress = new WeakMap<PlayerRuntime, number>();
export function returnCharge(slot: number) {
  const p = players.get(slot);
  return p ? (progress.get(p) ?? 0) : 0;
}
export function byDoor(p: PlayerRuntime) {
  const {id:region,x,z} = location(useJourney.getState().island,p.position);
  return (
    region !== null &&
    region !== -9 && region <= DREAM &&
    p.position.y < 3 &&
    Math.hypot(x, z - (region === DREAM ? 10 : 16)) < 2.6
  );
}
// Start the hold here. Walking onto the pad mid-trick must never move everyone.
export function ReturnGate() {
  useEffect(
    () => () => {
      for (const p of players.values()) progress.delete(p);
    },
    []
  );
  useGameFrame((_, dt) => {
    const game = useGame.getState();
    if (!dt || game.phase !== 'play') return;
    for (const p of players.values()) {
      const input = getInput(p.source as SourceId);
      if (
        p.bot ||
        p.asleep ||
        !input.held.noise ||
        !byDoor(p) ||
        !canBoard(p) ||
        game.players.find((k) => k.slot === p.slot)?.picking
      ) {
        progress.delete(p);
        continue;
      }
      if (!input.pressed.noise && !progress.has(p)) continue;
      const amount = (progress.get(p) ?? 0) + dt / 0.6;
      progress.set(p, amount);
      if (amount >= 0.9999) {
        playTwinkle(p.position);
        progress.delete(p);
        if(!personalTrip(p,-1)) travel('home');
        return;
      }
    }
  });
  return null;
}
