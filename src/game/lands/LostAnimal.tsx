import { LabelSprite } from '../nameplates';
import { useEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { assistance } from '../assist';
import { playAnimalNoise, playCheep, playCluck, playRoar } from '../audio';
import { gameClock, useGameFrame } from '../clock';
import { burstConfetti, emit, ring } from '../fx';
import { makeCue } from '../noiseCue';
import { take } from '../play/Interactions';
import { useParkEvent } from '../play/ParkEvents';
import { lerpAngle } from '../player/physics';
import { canBoard, players, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { hintLayer } from '../views';
import { flower } from './dino-art';
import { tracks } from './dino-stamp-art';
import { chick } from './farm-art';
import { arrow } from './farm-country';
import { spottedDino, stripedChick } from './lost-animal-art';

type Tractor = { x: number; z: number; yaw: number; riders: PlayerRuntime[] };
type Family = 'chick' | 'dino';
const homes = { chick: { homeX: -18, homeZ: -6 }, dino: { homeX: 8, homeZ: 28 } };

function dance(bird: T.Object3D, x: number, z: number, phase: number) {
  // Room for the tractor and trailer inside the procession.
  bird.position.set(x + 3.9 * Math.sin(phase), 0.46 * Math.abs(Math.sin(phase * 5)), z + 3.5 * Math.cos(phase));
  bird.rotation.y = Math.atan2(3.9 * Math.cos(phase), -3.5 * Math.sin(phase));
}

export function LostAnimal({ kind, tractor }: { kind: Family; tractor?: Tractor }) {
  const event = useParkEvent(kind);
  const dino = kind === 'dino';
  const { x, z } = event.place;
  const { homeX, homeZ } = homes[kind];
  const family = useRef<T.Group>(null), baby = useRef<T.Mesh>(null), mother = useRef<T.Mesh>(null);
  const hints = useRef<T.Group>(null), trail = useRef<T.Group>(null), party = useRef<T.Group>(null);
  const guide = useRef<PlayerRuntime | null>(null);
  const nextFeather = useRef(0);
  const art = useMemo(() => {
    const child = dino ? spottedDino() : stripedChick();
    return {
      child, mother: dino ? child : stripedChick(true), pointer: arrow(), prints: dino ? tracks() : null,
      party: dino ? ['#ff4e83', '#5f65ff', '#ff9123'].map(flower) : [chick()],
      cues: Array.from({ length: 4 }, () => makeCue())
    };
  }, [dino]);
  useEffect(() => () => art.cues.forEach((c) => c.map.dispose()), [art]);

  useGameFrame((_, dt) => {
    const root = family.current, little = baby.current, mum = mother.current;
    if (!root || !little || !mum || !trail.current || !hints.current || !party.current) return;
    const celebrating = event.phase === 'celebrating';
    root.visible = event.phase === 'invited' || event.phase === 'active' || celebrating;
    if (!root.visible) {
      guide.current = null;
      return;
    }
    if (!dt) return;
    const t = gameClock.time;
    for (const pair of hints.current.children) for (const hint of pair.children) hint.visible = false;
    party.current.visible = celebrating;
    trail.current.visible = !celebrating;
    if (celebrating) {
      const age = event.age;
      if (dino) {
        const nuzzle = T.MathUtils.smoothstep(age, 0, 0.65);
        mum.position.set(homeX + 1.8 * nuzzle, 0.18 * Math.abs(Math.sin(6 * age)), homeZ - 1.6 * nuzzle);
        mum.rotation.y = -1;
        little.position.x = T.MathUtils.damp(little.position.x, homeX - 1.8, 6, dt);
        little.position.z = T.MathUtils.damp(little.position.z, homeZ - 1, 6, dt);
        little.position.y = 0.4 * Math.abs(Math.sin(7 * age));
        little.rotation.y = 1.28;
        if (age >= 0.38 && age - dt < 0.38) {
          playRoar(little.position);
          emit('heart', [homeX, 2.4, homeZ - 0.6], { count: 10, up: 3 });
        }
        party.current.children.forEach((bloom, i) => {
          const growth = T.MathUtils.smoothstep(age - 0.08 * i, 0, 0.5);
          bloom.scale.setScalar(0.52 * growth);
          bloom.position.y = growth * (1.3 + 0.44 * Math.sin(5 * age + i));
        });
      } else {
        dance(mum, homeX, homeZ, age * 1.6);
        dance(little, homeX, homeZ, age * 1.6 - 0.6);
        party.current.children.forEach((bird, i) => dance(bird, homeX, homeZ, age * 1.6 - 1.04 - i * 0.44));
      }
      return;
    }

    // Keep an active rescue through a streamed district reload. A helper can
    // take over by calling, even after the original guide has left the game.
    let leader = guide.current;
    if (!event.step || !leader || players.get(leader.slot) !== leader || !event.can(leader) || !event.helpers.has(leader.slot)) {
      leader = null;
      if (event.step) for (const p of players.values()) {
        if (event.helpers.has(p.slot) && event.can(p)) {
          leader = p;
          break;
        }
      }
    }
    const pos = little.position;
    if (!leader) {
      pos.set(x, 0.25 * Math.abs(Math.sin(t * 4)), z);
      little.rotation.y = 0.6 * Math.sin(t * 2);
      if (!dino && t >= nextFeather.current && players.size) {
        nextFeather.current = t + 1.4;
        emit('feather', [x, 1.6, z], { color: ['#ffcd32', '#fff3ba'], count: 6, up: 3, spread: 0.8 });
      }
    }
    mum.position.set(homeX + (dino ? 0 : 1.1 * Math.sin(t * 2)), 0.13 * Math.abs(Math.sin(t * 6)), homeZ);
    mum.rotation.y = dino ? Math.atan2(pos.x - homeX, pos.z - homeZ) : Math.cos(t * 2) * 1.34;
    trail.current.children.forEach((pair, i) => pair.scale.setScalar(1 + 0.19 * Math.sin(t * 5 - i)));
    for (const p of players.values()) {
      if (!event.can(p) || p === leader || (!canBoard(p) && !tractor?.riders.includes(p))) continue;
      if (p.position.distanceTo(pos) > 4.1 + 1.1 * assistance(p.slot)) continue;
      const child = useGame.getState().players.find((c) => c.slot === p.slot);
      if (!child) continue;
      const cue = hints.current.children[p.slot].children[0];
      cue.visible = true;
      cue.layers.set(hintLayer(p.slot));
      cue.position.copy(p.position);
      cue.position.y += 1.96;
      art.cues[p.slot].paint(child.source, p.slot);
      if (!take(p, 'noise') || !event.start(p)) continue;
      leader = p;
      event.step = 1;
      playAnimalNoise(child.species, p.position);
      playCheep(pos);
      emit('heart', pos, { count: 8, up: 3 });
      break;
    }
    guide.current = leader;
    const friend = event.trailFor === null ? null : players.get(event.trailFor);
    if (friend && friend !== leader && event.can(friend) && friend.position.distanceTo(pos) > 4) {
      const arrow = hints.current.children[friend.slot].children[1];
      const angle = Math.atan2(pos.x - friend.position.x, pos.z - friend.position.z);
      arrow.visible = true;
      arrow.layers.set(hintLayer(friend.slot));
      arrow.position.set(friend.position.x + 2.5 * Math.sin(angle), 0.18, friend.position.z + 2.5 * Math.cos(angle));
      arrow.rotation.y = angle;
    }
    if (!leader) return;
    const at = leader.position;
    const towardHome = Math.atan2(homeX - at.x, homeZ - at.z);
    const pointer = hints.current.children[leader.slot].children[1];
    pointer.visible = true;
    pointer.layers.set(hintLayer(leader.slot));
    pointer.position.set(at.x + 2.5 * Math.sin(towardHome), 0.18, at.z + 2.5 * Math.cos(towardHome));
    pointer.rotation.y = towardHome;
    if (tractor?.riders.includes(leader)) {
      // Sit on the mudguard, clear of the normal flock and the cargo slots.
      const a = Math.sin(tractor.yaw), b = Math.cos(tractor.yaw);
      pos.set(tractor.x - 1.35 * a + b, 1.65, tractor.z - 1.35 * b - a);
      little.rotation.y = tractor.yaw;
    } else {
      const dx = at.x - pos.x, dz = at.z - pos.z;
      const distance = Math.hypot(dx, dz);
      if (distance > 1.58) {
        const k = (distance > 12 ? 1 : 1 - Math.exp(-9 * dt)) * (distance - 1.58) / distance;
        pos.x += dx * k;
        pos.z += dz * k;
        little.rotation.y = lerpAngle(little.rotation.y, Math.atan2(dx, dz), 1 - Math.exp(-9 * dt));
      }
      pos.y = (distance > 1.7 ? 0.27 : 0.06) * Math.abs(Math.sin(9 * t));
    }
    if (Math.hypot(at.x - homeX, at.z - homeZ) > 3.2 || at.y > 3.5) return;
    event.finish();
    if (dino) playRoar(mum.position);
    else playCluck(mum.position);
    burstConfetti(mum.position, 38, 6);
    ring(mum.position, { color: '#ffdb46', radius: 4 });
  }, -1);

  return (
    <group ref={family} visible={false} name={dino ? 'Verdwaalde dino' : 'Gestreept kuiken'}>
      <mesh ref={baby} geometry={art.child} position={[x, 0, z]} castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh ref={mother} geometry={art.mother} scale={dino ? 1.9 : 1.46} castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group ref={trail} name={dino ? 'Lichtsporen' : undefined}>
        {art.prints && Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} position={[3 + i * 0.8, 0.1, 12 + i * 2.6]} rotation-y={0.3} geometry={art.prints!}>
            <meshLambertMaterial vertexColors emissive="#ffc529" emissiveIntensity={0.6} />
          </mesh>
        ))}
      </group>
      <group ref={party} name={dino ? 'Bloemenfeest' : 'Kippenpolonaise'}>
        {Array.from({ length: dino ? 9 : 3 }, (_, i) => (
          <mesh key={i} geometry={art.party[i % art.party.length]} rotation-x={dino ? -0.5 : 0}
            position={[homeX + 4 * Math.sin(i * 0.698), 0, homeZ + 3 * Math.cos(i * 0.698)]}>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <group ref={hints}>
        {art.cues.map((c, i) => (
          <group key={i}>
            <LabelSprite scale={1.42} renderOrder={22}>
              <spriteMaterial map={c.map} depthTest={false} depthWrite={false} />
            </LabelSprite>
            <mesh geometry={art.pointer} scale={1.44}>
              <meshLambertMaterial vertexColors />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
