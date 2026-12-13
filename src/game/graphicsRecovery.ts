import { create } from 'zustand';
import { reportFault } from './faults';

// Keep the recovery switch outside the 3D tree. The menu and keyboard must
// remain usable even when the old renderer cannot draw a single frame.
export const useGraphics = create(() => ({ generation: 0 }));
let lastAutomatic = -Infinity;
export function rebuildGraphics(manual = false) {
  const now = performance.now();
  if (!manual && now - lastAutomatic < 30000) return;
  lastAutomatic = now;
  useGraphics.setState(({ generation }) => ({ generation: generation + 1 }));
}

export function drawGuard() {
  let failures = 0;
  return (draw: () => void, valid: () => boolean) => {
    try {
      draw();
      if (valid()) {
        failures = 0;
        return;
      }
      if (!failures) reportFault('graphics', 'No visible 3D geometry', 'warn');
    } catch (error) {
      if (!failures) reportFault('graphics', error, 'warn');
    }
    if (++failures === 5) rebuildGraphics();
  };
}
