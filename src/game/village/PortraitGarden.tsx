import { useMemo, useRef } from 'react';
import { Sculpt } from '../player/sculpt';
import { gameNow, useGameFrame } from '../clock';
import { burstConfetti } from '../fx';
import { players } from '../runtime';
import { usePhotos } from '../photo';
import { discover } from './book';
import { useSeeThrough } from '../world/seeThrough';
import type { Group } from 'three';

function backdrop() {
  const s = new Sculpt();
  const milk = '#fffbed',
    ink = '#242858';
  const palette = ['#fa4473', '#ff9c25', '#ffe456', '#68de94', '#57cefa', '#aa7aff'];
  s.oval('#ef568a', [0, 0.035, 0], [2.65, 0.026, 1.42]);
  s.oval('#ffce4d', [0, 0.051, 0], [2.52, 0.027, 1.3]);
  s.oval('#fe8399', [0, 0.067, 0], [2.39, 0.029, 1.18]);
  palette.forEach((c, i) => {
    const r = 2.78 - i * 0.158;
    const arc = Array.from({ length: 15 }, (_, j): [number, number, number] => [
      r * Math.cos((j * Math.PI) / 14),
      0.59 + r * Math.sin((j * Math.PI) / 14),
      -1.23
    ]);
    s.sweep(c, arc, [0.102, 0.102]);
  });
  for (const k of [-1, 1]) {
    for (let i = -1; i <= 1; i++) s.oval(milk, [k * 2.35 + i * 0.5, 0.44, -1.13], [0.58, i === 0 ? 0.81 : 0.54, 0.58]);
    s.star([k * 1.78, 1.6, -1], 0.26);
    for (const d of [-1, 1]) s.oval(ink, [k * 2.35 + d * 0.21, 0.65, -0.565], [0.067, 0.096, 0.055]);
    s.sweep(
      ink,
      [
        [k * 2.35 - 0.1, 0.5, -0.51],
        [k * 2.35, 0.43, -0.5],
        [k * 2.35 + 0.1, 0.5, -0.51]
      ],
      [0.028, 0.028]
    );
  }
  // Toy camera clipped to the arch.
  s.sweep(
    '#ff4981',
    [
      [-0.49, 3.16, -1],
      [0, 3.16, -1],
      [0.49, 3.16, -1]
    ],
    [0.45, 0.45],
    0.55
  );
  for (const x of [-0.49, 0.49]) s.oval('#ff4981', [x, 3.16, -1], [0.21, 0.45, 0.25]);
  s.oval('#ffbf32', [-0.39, 3.59, -1], [0.16, 0.11, 0.14]);
  s.oval(milk, [0, 3.16, -0.76], [0.36, 0.36, 0.15]);
  s.oval(ink, [0, 3.16, -0.67], [0.29, 0.29, 0.15]);
  s.oval('#81eafa', [-0.075, 3.24, -0.53], [0.09, 0.09, 0.04]);
  return s.finish();
}

export function PortraitGarden() {
  const art = useMemo(backdrop, []);
  const group = useRef<Group>(null);
  useSeeThrough(group, -13, -0.53, 2.4);
  const timer = useRef<number | null>(null);
  const last = useRef(-Infinity);
  useGameFrame((_, dt) => {
    if (!dt) return;
    const now = gameNow();
    if (timer.current === null && now - last.current < 3500) return;
    const posing = Array.from(players.values()).filter(
      (p) => !p.bot && !p.asleep && Math.hypot(p.position.x + 13, p.position.z - 0.7) < 2.4
    );
    if (timer.current === null) {
      if (usePhotos.getState().startedAt !== null || !posing.some((p) => p.noiseAt > 0 && now - p.noiseAt < 60)) return;
      last.current = now;
      timer.current = now;
      usePhotos.getState().request();
    } else if (now - timer.current >= 1420) {
      timer.current = null;
      for (const k of [-1, 1]) burstConfetti([-13 + 2.3 * k, 1.5, -0.4], 24, 4);
      for (const p of posing) discover('portrait', p.slot);
    }
  });
  return (
    <group ref={group} position={[-13, 0, 0.7]}>
      <mesh geometry={art}>
        <meshLambertMaterial vertexColors />
      </mesh>
    </group>
  );
}
