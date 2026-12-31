import { LabelSprite } from '../nameplates';
import { useEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { assistance } from '../assist';
import { playAnimalNoise, playBell, playTwinkle, playXylo } from '../audio';
import { gameClock, useGameFrame } from '../clock';
import { emit, ring } from '../fx';
import type { SourceId } from '../input';
import { makeCue } from '../noiseCue';
import { take } from '../play/Interactions';
import { useVisibleParkEvent } from '../play/ParkEvents';
import type { ParkRound } from '../play/park-rounds';
import { players, canBoard, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { hintLayer } from '../views';
import { arrow } from './farm-country';
import { firefly, flowerLamp, lampGlow, lantern } from './glow-art';

const lamps = [[-7, -4], [-2, -6.4], [3, -4]];
const colours = ['#ff75a1', '#fff343', '#53ffe1'];
const count = 24;

function uncoverChild(mesh: T.Object3D, x: number, z: number, dt: number) {
  let blocked = false;
  for (const p of players.values()) {
    if (p.position.y < 3 && Math.abs(p.position.x - x) < 1.12 && p.position.z > z - 3.8 && p.position.z < z + 0.6) {
      blocked = true;
      break;
    }
  }
  const mat = (mesh as T.Mesh<T.BufferGeometry, T.Material>).material;
  mat.opacity = T.MathUtils.damp(mat.opacity, blocked ? 0.22 : 1, 13, dt);
  mat.depthWrite = mat.opacity > 0.98;
}

export function Fireflies() {
  const e = useVisibleParkEvent('lights');
  return e ? <Lanterns e={e} /> : null;
}

function Lanterns({ e }: { e: ParkRound }) {
  const { x, z } = e.place;
  const root = useRef<T.Group>(null), guides = useRef<T.Group>(null), posts = useRef<T.Group>(null);
  const swarm = useRef<T.InstancedMesh>(null);
  const art = useMemo(() => ({
    flower: flowerLamp(), lamp: lantern(), glow: lampGlow(), bug: firefly(), arrow: arrow(),
    cues: Array.from({ length: 4 }, makeCue), insect: new T.Object3D(), helpers: [] as PlayerRuntime[]
  }), []);
  useEffect(() => () => {
    for (const resource of [art.flower, art.lamp, art.glow, art.bug, art.arrow]) resource.dispose();
    art.cues.forEach((c) => c.map.dispose());
  }, [art]);
  useGameFrame((_, dt) => {
    if (!root.current || !posts.current || !swarm.current || !guides.current) return;
    root.current.visible = e.phase === 'invited' || e.phase === 'active' || e.phase === 'celebrating';
    const t = gameClock.time, { helpers, insect } = art;
    helpers.length = 0;
    if (!root.current.visible || !dt) return;
    uncoverChild(root.current.children[0], x, z, dt);
    for (const pair of guides.current.children) for (const m of pair.children) m.visible = false;
    for (const p of players.values()) {
      if (e.phase === 'celebrating' || !e.can(p) || !canBoard(p)) continue;
      const { slot, position: at } = p;
      const [cue, pointer] = guides.current.children[slot].children;
      if (!e.helpers.has(slot)) {
        if (at.y > 2.8 || Math.hypot(at.x - x, at.z - z) > 3.5 + assistance(slot)) continue;
        if (!take(p, 'noise') || !e.start(p)) {
          cue.visible = true;
          cue.layers.set(hintLayer(slot));
          cue.position.set(at.x, at.y + 1.94, at.z);
          art.cues[slot].paint(p.source as SourceId, slot);
          continue;
        }
        const child = useGame.getState().players.find((c) => c.slot === slot);
        if (child) playAnimalNoise(child.species, at);
        playTwinkle(at);
        emit('star', at, { color: '#fff748', count: 10 });
      }
      if (Math.hypot(at.x - x, at.z - z) > 23) continue;
      helpers.push(p);
      let nearest = Infinity, yaw = 0;
      // One bit per lantern survives map travel. Two children can light two
      // different lanterns in the same frame without counting one twice.
      for (const [i, [lx, lz]] of lamps.entries()) {
        if (e.step & (1 << i)) continue;
        const d = Math.hypot(lx - at.x, lz - at.z);
        if (d < 2.3 + assistance(slot) && at.y < 3.1) {
          e.step |= 1 << i;
          playXylo(i * 2 + 2, at);
          ring([lx, 0.19, lz], { radius: 2.6, color: colours[i] });
          emit('star', [lx, 1.3, lz], { count: 16, color: colours[i], up: 4 });
          if (e.step === 7) {
            e.finish();
            playBell(at);
            emit('heart', [-2, 2, -6], { count: 24, spread: 5, up: 4 });
          }
        } else if (d < nearest) {
          nearest = d;
          yaw = Math.atan2(lx - at.x, lz - at.z);
        }
      }
      if (!Number.isFinite(nearest)) continue;
      pointer.visible = true;
      pointer.layers.set(hintLayer(slot));
      pointer.position.set(at.x + 2 * Math.sin(yaw), 0.2, at.z + 2 * Math.cos(yaw));
      pointer.rotation.y = yaw;
    }
    const won = e.phase === 'celebrating';
    guides.current.visible = !won;
    posts.current.children.forEach((post, i) => {
      const lit = !!(e.step & (1 << i));
      const [frame, glass, halo, glow] = post.children;
      uncoverChild(frame, post.position.x, post.position.z, dt);
      uncoverChild(glass, post.position.x, post.position.z, dt);
      (glass as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>).material.color.set(lit ? colours[i] : '#516580');
      halo.visible = !lit && e.phase === 'active';
      halo.scale.setScalar(1 + 0.14 * Math.sin(t * 4 + i));
      glow.visible = lit && (glass as T.Mesh<T.BufferGeometry, T.Material>).material.depthWrite;
      glow.scale.setScalar(3.6 + 0.48 * Math.sin(t * 5 + i));
      post.position.y = lit ? 0.35 + 0.22 * Math.sin(4 * t + i) : 0;
    });
    // Keep a few bugs at the flower for late arrivals. The rest travel in
    // little groups around the children and join into a glowing heart.
    for (let i = 0; i < count; i++) {
      const a = i * 2 * Math.PI / count;
      if (won) {
        const h = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
        insect.position.set(-2 + 3.1 * Math.sin(a) ** 3, 4.65 + h * 0.14, -7.1 + 0.23 * Math.cos(t * 3 + i));
      } else {
        const kid = i >= 4 && helpers.length ? helpers[i % helpers.length] : undefined;
        const phase = a * 5 + t * (i % 2 ? 1.8 : -1.6);
        const r = 1.35 + 0.42 * Math.sin(t + i);
        insect.position.set((kid?.position.x ?? x) + r * Math.sin(phase),
          (kid ? kid.position.y + 2.26 : 2.87) + 0.54 * Math.sin(t * 3 + a * 7), (kid?.position.z ?? z) + r * Math.cos(phase));
      }
      insect.scale.setScalar(0.82 + 0.19 * Math.sin(t * 5 + i));
      insect.rotation.z = 0.39 * Math.sin(11 * t + i);
      insect.updateMatrix();
      swarm.current.setMatrixAt(i, insect.matrix);
    }
    swarm.current.instanceMatrix.needsUpdate = true;
  }, -1);
  return (
    <group ref={root} name="Vuurvliegjes" visible={false}>
      <mesh geometry={art.flower} position={[x, 0, z]} castShadow><meshLambertMaterial vertexColors transparent /></mesh>
      <instancedMesh ref={swarm} args={[art.bug, undefined, count]} frustumCulled={false}>
        <meshBasicMaterial vertexColors />
      </instancedMesh>
      <group ref={posts}>
        {lamps.map(([lx, lz], i) => (
          <group key={i} position={[lx, 0, lz]}>
            <mesh geometry={art.lamp} castShadow><meshLambertMaterial vertexColors transparent /></mesh>
            <mesh position-y={0.88} scale={[0.54, 0.76, 0.54]}>
              <sphereGeometry args={[1, 12, 8]} /><meshBasicMaterial color="#516580" transparent />
            </mesh>
            <mesh rotation-x={Math.PI / 2} position-y={0.12}>
              <torusGeometry args={[1.46, 0.081, 7, 24]} /><meshBasicMaterial color={colours[i]} />
            </mesh>
            <sprite position={[0, 1, 0.7]}>
              <spriteMaterial map={art.glow} color={colours[i]} blending={T.AdditiveBlending} opacity={0.68} depthWrite={false} />
            </sprite>
          </group>
        ))}
      </group>
      <group ref={guides}>
        {art.cues.map((cue, i) => (
          <group key={i}>
            <LabelSprite scale={1.44} renderOrder={22}><spriteMaterial map={cue.map} depthTest={false} depthWrite={false} /></LabelSprite>
            <mesh geometry={art.arrow} scale={1.33}><meshLambertMaterial vertexColors /></mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
