import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import { finishRide } from '../expansion/rides';
import { useEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { playBell, playSquawk, playSplash, playTwinkle, playXylo } from '../audio';
import { gameClock, useGameFrame } from '../clock';
import { burstConfetti, emit, ring } from '../fx';
import { getInput, type SourceId } from '../input';
import { boarded, readyToHopOff, canBoard, players, rider, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { useSeeThrough } from '../world/seeThrough';
import * as coast from './beach-coast';

function playing(p: PlayerRuntime) {
  return (
    !p.bot &&
    !p.asleep &&
    Math.abs(p.position.x) < 56 &&
    Math.abs(p.position.z) < 41 &&
    useGame.getState().players.some((child) => child.slot === p.slot && !child.picking)
  );
}
const foam = ['#b2ffff', '#fefdee', '#7cf2ee'];
const treasure = ['#ffcc2d', '#ff8b23', '#fff9ad'];
const seats = [
  [-0.8, 0.75],
  [0.8, 0.75],
  [-0.8, -0.72],
  [0.8, -0.72]
];

// Board from either island. A stationary raft allows time to invite a friend.
// Each passenger can jump off independently; the last can leave the raft
// to drift into port. An unused raft always comes back to the central beach.
function Ferry({ route }: { route: (typeof coast.docks)[number] }) {
  const raft = useRef<T.Mesh>(null);
  const model = useMemo(() => coast.raft(route.color), [route]);
  const s = useMemo(
    () => ({
      crew: new Map<PlayerRuntime, number>(),
      arrived: new WeakSet<PlayerRuntime>(),
      at: new T.Vector3(),
      tilt: 0,
      moving: false,
      far: false,
      start: Infinity,
      available: 0,
      off: new WeakMap<PlayerRuntime, number>(),
      spray: 0,
      returnAt: Infinity,
      boost: 0,
      pace: 0
    }),
    []
  );
  useEffect(
    () => () => {
      model.dispose();
      for (const p of s.crew.keys()) p.hold(null);
      s.crew.clear();
    },
    [s, model]
  );
  useGameFrame((_, dt) => {
    if (!dt || !raft.current) return;
    const g = raft.current,
      t = gameClock.time;
    const [x0, z0] = s.far ? route.end : route.start,
      [x1, z1] = s.far ? route.start : route.end;
    for (const [p] of s.crew) {
      const valid = playing(p) && rider(p.slot) === p;
      if (!valid || (readyToHopOff(p) && getInput(p.source as SourceId).pressed.jump)) {
        p.hold(null);
        s.crew.delete(p);
        if (valid) {
          p.hop(8);
          s.off.set(p, t + 0.95);
        }
      }
    }
    if (!s.moving) {
      for (const p of players.values()) {
        if (!playing(p) || s.crew.has(p) || !canBoard(p) || rider(p.slot) !== p || p.position.y > 1.8) continue;
        // Do not take a stationary child straight back after docking.
        if (Math.hypot(p.position.x - x0, p.position.z - z0) > 2.02) {
          s.arrived.delete(p);
          continue;
        }
        if (s.arrived.has(p) || t < (s.off.get(p) ?? 0) || t < s.available) continue;
        const seat = seats.findIndex((_, i) => ![...s.crew.values()].includes(i));
        if (seat < 0) break;
        if (!s.crew.size) s.start = t + 1.55;
        s.crew.set(p, seat);
        boarded(p);
        playBell(p.position);
      }
      if (!s.crew.size) s.start = Infinity;
      if (t >= s.start || (!s.crew.size && t >= s.returnAt)) {
        s.moving = true;
        s.pace = 0;
        s.start = Infinity;
      }
    }
    for (const p of s.crew.keys()) {
      if (getInput(p.source as SourceId).pressed.noise && t > s.boost) {
        s.boost = t + 1.2;
        playSplash(g.position);
        ring(g.position, { radius: 2.55, color: '#fff5bf' });
      }
    }
    if (s.moving) s.pace = Math.min(1, s.pace + dt * (t < s.boost ? 0.33 : 0.21));
    const u = s.pace * s.pace * (3 - 2 * s.pace);
    const captain = s.crew.keys().next().value as PlayerRuntime | undefined;
    const steer = captain ? getInput(captain.source as SourceId).z : 0;
    s.tilt = T.MathUtils.damp(s.tilt, steer, 5, dt);
    const offset = Math.sin(Math.PI * u) * (-3.3 + 2.6 * s.tilt);
    g.position.set(x0 + (x1 - x0) * u, 0.145 + 0.028 * Math.sin(3 * t), z0 + (z1 - z0) * u + offset);
    g.rotation.x = Math.sin(t * 2.7) * 0.034;
    if (s.moving && t > s.spray && s.crew.size) {
      emit('drop', g.position, { color: foam, count: 4, up: 2.2, speed: 2.9, size: 0.13 });
      ring(g.position, { radius: 2.53, color: '#edffff', duration: 0.62 });
      s.spray = t + 0.18;
    }
    for (const [p, i] of s.crew) {
      s.at.set(g.position.x + seats[i][0], g.position.y + 0.43 + 0.5 * p.size, g.position.z + seats[i][1]);
      p.hold(s.at, false, Math.atan2(x1 - x0, z1 - z0), s);
    }
    if (s.moving && s.pace >= 1) {
      if (s.crew.size) playTwinkle(g.position);
      for (const p of s.crew.keys()) {
        p.hold(null);
        if (!s.far && route.start[0] < 0) finishRide(p,'boat');
        s.arrived.add(p);
      }
      s.crew.clear();
      s.moving = false;
      s.far = !s.far;
      s.available = t + 2.5;
      s.pace = 0;
      s.returnAt = s.far ? t + 8 : Infinity;
    }
  });
  return (
    <mesh ref={raft} geometry={model} name={route.start[0] < 0 ? 'Schatvlot' : 'Muziekvlot'} castShadow>
      <meshLambertMaterial vertexColors />
    </mesh>
  );
}

export function BeachCoast() {
  const graphics = useMemo(
    () => ({
      sea: coast.shallows(),
      rocks: coast.reefs(),
      ship: coast.pirate(),
      sail: coast.sail(),
      tower: coast.tower(),
      lamp: coast.light(),
      cave: coast.grotto(),
      chest: coast.chest(),
      lid: coast.lid()
    }),
    []
  );
  useEffect(
    () => () => {
      for (const g of Object.values(graphics)) g.dispose();
    },
    [graphics]
  );
  const sail = useRef<T.Mesh>(null),
    mast = useRef<T.Group>(null),
    cave = useRef<T.Mesh>(null),
    lid = useRef<T.Mesh>(null),
    light = useRef<T.Mesh>(null);
  useSeeThrough(sail, -37, -16, 4.8);
  useSeeThrough(mast, 40.5, -25.6, 4.2);
  useSeeThrough(cave, -43, 29.3, 6, 0.12);
  const s = useMemo(
    () => ({
      open: 0,
      shine: 0,
      bell: 0,
      next: 0,
      notes: new WeakMap<PlayerRuntime, number>(),
      wet: new WeakMap<PlayerRuntime, number>()
    }),
    []
  );
  useGameFrame((_, dt) => {
    if (!dt || !lid.current || !light.current) return;
    const t = gameClock.time;
    let atChest = false,
      atBell = false,
      atLight = false;
    for (const p of players.values()) {
      if (!playing(p)) continue;
      const { x, y, z } = p.position;
      if (Math.hypot(x + 43, z + 17) < 2.13 && y > 2.31 && y < 4.2) atBell = true;
      if (Math.hypot(x - 40.5, z + 22.67) < 2.22 && y > 6.36 && y < 8.6) atLight = true;
      if (Math.hypot(x + 43, z - 25) < 3.15 && y < 2.66) atChest = true;
      let note = -1;
      if (x > 10 && z > 21 && p.grounded) {
        note = coast.keys.findIndex(([kx, h, kz]) => Math.hypot(kx - x, kz - z) < 1.55 && y > h + 0.12);
        if (note >= 0 && s.notes.get(p) !== note) {
          playXylo(note, p.position);
          ring([x, y - 0.35, z], { color: '#fff49a', radius: 2.03, duration: 0.64 });
          emit('star', p.position, { color: treasure, count: 5, up: 3.24, size: 0.11 });
        }
      }
      if (s.notes.get(p) !== note) s.notes.set(p, note);
      if (y > 0.66 || Math.hypot(p.velocity.x, p.velocity.z) < 0.65 || (s.wet.get(p) ?? 0) > t) continue;
      const water =
        (x > 44 && x < 58.5 && Math.abs(z) < 31) ||
        ((Math.abs(x) - 38) / 17.4) ** 2 + ((Math.abs(z) - 22.2) / 17.83) ** 2 < 1 ||
        ((Math.abs(x) - 23) / 18.21) ** 2 + ((Math.abs(z) - 30) / 9.91) ** 2 < 1;
      if (!water || coast.islands.some(([cx, cz, r]) => (cx - x) ** 2 + ((cz - z) / 0.94) ** 2 < r * r)) continue;
      ring([x, 0.11, z], { color: '#e4ffff', radius: 0.81, duration: 0.51 });
      emit('drop', [x, 0.16, z], { color: foam, count: 4, up: 2.14, speed: 1.75, size: 0.09 });
      s.wet.set(p, t + 0.34);
    }
    if (atBell) {
      if (t > s.bell) {
        playBell([-43, 3.8, -17]);
        playSquawk([-37, 8, -17]);
        burstConfetti([-43, 4.7, -17], 33);
      }
      s.bell = t + 1.1;
    }
    if (atLight) {
      if (t > s.shine) {
        playTwinkle([40.5, 6.6, -22.67]);
        burstConfetti([40.5, 7, -22.67], 51);
      }
      s.shine = t + 4;
    }
    if (atChest) {
      if (t > s.open) {
        playTwinkle([-43, 1, 25], 1.2);
        burstConfetti([-43, 1.8, 25], 42);
      }
      s.open = t + 3;
    }
    if (t > s.next) {
      if (t < s.open) emit('star', [-43, 1.51, 25], { count: 5, up: 4.7, speed: 1.5, color: treasure, size: 0.177 });
      if (t < s.shine) emit('star', [40.5, 9.3, -26.8], { count: 8, up: 6, speed: 5, color: treasure, size: 0.15 });
      s.next = t + 0.21;
    }
    lid.current.rotation.x = T.MathUtils.damp(lid.current.rotation.x, t < s.open ? -1.77 : 0, 6, dt);
    light.current.rotation.y += dt * (t < s.shine ? 2.45 : 0.66);
    light.current.scale.x = T.MathUtils.damp(light.current.scale.x, t < s.shine ? 2.18 : 1, 5, dt);
  });
  return (
    <>
      <mesh geometry={graphics.sea} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={graphics.rocks} castShadow receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={graphics.ship} castShadow receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={graphics.sail} ref={sail} castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group ref={mast}>
        <mesh geometry={graphics.tower} castShadow receiveShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
        <mesh geometry={graphics.lamp} ref={light} position={[40.5, 11.31, -26.8]} name="Vuurtorenlicht">
          <meshBasicMaterial vertexColors />
        </mesh>
      </group>
      <mesh geometry={graphics.cave} ref={cave} castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={graphics.chest} castShadow receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={graphics.lid} position={[-43, 1.29, 24.04]} ref={lid} name="Schatdeksel" castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <RigidBody type="fixed" colliders={false}>
        {[...coast.ramps, ...coast.platforms].map(({ half, center, angle }, i) => (
          <CuboidCollider key={'deck' + i} args={half} position={center} rotation={[0, 0, angle]} />
        ))}
        {[...coast.steps, ...coast.keys].map(([x, h, z], i) => (
          <CylinderCollider key={'step' + i} args={[h * 0.5, 1.368]} position={[x, h * 0.5, z]} />
        ))}
        <CylinderCollider args={[5, 2.77]} position={[40.5, 5, -26.8]} />
        <CylinderCollider args={[5, 0.23]} position={[-37, 6, -18.95]} />
        <CuboidCollider args={[1.5, 0.72, 0.92]} position={[-43, 0.72, 25]} />
        {[-1, 1].map((side) => (
          <CuboidCollider key={side} position={[-43 + side * 5.31, 1.94, 25]} args={[1.57, 1.94, 3.93]} />
        ))}
        <CuboidCollider position={[-43, 5.63, 25]} args={[4.73, 1.52, 3.83]} />
      </RigidBody>
      {coast.docks.map((route) => (
        <Ferry key={route.color} route={route} />
      ))}
    </>
  );
}
