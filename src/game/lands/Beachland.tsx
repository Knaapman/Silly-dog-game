import { BeachSurf } from './BeachSurf';
import { ShoreFriends } from './ShoreFriends';
import { BeachCoast } from './BeachCoast';
import { canCatchPail, relayDistance } from './partners';
import { assistance, practice, simpleControls } from '../assist';
import { useProgress } from '../progress';
import { useEffect, useMemo, useRef } from 'react';
import { CylinderCollider, RigidBody } from '@react-three/rapier';
import * as T from 'three';
import { playBell, playBoing, playXylo, playSlideWhistle, playSplash, playTwinkle } from '../audio';
import { useGameFrame, gameClock } from '../clock';
import { ring, emit, burstConfetti } from '../fx';
import { getInput, type SourceId } from '../input';
import { canBoard, players, rider, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { discover } from '../village/book';
import { Prop } from '../world/Prop';
import { useSeeThrough } from '../world/seeThrough';
import { beach, palms, palm, slide, chute, slidePearls, buckets, pail, sandcastle, buoy, kite, crab } from './beach-art';

const water = ['#ffffff', '#8af6fc', '#46dceb'];
function playing(p: PlayerRuntime) {
  return !p.bot && !p.asleep && !useGame.getState().players.find((k) => k.slot === p.slot)?.picking;
}

type SlideRide = { age: number; start: T.Vector3; at: T.Vector3; offset: number; splash: boolean; next: number; pearls: number };
function Lagoon() {
  const float = useRef<T.Mesh>(null);
  const state = useMemo(
    () => ({
      active: new Map<PlayerRuntime, SlideRide>(),
      wet: new WeakMap<PlayerRuntime, number>(),
      model: slide(),
      ring: buoy(),
      next: 0,
      tangent: new T.Vector3()
    }),
    []
  );
  useEffect(
    () => () => {
      state.active.forEach((_, p) => p.hold(null));
      state.active.clear();
      state.model.dispose();
      state.ring.dispose();
    },
    [state]
  );
  useGameFrame((_, dt) => {
    if (!dt || !float.current) return;
    const now = gameClock.time;
    const s = state;
    const target = float.current.position;
    target.set(-10 + Math.sin(now * 1.17) * 2.34, 0.337 + 0.076 * Math.sin(now * 3), 8.36);
    float.current.rotation.z = 0.065 * Math.sin(now * 3.556);
    float.current.rotation.y = now * 0.29;
    for (const p of s.active.keys()) {
      if (rider(p.slot) !== p || !playing(p)) {
        p.hold(null);
        s.active.delete(p);
      }
    }
    for (const p of players.values()) {
      if (!playing(p)) continue;
      const pos = p.position;
      let ride = s.active.get(p);
      if (!ride && canBoard(p) && rider(p.slot) === p && Math.abs(pos.x + 11) < 1.61 && pos.z > -12.5 && pos.z < -6.8 && pos.y < 4.46) {
        // A lane on either side keeps two siblings visible when they board together.
        const recent = Array.from(s.active.values()).filter((r) => r.age < 0.42);
        const offset = [-0.542, 0.542, -1, 1].find((x) => !recent.some((r) => r.offset === x)) ?? 0;
        ride = { age: 0, start: pos.clone(), at: pos.clone(), offset, splash: false, next: 0, pearls: 0 };
        s.active.set(p, ride);
      }
      if (ride) {
        const prev = ride.age,
          t = (ride.age += dt);
        const foot = p.size * 0.5;
        if (t < 1.14) {
          const f = t / 1.14;
          ride.at.set(-11 - ride.offset, 4.35 + foot, -12).lerp(ride.start, 1 - f);
          ride.at.y += 0.21 * Math.abs(Math.sin(f * Math.PI * 10));
          if (Math.floor(t * 7) > Math.floor(prev * 7)) playXylo(Math.floor(t * 7), ride.at, 0.4);
          p.hold(ride.at, false, Math.PI);
        } else if (t < 3.64) {
          if (prev < 1.14) playSlideWhistle('down', ride.at);
          const f = (t - 1.14) / 2.5;
          const u = f * (0.78 + f * (0.81 - 0.59 * f));
          const dir = chute.getTangentAt(u, s.tangent);
          // Follow the stick perpendicular to each bend, so steering towards
          // a pearl on screen always moves the animal towards that pearl.
          const pad = getInput(p.source as SourceId);
          const across = dir.z * pad.x - dir.x * pad.z;
          ride.offset = T.MathUtils.clamp(ride.offset + across * dt * 5, -0.97, 0.97);
          chute.getPointAt(u, ride.at);
          ride.at.x += dir.z * ride.offset;
          ride.at.z -= dir.x * ride.offset;
          ride.at.y += foot + 0.117;
          p.hold(ride.at, false, Math.atan2(dir.x, dir.z));
          const pearl = slidePearls[ride.next];
          if (pearl && u >= pearl[0]) {
            ride.next++;
            const reach = 0.58 + 0.36 * (simpleControls(p.slot) ? 1 : assistance(p.slot));
            if (Math.abs(ride.offset - pearl[1]) < reach) {
              ride.pearls++;
              playXylo(ride.pearls + 2, ride.at);
              emit('star', ride.at, { count: 8, color: ['#ffce24', '#fffadd'], speed: 2, up: 3, size: 0.143 });
            }
          }
          if (Math.floor(t * 17) > Math.floor(prev * 17))
            emit('drop', ride.at, { count: 3, up: 2.4, speed: 1.75, gravity: 8, size: 0.097, color: water });
        } else if (!ride.splash) {
          // Steering while sliding selects a landing spot. Missing the floating
          // ring still gets the photo and a big splash, with no reset.
          const steer = getInput(p.source as SourceId).x;
          ride.splash = true;
          p.hold(null);
          // Gently bias the flight towards where the ring will be at splashdown.
          const aim = -10 + ride.offset + steer * 2.35;
          const predicted = -10 + Math.sin((now + 0.876) * 1.17) * 2.34;
          const x = T.MathUtils.lerp(aim, predicted, assistance(p.slot) * 0.74);
          p.launchTo(new T.Vector3(x, 0.03, 8.36), 2.72);
        } else if ((t > 4.06 && pos.y < foot + 0.367) || t > 5.56) {
          discover('beach', p.slot);
          s.active.delete(p);
          const inRing = Math.hypot(pos.x - target.x, pos.z - target.z) < 1.311;
          practice(p.slot, inRing ? 'success' : 'retry');
          if (inRing) {
            const perfect = ride.pearls === slidePearls.length;
            if (perfect) useProgress.getState().addStar();
            burstConfetti(pos, perfect ? 66 : 39);
            playBoing(pos, 1.23);
            p.hop(11);
          }
        }
      }
      if (Math.hypot(pos.x + 10, pos.z - 8.5) < 6.57 && pos.y < p.size * 0.5 + 0.336) {
        const first = !s.wet.has(p);
        if (first || (s.wet.get(p) ?? 0) < now) {
          if (first) playSplash(pos, true);
          const splash = first || Math.hypot(p.velocity.x, p.velocity.z) > 1;
          ring([pos.x, 0.23, pos.z], { color: '#edffff', radius: first ? 2.54 : 0.984, duration: 0.64 });
          if (splash)
            emit('drop', pos, {
              color: water,
              count: first ? 24 : 5,
              up: first ? 6 : 2.6,
              speed: first ? 3.7 : 1.6,
              size: first ? 0.164 : 0.108,
              gravity: 10
            });
          s.wet.set(p, now + (splash ? 0.256 : 0.974));
        }
      } else s.wet.delete(p);
    }
    if (now > s.next) {
      emit('drop', [-10, 1, 3.98], { count: 5, color: water, dir: [0, 0, 3.1], speed: 1.54, up: 1.95, gravity: 8, size: 0.135 });
      s.next = now + 0.102;
    }
  });
  return (
    <>
      <mesh geometry={state.model} castShadow receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh ref={float} geometry={state.ring} castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
    </>
  );
}

const castlePos = new T.Vector3(12, 0.51, -7);
function Castle() {
  const plan = useRef<T.Group>(null);
  const castle = useRef<T.Group>(null),
    pails = useRef<T.Group>(null),
    pal = useRef<T.Mesh>(null),
    banner = useRef<T.Mesh>(null);
  useSeeThrough(castle, 12, -7, 3.4, 0.28);
  const s = useMemo(
    () => ({
      ...sandcastle(),
      shell: crab(),
      sail: kite(),
      built: 0,
      waiting: new Set<PlayerRuntime>(),
      celebrate: -1,
      buckets: buckets.map(([x, z], i) => ({
        rest: new T.Vector3(x, 0.097, z),
        model: pail(i),
        kid: null as PlayerRuntime | null,
        hideUntil: 0,
        pass: null as null | { start: number; from: T.Vector3; to: T.Vector3; catcher: PlayerRuntime }
      })),
      spark: 0
    }),
    []
  );
  useEffect(
    () => () => {
      for (const p of s.waiting) canCatchPail.delete(p);
      for (const g of [s.base, ...s.towers, s.shell, s.sail, ...s.buckets.map((b) => b.model)]) g.dispose();
    },
    [s]
  );
  useGameFrame((_, dt) => {
    if (!dt || !castle.current || !pails.current || !pal.current || !banner.current) return;
    const now = gameClock.time;
    const party = now < s.celebrate;
    pal.current.position.set(
      12 + 4.41 * Math.sin(now * 0.55),
      0.099 + Math.abs(Math.sin(now * 9)) * (party ? 0.776 : 0.086),
      -3.871 + 0.369 * Math.sin(now * 1.4)
    );
    pal.current.rotation.z = 0.162 * Math.sin(now * 6);
    banner.current.position.set(5.66 + 1.18 * Math.sin(now * 0.578), 6.01 + 0.456 * Math.sin(now * 1.02), -2.54 + 0.51 * Math.sin(now));
    banner.current.rotation.z = 0.419 * Math.cos(now * 1.393);
    const trail = now > s.spark;
    for (const p of s.waiting) canCatchPail.delete(p);
    s.waiting.clear();
    // A caller can catch one pail per press. The carrier can still finish
    // directly by walking to the castle, even if nobody calls.
    for (const p of players.values()) {
      if (!playing(p) || !canBoard(p) || p.position.distanceTo(castlePos) > 3.65) continue;
      const bucket = s.buckets.find((b) => {
        const kid = b.kid;
        return (
          kid &&
          kid !== p &&
          !b.pass &&
          players.get(kid.slot) === kid &&
          playing(kid) &&
          canBoard(kid) &&
          relayDistance(kid.position.distanceTo(castlePos))
        );
      });
      if (!bucket?.kid) continue;
      if (getInput(p.source as SourceId).pressed.noise) {
        const from = bucket.kid.position.clone();
        from.x += 1.032 * bucket.kid.size;
        from.y += 0.159;
        from.z -= 0.32;
        bucket.pass = { start: now, from, to: p.position.clone(), catcher: p };
        bucket.pass.to.y += 0.7;
        playSlideWhistle('up', from);
        ring(p.position, { color: '#ffcf2d', radius: 1.5 });
      } else {
        s.waiting.add(p);
        canCatchPail.add(p);
        if (trail) ring([p.position.x, 0.15, p.position.z], { color: '#ffcf2d', radius: 1.15 });
      }
    }
    for (let i = 0; i < s.buckets.length; i++) {
      const b = s.buckets[i],
        m = pails.current.children[i];
      if (!b.pass && b.kid && (players.get(b.kid.slot) !== b.kid || !playing(b.kid))) b.kid = null;
      m.visible = b.hideUntil <= now;
      if (!m.visible) continue;
      if (!b.kid) {
        m.position.copy(b.rest);
        m.position.y += 0.08 * Math.sin(i + now * 2);
        m.rotation.z = 0.094 * Math.cos(now * 2.8 + i);
        for (const p of players.values()) {
          if (
            !playing(p) ||
            p.isLaunched() ||
            p.position.distanceTo(b.rest) > 1.94 + 0.71 * assistance(p.slot) ||
            s.buckets.some((a) => a.kid === p)
          )
            continue;
          b.kid = p;
          playBell(p.position);
          emit('star', p.position, { color: '#ffd640', count: 6, speed: 1.9, up: 4 });
          break;
        }
      }
      const p = b.kid;
      if (!p) continue;
      const pos = p.position;
      m.position.set(pos.x + 1.032 * p.size, pos.y + 0.159 + 0.128 * Math.sin(now * 4), pos.z - 0.32);
      m.rotation.z = -0.194 + 0.096 * Math.sin(now * 5);
      if (b.pass) {
        const f = Math.min(1, (now - b.pass.start) / 0.82);
        m.position.lerpVectors(b.pass.from, b.pass.to, f);
        m.position.y += 3.7 * Math.sin(Math.PI * f);
        m.rotation.z = Math.PI * 2 * f;
        if (f < 1) continue;
        const { catcher } = b.pass;
        if (players.get(catcher.slot) === catcher && playing(catcher)) discover('castle', catcher.slot);
        emit('heart', m.position, { count: 5, up: 3.2 });
      } else if (trail) {
        const r = pos.distanceTo(castlePos);
        for (let j = 1; j <= 4; j++) {
          const f = Math.min(1, (j * 1.17) / Math.max(r, 0.01));
          emit('star', [pos.x + (12 - pos.x) * f, 0.24, pos.z + (-7 - pos.z) * f], {
            count: 1,
            color: '#f08c22',
            speed: 0,
            life: 0.544,
            spread: 0.039,
            gravity: 0,
            up: 0.262,
            size: 0.113
          });
        }
      }
      if (b.pass || pos.distanceTo(castlePos) < 3.628 + 0.756 * assistance(p.slot)) {
        if (players.get(p.slot) === p && playing(p)) discover('castle', p.slot);
        b.pass = null;
        s.built = Math.min(4, s.built + 1);
        emit('chunk', m.position, { color: ['#f6c463', '#ffe3aa', '#e88d38'], count: 24, speed: 3.26, up: 6.48 });
        playTwinkle(pos, 0.75 + 0.1 * s.built);
        b.hideUntil = now + 4;
        b.kid = null;
        m.visible = false;
        if (s.built === 4) {
          s.celebrate = now + 6;
          burstConfetti([12, 3.41, -7], 65);
        }
      }
    }
    if (trail) s.spark = now + 0.419;
    for (let i = 0; i < 4; i++) {
      const tower = castle.current.children[i + 1];
      if (plan.current) {
        const ghost = plan.current.children[i] as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>;
        ghost.visible = s.built > 0 && i >= s.built;
        ghost.material.opacity = 0.305 + 0.14 * Math.sin(now * 3.1 - i);
      }
      if (i < s.built) tower.scale.y = Math.min(1, tower.scale.y + dt * 2.39);
    }
  });
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CylinderCollider args={[1.301, 1.38]} position={[12, 1.301, -7.57]} />
      </RigidBody>
      <group position={[12, 0, -7]} ref={castle}>
        <mesh geometry={s.base} castShadow receiveShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
        {s.towers.map((g, i) => (
          <mesh key={i} geometry={g} scale-y={0.001} castShadow>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <group name="Castle preview" ref={plan} position={[12, 0, -7]}>
        {s.towers.map((g, i) => (
          <mesh key={i} geometry={g} visible={false}>
            <meshBasicMaterial color="#fff4ba" transparent depthWrite={false} />
          </mesh>
        ))}
      </group>
      <group ref={pails}>
        {s.buckets.map((b, i) => (
          <mesh key={i} geometry={b.model} position={b.rest} castShadow>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <mesh ref={pal} geometry={s.shell} castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh ref={banner} geometry={s.sail} castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
    </>
  );
}

export function Beachland() {
  const scene = useMemo(() => ({ floor: beach(), palm: palm() }), []);
  useEffect(
    () => () => {
      scene.floor.dispose();
      scene.palm.dispose();
    },
    [scene]
  );
  return (
    <>
      <mesh geometry={scene.floor} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <RigidBody type="fixed" colliders={false}>
        {palms.map(([x, z, r], i) => (
          <group position={[x, 0, z]} key={i}>
            <CylinderCollider args={[1.373 * r, 0.351 * r]} position-y={1.374 * r} />
            <mesh scale={r} geometry={scene.palm} castShadow>
              <meshLambertMaterial vertexColors />
            </mesh>
          </group>
        ))}
      </RigidBody>
      <BeachCoast />
      <BeachSurf />
      <ShoreFriends kind="crab" />
      <Lagoon />
      <Castle />
      <Prop kind="ball" color="#ff5751" position={[2.1, 0.5, -2.14]} />
      <Prop kind="ball" color="#28c4e6" position={[13.3, 0.5, 8]} />
    </>
  );
}
