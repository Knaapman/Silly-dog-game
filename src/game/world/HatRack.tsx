import { BallCollider, CuboidCollider, RigidBody } from '@react-three/rapier';
import { useMemo, useRef } from 'react';
import type { Group } from 'three';
import { gameClock, gameNow, useGameFrame } from '../clock';
import { PARTY_POINTS, RACK_HATS } from '../config';
import { burstConfetti } from '../fx';
import { distXZ, HAT_RACK } from '../layout';
import { lambert } from '../materials';
import { Hat } from '../player/Hat';
import { players } from '../runtime';
import { useGame } from '../store';
import { useHint } from './common';
import { earnSticker } from '../stickers';

const HAT_SCALE = 2.1;
const WOOD = '#b7793f';

export function pegPosition(i: number): [number, number, number] {
  const [cx, cz] = HAT_RACK.center;
  return [cx + (i - (RACK_HATS.length - 1) / 2) * HAT_RACK.spacing, HAT_RACK.headHeight, cz];
}

export function HatRack() {
  const heads = useRef<(Group | null)[]>([]);
  const cooldown = useRef(new Map<string, number>());
  const pegs = useMemo(() => RACK_HATS.map((_, i) => pegPosition(i)), []);
  const [cx, cz] = HAT_RACK.center;
  const width = (RACK_HATS.length - 1) * HAT_RACK.spacing + 1;
  useHint([cx, 2.6, cz], 'walk', 4);

  useGameFrame(() => {
    const t = gameClock.time;
    const now = gameNow();
    players.forEach((p) => {
      if (p.position.y > HAT_RACK.headHeight + 2) return;
      // the nearest head within reach (the shelf keeps you ~0.7 m away)
      let i = -1;
      let best = 0.95;
      pegs.forEach(([x, , z], k) => {
        const d = distXZ(p.position.x, p.position.z, x, z);
        if (d < best) {
          best = d;
          i = k;
        }
      });
      if (i < 0) return;
      const hat = RACK_HATS[i];
      const [x, y, z] = pegs[i];
      const key = `${p.slot}:${i}`;
      if ((cooldown.current.get(key) ?? 0) > now) return;
      cooldown.current.set(key, now + 1500);
      const player = useGame.getState().players.find((q) => q.slot === p.slot);
      if (!player || player.hat === hat) return;
      useGame.getState().setHat(p.slot, hat);
      earnSticker('hat');
      useGame.getState().addParty(PARTY_POINTS.hat);
      burstConfetti([x, y + 0.8, z], 24, 4);
    });
    heads.current.forEach((g, i) => {
      if (!g) return;
      g.position.y = HAT_RACK.headHeight + 0.22 + Math.sin(t * 2 + i) * 0.04;
    });
  });

  return (
    <group>
      <RigidBody type="fixed" colliders={false} position={[cx, 0, cz]}>
        {/* the shelf the heads stand on */}
        <CuboidCollider args={[width / 2, 0.3, 0.3]} position={[0, 0.3, -0.1]} />
        {pegs.map((p, i) => (
          <BallCollider key={i} args={[0.28]} position={[p[0] - cx, p[1], 0]} />
        ))}
      </RigidBody>
      <mesh castShadow receiveShadow position={[cx, 0.3, cz - 0.1]} material={lambert(WOOD)}>
        <boxGeometry args={[width, 0.6, 0.6]} />
      </mesh>
      <mesh position={[cx, 0.62, cz - 0.1]} material={lambert('#ec4899')}>
        <boxGeometry args={[width + 0.1, 0.06, 0.66]} />
      </mesh>
      {pegs.map((p, i) => {
        const hat = RACK_HATS[i];
        return (
          <group key={hat}>
            {/* a little wooden stick and a round wooden head */}
            <mesh castShadow position={[p[0], (p[1] + 0.6) / 2, p[2]]} material={lambert('#8a5a2b')}>
              <cylinderGeometry args={[0.05, 0.06, p[1] - 0.6, 8]} />
            </mesh>
            <mesh castShadow position={p} material={lambert('#f0d2a8')}>
              <sphereGeometry args={[0.24, 16, 12]} />
            </mesh>
            <group
              ref={(g) => {
                heads.current[i] = g;
              }}
              position={[p[0], p[1] + 0.22, p[2]]}
              scale={HAT_SCALE}
            >
              <Hat hat={hat} />
            </group>
          </group>
        );
      })}
    </group>
  );
}
