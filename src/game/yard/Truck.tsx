import { useCargo } from '../play/WorldItems';
import { driveStep, useRideSpot } from '../expansion/rides';
import { groundPiece, special, changeLot, plots, useLot, lotTarget } from './lot';
import { CylinderCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier';
import { useEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { assistance } from '../assist';
import { playHonk, playClack, playBell, playWhoosh, playGiggle, playTwinkle } from '../audio';
import { useGameFrame, gameClock } from '../clock';
import { HAMSTER_GROUPS } from '../collision';
import { emit, burstConfetti, ring, poof } from '../fx';
import { getInput, rumble, type SourceId } from '../input';
import { vehicleMotion, boarded, readyToHopOff, canBoard, debugInfo, players, rider, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { discover } from '../village/book';
import type { BuildGame } from './Yard';
import * as toys from './toys';
import { worldPoint } from '../worldspace';
import { blocked, deckAt } from './buildings';
import { tipAtHouse } from './Works';

const first = { x: 5, z: 0, yaw: -0.507 };
const second = { x: -24, z: -29, yaw: Math.PI * 0.5 };
const depots = [
  [-24, -18],
  [-24, 22],
  [26, 19],
  [26, -20],
  [-8, -29],
  [6, 29]
];
const central = [
  [6, 4.27],
  [-9, 8.18],
  [-3, 8.18],
  [3, 8.18],
  [9, 8.18],
  [8.17, -5.7],
  [0.24, -10.52],
  [-8.26, -10.63],
  [-10.87, 0.295]
];
const lights = [
  [16, 0],
  [-16, 0]
];
const input = (p: PlayerRuntime) => getInput(p.source as SourceId);
const clamp = (value: number) => T.MathUtils.clamp(value, -40, 40);
const wheels = [
  [-0.934, 1.151],
  [0.934, 1.151],
  [-0.934, -1.058],
  [0.934, -1.058]
];
const active = (p: PlayerRuntime) => !p.asleep && !p.bot && !useGame.getState().players.find((info) => info.slot === p.slot)?.picking;

export function Truck({ game, blocks, quarry = false }: { game: BuildGame; blocks: T.BufferGeometry[]; quarry?: boolean }) {
  const home = quarry ? second : first;
  const name = quarry ? 'quarryTruck' : 'truck';
  const bundles = quarry ? depots : central;
  const body = useRef<RapierRigidBody>(null);
  const model = useRef<T.Group>(null),
    tires = useRef<T.Group>(null),
    supplies = useRef<T.Group>(null);
  const bin = useRef<T.Mesh>(null),
    brick = useRef<T.Mesh>(null);
  const art = useMemo(() => ({ cab: toys.engine(), wheels: toys.wheel(), bed: toys.bed() }), []);
  const cart = useMemo(
    () => ({
      ...home,
      motion: new T.Vector3(),
      vx: 0,
      vz: 0,
      turn: 0,
      empty: 0,
      lastBump: -1,
      tip: -2,
      cargo: quarry ? -1 : 0,
      riders: [] as PlayerRuntime[],
      cool: new Map<number, number>(),
      refill: bundles.map(() => 0),
      gate: -1,
      gateReady: 0,
      boost: 0,
      jump: -3,
      laps: 0
    }),
    [home, quarry, bundles]
  );
  useCargo(cart, name, 6, 0.28);
  useRideSpot('truck',cart,!quarry);
  const seat = useMemo(() => new T.Vector3(), []);

  useEffect(() => {
    vehicleMotion.set(cart, cart.motion);
    debugInfo[name] = cart;
    game.fleet.push(cart);
    return () => {
      delete debugInfo[name];
      const index = game.fleet.indexOf(cart);
      if (index !== -1) game.fleet.splice(index, 1);
      for (const p of cart.riders) p.hold(null);
      cart.riders.length = 0;
      for (const g of Object.values(art)) g.dispose();
    };
  }, [cart, art, name, game]);

  useGameFrame((_, dt) => {
    if (!dt || !body.current || !model.current || !tires.current || !bin.current || !brick.current || !supplies.current) return;
    const t = gameClock.time,
      s = cart;
    if (useGame.getState().phase !== 'play') return;
    // The second seat controls the tipper as well. If the driver hops out
    // their passenger smoothly takes the wheel and keeps the cargo.
    for (let i = s.riders.length - 1; i >= 0; i--) {
      const p = s.riders[i],
        aboard = rider(p.slot) === p && active(p) && Math.hypot(p.position.x - s.x, p.position.z - s.z) < 3.05;
      if (aboard && !(readyToHopOff(p) && input(p).pressed.jump)) continue;
      p.hold(null);
      if (aboard) {
        const d = i === 0 ? -3 : 3;
        seat.set(clamp(s.x + d * Math.cos(s.yaw)), 0, clamp(s.z - d * Math.sin(s.yaw)));
        if (Math.hypot(seat.x + 6, seat.z + 7) < 2.06) seat.set(s.x, 0, s.z);
        seat.y = deckAt(seat.x, seat.z);
        p.launchTo(seat, 4.2 + Math.max(seat.y, deckAt(s.x, s.z)));
      }
      s.riders.splice(i, 1);
      s.cool.set(p.slot, t + 1.85);
    }
    for (const p of players.values()) {
      if (
        s.riders.length === 2 ||
        !active(p) ||
        !canBoard(p) ||
        Math.abs(p.position.y - deckAt(s.x, s.z)) > 2.9 ||
        (s.cool.get(p.slot) ?? 0) > t
      )
        continue;
      if (Math.hypot(p.position.x - s.x, p.position.z - s.z) > 1.864 + assistance(p.slot) * 0.574) continue;
      s.riders.push(p);
      boarded(p);
      discover('truck', p.slot);
      playBell(p.position);
      rumble(p.source as SourceId, 0.36, 0.48, 123);
    }
    const driver = s.riders[0],
      passenger = s.riders[1];
    const cue = passenger && input(passenger).pressed.noise ? passenger : driver && input(driver).pressed.noise ? driver : null;
    const pad = driver && input(driver);
    const help = driver ? assistance(driver.slot) : 0;
    let dx = pad?.x ?? 0,
      dz = pad?.z ?? 0;
    const mag = Math.hypot(dx, dz);
    // Ease toward a gate only while steering toward it. A child can always
    // leave the road, reverse or ignore the entire course.
    if (driver && Math.abs(dz) > 0.47 && s.z * dz < 0 && Math.abs(s.z) < 6) {
      const offset = (s.x < 0 ? -16 : 16) - s.x;
      if (Math.abs(offset) < 2.9 + help * 2) dx += T.MathUtils.clamp(offset * 0.46, -0.91, 0.91) * help;
    }
    const piece = groundPiece(s.x, s.z);
    if (driver && mag > 0.15) {
      if (piece === 6) s.boost = t + 1.25;
      if ([0, 1, 2].includes(piece) && t - s.jump > 1.1) {
        s.jump = t;
        playWhoosh(driver.position);
      }
    }
    const speed = mag > 0.15 ? (t < s.boost ? 16 : 10.1) / Math.max(1, Math.hypot(dx, dz)) : 0;
    const smooth = 1 - Math.exp(-(mag > 0.15 ? 6.6 : 12 + help * 8) * dt);
    s.vx += (speed * dx - s.vx) * smooth;
    s.vz += (speed * dz - s.vz) * smooth;
    if (driver) {
      s.empty = 0;
      if (mag > 0.15) {
        const angle = Math.atan2(dx, dz) - s.yaw;
        s.yaw += T.MathUtils.clamp(Math.atan2(Math.sin(angle), Math.cos(angle)), -7 * dt, 7 * dt);
      }
    } else if ((s.empty += dt) > 25 && Math.hypot(s.x - home.x, s.z - home.z) > 1) {
      poof([s.x, 1, s.z], toys.milk);
      Object.assign(s, home, { vx: 0, vz: 0, empty: 0, gate: -1 });
      body.current.setTranslation(worldPoint({ x: s.x, y: 0, z: s.z }), true);
      poof([s.x, 1, s.z], toys.milk);
    }
    const x = s.x + dt * s.vx,
      z = s.z + dt * s.vz;
    const near = (cx: number, cz: number, r: number) => Math.hypot(x - cx, z - cz) < r;
    let bump = false;
    const other = game.fleet.find((other) => other !== s);
    const tooClose =
      other && near(other.x, other.z, 2.88) && Math.hypot(s.x - other.x, s.z - other.z) > Math.hypot(x - other.x, z - other.z);
    // Only a deliberate boosted charge can knock over a free-standing column.
    if (driver && t < s.boost && t - s.tip > 0.7 && Math.hypot(s.vx, s.vz) > 12) {
      const n = plots.findIndex(
        (a, j) =>
          useLot.getState().cells[j].length &&
          !special(useLot.getState().cells[j].at(-1)) &&
          Math.abs(a.x - x) < 2.52 &&
          Math.abs(a.z - z) < 2.52 &&
          ![...players.values()].some((p) => Math.abs(p.position.x - a.x) < 1.8 && Math.abs(p.position.z - a.z) < 1.8)
      );
      if (n >= 0 && changeLot(n, 5)) {
        s.tip = t;
        emit('chunk', [plots[n].x, 1, plots[n].z], { count: 24, up: 5 });
        playClack(driver.position);
      }
    }
    const hit =
      tooClose || blocked(x, z) || near(-6, -7, 2.93) || (game.bricks.length && near(-1, -4, 2.36) && Math.hypot(s.x + 1, s.z + 4) > 2.35);
    if (hit) {
      s.vx *= -0.47;
      s.vz *= -0.47;
      bump = true;
    } else {
      s.x = clamp(x);
      s.z = clamp(z);
      if (s.x !== x) {
        s.vx *= -0.681;
        bump = true;
      }
      if (s.z !== z) {
        s.vz *= -0.681;
        bump = true;
      }
    }
    if (bump && driver && Math.hypot(s.vx, s.vz) > 1.9 && s.lastBump < t - 0.58) {
      s.lastBump = t;
      playGiggle(driver.position);
      emit('star', driver.position, { up: 5, count: 11, color: [toys.gold, toys.sky, toys.cherry] });
      rumble(driver.source as SourceId, 0.33, 0.31, 133);
    }

    s.motion.set(s.vx, 0, s.vz);
    const vehicle = model.current,
      travel = Math.hypot(s.vx, s.vz);
    s.turn += (travel * dt) / 0.521;
    const bob = Math.sin(s.turn * 1.613) * 0.026;
    vehicle.rotation.y = s.yaw;
    vehicle.position.y = bob;
    const fx = Math.sin(s.yaw),
      fz = Math.cos(s.yaw);
    const ground = deckAt(s.x, s.z) + 2.25 * Math.sin(Math.min(1, (t - s.jump) / 0.85) * Math.PI);
    body.current.setNextKinematicTranslation(worldPoint({ x: s.x, y: ground, z: s.z }));
    vehicle.rotation.order = 'YXZ';
    vehicle.rotation.x = -Math.atan2(deckAt(s.x + fx, s.z + fz) - deckAt(s.x - fx, s.z - fz), 2);
    for (const tire of tires.current.children) tire.rotation.x = s.turn;
    s.riders.forEach((p, i) => {
      const side = s.riders.length < 2 ? 0 : i === 0 ? -0.556 : 0.556;
      seat.set(s.x + 0.321 * fx + side * fz, ground + 1.547 + 0.544 * p.size + bob, s.z + 0.321 * fz - side * fx);
      p.hold(seat, false, s.yaw, s);
      driveStep(p,'truck',s);
    });

    // Entry is automatic. A horn tap from either seat can send a block
    // across the entire site, or just drive near the target to unload.
    if (cue) playHonk(cue.position);
    if (driver && s.cargo >= 0 && t - s.tip > 0.7 && tipAtHouse(s.x, s.z)) {
      s.cargo = -1;
      s.tip = t;
    } else if (driver && s.cargo >= 0 && t - s.tip > 0.7 && ((cue && lotTarget(s.x, s.z, s.yaw, true) < 0) || near(-1, -4, 3.8 + help))) {
      seat.set(s.x - 0.99 * fx, ground + 1.788, s.z - 0.99 * fz);
      if (
        game.add(
          s.cargo,
          s.riders.map((p) => p.slot),
          seat,
          0.435 + Math.hypot(s.x + 1, s.z + 4) * 0.042
        )
      ) {
        playWhoosh(seat);
        s.cargo = -1;
        s.tip = t;
        if (passenger) emit('heart', passenger.position, { count: 5, color: '#ff6d68' });
      }
    }
    // A block belongs to its depot. Both trucks can collect from either set,
    // but the mesh and respawn timer exist only once.
    bin.current.rotation.x = -1.047 * Math.sin(Math.PI * Math.min(1, (t - s.tip) / 0.676));
    for (let i = 0; i < bundles.length; i++) {
      const m = supplies.current.children[i];
      const [px, pz] = bundles[i];
      if (t < s.refill[i]) {
        m.visible = false;
        continue;
      }
      m.visible = true;
      m.position.y = deckAt(px, pz) + 0.514 + 0.076 * Math.sin(t * 2.7 + i);
      const color = (i + 1) % blocks.length;
      const receiver = game.fleet.find(
        (c) =>
          c && c.riders.length && c.cargo < 0 && t - c.tip >= 0.695 && Math.hypot(px - c.x, pz - c.z) < 2.414 + assistance(c.riders[0].slot)
      );
      if (receiver) receiver.cargo = color;
      else {
        // On foot, a child can jump on a brick to spring it onto the stack.
        // On a miss nothing falls off the tower, and the truck can still collect it.
        const child = [...players.values()].find(
          (p) =>
            active(p) &&
            canBoard(p) &&
            p.position.y < deckAt(px, pz) + 1.6 &&
            p.velocity.y < -1.5 &&
            Math.hypot(p.position.x - px, p.position.z - pz) < 1.17 + assistance(p.slot) * 0.434
        );
        if (!child || !game.add(color, [child.slot], m.position, 0.57 + Math.hypot(px + 1, pz + 4) * 0.042)) continue;
        child.hop(8);
        playWhoosh(child.position);
      }
      m.visible = false;
      s.refill[i] = t + 7;
      playClack([px, 1, pz]);
      ring([px, 0.142, pz], { color: toys.shades[color] });
    }
    brick.current.visible = s.cargo >= 0;
    if (s.cargo >= 0) brick.current.geometry = blocks[s.cargo];

    // Crossing both striped gates in either order gives a harmless boost.
    for (let i = 0; i < lights.length; i++) {
      const [gx, gz] = lights[i];
      if (!driver || s.gate === i || s.gateReady > t || !near(gx, gz, 2.627 + help * 0.58)) continue;
      if (s.gate === -1) {
        playBell([gx, 2, gz]);
        s.gate = i;
        ring([gx, 0.1, gz], { radius: 3, color: toys.gold });
      } else {
        s.gate = -1;
        s.boost = t + 2.32;
        s.gateReady = t + 3;
        s.laps++;
        playTwinkle([gx, 1, gz]);
        burstConfetti([gx, 2, gz]);
      }
    }
    if (driver && s.boost > t && travel > 4)
      emit('star', [s.x - fx * 1.92, ground + 0.622, s.z - fz * 1.92], { color: toys.shades, count: 2, life: 0.414, up: 2 });
  });
  return (
    <>
      <RigidBody ref={body} type="kinematicPosition" colliders={false} position={[home.x, 0, home.z]}>
        <CylinderCollider args={[0.604, 1.359]} position={[0, 0.71, 0]} collisionGroups={HAMSTER_GROUPS} />
        <group ref={model} rotation-y={home.yaw}>
          <mesh geometry={art.cab} castShadow receiveShadow>
            <meshLambertMaterial vertexColors />
          </mesh>
          <group ref={tires}>
            {wheels.map(([x, z], i) => (
              <mesh key={i} position={[x, 0.529, z]} geometry={art.wheels} castShadow>
                <meshLambertMaterial vertexColors />
              </mesh>
            ))}
          </group>
          <mesh geometry={art.bed} ref={bin} position={[0, 1.09, -1.713]} castShadow receiveShadow>
            <meshLambertMaterial vertexColors />
            <mesh ref={brick} geometry={blocks[0]} scale={0.781} position={[0, 0.429, 0.7]} castShadow>
              <meshLambertMaterial vertexColors />
            </mesh>
          </mesh>
        </group>
      </RigidBody>
      <group ref={supplies}>
        {bundles.map(([x, z], i) => (
          <mesh key={i} geometry={blocks[(i + 1) % blocks.length]} position={[x, 0.533, z]} rotation-y={i % 2 ? 0.24 : -0.18} castShadow>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
    </>
  );
}
