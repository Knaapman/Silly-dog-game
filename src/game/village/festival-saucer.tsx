import { useRef, useMemo, useEffect } from 'react';
import * as T from 'three';
import { playMoo, playXylo } from '../audio';
import { gameNow, useGameFrame } from '../clock';
import { emit, ring } from '../fx';
import { players } from '../runtime';
import { useGame } from '../store';
import { saucer } from './festival-art';

export function Visit({ state }: { state: { age: number; event: string } }) {
  const ship = useMemo(saucer, []);
  useEffect(() => () => ship.dispose(), [ship]);
  const pilot = useRef<T.Mesh>(null),
    ray = useRef<T.Mesh>(null);
  const stateOfFlight = useRef({ active: false, heard: 0, reply: 0, answer: 0, next: 0 });
  useGameFrame((_, dt) => {
    const ufo = pilot.current,
      cone = ray.current;
    if (!ufo || !cone) return;
    const f = stateOfFlight.current;
    const day = state.age % 132;
    const family = useGame.getState().players;
    const target =
      family.find((p) => p.species === 'cow' && !p.asleep && !p.picking && !p.bot) ??
      family.find((p) => !p.bot && !p.picking && !p.asleep);
    const animal = target && players.get(target.slot);
    ufo.visible = cone.visible = state.event === 'visitor' && !!animal;
    if (!ufo.visible || !animal) {
      f.active = false;
      return;
    }
    const age = day - 45,
      t = state.age;
    const withoutLanding = T.MathUtils.smoothstep(age, 0, 1.35) * (1 - T.MathUtils.smoothstep(age, 9.5, 11));
    const { x, z } = animal.position;
    if (!f.active) {
      f.active = true;
      f.heard = gameNow();
      f.reply = t + 1.6;
      f.answer = 0;
      f.next = t + 1;
      ufo.position.set(x - 5, 7, z - 2.7);
    }
    for (const p of players.values()) {
      if (p.bot || p.asleep || p.noiseAt <= f.heard) continue;
      f.heard = p.noiseAt;
      if (!f.reply && t > f.answer + 0.7) f.reply = t + 0.49;
    }
    if (dt && f.reply && t >= f.reply) {
      f.reply = 0;
      f.answer = t;
      playMoo(ufo.position);
      emit('heart', ufo.position, { count: 5, color: '#ff8bd6', speed: 2.1, up: 2.2 });
    }
    const bob = t - f.answer;
    const wobble = bob < 0.89 ? Math.sin(bob * 7) * 0.34 : 0;
    ufo.position.x = T.MathUtils.damp(ufo.position.x, x + 2.25 * Math.sin(age * 0.91 - 1.42), 3, dt);
    ufo.position.z = T.MathUtils.damp(ufo.position.z, z - 1.53 + Math.cos(age * 0.72), 3, dt);
    ufo.position.y = 3.41 + 0.23 * Math.sin(t * 2.7) + wobble + 3.6 * (1 - withoutLanding);
    ufo.rotation.set(0.16, 0.27 * Math.sin(age * 3), 0.12 * Math.cos(age * 2) + wobble);
    ufo.scale.setScalar(withoutLanding * 0.91);
    cone.position.copy(ufo.position);
    cone.position.y *= 0.5;
    cone.scale.set(withoutLanding, ufo.position.y, withoutLanding);
    if (dt && t >= f.next && age < 9.5) {
      f.next = t + 0.69;
      ring([ufo.position.x, 0.14, ufo.position.z], { color: '#8ffeff', radius: 1.04, duration: 0.64 });
      playXylo([4, 1, 6, 5][Math.floor(age / 0.69) % 4], ufo.position, 0.137);
    }
  }, 0.2);
  return (
    <>
      <mesh ref={pilot} visible={false} geometry={ship}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh ref={ray} visible={false}>
        <cylinderGeometry args={[0.241, 0.89, 1, 20, 1, true]} />
        <meshBasicMaterial transparent opacity={0.195} depthWrite={false} color="#6afff4" />
      </mesh>
    </>
  );
}
