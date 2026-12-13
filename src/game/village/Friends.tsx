import { useEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { playBoing, playCheep, playCluck, playSneeze, playSnore, playSquawk, playXylo } from '../audio';
import { gameClock, gameNow, useGameFrame } from '../clock';
import { emit, ring } from '../fx';
import { plush } from '../player/sculpt';
import { players, type PlayerRuntime } from '../runtime';
import { useSettings } from '../settings';
import { useGame } from '../store';
import { discover } from './book';
import { makeFriends } from './friends-art';
import { KeepsakeDecor } from './KeepsakeDecor';
import { lastBounce } from './friends-events';

const teddy = new T.Vector3(15.25, 0, 4.7);
const mat = new T.Vector3(12.85, 0.22, 1.66);
const nest = new T.Vector3(9.92, 0, 3.94);
const colours = ['#fff0ab', '#ff9c97', '#fcfcff'];
const flight = (t: number) => 4 * t * (1 - t);
const unit = (t: number) => T.MathUtils.clamp(t, 0, 1);
const eggs = [0, 1, 2];

// Three eggs are reused on every trip. One hatches on the sleeping bear,
// whose sneeze sends all three chicks fluttering back to their mother.
export function Friends() {
  const art = useMemo(makeFriends, []);
  useEffect(
    () => () => {
      for (const g of Object.values(art)) g.dispose();
    },
    [art]
  );
  const butterfly = useRef<T.Group>(null);
  const hen = useRef<T.Group>(null),
    bear = useRef<T.Group>(null),
    head = useRef<T.Group>(null),
    brood = useRef<T.Group>(null);
  const state = useMemo(
    () => ({
      flutter: -100,
      perched: -100,
      awake: -100,
      snore: 0,
      demo: 0,
      lastNoise: new WeakMap<PlayerRuntime, number>(),
      origin: new T.Vector3(),
      direction: new T.Vector3(),
      participants: new Set<PlayerRuntime>()
    }),
    []
  );
  useGameFrame((_, dt) => {
    const bird = hen.current,
      body = bear.current,
      face = head.current,
      babies = brood.current;
    const game = useGame.getState();
    if (!dt || !bird || !body || !face || !babies || game.phase !== 'play') return;
    const t = gameClock.time,
      s = state;
    if (!s.demo) s.demo = t + 17;
    let called = false,
      close = false,
      nearby = false,
      waking = false;
    for (const p of players.values()) {
      if (p.bot || p.asleep || game.players.find((k) => k.slot === p.slot)?.picking) continue;
      const noise = p.noiseAt > 0 && gameNow() - p.noiseAt < 110 && s.lastNoise.get(p) !== p.noiseAt;
      if (noise) s.lastNoise.set(p, p.noiseAt);
      const d = p.position.distanceTo(teddy);
      if (d < 5) close = true;
      if (p.position.distanceTo(nest) < 7.8) nearby = true;
      if (noise && d < 3.08) {
        if (t - s.awake > 2) waking = true;
        discover('bear', p.slot);
      }
      const bounced = lastBounce.get(p) ?? -1;
      if (bounced > 0) lastBounce.delete(p);
      // Merely landing shows the trick. Call the hen, even from the top of
      // the bounce, to actually participate in it and collect the photo.
      if (bounced > 0 && t - bounced < 0.12) called = true;
      const overMat = Math.hypot(p.position.x - 12, p.position.z - 1) < 2.55;
      if (noise && (overMat || (d >= 3.08 && p.position.distanceTo(bird.position) < 3.15))) {
        called = true;
        s.participants.add(p);
        emit('feather', p.position, { count: 5, color: colours });
      }
    }
    // A short demonstration plays only when someone is close enough to see it.
    // Never award a discovery for just watching.
    if (t - s.perched > 6.65 && (called || (nearby && t > s.demo && useSettings.getState().surprises))) {
      s.perched = t;
      s.origin.copy(bird.position);
      s.demo = t + 36;
      playCluck(bird.position);
    }
    const age = t - s.perched;
    if (age < 0.54) {
      const u = age / 0.54;
      bird.position.lerpVectors(s.origin, mat, u);
      bird.position.y += 1.02 * flight(u);
      bird.rotation.y = T.MathUtils.damp(bird.rotation.y, 2.38, 11, dt);
    } else if (age < 1.98) {
      if (age - dt < 0.54) {
        playBoing(mat, 1.42);
        ring(mat, { radius: 1.75, color: '#ffdb47' });
        emit('feather', mat, { count: 9, color: colours });
      }
      const u = (age - 0.54) / 1.44;
      bird.position.copy(mat);
      bird.position.y += 4.23 * flight(u);
      bird.rotation.y = 2.38 + u * Math.PI * 1.35;
      if (age >= 1 && age - dt < 1) playSquawk(bird.position);
    } else if (age < 2.66) {
      const u = (age - 1.98) / 0.68;
      bird.position.lerpVectors(mat, nest, u);
      bird.position.x += u * 0.66 * Math.sin(0.93 * t);
      bird.position.z += u * 0.29 * Math.sin(1.86 * t);
      bird.position.y += 1.26 * flight(u);
      bird.rotation.y = T.MathUtils.damp(bird.rotation.y, 4.96, 9, dt);
    } else {
      bird.position.set(
        nest.x + 0.66 * Math.sin(0.93 * t),
        0.013 + 0.089 * Math.abs(Math.sin(t * 7)),
        nest.z + 0.29 * Math.sin(t * 1.86)
      );
      bird.rotation.y = T.MathUtils.damp(bird.rotation.y, Math.PI * 2 + 0.92 * Math.cos(0.93 * t), 7, dt);
    }
    bird.rotation.x = age > 2.66 ? 0.53 * Math.pow(Math.max(0, Math.sin(t * 2.7)), 6) : 0.125 * Math.sin(t * 16);
    bird.rotation.z = 0.084 * Math.sin(t * 9);
    for (const side of [-1, 1])
      bird.children[side < 0 ? 1 : 2].rotation.z = side * (age < 2.66 ? 0.75 * Math.sin(t * 27) : -0.8 + 0.084 * Math.sin(t * 5));
    if (age >= 1) {
      for (const p of s.participants) if (players.get(p.slot) === p && !p.asleep) discover('egg', p.slot);
      s.participants.clear();
    }

    // A butterfly tickles the bear's nose. His sneeze blows it onto the
    // hen's comb. Children's own calls and launches always take precedence.
    const fly = butterfly.current;
    if (fly) {
      if (!useSettings.getState().surprises || age < 6.65 || !nearby || waking) {
        s.flutter = -100;
      } else if (t - s.flutter > 28 && t - s.awake > 4 && s.demo - t > 7) {
        s.flutter = t;
      }
      const a = t - s.flutter;
      fly.visible = a < 5.7;
      if (fly.visible) {
        const approach = unit(a / 2.3);
        const blown = unit((a - 3.27) / 0.94);
        const leave = unit((a - 4.65) / 1.05);
        const perch = s.direction.copy(bird.position);
        perch.y += 1.72;
        fly.position.set(14.94, 1.68, 5.44).lerp(perch, 1 - approach + blown);
        fly.position.y += 1.34 * flight(approach) + 1.65 * flight(blown) + leave * 2.5;
        fly.position.z += Math.sin(approach * Math.PI * 3) * 0.55 + leave * 1.8;
        fly.position.x -= leave * 2.4;
        fly.rotation.y = Math.PI * (blown - 0.5) + 0.32 * Math.sin(a * 4);
        fly.scale.setScalar(Math.min(1, a * 4, (1 - leave) * 2));
        for (const wing of fly.children) wing.rotation.z = wing.scale.x * (0.66 + 0.54 * Math.sin(a * 25));
        if (a >= 2.6 && a - dt < 2.6) waking = true;
        if (a > 4.21 && a < 4.65) {
          bird.rotation.x = -0.26;
          bird.rotation.z = 0.22 * Math.sin(a * 19);
          if (a - dt <= 4.21) playCluck(bird.position);
        }
      }
    }
    if (age >= 1.97 && age - dt < 1.97) waking = true;
    if (waking) {
      s.awake = t;
      emit('star', [teddy.x, 2.45, teddy.z], { count: 7, color: colours });
      playXylo(4, teddy, 0.5);
    }
    const awake = t - s.awake;
    const sneeze = Math.sin(unit((awake - 0.58) / 0.32) * Math.PI);
    const alert = 1 - unit((awake - 2.6) / 0.58);
    if (awake >= 0.67 && awake - dt < 0.67) {
      playSneeze(teddy);
      emit('feather', [teddy.x, 1.74, teddy.z + 0.59], { count: 14, color: colours, speed: 5, up: 3.75 });
    }
    if (close && !alert && s.snore < t) {
      playSnore(teddy);
      s.snore = t + 4.4;
    }
    body.position.y = sneeze * 0.36;
    body.scale.y = 1 + 0.031 * Math.sin(t * 3) - 0.106 * sneeze;
    face.rotation.z = T.MathUtils.damp(face.rotation.z, (1 - alert) * 0.3 + 0.06 * Math.sin(t * 2), 11, dt);
    face.rotation.x = T.MathUtils.damp(face.rotation.x, (1 - alert) * 0.27 - 0.18 * alert + 0.68 * sneeze, 17, dt);
    const open = alert > 0.2 && sneeze < 0.49;
    face.children[1].visible = open;
    face.children[2].visible = !open;
    face.children[3].visible = !alert;
    face.children[3].scale.setScalar(0.18 + 0.121 * Math.sin(t * 3));

    for (const i of eggs) {
      const shell = babies.children[i * 2],
        baby = babies.children[i * 2 + 1];
      const start = 1 + i * 0.188;
      const u = (age - start) / 0.97;
      shell.visible = u >= 0 && u < 1;
      baby.visible = u >= 1 && age < 6.56;
      if (!shell.visible && !baby.visible) continue;
      const end = s.direction.set(teddy.x - i * 1.2, i === 0 ? 2.54 : 0.04, teddy.z + 0.29 * i);
      if (shell.visible) {
        shell.position.lerpVectors(mat, end, u);
        shell.position.y += 4.23 * flight((start - 0.54) / 1.44) * (1 - u) + 0.12 + 0.24 * u + 1.54 * flight(u);
        shell.rotation.z = u * Math.PI * 2;
        shell.scale.setScalar(0.5 + unit(u * 8) * 0.5);
      }
      if (!baby.visible) continue;
      if (u - dt / 0.97 < 1) {
        emit('puff', end, { count: 6, size: 0.18, color: colours, speed: 1.3 });
        playXylo(3 + i * 2, end, 0.57);
      }
      const jump = unit((age - 2.64 - 0.065 * i) / 0.99);
      const follow = unit((age - 5.67) / 0.88);
      baby.position.lerpVectors(end, bird.position, jump);
      baby.position.x += (1 - i) * 1.02 * jump * (1 - follow);
      baby.position.z += (i === 1 ? 1.18 : 0.78) * jump * (1 - follow);
      baby.position.y += 1.62 * flight(jump) + 0.31 * flight(follow) + 0.16 * Math.abs(Math.sin(10 * t + i));
      baby.rotation.y = 0.62 * Math.sin(3 * t + i);
      baby.rotation.z = 0.12 * Math.sin(13 * t + i);
      baby.scale.setScalar(0.69 * (1 - follow));
      if (age >= 3.7 && age - dt < 3.7 && i === 0) {
        emit('heart', bird.position, { count: 5, color: '#ff678d', up: 3 });
        playCheep(bird.position);
      }
    }
  });
  return (
    <>
      <KeepsakeDecor />
      <group name="Neuskriebel" ref={butterfly} visible={false}>
        {[-1, 1].map(side => <mesh key={side} geometry={art.butterfly} material={plush} scale-x={side} />)}
      </group>
      <group ref={bear} position={teddy} rotation-y={-0.41}>
        <mesh geometry={art.teddy} material={plush} castShadow />
        <group ref={head} position-y={1.56}>
          <mesh geometry={art.face} material={plush} castShadow />
          <mesh geometry={art.awake} material={plush} visible={false} />
          <mesh geometry={art.asleep} material={plush} />
          <mesh geometry={art.bubble} material={plush} position={[0.125, -0.214, 0.908]} scale={0.17} />
        </group>
      </group>
      <group ref={hen} position={nest} rotation-y={Math.PI * 2}>
        <mesh geometry={art.hen} material={plush} castShadow />
        {[-1, 1].map((side) => (
          <mesh key={side} geometry={art.wing} material={plush} position={[side * 0.462, 0.689, 0]} scale-x={side} castShadow />
        ))}
      </group>
      <group ref={brood}>
        {eggs.flatMap((i) => [
          <mesh key={'egg' + i} geometry={art.egg} material={plush} visible={false} castShadow />,
          <mesh key={'chick' + i} geometry={art.chick} material={plush} visible={false} castShadow />
        ])}
      </group>
    </>
  );
}
