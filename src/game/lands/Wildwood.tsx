import { useForestSight } from './forest-sight';
import { MoonCaps } from '../night/Decorations';
import { WildwoodCanopy } from './WildwoodCanopy';
import { Fireflies } from './Fireflies';
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import { useMemo, useRef } from 'react';
import * as T from 'three';
import { playBell, playCheep, playXylo } from '../audio';
import { gameClock, useGameFrame } from '../clock';
import { burstConfetti, emit, ring } from '../fx';
import { getInput, type SourceId } from '../input';
import { players, canBoard } from '../runtime';
import { discover } from '../village/book';
import { useGame } from '../store';
import { inFrontOfAnimal } from '../world/seeThrough';
import { trees, caps, pitch, length, woodland, tree, fox, platforms, lookout } from './wildwood-art';

function fade(obj: T.Object3D, hidden: boolean, dt: number) {
  const mat = (obj as T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>).material;
  mat.opacity = T.MathUtils.damp(mat.opacity, hidden ? 0.17 : 1, 10, dt);
  mat.depthWrite = mat.opacity > 0.98;
}

export function Wildwood() {
  const art = useMemo(() => ({ grove: woodland(), trees: [0, 1, 2].map(tree), fox: fox(), deck: platforms(), hut: lookout() }), []);
  const forest = useRef<T.Group>(null),
    lights = useRef<T.Group>(null),
    camp = useRef<T.Group>(null),
    prize = useRef<T.Group>(null);
  const sight = useForestSight();
  const state = useMemo(() => ({ lit: new Set<number>(), won: false, dance: 0, bell: false }), []);
  useGameFrame((_, dt) => {
    if (!dt || !forest.current || !lights.current || !prize.current || !camp.current) return;
    const t = gameClock.time;
    forest.current.children.forEach((mesh, i) => {
      const [x, z] = trees[i];
      fade(mesh, inFrontOfAnimal(x, z + 3.5, 5), dt);
    });
    let nearBell = false;
    for (const p of players.values()) {
      if (p.asleep) continue;
      const { x, y, z } = p.position;
      if (p.bot || !canBoard(p) || useGame.getState().players.some((child) => child.slot === p.slot && child.picking)) continue;
      if (Math.hypot(x - 28, z - 24) < 9 && getInput(p.source as SourceId).pressed.noise) {
        state.dance = t + 3;
        playCheep(p.position);
        emit('heart', [28, 2, 24], { count: 12, up: 3 });
      }
      if(Math.hypot(x-28,z-24)<9&&p.jumpedAt>0&&Math.abs(t*1000-p.jumpedAt)<40)state.dance=t+1.3;
      if (!p.grounded) continue;
      // Friends can light separate caps, and a fall never clears a note.
      caps.forEach(([cx, cz], i) => {
        if (state.lit.has(i) || Math.hypot(x - cx, z - cz) > 1.95 || y < i + 1.1 || y > i + 2.35) return;
        state.lit.add(i);
        lights.current!.children[i].visible = true;
        playXylo(i, p.position);
        ring(p.position, { color: '#ffdc4c', radius: 2.5 });
        emit('star', p.position, { count: 12, up: 3 });
      });
      if (y > 6 && Math.hypot(x + 11, z + 16) < 2.6) {
        nearBell = true;
        if (!state.bell) playBell(p.position);
        discover('forest',p.slot);
        if (!state.won && state.lit.size === caps.length) {
          state.won = true;
          prize.current.visible = true;
          burstConfetti(p.position, 50, 5);
          playXylo(7, p.position);
        }
      }
    }
    state.bell = nearBell;
    prize.current.rotation.y = t;
    prize.current.position.y = 12.8 + Math.sin(3 * t) * 0.3;
    camp.current.children.forEach((mesh, i) => {
      if (i === 0) {
        mesh.scale.y = 1 + 0.14 * Math.sin(10 * t);
        return;
      }
      const next = state.dance > t ? Math.max(0, Math.sin(t * 9 + i * 2)) : 0;
      if (mesh.position.y <= 0 && next > 0) playXylo(i * 2, mesh.position);
      mesh.position.y = next;
      mesh.rotation.z = next * 0.23;
    });
  });
  return (
    <>
      <WildwoodCanopy />
      <MoonCaps />
      <Fireflies />
      <mesh geometry={art.grove} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group ref={forest}>
        {trees.map(([x, z], i) => (
          <mesh key={i} position={[x, 0, z]} geometry={art.trees[i % 3]}>
            <meshLambertMaterial transparent vertexColors />
          </mesh>
        ))}
      </group>
      <mesh name="wildwood-ramp" geometry={art.deck} receiveShadow>
        <meshLambertMaterial vertexColors onBeforeCompile={sight} />
      </mesh>
      <mesh geometry={art.hut}>
        <meshLambertMaterial vertexColors onBeforeCompile={sight} />
      </mesh>
      <group ref={lights}>
        {caps.map(([x, z], i) => (
          <mesh key={i} visible={false} position={[x, i + 1.04, z]} rotation={[-Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.8, 0.07, 6, 24]} />
            <meshBasicMaterial color="#ffec49" />
          </mesh>
        ))}
      </group>
      <group ref={prize} name="wildwood-acorn" visible={false} position={[-11, 13, -16]}>
        <mesh scale={[0.82, 1, 0.82]}>
          <sphereGeometry args={[1, 14, 10]} />
          <meshStandardMaterial color="#ffc22f" emissive="#af5800" />
        </mesh>
        <mesh position={[0, 0.52, 0]} scale={[1, 0.57, 1]}>
          <sphereGeometry args={[1, 14, 10]} />
          <meshLambertMaterial color="#ab5f24" />
        </mesh>
        <mesh position={[0.14, 1.1, 0]} rotation={[0, 0, -0.35]}>
          <cylinderGeometry args={[0.12, 0.15, 0.8]} />
          <meshLambertMaterial color="#6d4624" />
        </mesh>
      </group>
      <group name="wildwood-camp" ref={camp}>
        <group position={[28, 0.42, 24]}>
          {[-1, 0, 1].map((s) => (
            <mesh key={s} position={[s * 0.45, 0.67, 0]} rotation={[0, 0, -s * 0.35]}>
              <coneGeometry args={[0.57, s === 0 ? 2.45 : 1.75, 8]} />
              <meshBasicMaterial color={s === 0 ? '#ffe75c' : '#ff8333'} />
            </mesh>
          ))}
        </group>
        {[-1, 0, 1].map((s) => (
          <mesh key={s} position={[28 + s * 3, 0, 20 + Math.abs(s) * 1.7]} rotation={[0, -s * 0.73, 0]} geometry={art.fox}>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <RigidBody type="fixed" colliders={false}>
        {trees.map(([x, z], i) => (
          <CylinderCollider key={i} args={[3, 0.8]} position={[x, 3, z]} />
        ))}
        {caps.map(([x, z], i) => (
          <CylinderCollider key={i} args={[(i + 1) / 2, 1.8]} position={[x, (i + 1) / 2, z]} />
        ))}
        <CuboidCollider args={[5, 0.23, 4]} position={[-11, 5.77, -18]} />
        <CuboidCollider
          args={[2.5, 0.17, length / 2 + 0.035]}
          rotation={[pitch, 0, 0]}
          position={[-11, 3 - 0.17 * Math.cos(pitch), -4 - 0.17 * Math.sin(pitch)]}
        />
        {[-1, 1].map(s => (
          <CuboidCollider key={'ramp' + s} rotation={[pitch, 0, 0]}
            position={[-11 + s * 2.42, 3.4, -4]} args={[0.08, 0.43, length / 2]} />
        ))}
        {[-1, 1].map((s) => (
          <CuboidCollider key={s} args={[0.5, 0.46, 3]} position={[28 + 5 * s, 0.46, 24]} />
        ))}
      </RigidBody>
    </>
  );
}
