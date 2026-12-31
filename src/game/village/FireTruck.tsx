import { LabelSprite } from '../nameplates';
import {water as splashPlay} from '../play/WorldItems';
import { finishRide, useRideSpot } from '../expansion/rides';
import {globalVector} from '../worldspace';
import {localPoint} from '../worldspace';
import {worldPoint} from '../worldspace';
import { CylinderCollider, RigidBody, useRapier, type RapierRigidBody } from '@react-three/rapier';
import { useMemo, useRef, useEffect } from 'react';
import * as T from 'three';
import { playBell, playHonk, playSplash, playXylo } from '../audio';
import { gameClock, useGameFrame } from '../clock';
import { HAMSTER_GROUPS } from '../collision';
import { burstConfetti, emit, ring, poof } from '../fx';
import { getInput, rumble, type SourceId } from '../input';
import { boarded, readyToHopOff, canBoard, debugInfo, players, props, rider, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { assistance } from '../assist';
import { discover } from './book';
import { makeDashboard } from './fire-badges';
import { PLAYER_COLORS } from '../config';
import { fireModels } from './fire-models';

const bay = { x: 16, z: 9, yaw: -1.28 };
const identity = new T.Quaternion();
const input = (p: PlayerRuntime) => getInput(p.source as SourceId);
const colors = ['#50c0ff', '#82edff', '#e1ffff', '#1391ed'];
const drops = 36;
const makeTruck = () => ({
  ...bay,
  riders: [] as PlayerRuntime[],
  cool: new Map<number, number>(),
  idle: 0,
  speed: 0,
  aim: 1.9,
  spray: 0,
  demo: 0,
  readyAt: 0,
  lastSteer: 0,
  swappedAt: -1,
  readyStick: false,
  markAt: 0,
  helpers: new Map<PlayerRuntime, number>(),
  start: 0,
  splash: 0,
  splashed: new WeakMap<PlayerRuntime, number>(),
  watered: 0,
  reset: 0,
  blooms: [
    [21, 4.2],
    [19, 13.4],
    [5, 5]
  ].map(([x, z]) => ({ x, z, open: false, charge: 0, guided: false })),
  seat: new T.Vector3(),
  bead: new T.Object3D(),
  hit: new T.Vector3()
});

export function FireTruck() {
  const { world, rapier } = useRapier();
  const body = useRef<RapierRigidBody>(null);
  const car = useRef<T.Mesh>(null),
    pipe = useRef<T.Mesh>(null),
    water = useRef<T.InstancedMesh>(null);
  const flowers = useRef<T.Group>(null),
    bow = useRef<T.Group>(null);
  const art = useMemo(fireModels, []);
  const panel = useMemo(makeDashboard, []);
  const dashboard = useRef<T.Sprite>(null);
  useEffect(() => () => panel.texture.dispose(), [panel]);
  const s = useMemo(makeTruck, []);
  useRideSpot('fire',s);
  const shape = useMemo(() => new rapier.Cylinder(0.75, 1.3), [rapier]);
  useEffect(() => {
    debugInfo.fireTruck = s;
    return () => {
      delete debugInfo.fireTruck;
      for (const p of s.riders) p.hold(null);
      s.riders.length = 0;
      for (const g of [art.engine, art.hose, art.patch, art.thirst, ...art.daisies]) g.dispose();
    };
  }, [s, art]);
  const blocked = (x: number, z: number) =>
    Math.abs(x) > 27 ||
    Math.abs(z) > 21 ||
    !!world.intersectionWithShape(
      { x, y: 0.98, z },
      identity,
      shape,
      rapier.QueryFilterFlags.EXCLUDE_SENSORS | rapier.QueryFilterFlags.EXCLUDE_DYNAMIC,
      undefined,
      undefined,
      body.current ?? undefined
    );
  useGameFrame((_, dt) => {
    const game = useGame.getState();
    if (
      !dt ||
      game.phase !== 'play' ||
      !body.current ||
      !car.current ||
      !pipe.current ||
      !water.current ||
      !flowers.current ||
      !bow.current
    )
      return;
    const t = gameClock.time;
    const active = (p: PlayerRuntime) => !p.bot && !p.asleep && game.players.some((info) => info.slot === p.slot && !info.picking);
    const close = (p: PlayerRuntime) => Math.hypot(s.x - p.position.x, s.z - p.position.z);
    let changed = false;
    // A passenger automatically inherits the wheel when the driver hops out.
    for (let i = s.riders.length - 1; i >= 0; i--) {
      const p = s.riders[i];
      const aboard = rider(p.slot) === p && active(p) && close(p) < 3.2;
      if (aboard && !(readyToHopOff(p) && input(p).pressed.jump)) continue;
      p.hold(null);
      if (aboard) {
        s.seat.set(s.x, 0, s.z);
        for (const d of [Math.PI / 2, -Math.PI / 2, Math.PI, 0]) {
          const x = s.x + Math.sin(d + s.yaw) * 2.8,
            z = s.z + Math.cos(d + s.yaw) * 2.8;
          if (blocked(x, z) || blocked((s.x + x) / 2, (s.z + z) / 2)) continue;
          s.seat.set(x, 0, z);
          break;
        }
        p.launchTo(s.seat, p.position.y + 2);
      }
      s.riders.splice(i, 1);
      changed = true;
      s.cool.set(p.slot, t + 1.8);
    }
    for (const p of players.values()) {
      if (s.riders.length === 2 || !active(p) || !canBoard(p) || p.position.y > 2.65 || close(p) > 1.8 || (s.cool.get(p.slot) ?? 0) > t)
        continue;
      s.riders.push(p);
      boarded(p);
      playBell(p.position);
      rumble(p.source as SourceId, 0.2, 0.3, 110);
      discover('firetruck', p.slot);
      // A short fountain demonstrates the toy without winning a flower.
      s.demo = t + 0.6;
      changed = true;
    }
    if (s.riders.length === 2 && !changed) {
      const [a, b] = s.riders;
      const steering = input(a);
      if (Math.hypot(steering.x, steering.z) <= 0.16 && t - s.swappedAt > 0.75 && (steering.pressed.bonk || input(b).pressed.bonk)) {
        s.swappedAt = t;
        s.riders.reverse();
        changed = true;
        playXylo(5, a.position);
        ring([s.x, 0.35, s.z], { color: PLAYER_COLORS[b.slot], radius: 2.6 });
      }
    }
    const [driver, helper] = s.riders;
    if (changed) {
      s.spray = 0;
      s.readyAt = t + 0.15;
      s.lastSteer = t;
      s.readyStick = false;
    }
    const wheel = driver && input(driver),
      nozzle = helper && input(helper);
    if (wheel) {
      s.idle = 0;
      const mag = Math.hypot(wheel.x, wheel.z);
      if (mag > 0.16) {
        s.lastSteer = t;
        const d = Math.atan2(wheel.x, wheel.z) - s.yaw;
        s.yaw += T.MathUtils.clamp(Math.atan2(Math.sin(d), Math.cos(d)), -dt * 8, dt * 8);
        const step = (dt * 8.6) / Math.max(1, mag);
        const x = s.x + step * wheel.x,
          z = s.z + step * wheel.z;
        if (!blocked(x, s.z)) s.x = x;
        if (!blocked(s.x, z)) s.z = z;
        s.speed += step * mag;
      }
      if (wheel.pressed.noise || nozzle?.pressed.noise) playHonk(driver.position);
    } else if ((s.idle += dt) > 24 && Math.hypot(s.x - bay.x, s.z - bay.z) > 1 && !blocked(bay.x, bay.z)) {
      poof([s.x, 1, s.z], '#ace5ff', 15);
      Object.assign(s, bay, { idle: 0 });
      body.current.setTranslation(worldPoint({ x: s.x, y: 0, z: s.z }), true);
      poof([s.x, 1, s.z], '#ace5ff', 15);
    }
    body.current.setNextKinematicTranslation(worldPoint({ x: s.x, y: 0, z: s.z }));
    const bob = 0.025 * Math.sin(3 * s.speed);
    const dx = Math.sin(s.yaw),
      dz = Math.cos(s.yaw);
    const x = s.x - 0.81 * dx,
      z = s.z - 0.81 * dz;
    car.current.rotation.y = s.yaw;
    car.current.position.y = bob;
    if (s.reset && s.reset < t) {
      for (const f of s.blooms) {
        f.open = false;
        f.charge = 0;
      }
      s.reset = 0;
      s.watered = 0;
    }
    // A child at a thirsty flower can guide the jet from further away.
    // Wait until a newly seated helper releases their approach direction.
    s.helpers.clear();
    for (const f of s.blooms) f.guided = false;
    if (driver)
      for (const p of players.values()) {
        if (!active(p) || s.riders.includes(p) || p.position.y > 2.3 || !canBoard(p)) continue;
        const index = s.blooms.findIndex((f) => !f.open && Math.hypot(f.x - p.position.x, f.z - p.position.z) < 1.9);
        if (index < 0) continue;
        s.helpers.set(p, index);
        const f = s.blooms[index];
        f.guided = true;
        if (t >= s.markAt) ring([f.x, 0.32, f.z], { radius: 1.75, color: PLAYER_COLORS[p.slot], duration: 0.95 });
      }
    if (t >= s.markAt && s.helpers.size) s.markAt = t + 1.1;
    const aiming = nozzle && Math.hypot(nozzle.x, nozzle.z) > 0.22;
    if (!aiming) s.readyStick = true;
    const manual = nozzle && s.readyStick && aiming;
    const angle = manual ? Math.atan2(nozzle.x, nozzle.z) : s.yaw;
    const help = driver ? assistance((helper ?? driver).slot) : 0;
    let target: (typeof s.blooms)[number] | undefined;
    const reach = 8.5 + help;
    let range = 0,
      best = Infinity;
    for (const f of s.blooms) {
      const distance = Math.hypot(f.x - x, f.z - z);
      const guided = f.guided;
      if (f.open || distance > reach + (guided ? 5 : 0)) continue;
      if (manual && Math.cos(Math.atan2(f.x - x, f.z - z) - angle) < 0.77 - 0.21 * help) continue;
      const score = distance - (guided && !manual ? 15 : 0);
      if (score >= best) continue;
      best = score;
      range = distance;
      target = f;
    }
    s.aim = target ? Math.atan2(target.x - x, target.z - z) : angle;
    const call = wheel?.pressed.noise || nozzle?.pressed.noise;
    const ongoing = wheel?.held.noise || nozzle?.held.noise || manual;
    if (wheel && !changed && (call || (t > s.readyAt && ongoing))) {
      s.spray = t + 0.66;
      s.demo = 0;
      if (call) for (const p of s.riders) finishRide(p,'fire');
    }
    if (dashboard.current) {
      dashboard.current.visible = !!driver;
      if (driver) {
        dashboard.current.position.set(s.x, 3.98 + bob, s.z);
        panel.update(driver, helper, s.watered, (t - s.lastSteer) % 5 > 3.1 && s.spray < t && !s.reset);
      }
    }
    pipe.current.position.set(x, 2.75 + bob, z);
    pipe.current.rotation.y = s.aim;
    if (driver) driver.hold(s.seat.set(s.x + dx * 0.53, 1.23 + bob + 0.5 * driver.size, s.z + dz * 0.53), false, s.yaw, s);
    if (helper) helper.hold(s.seat.set(x, 1.58 + bob + 0.5 * helper.size, z), false, s.aim, s);
    const w = water.current;
    const demo = s.demo > t;
    const spray = !!driver && (s.spray > t || demo);
    if (spray && !w.visible) {
      s.start = t;
      playSplash(driver.position, false);
    }
    w.visible = spray;
    if (spray) {
      const a = Math.sin(s.aim),
        b = Math.cos(s.aim);
      const length = demo ? 2.55 : target ? range : 6.4;
      s.hit.set(x + a * length, 0.25, z + b * length);
      const bead = s.bead;
      if (!w.instanceColor) {
        for (let i = 0; i < drops; i++) w.setColorAt(i, new T.Color(colors[i % 4]));
        w.instanceColor!.needsUpdate = true;
      }
      const progress = Math.min(1, (t - s.start) * 4);
      for (let i = 0; i < drops; i++) {
        const u = ((i / drops + t * 2) % 1) * progress;
        const r = 1.09 + (length - 1.09) * u;
        const q = 0.11 * u * Math.sin(i * 53 + t * 8);
        bead.position.set(x + a * r + b * q, 3.04 + bob + u * (3.25 - 6.04 * u), z + b * r - a * q);
        bead.scale.setScalar(0.144 + 0.044 * Math.sin(i * 2.7));
        bead.updateMatrix();
        w.setMatrixAt(i, bead.matrix);
      }
      w.instanceMatrix.needsUpdate = true;
      if (progress === 1 && s.splash < t) {
        emit('drop', s.hit, { count: 6, color: colors, up: 3.6, speed: 2.4 });
        s.splash = t + 0.07;
        if(!demo)splashPlay(globalVector(s.hit),t);
        // A hose is fun after the garden is complete, too. Bounce free balls
        // towards the trampoline or splash a friend without moving them.
        for (const prop of props.values()) {
          if (!prop.enabled || prop.heldBy != null || (prop.kind !== 'ball' && prop.kind !== 'beachball')) continue;
          const ball = prop.getBody();
          if (!ball?.isDynamic()) continue;
          const pos = localPoint(ball.translation());
          if (pos.y > 1.4 || Math.hypot(pos.x - s.hit.x, pos.z - s.hit.z) > 1.2 + prop.radius) continue;
          if (ball.linvel().y < 1) ball.setLinvel({ x: a * 4.8, y: 5.8, z: b * 4.8 }, true);
        }
        for (const child of players.values()) {
          if (!active(child) || s.riders.includes(child) || (s.splashed.get(child) ?? 0) > t) continue;
          if (child.position.distanceTo(s.hit) > 1.6) continue;
          s.splashed.set(child, t + 2.5);
          emit('drop', child.position, { color: colors, count: 15, up: 6, speed: 2 });
          playSplash(child.position, false);
        }
      }
      if (!demo && progress === 1 && target && (target.charge += dt) > 0.28) {
        target.open = true;
        s.watered++;
        playXylo(s.watered * 2, s.hit);
        ring(s.hit, { color: '#59deff', radius: 2.2 });
        emit('heart', s.hit, { count: 8, up: 3.4, color: '#ff5f79' });
        for (const [spotter, index] of s.helpers)
          if (s.blooms[index] === target) {
            discover('water', spotter.slot);
            emit('heart', spotter.position, { count: 5, color: PLAYER_COLORS[spotter.slot] });
          }
        for (const p of s.riders) {
          discover('water', p.slot);
          rumble(p.source as SourceId, 0.2, 0.36, 155);
        }
        // One tap waters one flower. Holding continues the stream.
        if (!ongoing) s.spray = 0;
        for (const bud of s.blooms) if (!bud.open) ring([bud.x, 0.22, bud.z], { radius: 1.45, duration: 1.6, color: '#7beaff' });
        if (s.watered === s.blooms.length) {
          s.reset = t + 42;
          bow.current.position.set(s.x, 0, s.z - 2.6);
          burstConfetti([s.x, 3, s.z], 96);
        }
      }
    }
    const elapsed = t - (s.reset - 42);
    bow.current.visible = !!s.reset && elapsed < 5;
    if (bow.current.visible) bow.current.scale.setScalar(Math.min(1, elapsed * 3, (5 - elapsed) * 2));
    s.blooms.forEach((f, i) => {
      const [, flower, icon] = flowers.current!.children[i].children;
      const scale = f.open ? 1 : 0.32 + f.charge;
      flower.scale.setScalar(T.MathUtils.damp(flower.scale.x, scale, 8, dt));
      flower.rotation.z = Math.sin(t * 2.3 + i) * 0.11;
      icon.visible = !f.open;
      const guided = f.guided;
      icon.position.y = (guided ? 2.6 : 1.21) + 0.094 * Math.sin(t * 3 + i);
      icon.scale.setScalar(guided ? 1.57 : driver && target === f ? 1.32 + 0.17 * Math.sin(t * 5) : 1);
    });
  });
  return (
    <>
      <RigidBody ref={body} type="kinematicPosition" colliders={false} position={[bay.x, 0, bay.z]}>
        <CylinderCollider args={[0.68, 1.22]} position={[0, 0.8, 0]} collisionGroups={HAMSTER_GROUPS} />
        <mesh ref={car} geometry={art.engine} rotation-y={bay.yaw} castShadow receiveShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
      </RigidBody>
      <mesh ref={pipe} geometry={art.hose} position={[bay.x + 0.776, 2.75, bay.z - 0.232]} rotation-y={bay.yaw} castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <instancedMesh ref={water} args={[undefined, undefined, drops]} visible={false} frustumCulled={false}>
        <sphereGeometry args={[1, 8, 5]} />
        <meshBasicMaterial />
      </instancedMesh>
      <LabelSprite ref={dashboard} name="Fire engine roles" visible={false} scale={[4.2, 0.945, 1]}>
        <spriteMaterial map={panel.texture} transparent depthWrite={false} toneMapped={false} />
      </LabelSprite>
      <group ref={flowers}>
        {s.blooms.map((f, i) => (
          <group position={[f.x, 0, f.z]} key={i}>
            <mesh geometry={art.patch} receiveShadow>
              <meshLambertMaterial vertexColors />
            </mesh>
            <mesh geometry={art.daisies[i]} position-y={0.12} scale={0.32} castShadow>
              <meshLambertMaterial vertexColors />
            </mesh>
            <mesh geometry={art.thirst} position-y={1.21}>
              <meshBasicMaterial vertexColors />
            </mesh>
          </group>
        ))}
      </group>
      <group ref={bow} visible={false}>
        {['#ff6375', '#ffae45', '#ffe961', '#63efb6', '#52c1ff', '#bb90ff'].map((c, i) => (
          <mesh key={c}>
            <torusGeometry args={[4.5 - i * 0.255, 0.138, 6, 36, Math.PI]} />
            <meshBasicMaterial color={c} />
          </mesh>
        ))}
      </group>
    </>
  );
}
