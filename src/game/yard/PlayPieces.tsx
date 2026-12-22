import { CuboidCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier';
import { useRef } from 'react';
import { Quaternion, Euler } from 'three';
import { gameClock, useGameFrame } from '../clock';
import { worldPoint } from '../worldspace';
import { Parts, cherry, sky, gold, sea, ink, milk } from './toys';
import { plots } from './lot';

export const shelfX = (k: number) => -33.84 + (k - 3.5) * 2.12;
export const shelfZ = 16.35;
export function pieceArt(k: number) {
  const m = new Parts();
  if (k === 0 || k === 3) {
    const a = k === 0 ? 0.45 : -0.45;
    m.box(k === 0 ? cherry : sky, [0, 0, 0], [1.98, 0.17, 2.22], 0.07, [a, 0, 0]);
    for (const x of [-0.89, 0.89]) m.box(milk, [x, 0.14, 0], [0.12, 0.21, 2.22], 0.04, [a, 0, 0]);
  } else if (k === 1) {
    m.disc(gold, [0, -0.28, 0], 1, 0.34);
    m.disc(ink, [0, -0.09, 0], 0.85, 0.1);
    for (const d of [-1, 1]) m.rod(gold, [0, -0.03, -0.52], [d * 0.4, -0.03, 0.22], 0.06);
  } else if (k === 2) {
    m.box(sea, [0, 0, 0], [1.94, 0.18, 2], 0.06);
    for (const d of [-1, 1]) m.box(gold, [0, 0.1, 0.79 * d], [1.8, 0.14, 0.29], 0.05);
  } else if (k === 4 || k === 5) {
    for (const d of [-1, 1]) m.box(k === 4 ? '#b57346' : sky, [d * 0.92, 0.28, 0], [0.18, 1.64, 1.95], 0.06);
    m.box(k === 4 ? gold : sky, [0, 1.12, 0], [2.02, 0.16, 2], 0.05);
    if (k === 4) for (const d of [-1, 1]) m.rod(milk, [d * 0.91, 1.5, -1], [d * 0.91, 1.5, 1], 0.07);
  } else {
    m.box(k === 6 ? ink : cherry, [0, 0, 0], [2, 0.19, 2], 0.08);
    for (const x of [-1, 1])
      for (const z of [-0.46, 0.32]) m.rod(k === 6 ? gold : milk, [0, 0.115, z - 0.27], [x * 0.65, 0.115, z + 0.24], 0.065);
  }
  return m.merge();
}
export const pieceLevel = (k: number) => (k === 6 ? 0.09 : k === 1 ? 0.18 : 0.54);
export function MovingDeck({ index, k, y }: { index: number; k: number; y: number }) {
  const ref = useRef<RapierRigidBody>(null);
  const { x, z } = plots[index];
  useGameFrame((_, dt) => {
    if (!dt || !ref.current) return;
    const t = gameClock.time;
    const dy = k === 7 ? 0.64 * (1 + Math.sin(2.4 * t)) : 0;
    ref.current.setNextKinematicTranslation(worldPoint({ x, y: y + dy, z }));
    if (k === 2) ref.current.setNextKinematicRotation(new Quaternion().setFromEuler(new Euler(0.36 * Math.sin(3 * t), 0, 0)));
  });
  return (
    <RigidBody ref={ref} type="kinematicPosition" position={[x, y, z]} colliders={false}>
      <CuboidCollider args={[1, 0.09, 1]} />
    </RigidBody>
  );
}
