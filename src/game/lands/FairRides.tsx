import { useMemo, useRef } from 'react';
import * as T from 'three';
import { gameNow, useGameFrame } from '../clock';
import { getInput, type SourceId } from '../input';
import { players, rider, canBoard, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { burstConfetti, emit } from '../fx';
import { playBell, playWhoosh, playXylo } from '../audio';
import { useSeeThrough } from '../world/seeThrough';
import { colours } from './fair-art';
import {
  boardingPad,
  centers,
  gondola,
  gondolas,
  railFrame,
  railLength,
  spinner,
  trackBed,
  wheelFrame,
  wheelRadius
} from './fair-rail';

const turn = 2 * Math.PI;
const live = (p: PlayerRuntime) =>
  !p.bot && !p.asleep && useGame.getState().players.some((child) => child.slot === p.slot && !child.picking);
const at = (p: PlayerRuntime) => getInput(p.source as SourceId).pressed;

function Outing({ kind }: { kind: keyof typeof centers }) {
  const train = kind === 'coaster';
  const [x, z] = centers[kind];
  const padZ = z + 2.9;
  const art = useMemo(
    () => ({
      stand: train ? trackBed() : wheelFrame(),
      wheel: train ? null : spinner(),
      cars: colours.map((c) => gondola(c, train)),
      pad: boardingPad()
    }),
    [train]
  );
  const station = useRef<T.Mesh>(null);
  const rotor = useRef<T.Mesh>(null);
  const cars = useRef<T.Group>(null);
  const queue = useRef<T.Mesh>(null);
  const s = useMemo(
    () => ({
      seats: new Map<PlayerRuntime, number>(),
      cool: new WeakMap<PlayerRuntime, number>(),
      departure: 0,
      run: 0,
      boost: 0,
      last: 0,
      seat: new T.Vector3(),
      release: new T.Vector3()
    }),
    []
  );
  useSeeThrough(station, x, train ? -9 : z, train ? 15 : 7, 0.235);
  useSeeThrough(rotor, x, z - 1.6, 8, 0.195);
  useGameFrame((_, dt) => {
    if (!dt || !cars.current || !queue.current) return;
    const now = gameNow();
    const deck = cars.current.children;
    for (const [p, index] of s.seats) {
      const valid = rider(p.slot) === p && live(p) && Math.abs(p.position.x - x) < 23 && Math.abs(p.position.z - z) < 29;
      if (!valid || at(p).jump) {
        s.seats.delete(p);
        p.hold(null);
        if (valid) {
          s.cool.set(p, now + 1950);
          // A deliberate jump always lets a child off, even halfway up.
          p.launchTo(s.release.set(p.position.x, 0, Math.min(-3.4, p.position.z + 3.1 + (index % 2) * 0.7)), p.position.y + 1.6);
        }
        continue;
      }
      if (at(p).noise) {
        s.boost = now + 1180;
        playXylo((index * 2 + Math.floor(s.run * 7)) % 8, p.position);
        emit('heart', p.position, { count: 6, up: 3, color: colours[index] });
      }
    }
    if (!s.seats.size && !s.run) s.departure = 0;
    if (!s.run) {
      for (const p of players.values()) {
        if (
          !live(p) ||
          !canBoard(p) ||
          s.seats.has(p) ||
          p.position.y > 1.91 ||
          Math.hypot(p.position.x - x, p.position.z - padZ) > 2.24 ||
          (s.cool.get(p) ?? 0) > now
        )
          continue;
        let i = 0;
        while ([...s.seats.values()].includes(i)) i++;
        if (i > 3) continue;
        s.seats.set(p, i);
        if (!s.departure) s.departure = now + 2400;
        playXylo(i + 1, p.position);
      }
    }
    // Everyone shares one ride and one camera. A normal lap ends at the station.
    if (s.departure && now >= s.departure) {
      if (!s.run) playBell([x, 1, z]);
      const old = s.run;
      const speed = train ? 0.87 + 0.41 * Math.sin(s.run * turn) ** 2 : 1;
      s.run = Math.min(1, s.run + (dt * (now < s.boost ? 1.32 : 1) * speed) / (train ? 13.5 : 15));
      if (old < 0.5 && s.run >= 0.5 && s.seats.size) {
        const first = s.seats.keys().next().value;
        if (first) {
          burstConfetti(first.position, 36, 4);
          if (train) playWhoosh(first.position);
          else playBell(first.position);
        }
      }
    }
    queue.current.visible = !s.run;
    queue.current.scale.setScalar(1 + 0.057 * Math.sin(now * (s.departure ? 0.012 : 0.003)));
    if (rotor.current) rotor.current.rotation.z = s.run * turn;
    deck.forEach((car, i) => {
      if (train) {
        const f = railFrame((s.run - (i * 2.88) / railLength + 1) % 1);
        car.position.copy(f.pos);
        car.rotation.set(-Math.asin(f.dir.y), Math.atan2(f.dir.x, f.dir.z), 0, 'YXZ');
      } else {
        const angle = (s.run + i / gondolas) * turn;
        car.position.set(x + Math.sin(angle) * wheelRadius, 0.45 + wheelRadius * (1 - Math.cos(angle)), z);
      }
    });
    for (const [p, i] of s.seats) {
      const car = deck[train ? Math.floor(i / 2) : 0];
      s.seat
        .set(i % 2 ? 0.612 : -0.612, 0.45 + 0.5 * p.size, train ? 0 : i < 2 ? 0.599 : -0.599)
        .applyQuaternion(car.quaternion)
        .add(car.position);
      p.hold(s.seat, false, car.rotation.y, s);
      if (now > s.last && s.run) {
        s.last = now + 250;
        emit('star', p.position, { count: 2, speed: 1.72, up: 1.06, life: 0.65, color: colours[i] });
      }
    }
    if (s.run >= 1) {
      for (const [p] of s.seats) {
        p.hold(null);
        s.cool.set(p, now + 2800);
      }
      s.seats.clear();
      s.run = 0;
      s.departure = 0;
    }
  });
  return (
    <>
      <mesh ref={station} geometry={art.stand} position={train ? [0, 0, 0] : [x, 0, z]} castShadow receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      {art.wheel && (
        <mesh ref={rotor} geometry={art.wheel} position={[x, 0.45 + wheelRadius, z - 1.52]} castShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
      )}
      <group ref={cars} name={train ? 'Sterrenachtbaan' : 'Reuzenrad'}>
        {Array.from({ length: train ? 2 : gondolas }, (_, i) => (
          <mesh key={i} geometry={art.cars[i % 4]} castShadow receiveShadow>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <mesh ref={queue} geometry={art.pad} position={[x, 0, padZ]} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
    </>
  );
}

export function FairRides() {
  return (
    <>
      <Outing kind="wheel" />
      <Outing kind="coaster" />
    </>
  );
}
