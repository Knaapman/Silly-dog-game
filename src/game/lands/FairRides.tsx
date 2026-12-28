import { recordPlay } from '../playStats';
import { finishRide } from '../expansion/rides';
import { useEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { gameClock, gameNow, useGameFrame } from '../clock';
import { nightLight } from '../night/daylight';
import { FairLights } from '../night/Decorations';
import { WheelFireworks } from '../night/WheelFireworks';
import { markMoment } from '../play/moments';
import { useSettings } from '../settings';
import { getInput, type SourceId } from '../input';
import { players, rider, boarded, readyToHopOff, canBoard, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { burstConfetti, emit } from '../fx';
import { playBell, playWhoosh, playXylo } from '../audio';
import { useSeeThrough } from '../world/seeThrough';
import { picnicCue } from '../village/market-models';
import { colours } from './fair-art';
import {
  boardingPad,
  centers,
  gondola,
  gondolas,
  gateAt,
  starGates,
  rail,
  railFrame,
  railLength,
  spinner,
  trackBed,
  wheelFrame,
  wheelRadius
} from './fair-rail';

const turn = 2 * Math.PI;
const overhead = rail.getSpacedPoints(72).filter((point) => point.y > 1.3);

const live = (p: PlayerRuntime) =>
  !p.bot && !p.asleep && useGame.getState().players.some((child) => child.slot === p.slot && !child.picking);
const at = (p: PlayerRuntime) => getInput(p.source as SourceId).pressed;

function Outing({ kind }: { kind: keyof typeof centers }) {
  const train = kind === 'coaster';
  const activity = train ? 'Achtbaan' : 'Reuzenrad';
  const [x, z] = centers[kind];
  const padZ = z + 2.9;
  const art = useMemo(
    () => ({
      stand: train ? trackBed() : wheelFrame(),
      wheel: train ? null : spinner(),
      cars: colours.map((c) => gondola(c, train)),
      gates: train ? starGates.map((i) => railFrame(i / 80)) : [],
      cue: train ? picnicCue() : null,
      pad: boardingPad()
    }),
    [train]
  );
  const station = useRef<T.Mesh>(null);
  const track = useRef<T.MeshLambertMaterial>(null);
  const rotor = useRef<T.Mesh>(null);
  const cars = useRef<T.Group>(null);
  const queue = useRef<T.Mesh>(null);
  const gates = useRef<T.Group>(null);
  const horn = useRef<T.Mesh>(null);
  const s = useMemo(
    () => ({
      seats: new Map<PlayerRuntime, number>(),
      firedAt: -Infinity,
      cool: new WeakMap<PlayerRuntime, number>(),
      departure: 0,
      run: 0,
      boost: 0,
      last: 0,
      lit: new Set<number>(),
      seat: new T.Vector3(),
      release: new T.Vector3()
    }),
    []
  );
  useEffect(() => () => {
    if (s.run > 0 && s.seats.size) recordPlay(activity, 'leave');
  }, [s, activity]);
  useSeeThrough(station, x, z, 7, 0.235);
  useSeeThrough(rotor, x, z - 1.6, 8, 0.195);
  useGameFrame((_, dt) => {
    if (!dt || !cars.current || !queue.current) return;
    const now = gameNow();
    const deck = cars.current.children;
    for (const [p, index] of s.seats) {
      const valid = rider(p.slot) === p && live(p) && Math.abs(p.position.x - x) < 23 && Math.abs(p.position.z - z) < 29;
      if (!valid || (readyToHopOff(p) && at(p).jump)) {
        s.seats.delete(p);
        if (!s.seats.size && s.run > 0) recordPlay(activity, 'leave');
        p.hold(null);
        if (valid) {
          s.cool.set(p, now + 1950);
          // A deliberate jump always lets a child off, even halfway up.
          p.launchTo(s.release.set(p.position.x, 0, Math.min(-3.4, p.position.z + 3.1 + (index % 2) * 0.7)), p.position.y + 1.6);
        }
        continue;
      }
      if (at(p).noise) {
        // One voice from either carriage lights an arch for the whole train.
        // Missing the cue has no effect on the ride or the next arch.
        const gate = train ? gateAt(s.run) : -1;
        if (train && s.run > 0) recordPlay(activity, 'attempt');
        if (gate >= 0 && !s.lit.has(gate)) {
          recordPlay(activity, 'success');
          s.lit.add(gate);
          playBell(p.position);
          burstConfetti(p.position, s.lit.size === starGates.length ? 60 : 16, 5);
        }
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
        boarded(p);
        if (!s.departure) {
          s.departure = now + 2400;
          s.lit.clear();
          s.boost = 0;
        }
        playXylo(i + 1, p.position);
      }
    }
    // The track extends both behind and in front of the passengers. Fade
    // only for a pedestrian under a raised segment, never for the train itself.
    if (train && track.current) {
      let obscured = false;
      for (const p of players.values()) {
        if (p.asleep || s.seats.has(p)) continue;
        const { x, y, z } = p.position;
        if (overhead.some((point) => Math.abs(point.x - x) < 1.76 && point.z >= z && point.y > y + 0.52 * (point.z - z))) {
          obscured = true;
          break;
        }
      }
      const surface = track.current;
      surface.opacity = T.MathUtils.clamp(surface.opacity + (obscured ? -1 : 1) * dt * 3, 0.32, 1);
      const transparent = surface.opacity < 0.999;
      if (surface.transparent !== transparent) {
        surface.transparent = transparent;
        surface.depthWrite = !transparent;
        surface.needsUpdate = true;
      }
    }
    // A normal lap ends at the station.
    if (s.departure && now >= s.departure) {
      // One shared lap per departure, regardless of seats occupied.
      if (!s.run) {
        recordPlay(activity, 'start');
        playBell([x, 1, z]);
      }
      const old = s.run;
      const speed = train ? 0.87 + 0.41 * Math.sin(s.run * turn) ** 2 : 1;
      s.run = Math.min(1, s.run + (dt * (now < s.boost ? 1.32 : 1) * speed) / (train ? 13.5 : 15));
      if (old < 0.5 && s.run >= 0.5 && s.seats.size) {
        const first = s.seats.keys().next().value;
        if (first) {
          burstConfetti(first.position, 36, 4);
          if (train) playWhoosh(first.position);
          else {
            playBell(first.position);
            if (nightLight.level > .48 && useSettings.getState().surprises) {
              s.firedAt = gameClock.time;
              markMoment('fireworks', first);
            }
          }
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
    if (gates.current && horn.current) {
      const gate = gateAt(s.run);
      gates.current.children.forEach((hoop, i) => {
        hoop.visible = s.lit.has(i);
      });
      horn.current.visible = gate >= 0 && !s.lit.has(gate) && s.seats.size > 0;
      horn.current.position.copy(deck[0].position);
      horn.current.position.y += 3.08;
      horn.current.position.z += 0.88;
      horn.current.scale.setScalar(1.43 + 0.13 * Math.sin(now * 0.012));
    }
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
      if (s.seats.size) {
        recordPlay(activity, 'finish');
        if (train && s.lit.size === starGates.length) recordPlay(activity, 'goal');
      }
      for (const [p] of s.seats) {
        p.hold(null);
        if (train) finishRide(p,'coaster');
        s.cool.set(p, now + 2800);
      }
      s.seats.clear();
      s.run = 0;
      s.departure = 0;
    }
  });
  return (
    <>
      <mesh ref={train ? undefined : station} geometry={art.stand} position={train ? [0, 0, 0] : [x, 0, z]} castShadow receiveShadow>
        <meshLambertMaterial ref={track} vertexColors />
      </mesh>
      {train ? <FairLights train /> : <WheelFireworks ride={s} />}
      {art.wheel && (
        <mesh ref={rotor} geometry={art.wheel} position={[x, 0.45 + wheelRadius, z - 1.52]} castShadow>
          <meshLambertMaterial vertexColors />
          <FairLights train={false} />
        </mesh>
      )}
      <group ref={cars} name={train ? 'Sterrenachtbaan' : 'Reuzenrad'}>
        {Array.from({ length: train ? 2 : gondolas }, (_, i) => (
          <mesh key={i} geometry={art.cars[i % 4]} castShadow receiveShadow>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
      {art.cue && (
        <>
          <group ref={gates} name="Lichtbogen">
            {art.gates.map(({ pos, dir }, i) => (
              <mesh key={i} position={[pos.x, pos.y + 1.53, pos.z]} rotation-y={Math.atan2(dir.x, dir.z)} visible={false}>
                <torusGeometry args={[2.32, 0.161, 6, 36]} />
                <meshBasicMaterial color="#58ffe0" />
              </mesh>
            ))}
          </group>
          <mesh ref={horn} geometry={art.cue} rotation-x={-0.55} visible={false} name="Toeter!">
            <meshBasicMaterial vertexColors depthTest={false} transparent />
          </mesh>
        </>
      )}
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
