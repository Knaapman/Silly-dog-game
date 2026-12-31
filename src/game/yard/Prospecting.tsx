import { LabelSprite } from '../nameplates';
import { useMemo, useRef, useEffect } from 'react';
import * as T from 'three';
import { gameClock, useGameFrame } from '../clock';
import { assistance, practice } from '../assist';
import { playTwinkle } from '../audio';
import { ring, emit, burstConfetti } from '../fx';
import { getInput, type SourceId } from '../input';
import type { PlayerRuntime } from '../runtime';
import { aimed, crystalAngle, machineX, tip } from './workshop';
import { crystal, finder, jewels } from './workshop-art';
import { makeCue } from './WorkshopScene';

type Operator = { slot: PlayerRuntime | null; angle: number; last: number; gems: number; nextGem: number };
type Jewel = T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>;

// Digging still loads the truck on every pass. The three coloured gems
// reward precise steering and timing, and are shared if operators swap.
export function Prospecting({ machine: s, index, z }: { machine: Operator; index: number; z: number }) {
  const models = useMemo(() => ({ jewel: crystal(), sight: finder(), hint: makeCue() }), []);
  const jewel = useRef<Jewel>(null),
    cross = useRef<Jewel>(null),
    row = useRef<T.Group>(null),
    cue = useRef<T.Sprite>(null);
  const last = useRef(-10);
  useEffect(
    () => () => {
      models.jewel.dispose();
      models.sight.dispose();
      models.hint.map.dispose();
    },
    [models]
  );
  useGameFrame((_, dt) => {
    if (!dt || !jewel.current || !cross.current || !row.current || !cue.current) return;
    const gem = jewel.current,
      sight = cross.current,
      key = cue.current;
    const t = gameClock.time,
      p = s.slot;
    const n = s.gems % 3;
    const direction = crystalAngle(index, n, t);
    const [x, dz] = tip(direction);
    const target = gem.position.set(x, 0.74 + Math.sin(3 * t) * 0.092, z + dz);
    const resting = s.nextGem > t;
    gem.visible = !resting;
    gem.material.color.set(jewels[n]);
    gem.rotation.y = t * 1.6;
    row.current.children.forEach((stone, i) => {
      const lit = resting || i < n;
      (stone as Jewel).material.color.set(lit ? jewels[i] : '#5b6584');
      stone.rotation.y = t * 1.32;
      stone.scale.setScalar(lit ? 0.59 : 0.4);
    });
    sight.visible = !!p && !resting;
    key.visible = false;
    if (!p || resting) return;
    const [sx, sz] = tip(s.angle);
    const hit = aimed(s.angle, direction, assistance(p.slot));
    sight.position.set(sx, 0.16, z + sz);
    sight.material.color.set(hit ? '#72ffb5' : '#fffde9');
    sight.scale.setScalar((hit ? 1.18 : 1) + 0.24 * assistance(p.slot));
    const a = t - s.last;
    if (a > 3.32) {
      models.hint.paint(p.source as SourceId, p.slot);
      key.position.set(machineX, 4.35, z + 0.5);
      key.visible = true;
    }
    if (a < 0.66 || a > 0.74 || last.current === s.last) return;
    last.current = s.last;
    if (!hit) {
      const pad = getInput(p.source as SourceId);
      if (pad.held.noise || Math.hypot(pad.x, pad.z) > 0.17) practice(p.slot, 'retry');
      return;
    }
    s.gems++;
    practice(p.slot, 'success');
    playTwinkle(target);
    emit('star', target, { count: 12, color: [jewels[n], '#fff4c4'], up: 4, speed: 2.1 });
    ring([target.x, 0.21, target.z], { color: jewels[n], radius: 2.1 });
    if (n === 2) {
      burstConfetti([machineX, 3.8, z]);
      s.nextGem = t + 7;
    }
  });
  return (
    <>
      <mesh geometry={models.jewel} ref={jewel} name={'Edelsteen ' + index}>
        <meshLambertMaterial flatShading />
      </mesh>
      <mesh geometry={models.sight} ref={cross} visible={false}>
        <meshLambertMaterial />
      </mesh>
      <LabelSprite renderOrder={3} ref={cue} visible={false} scale={[1.14, 1.14, 1]}>
        <spriteMaterial map={models.hint.map} depthWrite={false} />
      </LabelSprite>
      <group ref={row} position={[machineX - 4.1, 1.57, z - 6.8]}>
        {jewels.map((c, i) => (
          <mesh key={c} position={[(i - 1) * 1.02, 0, 0]} geometry={models.jewel}>
            <meshLambertMaterial flatShading />
          </mesh>
        ))}
      </group>
    </>
  );
}
