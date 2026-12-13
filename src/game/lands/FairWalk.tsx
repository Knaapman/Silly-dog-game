import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { useMemo, useRef } from 'react';
import * as T from 'three';
import { gameNow, useGameFrame } from '../clock';
import { getInput, type SourceId } from '../input';
import { playChomp, playCheer, playGiggle, playTwinkle, playXylo } from '../audio';
import { burstConfetti, emit, ring } from '../fx';
import { canBoard, players, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { picnicCue } from '../village/market-models';
import { useSeeThrough } from '../world/seeThrough';
import { colours, shootingStar } from './fair-art';
import { ghost, marketStall, mazeFrame, mirrors, pathways, stage, theatre, walls } from './fair-plaza';

const walking = (p: PlayerRuntime) =>
  !p.bot && !p.asleep && canBoard(p) && useGame.getState().players.some((child) => child.slot === p.slot && !child.picking);
const near = (x: number, z: number, r: number) =>
  [...players.values()].filter((p) => Math.hypot(p.position.x - x, p.position.z - z) < r && walking(p));

// Every little ghost wakes up when a child visits its window. Sing into
// the horn to turn the three individual notes into a shared dance.
function GhostHouse() {
  const hall = useMemo(theatre, []);
  const trio = useMemo(() => ['#ffb3d5', '#faf2ff', '#55ffdf'].map(ghost), []);
  const cue = useMemo(picnicCue, []);
  const backing = useRef<T.Mesh>(null);
  const dolls = useRef<T.Group>(null);
  const horn = useRef<T.Mesh>(null);
  const lit = useRef([false, false, false]);
  const dance = useRef(0);
  useSeeThrough(backing, -27, 15, 9, 0.163);
  useGameFrame((_, dt) => {
    if (!dt || !dolls.current || !horn.current) return;
    const t = gameNow() / 1000;
    if (dance.current && t > dance.current + 6) {
      dance.current = 0;
      lit.current.fill(false);
    }
    const visitors = near(-27, 17, 7.85).filter((p) => p.position.y > 3.1 && Math.abs(p.position.z - 17) < 3.54);
    const sing = visitors.some((p) => getInput(p.source as SourceId).pressed.noise);
    horn.current.visible = !!visitors.length && !dance.current;
    horn.current.position.set(-27, 6.83 + 0.18 * Math.sin(t * 5), 16.7);
    dolls.current.children.forEach((g, i) => {
      const x = -27 + (i - 1) * 3.94;
      if (!lit.current[i] && visitors.some((p) => Math.abs(p.position.x - x) < 1.76)) {
        lit.current[i] = true;
        playXylo([0, 2, 4][i], g.position);
        emit('star', [x, 5.6, 16.3], { count: 8, up: 3, color: colours });
      }
      const a = lit.current[i] || !!dance.current;
      const pulse = dance.current ? Math.abs(Math.sin(t * 5 + i)) : 0;
      g.position.set(
        x + Math.sin(t * 2 + i) * (dance.current ? 1 : 0.13),
        5.05 + Math.cos(t * 2.7 + i) * 0.14 + pulse * 1.63,
        16.09 + pulse * 0.78
      );
      g.rotation.z = Math.sin(t * (a ? 5 : 1.9) + i) * (a ? 0.43 : 0.14);
      g.scale.setScalar(a ? 1 : 0.68);
    });
    if (!dance.current && (sing || lit.current.every(Boolean))) {
      dance.current = t;
      playGiggle([-27, 5, 16], 0.88);
      burstConfetti([-27, 6.02, 16.8], 30, 5);
    }
  });
  return (
    <>
      <mesh ref={backing} geometry={hall} castShadow receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group ref={dolls} name="Spokenkoor">
        {trio.map((model, i) => (
          <mesh key={i} geometry={model} castShadow>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <mesh geometry={cue} ref={horn} visible={false} rotation-x={-0.51}>
        <meshBasicMaterial vertexColors />
      </mesh>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider position={[-27, 5.13, 14.6]} args={[7.86, 2.1, 0.64]} />
        {stage.map(({ pos, size, pitch }, i) => (
          <CuboidCollider key={i} position={pos} rotation={[pitch, 0, 0]} args={[size[0] / 2, size[1] / 2, size[2] / 2]} />
        ))}
      </RigidBody>
    </>
  );
}

// A flattened, animated reflection in the glass. Reuse the character's actual
// geometry, without rendering another camera for every pane in split-screen.
type Portrait = { root: T.Object3D; key: string; links: [T.Object3D, T.Object3D][] };
function reflection(source: T.Object3D, key: string): Portrait {
  const links: Portrait['links'] = [];
  function copy(o: T.Object3D): T.Object3D {
    const c = o instanceof T.Mesh ? new T.Mesh(o.geometry, o.material) : new T.Group();
    c.castShadow = false;
    links.push([o, c]);
    for (const child of o.children) c.add(copy(child));
    return c;
  }
  return { root: copy(source), key, links };
}
function LookingGlass() {
  const frames = useMemo(mazeFrame, []);
  const star = useMemo(shootingStar, []);
  const images = useRef<T.Group>(null);
  const orbs = useRef<T.Group>(null);
  const game = useMemo(() => ({ portraits: new Map<number, Portrait>(), lit: new Set<number>(), cheer: 0 }), []);
  useGameFrame(({ scene }, dt) => {
    if (!dt || !images.current || !orbs.current) return;
    const now = gameNow();
    if (game.cheer && now > game.cheer + 6800) {
      game.cheer = 0;
      game.lit.clear();
    }
    for (const g of images.current.children) g.visible = false;
    for (const p of players.values()) {
      const { x, y, z } = p.position;
      if (x < 11 || x > 37 || z < 13 || z > 34 || !walking(p)) continue;
      const i = mirrors.findIndex((w) => z > w.z && z < w.z + 4.8 && Math.abs(w.x - x) < 8.88);
      if (i < 0) continue;
      const child = useGame.getState().players.find((a) => a.slot === p.slot);
      if (!child) continue;
      const screen = images.current.children[p.slot];
      const key = [child.joinedAt, child.species, child.coat, child.hat].join(':');
      let shape = game.portraits.get(p.slot);
      if (!shape || shape.key !== key || !shape.links[0][0].parent) {
        const src = scene.getObjectByName('avatar-' + p.slot);
        if (!src) continue;
        shape = reflection(src, key);
        game.portraits.set(p.slot, shape);
        screen.clear();
        screen.add(shape.root);
      }
      for (const [a, b] of shape.links) {
        b.position.copy(a.position);
        b.quaternion.copy(a.quaternion);
        b.scale.copy(a.scale);
        b.visible = a.visible;
      }
      const tall = i % 2 === 0;
      screen.visible = true;
      screen.position.set(x, 0.31 + Math.min(0.91, y) * (tall ? 1.13 : 0.76), mirrors[i].z + 0.232);
      screen.scale.set(tall ? 0.77 : 1.125, tall ? 1.12 : 0.72, -0.083);
    }
    orbs.current.children.forEach((g, i) => {
      const w = mirrors[i];
      if (!game.lit.has(i) && near(w.starX, w.z, 1.56).length) {
        game.lit.add(i);
        playXylo([0, 2, 4, 7][game.lit.size - 1], [w.starX, 1, w.z]);
        ring([w.starX, 0.21, w.z], { color: '#fffab7', radius: 1.8 });
        if (game.lit.size === mirrors.length) {
          game.cheer = now;
          playCheer();
          for (const m of mirrors) burstConfetti([m.starX, 2, m.z], 20, 4);
        }
      }
      g.position.set(w.starX, game.lit.has(i) ? 0.41 : 1.12 + 0.162 * Math.sin(now * 0.004 + i), w.z);
      g.rotation.x = game.lit.has(i) ? -1.42 : -0.25;
      g.rotation.z = game.cheer ? now * 0.006 : 0.18 * Math.cos(i + now * 0.004);
      g.scale.setScalar(game.lit.has(i) ? 1.73 : 1.31);
    });
  });
  return (
    <>
      <mesh geometry={frames} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <RigidBody type="fixed" colliders={false}>
        {walls.map(({ x, z, w, d }, i) => (
          <CuboidCollider key={i} position={[x, 1.23, z]} args={[w / 2, 1.23, d / 2]} />
        ))}
      </RigidBody>
      {walls.map(({ x, z, w, d }, i) => (
        <mesh key={i} position={[x, 1.35, z]}>
          <boxGeometry args={[w, 2.19, d]} />
          <meshBasicMaterial color={i % 2 ? '#74d7ff' : '#55efff'} transparent opacity={0.32} depthWrite={false} />
        </mesh>
      ))}
      <group ref={images} name="Lachspiegels" dispose={null}>
        {[0, 1, 2, 3].map((i) => (
          <group key={i} />
        ))}
      </group>
      <group ref={orbs} name="Spiegelsterren">
        {mirrors.map((_, i) => (
          <mesh key={i} geometry={star}>
            <meshBasicMaterial vertexColors />
          </mesh>
        ))}
      </group>
    </>
  );
}

function Stall({ x }: { x: number }) {
  const model = useMemo(() => marketStall(x < 0), [x]);
  const tent = useRef<T.Mesh>(null);
  const guests = useMemo(() => new WeakSet<PlayerRuntime>(), []);
  const z = 6.9;
  useSeeThrough(tent, x, z, 3.55, 0.18);
  useGameFrame((_, dt) => {
    if (!dt) return;
    for (const p of players.values()) {
      const d = Math.hypot(p.position.x - x, p.position.z - z - 2.22);
      if (d > 3.9) guests.delete(p);
      if (d > 2.42 || p.position.y > 2.25 || guests.has(p) || !walking(p)) continue;
      guests.add(p);
      p.feed();
      playChomp(p.position);
      playTwinkle(p.position, x < 0 ? 1 : 1.3);
      emit(x < 0 ? 'heart' : 'star', p.position, { color: colours, count: 18, up: 4 });
    }
  });
  return (
    <>
      <mesh ref={tent} geometry={model} position={[x, 0, z]} castShadow receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[2.64, 0.731, 1.31]} position={[x, 0.731, z]} />
      </RigidBody>
    </>
  );
}
export function FairWalk() {
  const ground = useMemo(pathways, []);
  return (
    <>
      <mesh geometry={ground} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <Stall x={-33} />
      <Stall x={33} />
      <GhostHouse />
      <LookingGlass />
    </>
  );
}
