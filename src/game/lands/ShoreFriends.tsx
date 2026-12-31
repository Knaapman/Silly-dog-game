import { LabelSprite } from '../nameplates';
import { useEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { assistance } from '../assist';
import { playCheep, playCrack, playSlideWhistle, playXylo } from '../audio';
import { gameClock, gameNow, useGameFrame } from '../clock';
import { burstConfetti, emit, ring } from '../fx';
import type { SourceId } from '../input';
import { makeCue, makeJumpCue } from '../noiseCue';
import { take } from '../play/Interactions';
import { useVisibleParkEvent } from '../play/ParkEvents';
import type { ParkRound } from '../play/park-rounds';
import { canBoard, players } from '../runtime';
import { hintLayer } from '../views';
import { friends, tints } from './shore-friends';

// Each spot has its own bit in the round, so siblings can approach from
// opposite ends and the order survives a map trip or streaming reload.
const all = 0b111;
const melody = [0, 2, 4, 7, 4, 2, 0, 4, 5, 4, 2, 0, 2, 4, 7];
const snow = ['#b2ecff', '#ffffff', '#72caff'];

function slide(body: T.Object3D, i: number, x: number, z: number, age: number) {
  // Ease down onto the belly, skate one loop and pop back onto both feet.
  const down = T.MathUtils.smoothstep(age, 0.32, 0.95) * (1 - T.MathUtils.smoothstep(age, 3.75, 4.26));
  const angle = 2 * Math.PI * ((i - 1) / 3 + T.MathUtils.smoothstep(age, 0.6, 4.12));
  const f = T.MathUtils.smoothstep(age, 0.28, 1.24);
  const hop = Math.sin(Math.PI * Math.min(1, age / 0.82)) + Math.sin(Math.PI * T.MathUtils.smoothstep(age, 3.72, 4.62));
  body.position.set(T.MathUtils.lerp(x, 3.46 * Math.sin(angle), f), 0.12 + down * 0.64 + hop * 1.4,
    T.MathUtils.lerp(z, -0.5 - 2.22 * Math.cos(angle), f));
  body.rotation.set(1.34 * down, down * (Math.PI / 2 - angle), 0.17 * Math.sin(age * 8 + i), 'YXZ');
}

export function ShoreFriends({ kind }: { kind: 'crab' | 'penguin' }) {
  const e = useVisibleParkEvent(kind);
  return e ? <Trio e={e} /> : null;
}

function Trio({ e }: { e: ParkRound }) {
  const band = e.id === 'crab';
  const { x, z } = e.place;
  const root = useRef<T.Group>(null), hints = useRef<T.Group>(null);
  const art = useMemo(() => friends(band), [band]);
  const cues = useMemo(() => Array.from({ length: 4 }, () => band ? makeCue() : makeJumpCue()), [band]);
  const notes = useMemo(() => ({
    hit: [-10, -10, -10], pad: [-1, -1, -1, -1], jumped: [0, 0, 0, 0], beat: -1, spray: 0,
    targets: tints.map((_, i) => new T.Vector3(x + (i - 1) * (band ? 3.15 : 3.65), 0.21, z - (i === 1 ? (band ? 0.5 : 1.5) : 0)))
  }), [band, x, z]);
  useEffect(() => () => {
    for (const geo of [art.arm, ...art.bodies, ...art.pads, ...art.marks]) geo.dispose();
    cues.forEach((c) => c.map.dispose());
  }, [art, cues]);

  useGameFrame((_, dt) => {
    if (!root.current || !hints.current) return;
    const party = e.phase === 'celebrating';
    root.current.visible = party || e.phase === 'invited' || e.phase === 'active';
    if (!root.current.visible || !dt) return;
    const t = gameClock.time;
    const buttons = hints.current.children;
    for (const c of buttons) c.visible = false;
    if (party) {
      const beat = Math.floor(e.age / 0.31);
      if (beat !== notes.beat && players.size) {
        notes.beat = beat;
        if (band && beat < melody.length) {
          notes.hit[beat % 3] = t;
          playXylo(melody[beat], notes.targets[beat % 3], 0.8);
        }
        if (!band && beat === 2) playSlideWhistle('down', notes.targets[1]);
        if (!band && beat === 13) playCheep(notes.targets[1]);
      }
    } else {
      notes.beat = -1;
      for (const p of players.values()) {
        const slot = p.slot, pos = p.position;
        if (!e.can(p) || !canBoard(p)) {
          notes.pad[slot] = -1;
          continue;
        }
        const reach = (band ? 1.49 : 2.21) + 0.45 * assistance(slot);
        let nearest = -1, distance = reach;
        for (const [i, goal] of notes.targets.entries()) {
          if (!band && (e.step & (1 << i))) continue;
          const d = Math.hypot(pos.x - goal.x, pos.z - goal.z);
          if (d < distance) {
            distance = d;
            nearest = i;
          }
        }
        const before = notes.pad[slot];
        if (nearest < 0 || pos.y > p.size * 0.55 + 0.76) {
          notes.pad[slot] = -1;
          continue;
        }
        notes.pad[slot] = nearest;
        const join = band && !e.helpers.has(slot);
        if (join || (!band && p.grounded)) {
          const button = buttons[slot];
          button.visible = true;
          // Leave each penguin's face visible when approaching from the front.
          const side = band ? 0 : (pos.x > notes.targets[nearest].x ? 1.12 : -1.12);
          button.position.set(pos.x - x + side, pos.y + 2.04, pos.z - z);
          button.layers.set(hintLayer(slot));
          cues[slot].paint(p.source as SourceId, slot);
        }
        if (band) {
          if (join ? !take(p, 'noise') : before === nearest) continue;
        } else {
          // Observe the actual jump. Never claim the jump button or redirect a child.
          if (!p.jumpedAt || p.jumpedAt === notes.jumped[slot] || gameNow() - p.jumpedAt > 110) continue;
          notes.jumped[slot] = p.jumpedAt;
        }
        if (!e.start(p)) continue;
        buttons[slot].visible = false;
        notes.hit[nearest] = t;
        e.step |= 1 << nearest;
        const at = notes.targets[nearest];
        ring(at, { color: tints[nearest], radius: 2.05 });
        if (band) playXylo(1 + 2 * nearest, at);
        else {
          playCrack(at);
          playCheep(at);
        }
        emit(band ? 'star' : 'chunk', at, { color: band ? tints[nearest] : snow, count: band ? 9 : 22, up: 5, speed: 2.6 });
        if (e.step === all) {
          burstConfetti([x, 2.6, z - 1.7], 47, 5);
          e.finish();
          break;
        }
      }
    }
    const spray = !band && party && e.age > 1 && e.age < 3.85 && players.size && t >= notes.spray;
    if (spray) notes.spray = t + 0.135;
    notes.targets.forEach((at, i) => {
      const [body, pad, mark, light] = root.current!.children[i].children;
      const done = (e.step & (1 << i)) !== 0;
      const elapsed = t - notes.hit[i];
      const kick = Math.sin(Math.PI * Math.min(1, elapsed / 0.62));
      const pulse = Math.sin(t * 4 + i);
      const dx = at.x - x, dz = at.z - z;
      const dance = done ? 0.18 * Math.abs(Math.sin(t * 6 + i)) : 0;
      if (party && !band) {
        slide(body, i, dx, dz, e.age);
        if (spray) emit('puff', [x + body.position.x, 0.39, z + body.position.z],
          { color: snow, count: 2, life: 0.45, speed: 0.75, up: 1.5 });
      } else {
        body.position.set(dx, 0.1 + dance + kick * 1.03, dz - (band ? 2.46 : 0));
        body.rotation.set(0, 0.16 * pulse, pulse * (done ? 0.16 : 0.05));
      }
      for (let j = 1; j < body.children.length; j++) {
        const hand = body.children[j];
        hand.rotation.z = Math.sign(hand.scale.x) * (0.25 * pulse + kick * 0.64 + (done ? 0.27 : 0));
      }
      pad.visible = band || !done;
      pad.position.set(dx, band ? -kick * 0.067 : 0, dz);
      light.visible = !party && !done;
      light.position.set(dx, 0.124, dz);
      light.scale.setScalar(1 + 0.044 * pulse);
      mark.visible = band || !done;
      mark.position.set(dx, (band ? 2.29 + kick : 2.93) + 0.19 * pulse, dz - (band ? 2.46 : 0));
      mark.rotation.z = band ? 0.19 * pulse : 0;
      mark.scale.setScalar(1 + kick * 0.55);
    });
  }, -2);
  return (
    <group ref={root} position={[x, 0, z]} name={band ? 'Krabbenband' : 'IJsfeest'} visible={false}>
      {tints.map((color, i) => (
        <group key={i}>
          <group>
            <mesh geometry={art.bodies[i]} castShadow><meshLambertMaterial vertexColors /></mesh>
            {[-1, 1].map((d) => (
              <mesh key={d} geometry={art.arm} position={[d * 0.66, band ? 0.63 : 1, 0]} scale-x={d}>
                <meshLambertMaterial vertexColors />
              </mesh>
            ))}
          </group>
          <mesh geometry={art.pads[band ? i : 0]}>
            <meshLambertMaterial vertexColors transparent={!band} opacity={band ? 1 : 0.74} depthWrite={band} />
          </mesh>
          <mesh geometry={art.marks[band ? i : 0]}><meshBasicMaterial vertexColors /></mesh>
          <mesh rotation-x={-Math.PI / 2}>
            <ringGeometry args={band ? [1.32, 1.46, 28] : [1.51, 1.67, 28]} />
            <meshBasicMaterial color={color} />
          </mesh>
        </group>
      ))}
      <group ref={hints}>
        {cues.map((cue, i) => (
          <LabelSprite key={i} visible={false} scale={band ? 1.16 : [2.28, 1.14, 1]}>
            <spriteMaterial map={cue.map} depthTest={false} transparent depthWrite={false} />
          </LabelSprite>
        ))}
      </group>
      {!band && <mesh position={[0, 0.058, -0.51]} scale={[5.8, 0.043, 4.16]} receiveShadow>
        <sphereGeometry args={[1, 36, 10]} /><meshLambertMaterial color="#81dcf8" />
      </mesh>}
    </group>
  );
}
