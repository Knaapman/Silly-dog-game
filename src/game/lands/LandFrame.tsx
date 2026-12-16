import { useMemo } from 'react';

import { Sculpt } from '../player/sculpt';
import type { lands, Land } from './themes';

type Theme = (typeof lands)[Land];
function landscape(t?: Theme) {
  const s = new Sculpt(true);
  if (t) {
    // Small flecks in the surface and a line of marching footprints at the gate.
    for (let i = 0; i < 9; i++) {
      const x = (i % 2 ? 1 : -1) * 0.34,
        z = 7 + i * 0.96;
      s.oval('#fff9dc', [x, 0.007, z], [0.17, 0.02, 0.15]);
      for (let k = -1; k <= 1; k++) s.oval('#fff9dc', [x + k * 0.15, 0.007, z + 0.19 - 0.06 * Math.abs(k)], [0.064, 0.018, 0.069]);
    }
  }
  // A miniature model of the red-roofed home on the glowing return pad.
  s.oval('#49c5be', [0, 0.015, 16], [2.12, 0.1, 2.12]);
  s.oval('#fff6de', [0, 0.055, 16], [1.84, 0.09, 1.84]);
  s.sweep(
    '#fff7d0',
    [
      [0, 0.17, 16.75],
      [0, 1.62, 16.75]
    ],
    [1.25, 1.25],
    0.58
  );
  s.sweep(
    '#ff644d',
    [
      [-1.42, 1.45, 16.75],
      [0, 2.53, 16.75],
      [1.42, 1.45, 16.75]
    ],
    [0.25, 0.25, 0.25],
    3.7
  );
  s.oval('#23afa8', [0, 0.65, 17.42], [0.43, 0.66, 0.17]);
  s.oval('#ffe343', [0.19, 0.67, 17.57], [0.085, 0.085, 0.085]);
  for (const k of [-1, 1]) s.oval('#ff6681', [0.13 * k, 1.73, 17.38], [0.17, 0.28, 0.18], [0, 0, -0.6 * k]);
  return s.finish();
}
export function LandFrame({ theme }: { theme: Theme }) {
  const ground = useMemo(() => landscape(theme), [theme]);
  return (
    <>
      <mesh receiveShadow castShadow geometry={ground}>
        <meshLambertMaterial vertexColors />
      </mesh>
    </>
  );
}

export function YardDoor() {
  const door = useMemo(() => landscape(), []);
  return (
    <mesh geometry={door}>
      <meshLambertMaterial vertexColors />
    </mesh>
  );
}
