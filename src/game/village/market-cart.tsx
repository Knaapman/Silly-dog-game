import {useCargo} from '../play/WorldItems';
import { driveStep, useRideSpot } from '../expansion/rides';
import {worldPoint} from '../worldspace';
import { CylinderCollider, RigidBody, useRapier, type RapierRigidBody } from '@react-three/rapier';
import { useEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { playBell, playBonk, playGiggle, playHonk, playPoof } from '../audio';
import { gameClock, gameNow, useGameFrame } from '../clock';
import { HAMSTER_GROUPS } from '../collision';
import { emit, poof } from '../fx';
import { getInput, rumble, type SourceId } from '../input';
import { boarded, readyToHopOff, canBoard, debugInfo, players, pushNoise, rider, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { discover } from './book';
import { assistance } from '../assist';
import { Picnic, picnicState } from './market-picnic';
import { bunnyModel, trolleyModel } from './market-models';
import { useVillageMemory } from './memory';
import { cartStart } from './encore';

const HOME = cartStart(false);
const CHECKOUT = new T.Vector3(7.85, 1.28, -12.22);
const RETURN_AFTER = 25;
const identity = new T.Quaternion();
const inputOf = (p: PlayerRuntime) => getInput(p.source as SourceId);

export function ShoppingCart() {
  const { world, rapier } = useRapier();
  const body = useRef<RapierRigidBody>(null);
  const model = useRef<T.Mesh>(null);
  const bunny = useRef<T.Mesh>(null);
  const trolley = useMemo(trolleyModel, []);
  const rabbit = useMemo(bunnyModel, []);
  const encore = useMemo(() => useVillageMemory.getState().flip, []);
  const start = useMemo(() => cartStart(encore), [encore]);
  const cart = useMemo(
    () => ({
      ...start,
      waiting: encore,
      picnic: picnicState(),
      steering: 0,
      grandpaCall:-100,grandpaAboard:false,
      riders: [] as PlayerRuntime[],
      vx: 0,
      vz: 0,
      idle: 0,
      bumpAt: 0,
      bunnyAt: 0,
      wheel: 0,
      cooling: new Map<number, number>()
    }),
    [start, encore]
  );
  const collision = useMemo(() => new rapier.Cylinder(0.68, 1.14), [rapier]);
  useCargo(cart,'cart',3,1.55);
  useRideSpot('cart',cart);
  const seat = useMemo(() => new T.Vector3(), []);

  useEffect(() => {
    debugInfo.cart = cart;
    return () => {
      delete debugInfo.cart;
      for (const p of cart.riders) p.hold(null);
      cart.riders.length = 0;
    };
  }, [cart]);

  // A round outline lets even a novice driver turn around freely in a tight corner.
  // The actual collider can shove loose props. Animals can step through to board.
  const blocked = (x: number, z: number) => {
    if (Math.abs(x) > 27.6 || z < -21.6 || z > 40) return true;
    return !!world.intersectionWithShape(
      { x, y: 0.91, z },
      identity,
      collision,
      rapier.QueryFilterFlags.EXCLUDE_SENSORS | rapier.QueryFilterFlags.EXCLUDE_DYNAMIC,
      undefined,
      undefined,
      body.current ?? undefined
    );
  };

  useGameFrame((_, dt) => {
    if (!dt || !body.current || !model.current || !bunny.current) return;
    const game = useGame.getState();
    if (game.phase !== 'play') return;
    const now = gameNow();
    const s = cart;
    const active = (p: PlayerRuntime) => !p.asleep && !p.bot && !game.players.find((info) => info.slot === p.slot)?.picking;
    // The front passenger takes the wheel if the driver leaves. Neither waits for the other.
    for (let i = s.riders.length - 1; i >= 0; i--) {
      const p = s.riders[i];
      const aboard = rider(p.slot) === p && active(p) && Math.hypot(p.position.x - s.x, p.position.z - s.z) < 3;
      if (aboard && !(readyToHopOff(p) && inputOf(p).pressed.jump)) continue;
      p.hold(null);
      if (aboard) {
        // Try either side first. A straight hop is always safe because animals don't hit the trolley.
        seat.set(s.x, 0, s.z);
        for (const offset of [Math.PI / 2, -Math.PI / 2, Math.PI, 0]) {
          const x = s.x + Math.sin(s.yaw + offset) * 2.65,
            z = s.z + Math.cos(s.yaw + offset) * 2.65;
          const mx = (s.x + x) * 0.5,
            mz = (s.z + z) * 0.5;
          if (blocked(x, z) || blocked(mx, mz)) continue;
          seat.set(x, 0, z);
          break;
        }
        p.launchTo(seat, p.position.y + 2);
      }
      if (i === 0) s.steering = 0;
      s.riders.splice(i, 1);
      s.cooling.set(p.slot, now + 1800);
    }
    for (const p of players.values()) {
      if (s.riders.length === 2 || !active(p) || !canBoard(p) || (s.cooling.get(p.slot) ?? 0) > now) continue;
      if (Math.hypot(p.position.x - s.x, p.position.z - s.z) > 1.65 || p.position.y > 2.65) continue;
      s.riders.push(p);
      boarded(p);
      if (s.riders.length === 2) s.bunnyAt = 0;
      discover('cart', p.slot);
      if (s.riders.length === 2) for (const child of s.riders) discover('taxi', child.slot);
      playBell(p.position);
      rumble(p.source as SourceId, 0.2, 0.4, 130);
    }

    const driver = s.riders[0];
    const input = driver ? inputOf(driver) : null;
    const dx = input?.x ?? 0,
      dz = input?.z ?? 0;
    const mag = Math.hypot(dx, dz);
    // Slow down near solid obstacles, but never steer against a child's
    // input. Repeated bumps add a little extra braking just for this driver.
    const help = driver ? Math.min(1, assistance(driver.slot) + s.steering) : 0;
    const approach = driver && help > 0 && mag > 0.16 && blocked(s.x + (dx * 1.65) / mag, s.z + (dz * 1.65) / mag);
    const speed = mag > 0.16 ? (12 - (approach ? 7 : 0) * help) / Math.max(1, mag) : 0;
    const brake = mag < 0.16 || approach || dx * s.vx + dz * s.vz < 0;
    const ease = 1 - Math.exp(-dt * (driver ? 5.8 + (brake ? 12 : 1.5) * help : 12));
    s.steering = Math.max(0, s.steering - dt * 0.025);
    s.vx += (dx * speed - s.vx) * ease;
    s.vz += (dz * speed - s.vz) * ease;
    if (driver) {
      s.idle = 0;
      if (mag > 0.16) {
        const d = Math.atan2(dx, dz) - s.yaw;
        s.yaw += T.MathUtils.clamp(Math.atan2(Math.sin(d), Math.cos(d)), -dt * 7, dt * 7);
      }
      if (input?.pressed.noise) {
        playHonk(driver.position);
        if(Math.hypot(s.x+10,s.z+4.4)<6.65 && !s.grandpaAboard && !s.bunnyAt)s.grandpaCall=gameClock.time;
        pushNoise(driver.position, driver.slot);
      }
    } else {
      if (!s.waiting) s.idle += dt;
      s.bunnyAt = 0;
      if (s.idle > RETURN_AFTER && Math.hypot(s.x - HOME.x, s.z - HOME.z) > 1) {
        poof([s.x, 1, s.z], '#ffeec7', 12);
        Object.assign(s, HOME, { idle: 0, vx: 0, vz: 0 });
        // Don't sweep across the entire town and fling all props on the way home.
        body.current.setTranslation(worldPoint({ x: s.x, y: 0, z: s.z }), true);
        poof([s.x, 1, s.z], '#ffeec7', 12);
        playPoof([s.x, 1, s.z]);
      }
    }

    // Slide along the free axis at a glancing blow, bounce and rattle on a direct hit.
    let hit = 0;
    if (Math.abs(s.vx) > 0.02) {
      const x = s.x + s.vx * dt;
      if (blocked(x, s.z)) {
        hit = Math.abs(s.vx);
        s.vx *= -0.39;
      } else s.x = x;
    }
    if (Math.abs(s.vz) > 0.02) {
      const z = s.z + s.vz * dt;
      if (blocked(s.x, z)) {
        hit = Math.max(hit, Math.abs(s.vz));
        s.vz *= -0.39;
      } else s.z = z;
    }
    if (hit > 3.5 && s.bumpAt < now) {
      playBonk([s.x, 1, s.z]);
      emit('star', [s.x + Math.sin(s.yaw), 1, s.z + Math.cos(s.yaw)], { count: 9, color: ['#ffc244', '#ff802e', '#ffebc4'] });
      s.bumpAt = now + 440;
      if (driver) {
        s.steering = Math.min(0.7, s.steering + 0.23);
        // The basket sneezes popcorn, even a collision gets a payoff.
        emit('chunk', [s.x, 1.12, s.z], { count: 16, color: ['#fff4d2', '#ffda7c', '#fffcee'], speed: 3.2, up: 7, size: 0.16 });
      }
      if (driver) rumble(driver.source as SourceId, 0.4, 0.6, 160);
    }
    body.current.setNextKinematicTranslation(worldPoint({ x: s.x, y: 0, z: s.z }));
    s.wheel += dt * Math.hypot(s.vx, s.vz);
    const bob = Math.sin(s.wheel * 2.9) * 0.026;
    model.current.position.y = bob;
    model.current.rotation.y = s.yaw;
    const fx = Math.sin(s.yaw),
      fz = Math.cos(s.yaw);
    s.riders.forEach((p, i) => {
      const offset = i === 0 ? -0.63 : 0.62;
      seat.set(s.x + fx * offset, 0.67 + 0.5 * p.size + bob, s.z + fz * offset);
      p.hold(seat, false, s.yaw, s);
      driveStep(p,'cart',s);
    });

    // A child playing by themselves can pick up the baker too.
    if (driver && !s.grandpaAboard && !s.bunnyAt && s.riders.length === 1 && Math.hypot(s.x - CHECKOUT.x, s.z - CHECKOUT.z) < 3.05) {
      s.bunnyAt = now;
      playGiggle(driver.position);
      emit('heart', CHECKOUT, { count: 6, color: '#ff5d83' });
      discover('taxi', driver.slot);
    }
    if (s.bunnyAt) {
      const t = Math.min(1, (now - s.bunnyAt) / 530);
      seat.set(s.x + fx * 0.62, 0.69 + bob, s.z + fz * 0.62);
      bunny.current.position.copy(CHECKOUT).lerp(seat, t);
      bunny.current.position.y += Math.sin(t * Math.PI) * 1.6;
      bunny.current.rotation.y = s.yaw * t;
    } else {
      bunny.current.position.copy(CHECKOUT);
      bunny.current.position.y += 0.04 * Math.sin(now * 0.004);
      bunny.current.rotation.y = Math.sin(now * 0.002) * 0.47;
    }
  });

  return (
    <>
      <Picnic cart={cart} />
      <RigidBody ref={body} type="kinematicPosition" colliders={false} position={[start.x, 0, start.z]}>
        <CylinderCollider args={[0.53, 1.08]} position={[0, 0.65, 0]} collisionGroups={HAMSTER_GROUPS} />
        <mesh geometry={trolley} ref={model} rotation={[0, start.yaw, 0]} castShadow receiveShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
      </RigidBody>
      <mesh geometry={rabbit} ref={bunny} position={CHECKOUT} castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
    </>
  );
}
