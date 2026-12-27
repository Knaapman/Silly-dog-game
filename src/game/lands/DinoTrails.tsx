import { useEffect, useMemo, useRef } from 'react';
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import * as T from 'three';
import { playCheep, playCrack, playRoar, playSplash, playTwinkle, playWhoosh, playXylo } from '../audio';
import { gameClock, useGameFrame } from '../clock';
import { burstConfetti, emit, ring } from '../fx';
import { getInput, type SourceId } from '../input';
import { boarded, readyToHopOff, canBoard, players, rider, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { useSeeThrough } from '../world/seeThrough';
import { cliffs } from './dino-art';
import * as art from './dino-trails';

const active = (p: PlayerRuntime) =>
  !p.bot && !p.asleep && useGame.getState().players.some((child) => child.slot === p.slot && !child.picking);
const controls = (p: PlayerRuntime) => getInput(p.source as SourceId).pressed;
const local = (x: number, z: number, r: number) => {
  for (const p of players.values()) if (active(p) && Math.hypot(p.position.x - x, p.position.z - z) < r) return true;
  return false;
};

function Trees({ index }: { index: number }) {
  const ref = useRef<T.Mesh>(null);
  const geo = useMemo(() => art.trees(index), [index]);
  const [x, z] = art.thickets[index];
  useSeeThrough(ref, x, z, 4.5, 0.18);
  return (
    <mesh ref={ref} geometry={geo} position={[x, 0, z]} castShadow receiveShadow>
      <meshLambertMaterial vertexColors />
    </mesh>
  );
}

function Waterfall() {
  const canopy = useMemo(art.canopy, []),
    longneck = useMemo(art.longneck, []);
  const roof = useRef<T.Mesh>(null),
    bronto = useRef<T.Mesh>(null);
  const drops = useRef<T.Group>(null),
    sheet = useRef<T.MeshLambertMaterial>(null);
  const state = useRef({
    cave: new WeakSet<PlayerRuntime>(),
    stream: new WeakSet<PlayerRuntime>(),
    bridge: new WeakSet<PlayerRuntime>(),
    mist: 0
  });
  useSeeThrough(roof, -32, -27.9, 6, 0.1);
  useSeeThrough(bronto, -32, -14, 5, 0.3);
  useGameFrame((_, dt) => {
    if (!dt || !drops.current || !sheet.current || !local(-32, -22, 37)) return;
    const st = state.current,
      t = gameClock.time;
    let behind = false;
    for (const p of players.values()) {
      if (!active(p)) continue;
      const { x, y, z } = p.position;
      const inside = Math.abs(x + 32) < 3.65 && z < -28.25 && z > -36.4 && y < 5.2;
      if (inside) {
        behind = true;
        if (!st.cave.has(p)) {
          st.cave.add(p);
          playTwinkle(p.position);
          for (const dx of [-2, 0, 2]) emit('star', [-32 + dx, 1.66, -33], { up: 3, count: 10, color: ['#ffc5ff', '#b6fbff'] });
        }
      } else st.cave.delete(p);
      const bridge = y > 2.42 && Math.abs(z + 14) < 1.9 && Math.abs(x + 32) < 3;
      if (bridge && !st.bridge.has(p)) {
        st.bridge.add(p);
        emit('heart', [-32, 5.6, -18], { count: 7, up: 2 });
        playCheep(p.position);
      } else if (!bridge && Math.abs(x + 32) > 6) st.bridge.delete(p);
      const wading = z >= -28 && z < 17 && y < 1.1 && Math.abs(x + 32 - 2 * Math.cos(z * 0.2)) < 5.48;
      if (wading && !st.stream.has(p)) {
        st.stream.add(p);
        playSplash(p.position, false);
        ring([x, 0.11, z], { radius: 1.75, color: '#edffff' });
        emit('drop', p.position, { count: 9, color: '#85e8ff', up: 3 });
      } else if (!wading) st.stream.delete(p);
    }
    sheet.current.opacity = T.MathUtils.damp(sheet.current.opacity, behind ? 0.12 : 0.69, 10, dt);
    drops.current.visible = !behind;
    drops.current.children.forEach((v, i) => {
      v.position.y = 7.6 - 8 * ((t * (1.15 + 0.09 * (i % 4)) + i * 0.618) % 1) ** 2;
    });
    if (t > st.mist && local(-32, -27.8, 16)) {
      st.mist = t + 0.18;
      emit('drop', [-32 + Math.sin(t * 7) * 3, 0.27, -27.38], { count: 4, color: ['#b8ffff', '#fff'], up: 2.9, speed: 1.3 });
    }
  });
  return (
    <>
      <mesh name="Watervalgrot" ref={roof} geometry={canopy}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh name="Langnekbrug" ref={bronto} geometry={longneck} castShadow receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh position={[-32, 3.54, -27.83]}>
        <boxGeometry args={[7.16, 7.15, 0.42]} />
        <meshLambertMaterial ref={sheet} color="#67edff" transparent opacity={0.69} depthWrite={false} />
      </mesh>
      <group ref={drops}>
        {Array.from({ length: 16 }, (_, i) => (
          <mesh key={i} scale={[0.14, 0.72 + (i % 3) * 0.25, 0.11]} position={[-35.24 + i * 0.43, 5, -27.53]}>
            <sphereGeometry args={[1, 6, 5]} />
            <meshBasicMaterial color={i % 3 === 0 ? '#fffffb' : '#aeffff'} />
          </mesh>
        ))}
      </group>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider position={[-32, 3.12, -37.4]} args={[4.5, 3.12, 1.2]} />
        <CuboidCollider position={[-32, 6.12, -32.7]} args={[5, 1.02, 4.65]} />
        <CuboidCollider position={[-32, 1.245, -14]} args={[3, 1.245, 1.7]} />
        {[-1, 1].map((d) => (
          <CuboidCollider key={'cave' + d} position={[-32 + d * 6.28, 3.1, -33]} args={[2.65, 3.1, 4.5]} />
        ))}
        {[-1, 1].map((d) => (
          <CuboidCollider
            key={'neck' + d}
            position={[-32 + d * 6.5, 1.08, -14]}
            rotation={[0, 0, -d * Math.atan2(2.49, 7)]}
            args={[3.8, 0.165, 1.7]}
          />
        ))}
      </RigidBody>
    </>
  );
}

function Digs() {
  const pile = useMemo(art.mound, []);
  const bones = useMemo(() => art.digs.map((_, i) => art.skeleton(i)), []);
  const holes = useRef<T.Group>(null),
    skeleton = useRef<T.Group>(null);
  const timer = useRef({ dug: new Set<number>(), until: 0 });
  useGameFrame((_, dt) => {
    const m = holes.current,
      f = skeleton.current,
      st = timer.current,
      t = gameClock.time;
    if (!dt || !m || !f) return;
    if (st.until && t > st.until && !local(-33, 30, 12)) {
      st.dug.clear();
      st.until = 0;
    }
    for (let i = 0; i < art.digs.length; i++) {
      const [x, z] = art.digs[i];
      if (!st.dug.has(i)) {
        for (const p of players.values()) {
          if (!active(p) || p.position.y > 1.82 || !canBoard(p)) continue;
          if (Math.hypot(x - p.position.x, z - p.position.z) > (controls(p).noise ? 4.1 : 1.9)) continue;
          st.dug.add(i);
          playCrack(p.position);
          playXylo(1 + 2 * st.dug.size, p.position);
          emit('chunk', [x, 0.73, z], { count: 21, color: ['#ffaf50', '#ffe6ab'], up: 4.7 });
          if (st.dug.size === art.digs.length) {
            st.until = t + 20;
            playRoar([-27, 1, 30]);
            burstConfetti([-32, 2, 30]);
          }
          break;
        }
      }
      const done = st.dug.has(i);
      m.children[i].visible = !done;
      f.children[i].visible = done;
      if (done) {
        f.children[i].position.y = T.MathUtils.damp(f.children[i].position.y, st.until ? 0.24 + 0.25 * Math.sin(t * 4 + i) : 0, 11, dt);
        f.children[i].rotation.z = st.until ? 0.087 * Math.cos(t * 4 + i) : 0;
      } else f.children[i].position.y = -1;
    }
  });
  return (
    <>
      <group ref={holes}>
        {art.digs.map(([x, z], i) => (
          <mesh key={i} name={'Graafheuvel ' + i} geometry={pile} position={[x, 0, z]} castShadow>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <group ref={skeleton}>
        {bones.map((geo, i) => (
          <mesh key={i} geometry={geo} name={'Fossiel ' + i} position={[art.digs[i][0], -1, 30]} visible={false} castShadow>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
    </>
  );
}

function Song() {
  const flowers = useRef<T.Group>(null);
  const progress = useRef({ on: new WeakMap<PlayerRuntime, number>(), seen: new Set<number>(), until: 0 });
  useGameFrame((_, dt) => {
    if (!dt || !flowers.current) return;
    const st = progress.current,
      t = gameClock.time;
    if (st.until && t > st.until) {
      st.until = 0;
      st.seen.clear();
    }
    for (const p of players.values()) {
      if (!active(p)) continue;
      const i = p.position.y < 1.7 ? art.song.findIndex(([x, z]) => Math.hypot(p.position.x - x, p.position.z - z) < 1.84) : -1;
      if (st.on.get(p) === i) continue;
      st.on.set(p, i);
      if (i === -1) continue;
      st.seen.add(i);
      playXylo(i, p.position);
      ring(p.position, { color: art.petal[i], radius: 2.43 });
      emit('feather', p.position, { count: 9, up: 4, color: art.petal[i] });
      if (!st.until && st.seen.size === art.song.length) {
        st.until = t + 9;
        playTwinkle(p.position);
        for (const [x, z] of art.song) burstConfetti([x, 0.45, z], 12, 5);
      }
    }
    flowers.current.children.forEach((m, i) => {
      m.visible = st.seen.has(i);
      m.position.y = 1.48 + Math.sin(t * 3 + i) * 0.3;
      m.rotation.y = t * 1.25;
    });
  });
  return (
    <group ref={flowers}>
      {art.song.map(([x, z], i) => (
        <mesh key={i} name={'Zangbloem ' + i} position={[x, 1.5, z]} visible={false}>
          <octahedronGeometry args={[0.53]} />
          <meshStandardMaterial color={art.petal[i]} emissive={art.petal[i]} emissiveIntensity={0.29} />
        </mesh>
      ))}
    </group>
  );
}

function LeafSlide() {
  const leaf = useMemo(art.leaf, []);
  const seat = useRef<T.Mesh>(null);
  const trip = useRef({
    seats: new Map<PlayerRuntime, number>(),
    off: new WeakMap<PlayerRuntime, number>(),
    start: 0,
    last: 0,
    backAt: 0,
    point: new T.Vector3()
  });
  useEffect(() => {
    const st = trip.current;
    return () => {
      for (const p of st.seats.keys()) p.hold(null);
      st.seats.clear();
    };
  }, []);
  useGameFrame((_, dt) => {
    const g = seat.current;
    if (!g || !dt) return;
    const t = gameClock.time,
      st = trip.current;
    g.visible = t >= st.backAt;
    if (!g.visible) return;
    for (const p of st.seats.keys()) {
      if (rider(p.slot) === p && active(p) && !(readyToHopOff(p) && controls(p).jump)) continue;
      st.seats.delete(p);
      st.off.set(p, t + 2);
      p.hold(null);
    }
    if (!st.seats.size) st.start = 0;
    if (!st.start || t < st.start) {
      for (const p of players.values()) {
        if (
          !active(p) ||
          !canBoard(p) ||
          (st.off.get(p) ?? 0) > t ||
          p.position.y < 7.21 ||
          p.position.y > 8.34 ||
          !p.grounded ||
          st.seats.has(p)
        )
          continue;
        if (Math.hypot(p.position.x - 30, p.position.z + 29.34) > 1.49) continue;
        const i = [0, 1, 2, 3].find((k) => ![...st.seats.values()].includes(k));
        if (i === undefined) continue;
        st.seats.set(p, i);
        boarded(p);
        if (!st.start) st.start = t + 0.78;
        playCheep(p.position);
      }
    }
    const u = st.start ? T.MathUtils.clamp((t - st.start) / 3.7, 0, 1) : 0;
    const v = u * u * (3 - 2 * u);
    const x = 30 - 12 * v + 4 * Math.sin(tau * v),
      z = -29.34 + 21.34 * v;
    g.position.set(x, 7.08 - 6.93 * v + 1.6 * Math.sin(Math.PI * v), z);
    g.rotation.y = Math.atan2(-12 + 4 * tau * Math.cos(tau * v), 21.34);
    g.rotation.z = 0.14 * Math.sin(tau * v);
    if (u > 0 && t > st.last) {
      st.last = t + 0.13;
      emit('star', g.position, { color: ['#fdf691', '#b8ff6d'], count: 3, up: 1, speed: 2 });
    }
    if (u > 0 && u - dt / 3.7 <= 0) playWhoosh(g.position);
    for (const [p, i] of st.seats) {
      st.point
        .set(((i % 2) - 0.5) * 1.22, 0.81, i < 2 ? 0.66 : -0.69)
        .applyQuaternion(g.quaternion)
        .add(g.position);
      p.hold(st.point, false, g.rotation.y, st);
      if (u >= 1) p.hold(null);
    }
    if (u >= 1) {
      st.seats.clear();
      st.start = 0;
      st.backAt = t + 1.05;
      g.visible = false;
      playCheep(g.position);
      ring(g.position, { radius: 3, color: '#fff08b' });
    }
  });
  return (
    <mesh name="Bladglijbaan" ref={seat} geometry={leaf} position={[30, 7.08, -29.34]} castShadow>
      <meshLambertMaterial vertexColors />
    </mesh>
  );
}
const tau = 2 * Math.PI;
function Mountain() {
  const geo = useMemo(cliffs, []),
    volcano = useRef<T.Mesh>(null);
  const next = useRef(0),
    sing = useRef(0);
  useSeeThrough(volcano, 30, -31, 6);
  useGameFrame((_, dt) => {
    if (!dt || !local(30, -31, 28)) return;
    const t = gameClock.time;
    if (t > sing.current)
      for (const p of players.values()) {
        if (!active(p) || Math.hypot(p.position.x - 30, p.position.z + 31) > 10 || !controls(p).noise) continue;
        sing.current = t + 1.5;
        burstConfetti(art.summit, 74, 10);
        emit('heart', art.summit, { count: 17, life: 2, speed: 5, up: 6 });
        playXylo(5, art.summit);
        break;
      }
    if (next.current > t) return;
    next.current = t + 0.18;
    // Let the family see the hatchlings at the summit through the steam.
    const visiting = local(30, -31, 10);
    emit('puff', visiting ? [30, 7, -33.2] : art.summit, {
      count: 2,
      color: ['#fee4e9', '#fff1bb', '#f2ffc6'],
      up: 3,
      speed: 1.22,
      size: visiting ? .19 : .86,
      spread: 1.27,
      life: visiting ? .92 : 2.46
    });
  });
  const angle = -Math.atan2(7.1, 16),
    span = Math.hypot(16, 7.1);
  return (
    <>
      <mesh geometry={geo} ref={volcano} position={[30, 0, -13]}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh rotation-z={angle} position={[41.25, 3.33, -31]} receiveShadow castShadow>
        <boxGeometry args={[span + 0.54, 0.41, 4.65]} />
        <meshLambertMaterial color="#b76a45" />
      </mesh>
      <RigidBody type="fixed" colliders={false}>
        <CylinderCollider args={[1.3, 5.25]} position={[30, 1.25, -31]} />
        <CylinderCollider args={[2.25, 3.14]} position={[30, 4.75, -31]} />
        <CuboidCollider args={[span / 2 + 0.27, 0.205, 2.32]} position={[41.25, 3.33, -31]} rotation={[0, 0, angle]} />
        {art.hops.map(([x, h, z], i) => (
          <CylinderCollider key={i} args={[h * 0.5, 1.11]} position={[x, h * 0.5, z]} />
        ))}
      </RigidBody>
      <LeafSlide />
    </>
  );
}
export function DinoTrails() {
  const paths = useMemo(art.trails, []),
    rocks = useMemo(art.stage, []);
  return (
    <>
      <mesh geometry={paths} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={rocks} castShadow receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      {art.thickets.map((_, i) => (
        <Trees key={i} index={i} />
      ))}
      <Waterfall />
      <Digs />
      <Mountain />
      <Song />
    </>
  );
}
