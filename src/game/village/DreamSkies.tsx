import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import { useMemo, useRef } from 'react';
import * as T from 'three';
import { playWhoosh, playXylo } from '../audio';
import { gameClock, useGameFrame } from '../clock';
import { emit, ring } from '../fx';
import { getInput, type SourceId } from '../input';
import { canBoard, players, rider, type PlayerRuntime, vehicleOf } from '../runtime';
import { useGame } from '../store';
import { useSeeThrough } from '../world/seeThrough';
import { getStarGeometry } from '../world/Stars';
import { rainbow } from './dream-sculpt';
import * as art from './dream-gardens';

const tau = 2 * Math.PI;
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
          if (!awake(p) || p.isLaunched() || p.position.y > 1.8 || Math.hypot(p.position.x - x, p.position.z - z) > 2.52) continue;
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
  const ride = useRef({ onboard: new Map<PlayerRuntime, number>(), flight: -1, rest: 0, seat: new T.Vector3(), trail: 0 });
  useGameFrame((_, dt) => {
    if (!dt || !group.current) return;
    const t = gameClock.time,
      st = ride.current;
    if (st.flight < 1.6 && t >= st.rest) {
      for (const p of players.values()) {
        if (
          !awake(p) ||
          !canBoard(p) ||
          st.onboard.has(p) ||
          p.position.y > 2.65 ||
          Math.hypot(p.position.x + 30, p.position.z - 20) > 2.65
        )
          continue;
        const seat = [0, 1, 2, 3].find((i) => ![...st.onboard.values()].includes(i));
        if (seat === undefined) break;
        st.onboard.set(p, seat);
        if (st.flight < 0) {
          st.flight = 0;
          playWhoosh(p.position);
        }
      }
    }
    if (st.flight >= 0) st.flight += dt;
    const u = T.MathUtils.clamp((st.flight - 1.6) / 13, 0, 1);
    const g = group.current.children[0];
    group.current.children.forEach((hare, i) => {
      const a = i ? t * 0.55 + i * 0.55 : tau * u;
      const h = i ? 8.7 + Math.sin(a * 2) : 1.55 + Math.sin(u * Math.PI) * 9;
      hare.position.set(-30 - 12 * Math.sin(a), h + 0.14 * Math.cos(t * 3 + i), 34 - 14 * Math.cos(a));
      hare.rotation.y = a - Math.PI / 2;
      for (let j = 1; j <= 2; j++) hare.children[j].rotation.z = (j === 1 ? -1 : 1) * (0.33 + 0.44 * Math.sin(t * 6 + i));
    });
    if (st.flight < 0) return;
    st.trail -= dt;
    if (st.trail <= 0) {
      st.trail = 0.11;
      emit('star', g.position, { count: 3, color: rainbow, speed: 1, up: 0.3, life: 1.8, gravity: 1 });
    }
    for (const [p, index] of st.onboard) {
      const valid = rider(p.slot) === p && awake(p);
      if (!valid || u >= 1 || (st.flight > 0.15 && getInput(p.source as SourceId).pressed.jump)) {
        if (vehicleOf.get(p) === st) p.hold(null);
        st.onboard.delete(p);
        if (valid && u >= 1) p.launchTo(st.seat.set(-32 + (index % 2) * 4, 0, 15 - Math.floor(index / 2) * 2), 4);
        continue;
      }
      st.seat
        .set(index % 2 ? 0.62 : -0.62, 1.54, index < 2 ? 0.36 : -0.88)
        .applyQuaternion(g.quaternion)
        .add(g.position);
      p.hold(st.seat, false, g.rotation.y, st);
    }
    if (u >= 1 || (!st.onboard.size && st.flight < 1.6)) {
      st.flight = -1;
      st.rest = t + 2;
    }
  });
  return (
    <group ref={group}>
      {[1, 0.45, 0.32].map((scale) => (
        <group key={scale} scale={scale} position={[-30, 1.55, 20]}>
          <mesh geometry={body}>
            <meshLambertMaterial vertexColors />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} geometry={wing} position={[s * 1.27, 0.1, -0.38]} scale={[s, 1, 1]}>
              <meshLambertMaterial vertexColors />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

export function DreamSkies() {
  return (
    <>
      <CloudCastle />
      <Constellation />
      <FlyingHares />
    </>
  );
}
