import { assistance } from '../assist';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { useMemo, useRef, useEffect } from 'react';
import * as T from 'three';
import { playCheep, playTwinkle, playXylo } from '../audio';
import { gameNow, useGameFrame } from '../clock';
import { emit, ring, burstConfetti } from '../fx';
import { players, type PlayerRuntime } from '../runtime';
import { useSettings } from '../settings';
import { useGame } from '../store';
import { useSeeThrough } from '../world/seeThrough';
import { discover, useBook } from './book';
import { makeSurprises, flavours } from './surprises-art';
import { stops, useIceParty } from './IceParty';

const van = new T.Vector3(-5.5, 0.65, 12.21);
const snow = ['#b8e4ff', '#faffff', '#e1eaff'];

export function Surprises() {
  const allowed = useSettings((s) => s.surprises);
  const target = useBook((s) => s.target);
  // Even with spontaneous events disabled a family can explicitly request either postcard.
  const active = allowed || target === 'visitor' || target === 'ice';
  return active ? <IceCream /> : null;
}

function IceCream() {
  const art = useMemo(makeSurprises, []);
  const party = useIceParty(art);
  const tower = useRef<T.Group>(null);
  const truck = useRef<T.Group>(null),
    mascot = useRef<T.Group>(null),
    sign = useRef<T.Mesh>(null);
  const cones = useRef<T.Group>(null),
    markers = useRef<T.Group>(null);
  const state = useMemo(
    () => ({
      age: 0,
      skipTo: 0,
      bellyUntil: 0,
      nextBelly: 0,
      twirlUntil: 0,
      heading: -0.325,
      snowUntil: 0,
      nextFlake: 0,
      nextSong: 0,
      note: 0,
      nextVisit: 26,
      serving: new Map<PlayerRuntime, { scoops: number; hug: boolean; take: number; given: number; guest?: T.Vector3 }>()
    }),
    []
  );
  useSeeThrough(truck, van.x, van.z, 2.1, 0.2);
  useEffect(
    () => () => {
      for (const g of [art.truck, art.arm, art.penguin, art.sundae, art.marker, ...art.extras]) g.dispose();
    },
    [art]
  );
  useGameFrame((_, dt) => {
    if (!dt || !mascot.current || !sign.current || !markers.current || !cones.current || useGame.getState().phase !== 'play') return;
    const s = state;
    const t = (s.age += dt);
    const bird = mascot.current;
    const celebrating = party.event.phase === 'celebrating';
    if (tower.current) {
      tower.current.visible = celebrating;
      tower.current.rotation.z = Math.sin(t * 6) * 0.19;
      tower.current.scale.setScalar(Math.min(1, party.event.age * 2.4) * 1.55);
    }
    const hint = useBook.getState().target;
    const spontaneous = useSettings.getState().surprises;
    const kids = useGame.getState().players;
    let nearby = false;
    for (const p of players.values()) if (!p.bot && !p.asleep && p.position.z > 6 && Math.abs(p.position.x - 7) < 5) nearby = true;
    // A little skating lap that ends when someone comes to meet the penguin.
    if (t > s.nextVisit && spontaneous && !nearby && hint !== 'visitor') {
      s.nextVisit = t + 31;
      s.skipTo = t + 7;
    }
    if (nearby || hint === 'visitor') s.skipTo = 0;
    // After meeting the penguin, call again to see it slide on its belly.
    // Keep a child with ice cream in reach, and leave the fire station clear.
    for (const [p, order] of s.serving) {
      if (p.bot || p.asleep || players.get(p.slot) !== p) continue;
      if (order.take >= 0 && p.position.distanceTo(bird.position) < 6) {
        s.bellyUntil = 0;
        break;
      }
      if (order.hug && t > s.nextBelly && p.noiseAt > 0 && gameNow() - p.noiseAt < 115) {
        s.nextBelly = t + 5;
        s.bellyUntil = t + 2.85;
        bird.userData.jumpUntil = t;
        playCheep(bird.position);
      }
    }
    if (celebrating) s.skipTo = s.bellyUntil = 0;
    const moving = s.skipTo > t || s.bellyUntil > t;
    const phase = s.bellyUntil > t ? (s.bellyUntil - t) / 2.85 : (s.skipTo - t) / 7;
    const slide = moving ? Math.sin(phase * Math.PI) ** 2 : 0;
    bird.position.x = T.MathUtils.damp(bird.position.x, 7 + 4.4 * slide, 9, dt);
    bird.position.z = T.MathUtils.damp(bird.position.z, 10.8 + slide, 9, dt);
    const hopping = bird.userData.jumpUntil > t;
    const tilt = moving && !hopping ? Math.min(1, slide * 5) : 0;
    bird.rotation.order = 'YXZ';
    bird.rotation.x = T.MathUtils.damp(bird.rotation.x, 1.39 * tilt, 12, dt);
    bird.position.y = 0.044 + 0.52 * Math.sin(bird.rotation.x) + Math.abs(Math.sin(t * (hopping ? 10 : 4))) * (hopping ? 0.48 : 0.045);
    bird.rotation.z = Math.sin(t * 5) * 0.064;
    s.heading = T.MathUtils.damp(s.heading, moving ? 1.43 * Math.tanh((phase - 0.5) * 14) : -0.325 + 0.32 * Math.sin(t * 1.35), 8, dt);
    bird.rotation.y = s.heading - 2 * Math.PI * Math.max(0, (s.twirlUntil - t) / 1.18);
    for (let i = 0; i < 2; ++i) {
      const wing = bird.children[i + 1];
      wing.rotation.z = hopping ? 0.3 + Math.sin(t * 22) * 0.86 : Math.sin(t * 3 + i) * 0.15 - 0.61;
    }
    sign.current.rotation.z = 0.12 * Math.sin(2.78 * t);
    for (const p of s.serving.keys()) if (players.get(p.slot) !== p) s.serving.delete(p);
    for (const cone of cones.current.children) cone.visible = false;
    let carrying = false,
      someoneClose = false;
    for (const p of players.values()) {
      if (p.bot || p.asleep || p.isLaunched() || kids.find((k) => k.slot === p.slot)?.picking) continue;
      let order = s.serving.get(p);
      if (!order) {
        order = { scoops: 0, hug: false, take: -1, given: -1 };
        s.serving.set(p, order);
      }
      const pos = p.position;
      const d = pos.distanceTo(van);
      if (d < 9) someoneClose = true;
      if (d < 2.82 + 0.44 * assistance(p.slot) && order.take < 0 && pos.y < 2.34) {
        order.take = t;
        order.scoops = 0;
        discover('ice', p.slot);
        playTwinkle(pos);
        emit('heart', pos, { count: 6, speed: 1.55, up: 3, color: flavours });
      }
      if (order.take >= 0) {
        for (let i = 0; i < stops.length; i++) {
          if (
            order.scoops & (1 << i) ||
            Math.hypot(pos.x - stops[i][0], pos.z - stops[i][1]) > 1.11 + 0.85 * assistance(p.slot) ||
            pos.y > 2.65
          )
            continue;
          order.scoops |= 1 << i;
          if (party.event.can(p)) party.event.start(p);
          playXylo(3 + i, pos);
          emit('star', pos, { color: flavours[i + 1], count: 8, up: 4, gravity: 5 });
        }
        order.guest = party.offer(p, order.scoops);
        if (order.guest) {
          order.given = t;
          order.take = -1;
        }
      }
      const dist = bird.position.distanceTo(pos);
      if (dist > 2.81) order.hug = false;
      if (!order.hug && dist < 2.18 + 0.44 * assistance(p.slot)) {
        order.hug = true;
        discover('visitor', p.slot);
        playCheep(bird.position);
        emit('heart', [bird.position.x, 1.86, bird.position.z], { count: 9, color: ['#ff73b2', '#ffe367'], speed: 2, up: 3 });
        bird.userData.jumpUntil = t + 1.6;
        if (order.take >= 0) {
          order.given = t;
          order.take = -1;
          s.snowUntil = t + 9;
          const all = order.scoops === 7;
          if (all) {
            s.twirlUntil = t + 1.18;
            burstConfetti(bird.position, 54, 6);
          }
          for (const kid of players.values()) {
            if (kid.bot || kid.asleep || kid.position.distanceTo(bird.position) > 4) continue;
            if (!kid.isLaunched()) kid.feed();
            if (all && kid.grounded) kid.hop(9.8);
          }
        }
      }
      if (order.take >= 0 || (order.given >= 0 && t - order.given < 0.52)) {
        const c = cones.current.children[p.slot];
        const age = t - order.take;
        const giving = order.take < 0;
        const f = T.MathUtils.clamp(giving ? (t - order.given) / 0.52 : age / 0.51, 0, 1);
        carrying = true;
        c.visible = true;
        c.position.set(pos.x + 1.01 * p.size, pos.y + 0.61 * p.size + 0.121 * Math.sin(t * 4), pos.z - 0.39);
        if (giving) c.position.lerp(order.guest ?? bird.position, f).y += (order.guest ? 0 : 1.2) * f;
        else if (f < 1) c.position.lerp(van, 1 - f).y += 1 - f;
        c.position.y += Math.sin(Math.PI * f) * 0.9;
        c.scale.setScalar(0.78 * (giving ? 1 - f : 1));
        c.rotation.z = 0.18 * Math.sin(t * 4 + p.slot);
        let count = 0;
        for (let i = 0; i < 3; i++) {
          const scoop = c.children[i + 1];
          scoop.visible = !!(order.scoops & (1 << i));
          if (scoop.visible) scoop.position.y = 0.827 + 0.446 * ++count;
        }
      }
    }
    markers.current.visible = carrying;
    if (spontaneous && someoneClose && s.nextSong <= t) {
      playXylo([0, 2, 4, 7, 5, 4][s.note], van, 0.48);
      s.note = (s.note + 1) % 6;
      s.nextSong = t + (s.note === 0 ? 37 : 0.242);
    }
    if (t > s.nextFlake && (moving || s.snowUntil > t)) {
      s.nextFlake = t + 0.115;
      if (moving) emit('puff', bird.position, { count: 2, size: 0.185, up: 0.64, life: 0.74, color: snow });
      if (s.snowUntil > t) {
        emit('puff', [bird.position.x, 4.78, bird.position.z], {
          count: 8,
          size: 0.097,
          spread: 6,
          life: 2.86,
          gravity: 1.8,
          up: -1.6,
          drag: 0.21,
          color: snow
        });
        if (Math.floor(t * 8) % 5 === 0) ring(bird.position, { radius: 3, color: '#acf8ff', duration: 1 });
      }
    }
  });
  return (
    <>
      <RigidBody type="fixed" position={[van.x, 0, van.z]} colliders={false}>
        <CuboidCollider position-y={1.16} args={[1.97, 1.16, 0.93]} />
      </RigidBody>
      <group ref={truck} position={[van.x, 0, van.z]}>
        <mesh geometry={art.truck} castShadow receiveShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
        <mesh ref={sign} geometry={art.sundae} position={[-0.64, 2.47, 0]} scale={1.48} castShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
      </group>
      <group ref={mascot} position={[7, 0.04, 10.8]}>
        <mesh geometry={art.penguin} castShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} geometry={art.arm} position={[0.447 * side, 0.811, 0]} rotation-y={side < 0 ? Math.PI : 0} castShadow>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
        <group name="Reuzenijsje" ref={tower} visible={false} position-y={1.91}>
          <mesh geometry={art.sundae}>
            <meshLambertMaterial vertexColors />
          </mesh>
          {art.extras.map((g, i) => (
            <mesh key={i} geometry={g} position-y={1.3 + i * 0.48}>
              <meshLambertMaterial vertexColors />
            </mesh>
          ))}
        </group>
      </group>
      {party.view}
      <group ref={markers} visible={false}>
        {stops.map(([x, z], i) => (
          <mesh key={i} position={[x, 0.024, z]} geometry={art.marker}>
            <meshBasicMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <group ref={cones}>
        {[0, 1, 2, 3].map((slot) => (
          <group key={slot} visible={false}>
            <mesh geometry={art.sundae}>
              <meshLambertMaterial vertexColors />
            </mesh>
            {art.extras.map((g, i) => (
              <mesh key={i} geometry={g}>
                <meshLambertMaterial vertexColors />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </>
  );
}
