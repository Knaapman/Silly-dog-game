import { useMemo, useRef } from 'react';
import * as T from 'three';
import { gameNow, useGameFrame } from '../clock';
import { emit } from '../fx';
import { getInput } from '../input';
import { RADIUS } from '../player/constants';
import { Sculpt, type Point } from '../player/sculpt';
import { canBoard, players, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { groundHeight } from '../terrain';
import { rainbow } from './talent-actions';

const length = 9;
const arch = (z: number) => 0.075 + 1.6 * Math.sin((Math.PI * z) / length);
const lifetime = 9400;

function makeSkyPath() {
  const s = new Sculpt();
  rainbow.forEach((c, i) => {
    const x = (i - 2.5) * 0.49;
    const path: Point[] = Array.from({ length: 10 }, (_, z) => [x, arch(z) - 0.055, z]);
    s.sweep(
      c,
      path,
      path.map(() => 0.265),
      0.27,
      [0, 1, 0],
      10
    );
  });
  for (const sign of [-1, 1]) {
    for (const z of [0, length]) {
      for (let j = -1; j <= 1; j++)
        s.oval(j ? '#ebfaff' : '#ffffff', [sign * (1.46 + 0.33 * j), 0.11, z], [0.41, j ? 0.26 : 0.48, 0.44], undefined, 10);
      s.star([sign * 1.46, 0.65, z], 0.21);
    }
    for (const z of [1, 2.4, 3.8, 5.2, 6.6, 8])
      s.oval('#fffac3', [sign * 1.48, arch(z) + 0.055, z], [0.083, 0.083, 0.083], undefined, 7);
  }
  return s.finish();
}

export function startBridge(p: PlayerRuntime) {
  const { x, z } = p.position;
  return { x, z, y: groundHeight(x, z), dx: Math.sin(p.facing), dz: Math.cos(p.facing), at: gameNow(), next: 0 };
}

type Bridge = ReturnType<typeof startBridge>;
export type Paths = Map<number, Bridge>;

export function SkyPaths({ paths }: { paths: Paths }) {
  const geo = useMemo(makeSkyPath, []);
  const mesh = useRef<T.InstancedMesh>(null);
  const pose = useMemo(() => new T.Object3D(), []);
  useGameFrame((_, dt) => {
    const m = mesh.current;
    if (!m || !dt) return;
    const now = gameNow();
    let n = 0;
    for (const [slot, path] of paths) {
      const { x, y, z, dx, dz, at } = path;
      const left = at + lifetime - now;
      if (left <= 0) {
        paths.delete(slot);
        continue;
      }
      pose.position.set(x, y, z);
      pose.rotation.y = Math.atan2(dx, dz);
      pose.scale.x = Math.min(1, (now - at + 10) / 210, left / 550);
      pose.updateMatrix();
      m.setMatrixAt(n++, pose.matrix);
      if (now > path.next) {
        path.next = now + (left < 1200 ? 55 : 240);
        const u = (((now - at) / 1200) % 1) * length;
        emit('star', [x + dx * u, y + arch(u) + 0.12, z + dz * u], {
          count: 2,
          color: rainbow,
          speed: 1,
          up: 1.6,
          size: 0.14,
          gravity: 0.8,
          life: 0.86
        });
      }
      // A one-way surface. Children can always jump off or walk under it.
      // No rigid walls to block the trolley, toys, or someone already underneath.
      for (const info of useGame.getState().players) {
        const p = players.get(info.slot);
        if (!p || info.bot || info.picking || p.asleep || !canBoard(p)) continue;
        const rx = p.position.x - x,
          rz = p.position.z - z;
        const u = rx * dx + rz * dz;
        if (u < 0 || u > length || Math.abs(rx * dz - rz * dx) > 1.48 * pose.scale.x) continue;
        const b = p.getBody();
        if (!b) continue;
        const v = b.linvel();
        const feet = p.position.y - RADIUS * p.size;
        const gap = y + arch(u) - feet;
        if (v.y > 7.3 || gap > 0.42 || gap < -0.12) continue;
        if (getInput(info.source).pressed.jump) {
          p.hop(10);
          continue;
        }
        const travel = v.x * dx + v.z * dz;
        const next = T.MathUtils.clamp(u + travel * dt, 0, length);
        // Keep pace on the steepest part at running speed, without catapulting
        // a child who steps onto the bridge sideways or stands at the end.
        const maxLift = Math.min(7.2, 2 + 0.6 * Math.abs(travel));
        const support = T.MathUtils.clamp((y + arch(next) - feet) / dt, -5, maxLift);
        if (v.y < support) b.setLinvel({ x: v.x, y: support, z: v.z }, true);
      }
    }
    m.count = n;
    if (n) m.instanceMatrix.needsUpdate = true;
  }, 0.4);
  return (
    <instancedMesh name="Rainbow bridges" ref={mesh} args={[geo, undefined, 4]} count={0} frustumCulled={false}>
      <meshLambertMaterial vertexColors />
    </instancedMesh>
  );
}
