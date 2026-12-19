import { recordPlay } from '../playStats';
import { useEffect, useMemo, useRef } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as T from 'three';
import { playBell, playXylo } from '../audio';
import { assistance } from '../assist';
import { gameClock, useGameFrame } from '../clock';
import { burstConfetti, emit, ring } from '../fx';
import { getInput, type SourceId } from '../input';
import type { PlayerRuntime } from '../runtime';
import { Toys } from '../village/house-art';
import { arrow, bow, sheepPen } from './farm-country';
import { bedX, herd, lambs, newFlock, pen, ribbons, type Shepherd } from './farm-herding';

function prize(color: string) {
  const t = new Toys();
  t.star([0, 0, 0], 0.66, color);
  return t.finish();
}

export function FarmPasture({ animal, kids }: { animal: T.BufferGeometry; kids: PlayerRuntime[] }) {
  const art = useMemo(
    () => ({ yard: sheepPen(), bows: ribbons.map(bow), pointer: arrow(), gold: prize('#ffca0d'), silver: prize('#f4fbff') }),
    []
  );
  const group = useRef<T.Group>(null);
  const state = useMemo(
    () => ({
      flock: newFlock(),
      dogs: [] as Shepherd[],
      rest: 0,
      home: 0,
      guided: new Set<number>(),
      seats: Array.from({ length: 4 }, () => ({ x: 0, z: 0, call: false, help: 0 }))
    }),
    []
  );
  useEffect(() => () => {
    if (state.guided.size && state.home < state.flock.length) recordPlay('Schapen drijven', 'leave');
  }, [state]);
  useGameFrame((_, dt) => {
    if (!dt || !group.current) return;
    const t = gameClock.time,
      s = state;
    s.dogs.length = 0;
    for (const kid of kids) {
      const p = kid.position;
      if (p.y > 3.5 || p.z < 2 || p.x < -10 || p.x > 38) continue;
      const dog = s.seats[kid.slot];
      dog.x = p.x;
      dog.z = p.z;
      dog.help = assistance(kid.slot);
      dog.call = getInput(kid.source as SourceId).pressed.noise;
      s.dogs.push(dog);
    }
    if (s.rest && t >= s.rest) {
      s.rest = 0;
      s.home = 0;
      s.guided.clear();
      s.flock = newFlock();
      for (const [x, z] of lambs) emit('puff', [x, 0.65, z], { count: 5, color: '#fff3da' });
    }
    herd(s.flock, s.dogs, dt);
    for (const [i, l] of s.flock.entries()) {
      const [lamb, guide, star] = group.current.children[i].children;
      // Merely approaching a lamb can nudge it. Count one attempt per
      // lamb after a call or real progress towards the gate, never per frame.
      if (!s.guided.has(i) && (l.called || l.z > lambs[i][1] + 3)) {
        if (!s.guided.size) recordPlay('Schapen drijven', 'start');
        s.guided.add(i);
        recordPlay('Schapen drijven', 'attempt');
      }
      const moving = l.speed > 0.15;
      const target = moving ? l.yaw : 0.68 * Math.sin(t * 0.68 + i);
      const turn = target - lamb.rotation.y;
      lamb.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 8));
      lamb.rotation.z = 0.07 * Math.sin(t * (moving ? 9 : 2.5) + i);
      const height = l.home ? 0.34 * Math.min(1, Math.max(0, l.z - pen.gate - 2)) : 0.06;
      const hop = l.boost ? 0.79 : moving ? 0.27 : s.rest ? 0.46 : 0.028;
      lamb.position.set(l.x, height + Math.abs(Math.sin(t * (moving ? 10 : 4) + i)) * hop, l.z);
      guide.visible = !l.home && (l.guided > 0 || s.dogs.some((d) => Math.hypot(d.x - l.x, d.z - l.z) < 10));
      if (guide.visible) {
        guide.rotation.y = Math.atan2(pen.x - l.x, pen.gate - l.z);
        const d = 1.96 + 0.18 * Math.sin(t * 5);
        guide.position.set(l.x + d * Math.sin(guide.rotation.y), 0.17, l.z + d * Math.cos(guide.rotation.y));
      }
      if (!star.visible && l.home) {
        s.home++;
        recordPlay('Schapen drijven', 'success');
        playXylo(1 + s.home * 2, lamb.position);
        ring([bedX(i), 0.42, pen.bed], { color: ribbons[i], radius: 1.75 });
        emit('heart', [l.x, 2, l.z], { count: 6, color: ribbons[i], up: 3 });
        (star as T.Mesh).geometry = l.called ? art.silver : art.gold;
        if (s.home === s.flock.length) {
          recordPlay('Schapen drijven', 'finish');
          s.rest = t + 18;
          playBell([pen.x, 3, pen.gate]);
          burstConfetti([pen.x, 4, pen.gate], 44, 6);
        }
      }
      star.visible = l.home;
      if (l.home) {
        star.rotation.y = t * 1.65;
        star.position.y = 2.95 + 0.19 * Math.sin(t * 3 + i);
      }
    }
  });
  return (
    <>
      <mesh geometry={art.yard} name="Schapenweide" castShadow receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group ref={group}>
        {lambs.map(([x, z], i) => (
          <group key={i}>
            <mesh geometry={animal} name={'Lam ' + i} position={[x, 0, z]} scale={0.78} castShadow>
              <meshLambertMaterial vertexColors />
              <mesh geometry={art.bows[i]}>
                <meshLambertMaterial vertexColors />
              </mesh>
            </mesh>
            <mesh geometry={art.pointer} visible={false}>
              <meshLambertMaterial vertexColors />
            </mesh>
            <mesh name={'Thuis ' + i} geometry={art.gold} position={[bedX(i), 3, pen.bed]} visible={false}>
              <meshBasicMaterial vertexColors />
            </mesh>
          </group>
        ))}
      </group>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider position={[pen.x, 0.6, pen.bed + 2.6]} args={[5, 0.6, 0.15]} />
        {[-1, 1].map((side) => (
          <group key={side}>
            <CuboidCollider position={[pen.x + side * 5, 0.6, pen.gate + 3.55]} args={[0.15, 0.6, 3.55]} />
            <CuboidCollider position={[pen.x + side * 4.18, 0.6, pen.gate]} args={[0.83, 0.6, 0.15]} />
            <CuboidCollider position={[pen.x + side * pen.width, 1.8, pen.gate]} args={[0.21, 1.8, 0.21]} />
          </group>
        ))}
      </RigidBody>
    </>
  );
}
