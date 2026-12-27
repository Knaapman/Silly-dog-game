import { create } from 'zustand';
import { playXylo } from '../audio';
import { useGameFrame } from '../clock';
import { PLAYER_COLORS } from '../config';
import { finaleOn } from '../finale';
import { emit, ring } from '../fx';
import { useJourney } from '../islands/journey';
import { canBoard, players, vehicleOf, type PlayerRuntime } from '../runtime';
import { isPaused } from '../store';
import { active, zone } from '../worldspace';
import { controls, playing, take } from './Interactions';
import { inPlaySession, racing } from './busy';
import { petMode, selectedPet, setPetMode, type PetMode } from './companion-state';
import { atGate } from './daycare-layout';
import { carried } from './items';

// Only notify the HUD when somebody steps on or off the paw mat.
export const useGatePlayers = create<number>(() => 0);

function available(p: PlayerRuntime) {
  return playing(p) && !vehicleOf.has(p) && !finaleOn() && !!selectedPet(p.slot);
}

// The sign runs in village coordinates. The input pass runs once for the
// whole park, including children who walked in from a different district.
export function canUseGate(p: PlayerRuntime) {
  const origin = zone(useJourney.getState().island ?? 0);
  if (!origin) return false;
  const x = p.position.x + (active ? 0 : origin.x);
  const z = p.position.z + (active ? 0 : origin.z);
  return atGate(x, z) && p.grounded && p.position.y < 2 && available(p) &&
    canBoard(p) && !carried(p) && !racing.has(p) && !inPlaySession.has(p);
}

function command(p: PlayerRuntime, next: PetMode) {
  setPetMode(p.slot, next);
  const color = PLAYER_COLORS[p.slot];
  ring(p.position, { color, radius: 1.65 });
  if (next !== 'wait') emit('heart', p.position, { count: 5, color });
  playXylo(next === 'wait' ? 1 : next === 'daycare' ? 4 : 7, p.position);
}

export function callCompanion(slot: number) {
  const p = players.get(slot);
  if (!p || isPaused() || !available(p)) return;
  const mode = petMode(slot);
  if (mode === 'daycare' && !canUseGate(p)) return;
  command(p, mode === 'follow' ? 'wait' : 'follow');
}

export function toggleDaycare(slot: number) {
  const p = players.get(slot);
  if (!p || isPaused() || !canUseGate(p)) return;
  command(p, petMode(slot) === 'daycare' ? 'follow' : 'daycare');
}

export function CompanionActions() {
  useGameFrame((_, dt) => {
    if (!dt || isPaused()) return;
    let atMat = 0;
    for (const p of players.values()) {
      const input = controls(p);
      const ready = canUseGate(p);
      if (ready) atMat |= 1 << p.slot;
      if (ready && take(p, 'jump')) {
        toggleDaycare(p.slot);
      } else if (input.companion) {
        callCompanion(p.slot);
      }
    }
    if (useGatePlayers.getState() !== atMat) useGatePlayers.setState(atMat);
  }, -8);
  return null;
}
