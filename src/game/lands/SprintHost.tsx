import { fadeName, useNameplate } from '../nameplates';
import { useEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { playCheep, playGhost } from '../audio';
import { gameClock, useGameFrame } from '../clock';
import { playing } from '../play/Interactions';
import { players } from '../runtime';
import { hintLayer } from '../views';
import { crab } from './beach-art';
import type { Course, GameKind } from './courses';
import { head } from './dino-art';
import { musicNote, robotLimbs, speech, welcomeStage } from './sprint-host-art';
import type { Toys } from './sprint-toys';

function cast(game: GameKind, { target, extra, blue }: Toys) {
  switch (game) {
    case 'choir': return [target, extra, musicNote('#19ceff'), musicNote('#ff467b')];
    case 'flock': return [target, target, target];
    case 'hatch': return [target, head()];
    case 'tide': return [crab(), target];
    case 'robot': return [blue ?? target, extra, robotLimbs()];
    default: return [target, extra];
  }
}

// Each little pantomime uses the same toys as the actual course. It loops
// silently; only approaching the singers or chicks produces an audible call.
function demonstrate(game: GameKind, actors: T.Object3D[], time: number) {
  const [a, b] = actors;
  const beat = time % 3.6;
  const hop = (offset: number, duration: number) =>
    Math.sin(Math.PI * T.MathUtils.clamp((beat - offset) / duration, 0, 1));
  const sway = Math.sin(time * 4);
  switch (game) {
    case 'choir':
      for (let i = 0; i < 2; i++) {
        const ghost = actors[i], note = actors[i + 2], side = i ? 1 : -1;
        const age = beat - i * 0.65, singing = hop(i * 0.65, 0.62);
        ghost.position.set(side * 0.74, 0.1 + (0.34 + 0.17 * i) * singing + 0.08 * sway * side, 0);
        ghost.rotation.z = side * (0.12 + singing * 0.22) + 0.08 * sway;
        ghost.scale.set(0.94, 1 + 0.1 * singing, 1);
        note.visible = age > 0 && age < 1;
        note.position.set(side * (0.99 + age * 0.31), 1.64 + 0.9 * age, 0.28);
        note.rotation.z = side * 0.18 + 0.14 * sway;
        note.scale.setScalar(1.2 * hop(i * 0.65, 1));
      }
      break;
    case 'flock':
      actors.forEach((chick, i) => {
        const jump = hop(i * 0.28, 0.51);
        chick.position.set((i - 1) * 0.77, jump * 0.58, i === 1 ? 0.33 : -0.18);
        chick.rotation.z = 0.11 * Math.sin(time * 5 + i) + 0.2 * jump * (1 - i);
        chick.scale.setScalar(i === 1 ? 0.85 : 0.7);
      });
      break;
    case 'hatch': {
      const peek = T.MathUtils.smoothstep(beat, 0.7, 1.12) - T.MathUtils.smoothstep(beat, 2.77, 3.25);
      a.position.y = 0.09;
      a.scale.set(1, 1 - 0.55 * peek, 1);
      a.rotation.z = (1 - peek) * 0.19 * Math.sin(beat * 18);
      b.position.set(0, 0.75 + peek * 0.38 + 0.1 * sway, 0);
      b.scale.setScalar(0.58 * peek);
      b.visible = peek > 0;
      b.rotation.z = 0.17 * sway;
      break;
    }
    case 'robot': {
      const up = hop(0.1, 1.28);
      a.scale.setScalar(0.81);
      a.position.y = 0.28;
      b.scale.setScalar(0.8);
      b.position.set(0.57 * up, 1.21 + 0.64 * up, 0);
      b.rotation.z = 0.5 * up + 0.08 * sway;
      break;
    }
    case 'bowling': {
      const roll = T.MathUtils.smoothstep(beat, 0.17, 1.08);
      const tumble = T.MathUtils.smoothstep(beat, 0.9, 1.32) - T.MathUtils.smoothstep(beat, 2.05, 2.65);
      a.position.set(0.17, 0.13 + 0.22 * tumble, 0);
      a.rotation.z = -1.02 * tumble + 0.07 * sway;
      b.visible = beat < 1.22;
      b.scale.setScalar((0.16 + 0.26 * roll) * (1 - T.MathUtils.smoothstep(beat, 0.92, 1.22)));
      b.position.set(-1.41 + 1.4 * roll, 0.15 + 0.22 * roll, 0.45);
      b.rotation.z = -6 * roll;
      break;
    }
    case 'tide':
      a.position.set(-0.2 + 0.14 * sway, 0.18 * Math.abs(sway), 0);
      a.rotation.z = 0.14 * sway;
      b.position.set(0.94, 1.1 + 0.74 * hop(0.3, 1.17) + 0.18 * sway, 0.48);
      b.scale.setScalar(0.65);
      b.rotation.z = -0.34 * sway;
      break;
    case 'comets': {
      const catchStar = T.MathUtils.smoothstep(beat, 0, 1.5);
      a.position.set(0, 0.15 + 0.37 * hop(1.28, 0.7) + 0.09 * sway, 0);
      a.rotation.z = 0.19 * sway;
      b.position.set(-1.62 + 1.62 * catchStar, 1.93 - 1.41 * catchStar, 0.35);
      b.rotation.z = -0.79;
      b.scale.setScalar(0.58 * hop(0, 1.58));
      b.visible = beat < 1.58;
      break;
    }
  }
}

type Props = { course: Course; toys: Toys; running: Set<number> };

export const stageOffset = (x: number) => x < 0 ? -2.46 : 2.46;

export function SprintHost({ course, toys, running }: Props) {
  const { game } = course;
  const [x, , z, radius] = course.points[0];
  const stand = stageOffset(x);
  const stage = useMemo(() => welcomeStage(radius, stand), [radius, stand]);
  const banner = useMemo(() => speech(game), [game]);
  const models = useMemo(() => cast(game, toys), [game, toys]);
  const actors = useRef<T.Group>(null!);
  const invitation = useNameplate();
  const greeting = useRef({ near: false, last: -100, reply: false });
  useEffect(() => () => stage.dispose(), [stage]);
  useEffect(() => () => banner.map.dispose(), [banner]);
  useEffect(() => () => {
    const shared = new Set(Object.values(toys));
    for (const geo of models) if (!shared.has(geo)) geo.dispose();
  }, [models, toys]);

  useGameFrame((_, dt) => {
    const bubble = invitation.current, troupe = actors.current;
    if (!bubble || !troupe) return;
    const now = gameClock.time, hello = greeting.current;
    let distance = Infinity, face = 0, lift = 0;
    bubble.layers.disableAll();
    for (const p of players.values()) {
      if (!playing(p) || running.has(p.slot)) continue;
      const d = Math.hypot(p.position.x - x, p.position.z - z);
      if (d < 21) bubble.layers.enable(hintLayer(p.slot));
      // From behind the stage the player's button would cover the words.
      // Make room as they approach, before that button comes into view.
      const clearance = (z - p.position.z) * 0.54 + p.position.y - 0.55;
      lift = Math.max(lift, Math.min(1.75, clearance) * (1 - T.MathUtils.smoothstep(d, 3, 5)));
      if (d >= distance) continue;
      distance = d;
      face = T.MathUtils.clamp((p.position.x - x - stand) * 0.14, -0.52, 0.52);
    }
    bubble.visible = distance < 21;
    // The singers and chicks leap off their stage onto the course. A
    // sibling who hasn't joined yet can still watch the demonstration.
    if (game === 'choir' || game === 'flock') {
      for (const actor of troupe.children) actor.layers.mask = bubble.layers.mask;
    }
    if (distance > 14) hello.near = false;
    if (dt && !hello.near && distance < 10 && now - hello.last > 12) {
      hello.near = true;
      hello.last = now;
      hello.reply = game === 'choir';
      if (game === 'choir') playGhost(0, [x + stand - 0.62, 1.65, z]);
      if (game === 'flock') playCheep([x + stand, 1.5, z]);
    }
    const elapsed = now - hello.last;
    if (dt && hello.reply && elapsed >= 0.65) {
      hello.reply = false;
      if (distance < 14) playGhost(4, [x + stand + 0.62, 1.65, z]);
    }
    troupe.rotation.y = T.MathUtils.damp(troupe.rotation.y, face, 6, dt);
    demonstrate(game, troupe.children, elapsed);
    bubble.position.y = T.MathUtils.damp(bubble.position.y, 4.25 + lift + 0.078 * Math.sin(elapsed * 3), 14, dt);
    const height = 1.3 + 0.37 * T.MathUtils.smoothstep(distance, 5, 16);
    bubble.scale.set(height * banner.aspect, height, 1);
  });
  return (
    <group name="Sprint host" position={[x, 0, z]}>
      <mesh geometry={stage}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group ref={actors} position={[stand, 0.57, 0]}>
        {models.map((geometry, i) => (
          <mesh key={i} geometry={geometry}>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <sprite name="Speel mee" ref={invitation} onBeforeRender={fadeName} position={[stand * 0.77, 4.25, 0]} visible={false}>
        <spriteMaterial map={banner.map} transparent toneMapped={false} depthWrite={false} />
      </sprite>
    </group>
  );
}
