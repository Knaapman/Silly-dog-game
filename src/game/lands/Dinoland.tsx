import { useEffect, useMemo, useRef } from 'react';
import { CylinderCollider, RigidBody } from '@react-three/rapier';
import * as T from 'three';
import { assistance, practice } from '../assist';
import { playBoing, playCheep, playCrack, playRoar, playTwinkle, playXylo } from '../audio';
import { gameClock, useGameFrame } from '../clock';
import { burstConfetti, emit, ring } from '../fx';
import { getInput, type SourceId } from '../input';
import { lerpAngle } from '../player/physics';
import { canBoard, players, rider, spawners, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { discover } from '../village/book';
import { BabyDinos } from '../world/Critters';
import { useSeeThrough } from '../world/seeThrough';
import * as art from './dino-art';
import { safari } from './dino-goal';

const playing = (p: PlayerRuntime) =>
  !p.bot && !p.asleep && useGame.getState().players.some((child) => child.slot === p.slot && !child.picking);
const controls = (p: PlayerRuntime) => getInput(p.source as SourceId);

function Nursery() {
  const nest = useMemo(art.nest, []);
  const eggs = useMemo(() => [...art.colours, '#21b98d'].map(art.egg), []);
  const shells = useRef<T.Group>(null);
  const state = useRef({
    hatch: art.eggs.map(() => 0),
    point: new T.Vector3(),
    cooldown: new WeakMap<PlayerRuntime, number>()
  });
  useGameFrame((_, dt) => {
    if (!dt || !shells.current) return;
    const now = gameClock.time;
    const st = state.current;
    shells.current.children.forEach((egg, i) => {
      const remaining = st.hatch[i] - now;
      egg.visible = remaining < 0.7;
      if (!egg.visible) return;
      egg.scale.setScalar(Math.max(0.01, Math.min(1, 1 - remaining / 0.7)));
      egg.rotation.z = 0.074 * Math.sin(now * 3 + i * 8);
      if (remaining > 0) return;
      for (const p of players.values()) {
        if (!playing(p) || !canBoard(p) || p.position.y > 2.65 || (st.cooldown.get(p) ?? 0) > now) continue;
        const d = Math.hypot(p.position.x - egg.position.x, p.position.z - egg.position.z);
        if (d > 1.46 + assistance(p.slot) * 0.55) {
          if (d < 3.6) egg.rotation.z = 0.17 * Math.sin(now * 14);
          continue;
        }
        st.cooldown.set(p, now + 2.6);
        st.hatch[i] = now + 13;
        egg.visible = false;
        st.point.copy(egg.position);
        st.point.y = 1.1;
        playCrack(st.point);
        playCheep(st.point);
        emit('chunk', st.point, { count: 27, color: ['#fff4d7', art.colours[i] ?? '#21b98d'], up: 6, speed: 3 });
        emit('heart', st.point, { count: 6, speed: 2, life: 1.55 });
        spawners.babyDino(p.slot, st.point);
        discover('dino', p.slot);
        break;
      }
    });
  });
  return (
    <>
      <mesh geometry={nest} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group ref={shells}>
        {art.eggs.map(([x, z], i) => (
          <mesh key={i} position={[art.nestX + x, 0.3, art.nestZ + z]} geometry={eggs[i]} castShadow>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <BabyDinos />
    </>
  );
}

const seats = [
  [-0.73, 0.55],
  [0.73, 0.55],
  [-0.73, -1.03],
  [0.73, -1.03]
];
const clamp = (v: number) => T.MathUtils.clamp(v, -17, 17);
function Safari() {
  const body = useMemo(art.torso, []);
  const face = useMemo(art.head, []);
  const foot = useMemo(art.leg, []);
  const flowers = useMemo(() => art.colours.map(art.flower), []);
  const dino = useRef<T.Group>(null);
  const head = useRef<T.Mesh>(null);
  const legs = useRef<T.Group>(null);
  const blossoms = useRef<T.Group>(null);
  const crown = useRef<T.Group>(null);
  const state = useRef({
    riders: new Map<PlayerRuntime, { index: number; joined: number }>(),
    off: new WeakMap<PlayerRuntime, number>(),
    walk: 0,
    velocity: new T.Vector2(),
    point: new T.Vector3(),
    lastRoar: -2,
    collected: new Set<number>(),
    reset: 0,
    drift: 0
  });
  useEffect(() => {
    const st = state.current;
    return () => {
      for (const p of st.riders.keys()) p.hold(null);
      st.riders.clear();
      safari.seats.clear();
      safari.mount[0] = 6;
      safari.mount[1] = -4;
    };
  }, []);
  useGameFrame((_, dt) => {
    const g = dino.current;
    if (!dt || !g || !head.current || !legs.current || !blossoms.current || !crown.current) return;
    const now = gameClock.time,
      st = state.current,
      pos = g.position;
    // Everyone has their own jump-off button. The oldest remaining rider takes the reins.
    for (const [p, seat] of st.riders) {
      const active = rider(p.slot) === p && playing(p);
      if (active && (now - seat.joined < 0.24 || !controls(p).pressed.jump)) continue;
      st.riders.delete(p);
      safari.seats.delete(p.slot);
      p.hold(null);
      st.off.set(p, now + 2.4);
      if (active) {
        st.point.set(clamp(pos.x + seats[seat.index][0] * 5), 0, Math.min(19, pos.z + 3.1));
        p.launchTo(st.point, 4.85);
      }
    }
    for (const p of players.values()) {
      if (!playing(p) || st.riders.has(p) || !canBoard(p) || (st.off.get(p) ?? 0) > now || p.position.y > 4.5) continue;
      if (Math.hypot(p.position.x - pos.x, p.position.z - pos.z) > 2.38 + assistance(p.slot) * 0.51) continue;
      const index = seats.findIndex((_, i) => ![...st.riders.values()].some((s) => s.index === i));
      if (index === -1) continue;
      st.riders.set(p, { index, joined: now });
      safari.seats.add(p.slot);
      playBoing(pos, 1 + index * 0.17);
      emit('heart', p.position, { count: 6, up: 3 });
    }
    const driver = st.riders.keys().next().value;
    const input = driver ? controls(driver) : null;
    const help = driver ? assistance(driver.slot) : 0;
    const dx = input?.x ?? 0,
      dz = input?.z ?? 0;
    const moving = Math.hypot(dx, dz) > 0.16;
    const k = 1 - Math.exp(-dt * (moving ? 5.4 : 8 + help * 8));
    st.velocity.x += ((moving ? dx * 8.6 : 0) - st.velocity.x) * k;
    st.velocity.y += ((moving ? dz * 8.6 : 0) - st.velocity.y) * k;
    pos.x = clamp(pos.x + dt * st.velocity.x);
    pos.z = T.MathUtils.clamp(pos.z + dt * st.velocity.y, -11.2, 12);
    safari.mount[0] = pos.x;
    safari.mount[1] = pos.z;
    const speed = st.velocity.length();
    if (moving) g.rotation.y = lerpAngle(g.rotation.y, Math.atan2(dx, dz), 1 - Math.exp(-7 * dt));
    else if (!driver) g.rotation.y = lerpAngle(g.rotation.y, -0.78, 1 - Math.exp(-1.5 * dt));
    st.walk += speed * dt * 1.35;
    const stride = Math.min(speed * 0.16, 1);
    legs.current.children.forEach((leg, i) => {
      const phase = st.walk + (i === 0 || i === 3 ? 0 : Math.PI);
      leg.rotation.x = 0.49 * stride * Math.cos(phase);
      leg.position.y = 1.21 + Math.max(0, Math.sin(phase)) * 0.24 * stride;
    });
    pos.y = 0.024 * Math.sin(now * 3) + 0.125 * stride * Math.abs(Math.sin(st.walk));
    if (speed > 2 && st.drift < now) {
      st.drift = now + 0.16;
      emit('puff', pos, { count: 3, spread: 1.3, speed: 1, up: 0.9, color: '#fff5cc', size: 0.38 });
    }
    for (const [p, seat] of st.riders) {
      const [x, z] = seats[seat.index];
      st.point.set(x, 3.31, z).applyQuaternion(g.quaternion).add(pos);
      p.hold(st.point, false, g.rotation.y, st);
      if (controls(p).pressed.noise && now - st.lastRoar > 0.65) {
        st.lastRoar = now;
        playRoar(pos);
        ring(pos, { color: '#fff683', radius: 6.4, duration: 0.64 });
        emit('star', p.position, { count: 14, up: 3, color: ['#fff38d', '#ff985e'] });
      }
    }
    head.current.rotation.x = 0.07 * Math.sin(st.walk) + 0.045 * Math.sin(now * 2) - Math.max(0, 1 - (now - st.lastRoar) * 2) * 0.34;
    head.current.rotation.y = 0.14 * Math.sin(now * 1.55) + (driver ? 0 : 0.24);
    if (st.reset && st.reset < now) {
      st.reset = 0;
      st.collected.clear();
    }
    let closest = Infinity;
    blossoms.current.children.forEach((flower, i) => {
      const [x, z] = art.blooms[i];
      const distance = Math.hypot(x - pos.x, z - pos.z);
      flower.rotation.y = 0.34 * Math.sin(now * 2 + i);
      flower.position.y = 1.34 + 0.23 * Math.sin(now * 3 + i);
      if (driver && !st.collected.has(i) && distance < (now - st.lastRoar < 0.75 ? 6.4 : 2.55 + help * 1.32)) {
        st.collected.add(i);
        playXylo(st.collected.size * 2, flower.position);
        emit('star', flower.position, { count: 22, color: art.colours[i], speed: 3, up: 5 });
        if (st.collected.size === art.blooms.length) {
          st.reset = now + 7;
          burstConfetti(head.current.getWorldPosition(st.point));
          playTwinkle(pos);
          for (const p of st.riders.keys()) {
            discover('safari', p.slot);
            practice(p.slot, 'success');
          }
        }
      }
      flower.visible = !st.collected.has(i);
      crown.current!.children[i].visible = !flower.visible;
      if (flower.visible && distance < closest) {
        closest = distance;
        safari.flower[0] = x;
        safari.flower[1] = z;
      }
    });
  });
  return (
    <>
      <group ref={blossoms}>
        {art.blooms.map(([x, z], i) => (
          <mesh key={i} geometry={flowers[i]} position={[x, 1.34, z]} rotation-x={-0.45} castShadow>
            <meshLambertMaterial vertexColors side={T.DoubleSide} />
          </mesh>
        ))}
      </group>
      <group ref={dino} position={[6, 0, -4]} rotation-y={-0.78}>
        <mesh geometry={body} castShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
        <mesh geometry={face} ref={head} position={[0, 1.82, 2.01]} castShadow>
          <meshLambertMaterial vertexColors />
          <group ref={crown}>
            {flowers.map((geo, i) => (
              <mesh key={i} geometry={geo} scale={0.272} position={[(i - 1) * 0.674, i === 1 ? 1.59 : 1.39, -0.123]} visible={false}>
                <meshLambertMaterial vertexColors />
              </mesh>
            ))}
          </group>
        </mesh>
        <group ref={legs}>
          {seats.map(([x, z], i) => (
            <mesh key={i} position={[x * 1.31, 1.21, (z + 0.24) * 1.34]} geometry={foot} castShadow>
              <meshLambertMaterial vertexColors />
            </mesh>
          ))}
        </group>
      </group>
    </>
  );
}

function Volcano() {
  const scenery = useMemo(art.cliffs, []);
  const terrain = useMemo(art.glade, []);
  const volcano = useRef<T.Mesh>(null);
  const next = useRef(0);
  const sing = useRef(0);
  useSeeThrough(volcano, 0, -18, 6);
  useGameFrame((_, dt) => {
    if (!dt) return;
    const t = gameClock.time;
    // A roar at the foot of the mountain gets a fountain of confetti in reply.
    if (t > sing.current)
      for (const p of players.values()) {
        if (!playing(p) || Math.hypot(p.position.x, p.position.z + 18) > 10 || !controls(p).pressed.noise) continue;
        sing.current = t + 1.5;
        burstConfetti([0, 7, -18], 74, 10);
        emit('heart', [0, 7, -18], { count: 17, life: 2, speed: 5, up: 6 });
        playXylo(5, [0, 7, -18]);
        break;
      }
    if (next.current > t) return;
    next.current = t + 0.18;
    emit('puff', [0, 6.99, -18], {
      count: 2,
      color: ['#fee4e9', '#fff1bb', '#f2ffc6'],
      up: 3,
      speed: 1.22,
      size: 0.86,
      spread: 1.27,
      life: 2.46
    });
    if (Math.cos(t * 2.7) > 0.88) emit('star', [0, 7, -18], { count: 4, speed: 2, up: 7, color: art.colours });
  });
  return (
    <>
      <mesh geometry={terrain} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={scenery} ref={volcano}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <RigidBody type="fixed" colliders={false}>
        <CylinderCollider args={[1.3, 5.25]} position={[0, 1.25, -18]} />
        <CylinderCollider args={[2, 3.2]} position={[0, 4.5, -18]} />
      </RigidBody>
    </>
  );
}

export function Dinoland() {
  return (
    <>
      <Volcano />
      <Nursery />
      <Safari />
    </>
  );
}
