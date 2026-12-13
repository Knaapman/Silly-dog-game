import { gameNow } from '../clock';
import type { PlayerRuntime } from '../runtime';
import { Sculpt } from './sculpt';

// Belongs to the animal coming out of the drum, never a later occupant of this slot.
const washed = new WeakMap<PlayerRuntime, number>();

export function freshLaundry(p: PlayerRuntime) {
  washed.set(p, gameNow());
}

export function foamScale(p: PlayerRuntime | undefined) {
  const start = p && washed.get(p);
  if (start == null) return 0;
  const age = (gameNow() - start) / 1000;
  if (age < 0 || age > 9) return 0;
  return Math.min(age * 5, 1, (9 - age) * 1.5) * (1 + Math.sin(age * 8) * 0.045);
}

// One shared model. Leave a notch at the front for short snouts, even on a piglet.
function makeFoam() {
  const s = new Sculpt();
  s.oval('#d8f6ff', [0, 0, -0.07], [0.59, 0.45, 0.56]);
  for (let i = 0; i < 20; i++) {
    const turn = i * 2.4;
    const h = (i - 9.5) * 0.095;
    const ring = Math.sqrt(1 - h * h);
    const x = Math.sin(turn) * ring * 0.5;
    const z = Math.cos(turn) * ring * 0.49 - 0.09;
    const radius = 0.21 + Math.cos(i * 5) * 0.05;
    const y = h * 0.37 - Math.max(0, z * 0.55);
    s.oval(i % 3 === 0 ? '#dff7ff' : '#fffefa', [x, y, z], [radius, radius, radius], undefined, 10);
  }
  return s.finish();
}

export const suds = makeFoam();
