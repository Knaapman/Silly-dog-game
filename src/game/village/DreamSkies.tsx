import { DreamBubbles } from './DreamBubbles';
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import { useMemo, useRef } from 'react';
import * as T from 'three';
import { playWhoosh, playXylo } from '../audio';
import { gameClock, useGameFrame } from '../clock';
import { emit, ring } from '../fx';
import { DreamMount, fountain } from './DreamMount';
import { canBoard, players, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { useSeeThrough } from '../world/seeThrough';
import { getStarGeometry } from '../world/Stars';
import { rainbow } from './dream-sculpt';
import * as art from './dream-gardens';

function awake(p: PlayerRuntime) {
  return !p.bot && !p.asleep && useGame.getState().players.some((child) => child.slot === p.slot && !child.picking);
}
function islandsAndBridge() {
  return art.islands.map(([x, y, z, r], i) => {
    const d = i === 0 ? y : Math.min(0.76, y);
    return <CylinderCollider key={i} position={[x, y - d / 2, z]} args={[d / 2, r]} />;
  });
}
function CloudCastle() {
  const castle = useRef<T.Mesh>(null);
  const sky = useRef<T.Mesh>(null);
  const garden = useMemo(art.garden, []);
  const towers = useMemo(art.turrets, []);
  const stars = useMemo(art.canopy, []);
  const last = useRef(new WeakMap<PlayerRuntime, number>());
  useSeeThrough(castle, -34, -39, 8);
  useGameFrame((_, dt) => {
    if (!dt) return;
    const t = gameClock.time;
    if (sky.current) sky.current.position.y = 0.57 * Math.cos(t * 0.69);
    let obscured = 0;
    for (const p of players.values()) {
      if (!awake(p)) continue;
      const eye = p.position;
      for (const [i, [x, y, z, r]] of art.islands.entries()) {
        const gap = y - eye.y;
        if (gap > 0 && Math.abs(eye.x - x) < r + 0.7 && z - eye.z >= -r && z - eye.z < r + gap * 1.6) obscured |= 1 << i;
      }
      if (Math.abs(eye.x + 34) < 3.6 && eye.z > -34 && eye.z < -7 && eye.y < (-7 - eye.z) * Math.tan(art.slope)) {
        obscured |= 1 << art.islands.length;
      }
      if (!p.grounded || !canBoard(p)) continue;
      const { x, y, z } = p.position;
      const i = art.islands.findIndex(([a, b, c, r]) => y > b - 0.1 && y < b + 1.6 && Math.hypot(x - a, z - c) < (b === 6 ? 4 : r));
      if (i === last.current.get(p)) continue;
      last.current.set(p, i);
      if (i < 0) continue;
      const [a, b, c, r] = art.islands[i];
      const big = r >= 4.5;
      playXylo(big ? 7 : [0, 2, 4, 5, 4, 2][i % 6], p.position);
      ring([a, b + 0.12, c], { radius: r, color: rainbow[i % 6], duration: 0.65 });
      emit('star', [a, b + 0.4, c], { color: rainbow, count: big ? 28 : 6, speed: big ? 5 : 1.6, up: big ? 8 : 4, gravity: 5 });
    }
    garden.fade(obscured);
  });
  return (
    <>
      <mesh geometry={garden.geometry} receiveShadow>
        <meshLambertMaterial attach="material-0" vertexColors />
        <meshLambertMaterial attach="material-1" vertexColors transparent opacity={0.21} depthWrite={false} />
      </mesh>
      <mesh ref={castle} geometry={towers}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh ref={sky} geometry={stars}>
        <meshBasicMaterial vertexColors />
      </mesh>
      <RigidBody type="fixed" colliders={false}>
        {islandsAndBridge()}
        {art.towers.map(([x, z, h], i) => (
          <CylinderCollider key={i} position={[x, 6 + h / 2, z]} args={[h / 2, 1.53]} />
        ))}
        <CuboidCollider position={[-34, 5.84, -27]} args={[3, 0.16, 1]} />
        <CuboidCollider position={art.ramp} rotation={[art.slope, 0, 0]} args={[3, 0.16, Math.hypot(19, 6) / 2]} />
      </RigidBody>
    </>
  );
}

// Children can light the seven stars together in any order. When all are lit
// the constellation takes flight before drifting back down for another round.
function Constellation() {
  const stars = useRef<T.Group>(null);
  const lines = useRef<T.Group>(null);
  const lit = useRef(new Set<number>());
  const finished = useRef(-Infinity);
  useGameFrame((_, dt) => {
    if (!dt || !stars.current || !lines.current) return;
    const t = gameClock.time;
    const elapsed = t - finished.current;
    const lift = elapsed < 8 ? Math.sin((Math.PI * elapsed) / 8) * 9 : 0;
    if (elapsed >= 8 && lit.current.size === art.plough.length) lit.current.clear();
    stars.current.position.y = lift;
    lines.current.position.y = lift;
    stars.current.children.forEach((star, i) => {
      const [x, z] = art.plough[i];
      if (!lit.current.has(i))
        for (const p of players.values()) {
          const shower = t < fountain.until && Math.hypot(fountain.x - x, fountain.z - z) < 4;
          if (!shower && (!awake(p) || p.isLaunched() || p.position.y > 1.8 || Math.hypot(p.position.x - x, p.position.z - z) > 2.52))
            continue;
          lit.current.add(i);
          playXylo(lit.current.size, p.position);
          emit('star', [x, 0.5, z], { color: rainbow, count: 14, up: 5, speed: 2.5 });
          if (lit.current.size === art.plough.length) {
            finished.current = t;
            playWhoosh(p.position);
            for (const [a, b] of art.plough) emit('confetti', [a, 1, b], { count: 12, color: rainbow, up: 8, speed: 2 });
          }
          break;
        }
      const on = lit.current.has(i);
      star.rotation.y = on ? 0 : t * 1.35;
      star.position.y = on ? 0.38 : 1.13 + 0.2 * Math.sin(t * 2 + i);
      star.rotation.x = on ? -1.35 + lift * 0.13 : 0;
      star.scale.setScalar(on ? 2.45 : 1.48);
      (star as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>).material.color.set(on ? '#ffcd36' : '#fff7ff');
    });
    lines.current.children.forEach((o, i) => {
      const [a, b] = art.lines[i];
      o.visible = lit.current.has(a) && lit.current.has(b);
    });
  });
  return (
    <>
      <group name="Grote Beer" ref={stars}>
        {art.plough.map(([x, z], i) => (
          <mesh key={i} geometry={getStarGeometry()} position={[x, 1, z]}>
            <meshBasicMaterial />
          </mesh>
        ))}
      </group>
      <group name="Sterrenlijnen" ref={lines}>
        {art.lines.map(([a, b], i) => {
          const [x, z] = art.plough[a],
            [u, v] = art.plough[b];
          return (
            <mesh key={i} visible={false} position={[(x + u) / 2, 0.28, (z + v) / 2]} rotation={[0, Math.atan2(u - x, v - z), 0]}>
              <boxGeometry args={[0.21, 0.16, Math.hypot(u - x, v - z)]} />
              <meshBasicMaterial color="#ffe275" />
            </mesh>
          );
        })}
      </group>
    </>
  );
}

function FlyingHares() {
  const body = useMemo(art.bunny, []);
  const wing = useMemo(art.wing, []);
  const group = useRef<T.Group>(null);
  const leader = useRef<T.Group>(null);
  const following = useRef(new Set<number>());
  useGameFrame((_, dt) => {
    if (!dt || !group.current || !leader.current) return;
    const t = gameClock.time,
      g = leader.current.parent!;
    const friends = following.current;
    if (!g.userData.riders) friends.clear();
    group.current.children.forEach((hare, i) => {
      const a = t * 0.55 + i * 0.55;
      if (g.userData.riders && !friends.has(i) && hare.position.distanceTo(g.position) < 5) {
        friends.add(i);
        emit('heart', hare.position, { count: 16, up: 4, color: rainbow });
        playXylo(4 + i * 2, hare.position);
      }
      if (friends.has(i)) {
        const side = i ? 3 : -3;
        const x = g.position.x + side * Math.cos(g.rotation.y) - 3 * Math.sin(g.rotation.y);
        const z = g.position.z - side * Math.sin(g.rotation.y) - 3 * Math.cos(g.rotation.y);
        const f = 1 - Math.exp(-dt * 5);
        hare.position.x += (x - hare.position.x) * f;
        hare.position.z += (z - hare.position.z) * f;
        hare.position.y += (g.position.y + Math.sin(4 * t + i) - hare.position.y) * f;
        hare.rotation.y = g.rotation.y;
      } else {
        hare.position.set(-30 - 12 * Math.sin(a), 8.7 + Math.sin(a * 2), 34 - 14 * Math.cos(a));
        hare.rotation.y = a - Math.PI / 2;
      }
    });
    g.userData.friends = friends.size;
    for (const hare of [leader.current, ...group.current.children])
      for (let j = 1; j <= 2; j++) hare.children[j].rotation.z = (j === 1 ? -1 : 1) * (0.33 + 0.44 * Math.sin(t * 6));
  });
  const bunny = (
    <>
      <mesh geometry={body}>
        <meshLambertMaterial vertexColors />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={wing} position={[s * 1.27, 0.1, -0.38]} scale={[s, 1, 1]}>
          <meshLambertMaterial vertexColors />
        </mesh>
      ))}
    </>
  );
  return (
    <>
      <DreamMount kind="hare">
        <group ref={leader}>{bunny}</group>
      </DreamMount>
      <group ref={group}>
        {[0.45, 0.32].map((scale) => (
          <group key={scale} scale={scale}>
            {bunny}
          </group>
        ))}
      </group>
    </>
  );
}

export function DreamSkies() {
  return (
    <>
      <CloudCastle />
      <Constellation />
      <FlyingHares />
      <DreamBubbles />
    </>
  );
}
