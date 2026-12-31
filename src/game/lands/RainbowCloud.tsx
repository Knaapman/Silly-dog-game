import { LabelSprite } from '../nameplates';
import { useEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { assistance } from '../assist';
import { playBoing, playSneeze, playTwinkle, SNEEZE_AT } from '../audio';
import { gameClock, gameNow, useGameFrame } from '../clock';
import { emit, ring } from '../fx';
import type { SourceId } from '../input';
import { makeJumpCue } from '../noiseCue';
import { useVisibleParkEvent } from '../play/ParkEvents';
import type { ParkRound } from '../play/park-rounds';
import { players, canBoard } from '../runtime';
import { hintLayer } from '../views';
import { rainbow } from '../village/dream-sculpt';
import { inFrontOfAnimal } from '../world/seeThrough';
import { pillow, puffEyes, rainbowArch, sleepyPuff } from './glow-art';

const colours = ['#ff4e90', '#ffb500', '#269aff'];
const pads = [[-4.4, -1], [0, 0], [4.4, -1]];

export function RainbowCloud() {
  const e = useVisibleParkEvent('cloud');
  return e ? <Cushions e={e} /> : null;
}

function Cushions({ e }: { e: ParkRound }) {
  const { x, z } = e.place;
  const root = useRef<T.Group>(null), face = useRef<T.Group>(null), cushions = useRef<T.Group>(null);
  const hints = useRef<T.Group>(null), arch = useRef<T.Mesh>(null);
  const art = useMemo(() => ({
    cloud: sleepyPuff(), asleep: puffEyes(false), awake: puffEyes(true), rainbow: rainbowArch(),
    pads: colours.map(pillow), cues: [0, 1, 2, 3].map(makeJumpCue), hits: pads.map(() => -Infinity)
  }), []);
  useEffect(() => () => {
    for (const model of [art.cloud, art.asleep, art.awake, art.rainbow, ...art.pads]) model.dispose();
    art.cues.forEach((c) => c.map.dispose());
  }, [art]);
  useGameFrame((_, dt) => {
    const puff = face.current;
    if (!root.current || !puff || !hints.current || !arch.current || !cushions.current) return;
    root.current.visible = e.phase === 'invited' || e.phase === 'active' || e.phase === 'celebrating';
    if (!root.current.visible || !dt) return;
    const t = gameClock.time;
    for (const cue of hints.current.children) cue.visible = false;
    for (const p of players.values()) {
      if (e.phase === 'celebrating' || !e.can(p) || !canBoard(p) || p.position.y > 1.65) continue;
      const { slot, position: at } = p;
      const i = pads.findIndex(([dx, dz]) => Math.hypot(at.x - x - dx, at.z - z - dz) < 1.89 + 0.25 * assistance(slot));
      if (i < 0 || (e.step & (1 << i))) continue;
      // Observe a real take-off, leaving the normal jump and its assist buffer
      // to the player controller. Walking across a cushion never launches a child.
      if (!p.jumpedAt || gameNow() - p.jumpedAt > 70) {
        const cue = hints.current.children[slot];
        cue.visible = true;
        cue.layers.set(hintLayer(slot));
        cue.position.set(at.x, at.y + 1.85, at.z);
        art.cues[slot].paint(p.source as SourceId, slot);
        continue;
      }
      if (!e.start(p)) continue;
      e.step |= 1 << i;
      art.hits[i] = t;
      p.hop(10.7);
      playBoing(at, 0.85 + i * 0.3);
      ring([at.x, 0.45, at.z], { color: colours[i], radius: 2.8 });
      emit('star', at, { color: colours[i], up: 4, count: 10 });
      if (e.step === 7) {
        e.finish();
        playSneeze(puff.position);
      }
    }

    const won = e.phase === 'celebrating', sneeze = e.age - SNEEZE_AT;
    const awake = won && sneeze >= 0;
    const recoil = awake ? Math.sin(Math.PI * Math.min(1, sneeze / 0.54)) : 0;
    puff.position.y = 2.69 + 0.16 * Math.sin(t * 2) + 0.53 * recoil;
    puff.rotation.z = won && !awake ? 0.11 * Math.sin(e.age * 22) : 0.046 * Math.sin(t * 2.2);
    puff.rotation.x = recoil * 0.47;
    puff.children[1].visible = !awake;
    puff.children[2].visible = awake;
    const covered = inFrontOfAnimal(x, z - 5, 3);
    for (const mesh of puff.children) {
      const mat = (mesh as T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>).material;
      mat.opacity = T.MathUtils.damp(mat.opacity, covered ? 0.16 : 1, 10, dt);
      mat.depthWrite = mat.opacity > 0.98;
    }
    cushions.current.children.forEach((pad, i) => {
      const [bed, up, spark] = pad.children;
      const lifted = !!(e.step & (1 << i));
      const age = t - art.hits[i];
      bed.scale.y = lifted ? 0.32 + 0.48 * Math.exp(-5 * age) : 0.6 + 0.105 * Math.sin(4 * t + i);
      up.visible = !lifted;
      up.position.y = 0.84 + 0.31 * Math.sin(5 * t + i);
      spark.visible = lifted && age < 0.72;
      if (spark.visible) {
        const u = age / 0.72;
        spark.position.set(-pads[i][0] * u, 0.62 + 1.94 * u + 2.1 * Math.sin(Math.PI * u), -(pads[i][1] + 3.75) * u);
      }
    });
    arch.current.visible = awake;
    if (!awake) return;
    arch.current.scale.setScalar(T.MathUtils.smoothstep(sneeze, 0, 0.67));
    if (sneeze < dt) {
      playTwinkle(puff.position);
      emit('chunk', [x, 2.57, z - 3.6], { color: rainbow, count: 54, up: 6, speed: 5, dir: [0, 0, 5], gravity: 7 });
    }
    if (Math.floor(sneeze * 10) !== Math.floor((sneeze - dt) * 10))
      emit('star', [x, 5, z - 1], { color: rainbow, count: 4, spread: 6, up: -1, gravity: 3, size: 0.22 });
  });
  return (
    <group ref={root} name="De regenboogwolk" visible={false}>
      <mesh ref={arch} geometry={art.rainbow} position={[x, 0.2, z - 6.7]} visible={false}>
        <meshBasicMaterial vertexColors />
      </mesh>
      <group ref={face} position={[x, 2.69, z - 5]}>
        <mesh geometry={art.cloud}><meshLambertMaterial vertexColors transparent /></mesh>
        <mesh geometry={art.asleep}><meshLambertMaterial vertexColors transparent /></mesh>
        <mesh geometry={art.awake}><meshLambertMaterial vertexColors transparent /></mesh>
      </group>
      <group ref={cushions}>
        {pads.map(([dx, dz], i) => (
          <group key={i} position={[x + dx, 0, z + dz]}>
            <mesh geometry={art.pads[i]}><meshLambertMaterial vertexColors /></mesh>
            <mesh>
              <coneGeometry args={[0.38, 0.62, 6]} /><meshBasicMaterial color={colours[i]} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.38, 12, 8]} /><meshBasicMaterial color={colours[i]} />
            </mesh>
          </group>
        ))}
      </group>
      <group ref={hints}>
        {art.cues.map((cue, i) => (
          <LabelSprite key={i} scale={[2.22, 1.11, 1]} renderOrder={22}>
            <spriteMaterial map={cue.map} depthTest={false} depthWrite={false} />
          </LabelSprite>
        ))}
      </group>
    </group>
  );
}
