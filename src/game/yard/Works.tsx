import { Prospecting } from './Prospecting';
import { machineX as X } from './workshop';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { useMemo, useRef, useEffect } from 'react';
import * as T from 'three';
import { playBell, playClack, playHonk, playWhoosh, playXylo } from '../audio';
import { gameClock, useGameFrame } from '../clock';
import { getInput, type SourceId } from '../input';
import { boarded, readyToHopOff, canBoard, debugInfo, players, rider, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { burstConfetti, emit, ring } from '../fx';
import { useSeeThrough } from '../world/seeThrough';
import { buildAt, sites, pits, bridges, useStreet } from './buildings';
import { gold, sea, shades, stepButton } from './toys';
import * as art from './works-art';

const input = (p: PlayerRuntime) => getInput(p.source as SourceId);
const playing = (p: PlayerRuntime) =>
  !p.bot && !p.asleep && useGame.getState().players.some((child) => child.slot === p.slot && !child.picking);
const distance = (p: PlayerRuntime, x: number, z: number) => Math.hypot(p.position.x - x, p.position.z - z);
const builtSpot = (i: number) => new T.Vector3(sites[i].x, 1, sites[i].z);
const workRadius = 1.86;
function crewAt(i: number) {
  const lot = sites[i];
  for (const p of players.values()) {
    if (playing(p) && canBoard(p) && p.position.y < 2 && distance(p, lot.x, lot.z + 4.3) < workRadius) return p;
  }
}
function celebrate(i: number) {
  const v = builtSpot(i);
  if (!buildAt(i)) {
    // Listen to the house's note or make a tune together after all roofs are on.
    playXylo(i + 1, v);
    emit('heart', [v.x, 5.3, v.z], { count: 9, color: sites[i].color, up: 3 });
    return;
  }
  const n = useStreet.getState().floors[i];
  playXylo(n + 1, v);
  ring(v, { radius: 4, color: sites[i].color });
  emit('star', [v.x, n * 1.65, v.z + 1.9], { count: 12, color: [sites[i].color, gold], speed: 3, up: 3 });
  if (n === 3) {
    playBell(v);
    burstConfetti([v.x, 5.7, v.z]);
    if (useStreet.getState().floors.every((level) => level === 3)) {
      for (const h of sites) burstConfetti([h.x, 5.6, h.z]);
    }
  }
}

export function tipAtHouse(x: number, z: number) {
  const i = sites.findIndex((h) => Math.hypot(x - h.x, z - h.z - 4.3) < 3.05);
  if (i < 0 || useStreet.getState().floors[i] === 3) return false;
  celebrate(i);
  return true;
}

function Cottage({ i, hammer, pad }: { i: number; hammer: T.BufferGeometry; pad: T.BufferGeometry }) {
  const { x, z, color } = sites[i];
  const level = useStreet((s) => s.floors[i]);
  const model = useMemo(() => art.cottage(color, level), [color, level]);
  const building = useRef<T.Mesh>(null),
    tool = useRef<T.Mesh>(null);
  const state = useRef({ prev: level, hit: -10, slot: -1 });
  useEffect(() => () => model.dispose(), [model]);
  useSeeThrough(building, x, z, 3.2);
  useGameFrame(() => {
    if (!building.current || !tool.current) return;
    const t = gameClock.time,
      s = state.current;
    const child = crewAt(i);
    if (child && (s.slot !== child.slot || input(child).pressed.noise) && t - s.hit > 0.47) {
      s.hit = t;
      celebrate(i);
    }
    s.slot = child?.slot ?? -1;
    if (level !== s.prev) {
      s.hit = t;
      s.prev = level;
    }
    const hit = Math.sin(Math.PI * T.MathUtils.clamp((t - s.hit) / 0.47, 0, 1));
    building.current.scale.y = 1 + 0.088 * hit;
    tool.current.position.y = 0.99 + 0.12 * Math.sin(t * 4 + i) - 0.29 * hit;
    tool.current.rotation.z = 0.51 + 0.14 * Math.sin(t * 3 + i) - 1.22 * hit;
    tool.current.visible = !child;
  });
  return (
    <>
      <mesh ref={building} name={'Bouwkavel ' + i} userData={{ level }} position={[x, 0, z]} geometry={model} castShadow receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={pad} position={[x, 0, z + 4.3]} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh ref={tool} geometry={hammer} position={[x, 1, z + 4.3]} castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
    </>
  );
}

function Bridge({ z }: { z: number }) {
  const model = useMemo(() => art.viaduct(z), [z]);
  const last = useRef(new WeakMap<PlayerRuntime, number>());
  useEffect(() => () => model.dispose(), [model]);
  useGameFrame(() => {
    for (const p of players.values()) {
      const t = gameClock.time;
      if (!playing(p) || p.position.y < 2.95 || distance(p, 14, z) > 2.7 || t - (last.current.get(p) ?? -10) < 6) continue;
      last.current.set(p, t);
      playBell(p.position);
      emit('star', p.position, { count: 14, color: shades, speed: 4, up: 4 });
      ring([14, 2.88, z], { radius: 2.55, color: sea });
    }
  });
  return (
    <>
      <mesh geometry={model} castShadow receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider position={[14, 2.62, z]} args={[3, 0.18, 2.65]} />
        {[-1, 1].map((d) => (
          <CuboidCollider
            key={d}
            position={[14 + d * 6.5, 1.27, z]}
            rotation={[0, 0, -d * art.slope]}
            args={[art.span / 2, 0.16, 2.65]}
          />
        ))}
        {[0, 1, 2].map((i) => (
          <CuboidCollider
            key={'step' + i}
            position={[14 + (i % 2 ? 1 : -1) * 0.84, 0.35 * (i + 1), z + 9.3 - 2.17 * i]}
            args={[1.14, 0.35 * (i + 1), 0.99]}
          />
        ))}
      </RigidBody>
    </>
  );
}

function models() {
  return {
    arm: art.arm(),
    bucket: art.bucket(),
    cab: art.cab(),
    tracks: art.quarry(),
    hammer: art.hammer(),
    pad: stepButton(),
    banks: art.banks()
  };
}

export type TruckState = { x: number; z: number; cargo: number; tip: number; riders: PlayerRuntime[] };

const dig = (n: number) => ({
  slot: null as PlayerRuntime | null,
  angle: 0,
  last: -10,
  previous: 10,
  cooldown: -10,
  deliveries: 0,
  gems: 0,
  nextGem: 0,
  target: -1,
  offset: n * 2,
  seat: new T.Vector3(),
  from: new T.Vector3(),
  to: new T.Vector3()
});

function Excavator({
  index,
  parts,
  blocks,
  fleet
}: {
  index: number;
  parts: ReturnType<typeof models>;
  blocks: T.BufferGeometry[];
  fleet: TruckState[];
}) {
  const z = pits[index];
  const machine = useMemo(() => dig(index), [index]);
  const turret = useRef<T.Group>(null),
    arm = useRef<T.Group>(null),
    bucket = useRef<T.Group>(null),
    brick = useRef<T.Mesh>(null),
    pile = useRef<T.Mesh>(null);
  const key = 'excavator' + index;
  useEffect(() => {
    debugInfo[key] = machine;
    return () => {
      delete debugInfo[key];
      machine.slot?.hold(null);
    };
  }, [machine, key]);
  useGameFrame((_, dt) => {
    if (!dt || !turret.current || !arm.current || !bucket.current || !brick.current || !pile.current) return;
    const s = machine,
      t = gameClock.time;
    if (s.slot) {
      const p = s.slot;
      const aboard = rider(p.slot) === p && playing(p) && distance(p, X, z) < 3;
      if (!aboard || (readyToHopOff(p) && input(p).pressed.jump)) {
        p.hold(null);
        if (aboard) p.launchTo(s.seat.set(X + 3.45, 0, z + 1.4), 4.3);
        s.slot = null;
        s.cooldown = t + 1.15;
      }
    }
    if (!s.slot && t > s.cooldown) {
      for (const p of players.values()) {
        if (!playing(p) || !canBoard(p) || p.position.y > 2.65 || distance(p, X, z) > 2.36) continue;
        s.slot = p;
        boarded(p);
        playHonk(p.position);
        if (t - s.last > 3.32) s.last = t;
        break;
      }
    }
    if (s.slot) {
      const p = s.slot;
      const pad = input(p);
      if (Math.hypot(pad.x, pad.z) > 0.17) {
        const turn = Math.atan2(pad.x, pad.z) - s.angle;
        s.angle += T.MathUtils.clamp(Math.atan2(Math.sin(turn), Math.cos(turn)), -3.6 * dt, 3.6 * dt);
      }
      if (pad.held.noise && t - s.last > 3.32) s.last = t;
      const sin = Math.sin(s.angle),
        cos = Math.cos(s.angle);
      p.hold(s.seat.set(X - 0.6 * cos + 0.21 * sin, 2.03 + 0.51 * p.size, z + 0.6 * sin + 0.21 * cos), false, s.angle, s);
    }
    const a = t - s.last;
    const previous = s.previous;
    s.previous = a;
    turret.current.rotation.y = s.angle;
    // The bucket scrapes along the pit, folds up and launches the block.
    const tilt =
      0.316 * T.MathUtils.smoothstep(a, 0, 0.7) -
      0.87 * T.MathUtils.smoothstep(a, 0.75, 1.69) +
      0.554 * T.MathUtils.smoothstep(a, 1.72, 2.44);
    arm.current.rotation.x = tilt;
    bucket.current.rotation.x = 0.64 * Math.sin(Math.PI * T.MathUtils.clamp((a - 0.71) / 0.98, 0, 1));
    pile.current.visible = a > 0.66 && a < 1.7;
    if (a >= 0.66 && previous < 0.66) {
      const v = s.seat.set(
        X + 0.64 * Math.cos(s.angle) + 4.22 * Math.sin(s.angle),
        0.46,
        z - 0.64 * Math.sin(s.angle) + 4.22 * Math.cos(s.angle)
      );
      emit('puff', v, { count: 17, color: ['#ffc244', '#f8dd98'], spread: 0.89, up: 4 });
      playClack(v);
    }
    if (a >= 1.7 && previous < 1.7) {
      const reach = Math.cos(tilt) * 4.45;
      s.from.set(
        X + 0.64 * Math.cos(s.angle) + reach * Math.sin(s.angle),
        2.1 - Math.sin(tilt) * 4.45,
        z - 0.64 * Math.sin(s.angle) + reach * Math.cos(s.angle)
      );
      playWhoosh(s.from);
      // A friend who brings an empty truck can carry the brick in person.
      const truck = fleet.find((c) => c && c.riders.length && c.cargo < 0 && Math.hypot(c.x - X, c.z - z) < 10);
      if (truck) {
        truck.cargo = (s.deliveries + index) % blocks.length;
        s.target = -1;
        s.deliveries++;
        playBell([truck.x, 1, truck.z]);
        emit('star', [truck.x, 1.8, truck.z], { color: gold, count: 9 });
      } else {
        // A child waiting on a hammer chooses the recipient. Without a helper
        // the two machines start at opposite ends and work toward the middle.
        const floors = useStreet.getState().floors;
        let i = sites.findIndex((_, k) => crewAt(k) && floors[k] < 3);
        if (i < 0)
          for (let k = 0; k < sites.length; k++) {
            const j = (s.offset + k) % sites.length;
            if (floors[j] < 3) {
              i = j;
              break;
            }
          }
        s.target = i < 0 ? s.offset : i;
        s.to.copy(builtSpot(s.target));
        brick.current.geometry = blocks[(s.deliveries + index) % blocks.length];
      }
    }
    const u = T.MathUtils.clamp((a - 1.7) / 1.52, 0, 1);
    brick.current.visible = s.target >= 0 && u < 1;
    if (s.target >= 0) {
      brick.current.position.lerpVectors(s.from, s.to, u);
      brick.current.position.y += Math.sin(u * Math.PI) * 9;
      brick.current.rotation.y = u * Math.PI * 4;
      if (u >= 1) {
        celebrate(s.target);
        s.target = -1;
        s.deliveries++;
      }
    }
  });
  return (
    <>
      <Prospecting machine={machine} index={index} z={z} />
      <group position={[X, 0, z]}>
        <mesh geometry={parts.tracks} castShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
        <group ref={turret}>
          <mesh geometry={parts.cab} castShadow>
            <meshLambertMaterial vertexColors />
          </mesh>
          <group ref={arm} position={[0.64, 2.1, 0]}>
            <mesh geometry={parts.arm} castShadow>
              <meshLambertMaterial vertexColors />
            </mesh>
            <group ref={bucket} position={[0, 0, 4.45]}>
              <mesh geometry={parts.bucket} castShadow>
                <meshLambertMaterial vertexColors />
              </mesh>
              <mesh geometry={blocks[index]} ref={pile} scale={0.65} position={[0, -0.04, 0]} visible={false}>
                <meshLambertMaterial vertexColors />
              </mesh>
            </group>
          </group>
        </group>
      </group>
      <mesh ref={brick} geometry={blocks[0]} visible={false} castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
    </>
  );
}

export function Works({ blocks, fleet }: { blocks: T.BufferGeometry[]; fleet: TruckState[] }) {
  const parts = useMemo(models, []);
  useEffect(
    () => () => {
      for (const g of Object.values(parts)) g.dispose();
    },
    [parts]
  );
  return (
    <>
      <mesh geometry={parts.banks} castShadow receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      {bridges.map((z) => (
        <Bridge z={z} key={z} />
      ))}
      {sites.map((site, i) => (
        <Cottage i={i} key={site.z} hammer={parts.hammer} pad={parts.pad} />
      ))}
      {pits.map((z, i) => (
        <Excavator key={z} index={i} parts={parts} blocks={blocks} fleet={fleet} />
      ))}
    </>
  );
}
