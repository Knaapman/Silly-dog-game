import { useEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { players, canBoard, vehicleOf, type PlayerRuntime } from '../runtime';
import { gameClock, useGameFrame } from '../clock';
import { globalVector, useWorldOffset } from '../worldspace';
import { playGiggle, playSplash, playPop } from '../audio';
import { emit, burstConfetti } from '../fx';
import { useSettings } from '../settings';
import { fountain } from '../village/DreamMount';
import { rainbow } from '../village/dream-sculpt';
import { Parts, sky, ink, milk, gold, cherry } from '../yard/toys';
import { pets } from '../world/dino-care';
import { playing, controls, take } from './Interactions';
import { carried, toys } from './items';
import { showers } from './WorldItems';
import { useHatChase } from './HatChase';

const wet = '#5deaff';
function goggles() {
  const m = new Parts();
  for (const x of [-0.32, 0.32]) {
    m.oval(ink, [x, 0, 0], [0.36, 0.32, 0.11]);
    m.oval(wet, [x, 0, 0.07], [0.28, 0.25, 0.12]);
    m.oval(milk, [x - 0.09, 0.06, 0.19], [0.07, 0.08, 0.026]);
  }
  m.rod(sky, [0.72, 0, 0], [0.72, 0.87, 0], 0.07);
  return m.merge();
}
function hat() {
  const m = new Parts();
  m.disc(gold, [0, 0, 0], 0.79, 0.1);
  m.disc(gold, [0, 0.2, 0], 0.53, 0.39);
  m.disc(cherry, [0, 0.11, 0], 0.54, 0.12);
  return m.merge();
}
// All coordinates inside this component are relative to the village.
export function GrandpaSplash() {
  const chase = useHatChase();
  const root = useRef<T.Group>(null),
    offset = useWorldOffset();
  const art = useMemo(() => [hat(), goggles()], []);
  const grandpa = useRef<T.Object3D | undefined>(undefined);
  const seat = useRef(new T.Vector3(-16, 1.52, -10));
  const s = useMemo(() => ({ last: -10, hits: 0, away: 0, who: null as PlayerRuntime | null, jet: 0, water: 0 }), []);
  useEffect(() => {
    const receive = (v: T.Vector3, t: number) => {
      if (
        !useSettings.getState().surprises ||
        Math.hypot(v.x - offset.x - seat.current.x, v.z - offset.z - seat.current.z) > 3 ||
        t - s.last < 0.94
      )
        return;
      s.hits = t - s.last < 7 ? s.hits + 1 : 1;
      s.last = t;
    };
    showers.add(receive);
    return () => {
      showers.delete(receive);
      art.forEach((g) => g.dispose());
    };
  }, [offset, s, art]);
  useGameFrame(({ scene }, dt) => {
    if (!dt || !root.current) return;
    const t = gameClock.time,
      opa = grandpa.current?.parent ? grandpa.current : (grandpa.current = scene.getObjectByName('Opa'));
    if (!opa) return;
    seat.current.copy(opa.position);
    const [cap, spec, gun, stream] = root.current.children;
    const near = Array.from(players.values()).filter((p) => playing(p) && p.position.distanceTo(opa.position) < 10);
    const on = useSettings.getState().surprises,
      age = t - s.last;
    if (!on || !near.length) {
      s.hits = 0;
      s.who = null;
    }
    if (s.who && (!near.includes(s.who) || t > s.away)) s.who = null;
    if (on && !chase.busy())
      for (const p of near) {
        if (
          !s.who &&
          !carried(p) &&
          canBoard(p) &&
          Math.hypot(p.position.x - opa.position.x, p.position.z - opa.position.z) < 3.4 &&
          take(p, 'lick')
        ) {
          s.who = p;
          s.away = t + 6;
          playGiggle(p.position);
          emit('heart', opa.position, { count: 7 });
        }
      }
    cap.position.copy(s.who?.position ?? opa.position);
    cap.position.y += s.who ? 1.54 * s.who.size : 1.9;
    cap.rotation.z = 0.12 * Math.sin(6 * t);
    chase.animate(cap, opa, !!s.who);
    spec.visible = gun.visible = on && s.hits >= 2 && age < 6;
    spec.position.copy(opa.position).add(new T.Vector3(0, 1.3, 1.05));
    gun.position.copy(opa.position).add(new T.Vector3(0.84, 0.6, 0.75));
    const child = near.find((q) => q === s.who) ?? near[0];
    if (on && s.hits && age < 0.55) {
      opa.rotation.z += 0.24 * Math.sin(age * 32);
      if (age < dt * 1.1) {
        playGiggle(opa.position);
        emit('drop', opa.position, { count: 14, color: wet, up: 5 });
      }
    }
    stream.visible = !!child && gun.visible && age > 0.4;
    if (child && stream.visible) {
      gun.lookAt(globalVector(child.position));
      stream.children.forEach((m, j) => {
        const u = (t * 1.7 + j / 12) % 1;
        m.position.copy(gun.position).lerp(child.position, u);
        m.position.y += Math.sin(u * Math.PI) * 1.6;
      });
      if (t > s.jet) {
        s.jet = t + 0.45;
        emit('drop', child.position, { count: 7, color: wet });
        playSplash(child.position);
      }
    }
    root.current.userData.hits = s.hits;
  }, -0.5);
  return (
    <group ref={root} name="Waterpret">
      <mesh geometry={art[0]}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh visible={false} geometry={art[1]}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group visible={false}>
        <mesh>
          <boxGeometry args={[0.36, 0.38, 1.05]} />
          <meshLambertMaterial color={gold} />
        </mesh>
        <mesh position-z={0.53}>
          <sphereGeometry args={[0.2, 8, 6]} />
          <meshBasicMaterial color={sky} />
        </mesh>
      </group>
      <group visible={false}>
        {Array.from({ length: 12 }, (_, i) => (
          <mesh key={i}>
            <icosahedronGeometry args={[0.14]} />
            <meshBasicMaterial color={wet} />
          </mesh>
        ))}
      </group>
      {chase.view}
    </group>
  );
}
function Grove() {
  const tree = useRef<T.Group>(null);
  const state = useRef({ drop: 0, splash: 0 });
  useGameFrame((_, dt) => {
    if (!dt || !tree.current) return;
    const t = gameClock.time,
      s = state.current;
    tree.current.rotation.z = t < s.drop - 4.1 ? 0.13 * Math.sin(30 * t) : 0;
    for (const p of players.values()) {
      if (!playing(p)) continue;
      const { x, z } = p.position;
      const mounted = vehicleOf.has(p) && [...pets].some((d) => d.slot === p.slot && !d.entry.enabled);
      if (mounted && Math.hypot(x + 22, z + 6) < 2.9 && t > s.splash) {
        s.splash = t + 1.1;
        emit('chunk', p.position, { color: '#925633', count: 24, up: 4 });
        playGiggle(p.position);
        const pet = [...pets].find((d) => d.slot === p.slot);
        if (pet) pet.roll = t + 0.75;
      }
      if (Math.hypot(x + 20, z + 14) > 5 || !controls(p).pressed.noise || t < s.drop) continue;
      s.drop = t + 5;
      playPop(tree.current.position);
      const pos = globalVector(tree.current.position);
      let n = 0;
      for (const i of toys) {
        if (i.kind !== 'apple' || i.home.distanceTo(pos) > 12 || i.holder || i.car || i.tied || i.ready) continue;
        i.pos.copy(pos);
        i.pos.y = 3.7;
        i.last = t;
        i.flight = t + 2;
        i.by = p.slot;
        i.moving = true;
        i.velocity.set(Math.cos(n * 2) * 2.5, 2, Math.sin(n * 2) * 2.5);
        n++;
      }
    }
  });
  return (
    <>
      <group ref={tree} name="Brulboom" position={[-20, 0, -14]}>
        <mesh position-y={1.8}>
          <cylinderGeometry args={[0.39, 0.62, 3.7, 9]} />
          <meshLambertMaterial color="#a95c32" />
        </mesh>
        <mesh position-y={4}>
          <icosahedronGeometry args={[2.38, 1]} />
          <meshLambertMaterial color="#73bd40" />
        </mesh>
        {[-1, 0, 1].map((k) => (
          <mesh key={k} position={[k * 1.25, 3 + k * 0.53, 1.9]}>
            <sphereGeometry args={[0.42, 8, 7]} />
            <meshLambertMaterial color={cherry} />
          </mesh>
        ))}
      </group>
      <mesh position={[-22, 0.08, -6]} scale={[3, 0.08, 2.4]}>
        <sphereGeometry args={[1, 14, 7]} />
        <meshLambertMaterial color="#9d6340" />
      </mesh>
    </>
  );
}
function SleepyCloud() {
  const face = useRef<T.Group>(null);
  const s = useRef({ wake: 0, next: 0 });
  useGameFrame((_, dt) => {
    if (!dt || !face.current) return;
    const t = gameClock.time,
      state = s.current,
      g = face.current;
    const spray = t < fountain.until && Math.hypot(fountain.x - 13, fountain.z + 8) < 4.4;
    const call = [...players.values()].some((p) => playing(p) && p.position.distanceTo(g.position) < 6 && controls(p).pressed.noise);
    if (spray || call) {
      if (t > state.wake) {
        playGiggle(g.position);
        emit('heart', g.position, { count: 8 });
      }
      state.wake = t + 5;
      if (spray && state.next < t) {
        state.next = t + 8;
        burstConfetti(g.position, 28, 5);
      }
    }
    g.position.y = 4.8 + Math.sin(2 * t) * 0.26 + (state.wake > t ? Math.abs(Math.sin(t * 5)) : 0);
    g.children[0].visible = t < state.next;
    g.children[1].scale.y = state.wake > t ? 1 : 0.13;
  });
  return (
    <group ref={face} name="Droomwolk" position={[13, 4.8, -8]}>
      <group visible={false}>
        {rainbow.map((c, i) => (
          <mesh key={i} position={[4, 0, -0.8]}>
            <torusGeometry args={[4 + i * 0.27, 0.15, 6, 24, Math.PI]} />
            <meshBasicMaterial color={c} />
          </mesh>
        ))}
      </group>
      <group position={[0, 0, 1.45]}>
        {[-1, 1].map((k) => (
          <mesh key={k} position-x={0.72 * k}>
            <sphereGeometry args={[0.24, 10, 7]} />
            <meshBasicMaterial color={ink} />
          </mesh>
        ))}
      </group>
      {[-1, 0, 1].map((k) => (
        <mesh key={k} position={[k * 1.47, 0, 0]} scale={[1.59, k ? 0.87 : 1.41, 1.51]}>
          <sphereGeometry args={[1, 12, 8]} />
          <meshLambertMaterial color="#fff4fe" />
        </mesh>
      ))}
    </group>
  );
}

function Shore() {
  const spray = useRef<T.Group>(null),
    offset = useWorldOffset();
  const s = useRef({ until: 0, last: 0 });
  useEffect(() => {
    const splash = (point: T.Vector3, t: number) => {
      if (Math.hypot(point.x - offset.x - 12, point.z - offset.z + 7) < 4) s.current.until = t + 3;
    };
    showers.add(splash);
    return () => {
      showers.delete(splash);
    };
  }, [offset]);
  useGameFrame((_, dt) => {
    if (!dt || !spray.current) return;
    const t = gameClock.time;
    spray.current.visible = t < s.current.until;
    if (spray.current.visible) spray.current.children.forEach((o, j) => (o.position.y = 3.5 + 3 * Math.sin(t * 3 + j)));
    for (const p of players.values()) {
      const i = carried(p);
      if (!i?.full || !controls(p).pressed.noise || gameClock.time < s.current.last) continue;
      const buddy = [...players.values()].find((q) => q !== p && playing(q) && p.position.distanceTo(q.position) < 6);
      if (buddy && take(p, 'noise')) {
        s.current.last = t + 0.6;
        emit('drop', buddy.position, { count: 21, color: wet, up: 4 });
        playSplash(buddy.position);
        i.full = false;
      }
    }
  }, -2);
  return (
    <group ref={spray} position={[12, 0, -7]} visible={false}>
      {Array.from({ length: 16 }, (_, i) => (
        <mesh key={i} position={[3 * Math.cos(i), 2, 3 * Math.sin(i)]}>
          <icosahedronGeometry args={[0.3]} />
          <meshBasicMaterial color={i % 2 ? wet : milk} />
        </mesh>
      ))}
    </group>
  );
}
export function Reactions({ area }: { area: number }) {
  return area === -1 ? <GrandpaSplash /> : area === -2 ? <SleepyCloud /> : area === -4 ? <Grove /> : area === -7 ? <Shore /> : null;
}
