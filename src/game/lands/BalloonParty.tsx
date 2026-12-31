import { LabelSprite } from '../nameplates';
import { useEffect, useMemo, useRef } from 'react';
import { Group, MathUtils, Vector3 } from 'three';
import { playBoing, playCheer, playWhoosh, playXylo } from '../audio';
import { gameClock, gameNow, useGameFrame } from '../clock';
import { burstConfetti, emit, ring } from '../fx';
import type { SourceId } from '../input';
import { makeJumpCue } from '../noiseCue';
import { useVisibleParkEvent } from '../play/ParkEvents';
import type { ParkRound } from '../play/park-rounds';
import { canBoard, players, type PlayerRuntime } from '../runtime';
import { hintLayer } from '../views';
import { balloonPup, bellows } from './balloon-art';

const notes = [0, 2, 4, 7];
const radius = 2.3;
const nozzle = new Vector3(-2.95, 0.26, -2.46);
const size = (step: number) => 0.54 + 0.206 * step;

export function BalloonParty() {
  const event = useVisibleParkEvent('balloons');
  return event ? <Pump event={event} /> : null;
}

function Pump({ event }: { event: ParkRound }) {
  const { x, z } = event.place;
  const root = useRef<Group>(null);
  const art = useMemo(() => ({
    ...balloonPup(), pad: bellows(), buttons: [0, 1, 2, 3].map(makeJumpCue)
  }), []);
  const state = useRef({
    jumping: new WeakSet<PlayerRuntime>(), last: -10, scale: size(event.step)
  });
  useEffect(() => () => {
    for (const mesh of [art.body, art.head, art.tail, art.pad]) mesh.dispose();
    art.buttons.forEach(b => b.map.dispose());
  }, [art]);

  useGameFrame((_, dt) => {
    if (!dt || !root.current) return;
    const [pad, dog, lamps, cues, hose] = root.current.children;
    const s = state.current, t = gameClock.time;
    for (const cue of cues.children) cue.visible = false;
    if (event.phase === 'invited' || event.phase === 'active') {
      for (const p of players.values()) {
        const distance = Math.hypot(p.position.x - x, p.position.z - z);
        if (distance > 10 || !event.can(p) || !canBoard(p)) {
          s.jumping.delete(p);
          continue;
        }
        // A child can jump onto the pump or jump in place. Count one landing
        // per flight, including when both children double-jump together.
        if (!p.grounded) {
          if (p.jumpedAt > 0 && gameNow() - p.jumpedAt < 160) s.jumping.add(p);
          continue;
        }
        const landed = s.jumping.delete(p);
        if (distance > radius) continue;
        if (landed && event.start(p) && event.step < notes.length) {
          s.last = t;
          playBoing(p.position, 0.82 + event.step * 0.21);
          playXylo(notes[event.step], p.position);
          event.step++;
          emit('star', p.position, { count: 8, color: ['#ffcc21', '#00eddf'], up: 4 });
          ring([x, 0.17, z], { color: '#fffcac', radius: 2.66 });
        }
        const cue = cues.children[p.slot];
        let above = 0;
        for (const q of players.values()) {
          if (q.slot < p.slot && cues.children[q.slot].visible && q.position.distanceTo(p.position) < 2.1) above++;
        }
        cue.visible = true;
        cue.layers.set(hintLayer(p.slot));
        cue.position.set(p.position.x - x, p.position.y + 2.09 * p.size + above * 1.13 + Math.sin(t * 5) * 0.12, p.position.z - z);
        art.buttons[p.slot].paint(p.source as SourceId, p.slot);
      }
      if (event.step === notes.length) {
        event.finish();
        playCheer();
        for (const p of players.values()) {
          if (event.helpers.has(p.slot) && event.can(p) && canBoard(p) && p.grounded && Math.hypot(p.position.x - x, p.position.z - z) < radius) {
            p.hop(11.4);
          }
        }
      }
    }

    const done = event.phase === 'celebrating', age = done ? event.age : 0;
    cues.visible = !done;
    const elapsed = t - s.last;
    const wobble = Math.exp(-4.3 * elapsed) * Math.sin(elapsed * 17);
    pad.scale.y = 1 - 0.63 * wobble;
    lamps.children.forEach((lamp, i) => {
      lamp.children[1].visible = event.step > i;
      lamp.scale.setScalar(i === event.step ? 1 + 0.16 * Math.sin(t * 5) : 1);
    });
    s.scale = MathUtils.damp(s.scale, size(event.step), 10, dt);
    const drift = MathUtils.smoothstep(age, 0.46, 3.5);
    const ascent = 1.36 * drift + 10 * MathUtils.smoothstep(age, 3.4, 5);
    dog.position.copy(nozzle);
    dog.position.y += ascent + 0.15 * Math.sin(2.9 * t);
    dog.position.x += drift * Math.sin(age * 2.75) * 0.8;
    dog.scale.setScalar(s.scale * (1 + 0.105 * wobble));
    dog.rotation.set(0.055 * Math.sin(t * 3), 0.93 + 0.19 * Math.sin(t * 2), 0.16 * wobble + drift * 0.12 * Math.sin(age * 5));
    dog.children[1].rotation.z = 0.17 * Math.sin(t * 3.6) + wobble * 0.33;
    dog.children[2].rotation.y = Math.sin(t * (done ? 17 : 9)) * 0.78;
    hose.visible = age < 0.6;
    if (done) {
      if (age >= 0.6 && age - dt < 0.6) playWhoosh([x, 1, z]);
      if (age >= 1.75 && age - dt < 1.75) {
        for (const side of [-1, 1]) burstConfetti([x + side * 2.1, 0.3, z], 42, 4);
      }
      for (const beat of [0.48, 1.8, 3.4]) {
        if (age >= beat && age - dt < beat) burstConfetti([x + dog.position.x, dog.position.y + 2.4, z + dog.position.z], 52, 5);
      }
    }
  });

  return (
    <group name="Ballonnenfeest" ref={root} position={[x, 0, z]}>
      <mesh geometry={art.pad} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group name="Ballonhond" position={nozzle}>
        <mesh geometry={art.body} castShadow>
          <meshPhongMaterial vertexColors shininess={60} specular="#e1a3cb" />
        </mesh>
        <mesh geometry={art.head} position={[0, 1.87, 0.98]} castShadow>
          <meshPhongMaterial vertexColors shininess={60} specular="#e1a3cb" />
        </mesh>
        <mesh geometry={art.tail} position={[0, 1.14, -0.91]} castShadow>
          <meshPhongMaterial vertexColors shininess={60} specular="#e1a3cb" />
        </mesh>
      </group>
      <group>
        {notes.map((n, i) => (
          <group key={n} position={[(i - 1.5) * 0.71, 0.3, 2.12]}>
            <mesh>
              <sphereGeometry args={[0.29, 12, 9]} />
              <meshLambertMaterial color="#37215d" />
            </mesh>
            <mesh position={[0, 0.12, 0.11]} visible={false}>
              <sphereGeometry args={[0.225, 12, 9]} />
              <meshBasicMaterial color="#fff13f" />
            </mesh>
          </group>
        ))}
      </group>
      <group>
        {art.buttons.map((b, i) => (
          <LabelSprite visible={false} key={i} scale={[2.22, 1.11, 1]} renderOrder={24}>
            <spriteMaterial map={b.map} depthTest={false} depthWrite={false} />
          </LabelSprite>
        ))}
      </group>
      <mesh position={[-2.2, 0.13, -1.78]} rotation={[Math.PI / 2, 0.87, 0, 'YXZ']}>
        <cylinderGeometry args={[0.114, 0.114, 2.18, 12]} />
        <meshLambertMaterial color="#299da8" />
      </mesh>
    </group>
  );
}
