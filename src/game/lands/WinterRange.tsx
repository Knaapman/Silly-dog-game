import { useMemo, useRef, useEffect } from 'react';
import { RigidBody, CylinderCollider, CuboidCollider, TrimeshCollider, type RapierCollider } from '@react-three/rapier';
import * as T from 'three';
import { useSurface } from '../world/surface';
import { useGameFrame, gameClock } from '../clock';
import { playXylo, playBell, playCheep, playSlideWhistle, playTwinkle } from '../audio';
import { burstConfetti, emit, ring } from '../fx';
import { canBoard, players, rider, type PlayerRuntime } from '../runtime';
import { getInput, type SourceId } from '../input';
import { useGame } from '../store';
import { discover } from '../village/book';
import * as art from './winter-range';
import { sled, bell, chick } from './winter-art';

const ice = { slippery: 1.55 };
const snow = { snow: true };
const snowflakes = ['#ffffff', '#8aefff'];
const seatX = [-0.67, 0.67, -0.67, 0.67];
const seatZ = [0.62, 0.62, -0.61, -0.61];
const active = (p: PlayerRuntime) =>
  !p.bot && !p.asleep && useGame.getState().players.some((child) => child.slot === p.slot && !child.picking);
const controls = (p: PlayerRuntime) => getInput(p.source as SourceId);

function Toboggan({ lift = false }: { lift?: boolean }) {
  const vehicle = useRef<T.Mesh>(null),
    bells = useRef<T.Group>(null);
  const model = useMemo(lift ? art.chair : sled, [lift]);
  const chime = useMemo(bell, []);
  const x0 = lift ? 26 : 34,
    z0 = lift ? -10 : -42;
  const ride = useRef({
    riders: new Map<PlayerRuntime, number>(),
    start: -1,
    reset: 0,
    steer: 0,
    fork: 0,
    seat: new T.Vector3(),
    hit: new Set<number>(),
    trail: 0,
    cue: 0,
    total: new WeakMap<PlayerRuntime, number>(),
    until: new WeakMap<PlayerRuntime, number>()
  });
  useEffect(() => {
    const s = ride.current;
    return () => {
      for (const p of s.riders.keys()) p.hold(null);
      s.riders.clear();
    };
  }, []);
  useGameFrame((_, dt) => {
    if (!dt || !vehicle.current) return;
    const g = vehicle.current,
      s = ride.current,
      t = gameClock.time;
    // Once the last passenger is off, the empty chair follows its cable back.
    if (t < s.reset) {
      if (lift) {
        const z = T.MathUtils.lerp(z0, g.userData.from, T.MathUtils.smoothstep(s.reset - t, 0, 4));
        g.position.set(x0, art.elevation(x0, z), z);
      }
      return;
    }
    g.visible = true;
    if (s.start < 0 || t - s.start < 1.6) {
      for (const p of players.values()) {
        if (!active(p) || !canBoard(p) || s.riders.has(p) || (s.until.get(p) ?? 0) > t) continue;
        if (Math.hypot(p.position.x - x0, p.position.z - z0) > 1.94 || Math.abs(p.position.y - art.elevation(x0, z0) - 0.7) > 1.9)
          continue;
        const index = seatX.findIndex((_, i) => ![...s.riders.values()].includes(i));
        if (index < 0) break;
        if (s.start < 0) {
          s.start = t;
          s.hit.clear();
          s.steer = s.fork = 0;
        }
        s.riders.set(p, index);
        playBell(p.position);
      }
    }
    const age = s.start < 0 ? 0 : t - s.start;
    const progress = T.MathUtils.clamp((age - 1.6) / (lift ? 6 : 9.6), 0, 1);
    const z = lift ? z0 - 32 * T.MathUtils.smoothstep(progress, 0, 1) : z0 + 85 * progress * (0.52 + 0.48 * progress);
    const pilot = s.riders.keys().next().value as PlayerRuntime | undefined;
    if (!lift && pilot && progress > 0) {
      const axis = controls(pilot).x;
      s.steer = T.MathUtils.clamp(s.steer + axis * dt * 7.7, -3.45, 3.45);
      if (z >= 6 && !s.fork) s.fork = s.steer < 0 ? -1 : 1;
      if (age - dt < 1.6) playSlideWhistle('down', g.position);
    }
    const x = lift ? x0 : art.courseX(z, s.fork) + s.steer,
      y = art.elevation(x, z);
    g.position.set(x, y + 0.08, z);
    g.rotation.x = !lift && z >= -40 && z < -12 ? 0.344 : 0;
    g.rotation.y = !lift ? Math.atan(art.courseX(z + 1, s.fork) - art.courseX(z, s.fork)) : 0;
    if (!pilot && t > s.cue) {
      s.cue = t + 2;
      if ([...players.values()].some((p) => active(p) && p.position.distanceTo(g.position) < 14))
        ring(g.position, { radius: 2.33, color: '#ffb03d', duration: 1.4 });
    }
    if (!lift && pilot && t > s.trail && progress > 0) {
      s.trail = t + 0.09;
      emit('puff', [x, y + 0.42, z - 1.5], { color: snowflakes, count: 4, speed: 1.6, life: 0.45 });
    }
    bells.current?.children.forEach((m, i) => {
      const [dx, bz] = art.chimes[i];
      const bx = art.courseX(bz, s.fork || 1) + dx;
      m.position.set(bx, art.elevation(bx, bz) + 1.4 + 0.12 * Math.sin(t * 3 + i), bz);
      m.visible = !s.hit.has(i);
      if (!m.visible || !pilot || Math.abs(z - bz) > 1.14 || Math.abs(x - bx) > 1.56) return;
      s.hit.add(i);
      m.visible = false;
      playXylo(i + 1, m.position);
      emit('star', m.position, { color: '#ffde36', count: 14 });
      for (const child of s.riders.keys()) {
        const n = (s.total.get(child) ?? 0) + 1;
        s.total.set(child, n);
        if (n === 3) discover('sled', child.slot);
      }
      if (s.hit.size === art.chimes.length) burstConfetti(m.position, 45);
    });
    for (const [p, i] of s.riders) {
      const valid = active(p) && rider(p.slot) === p;
      if (!valid || progress >= 1 || controls(p).pressed.jump) {
        p.hold(null);
        s.riders.delete(p);
        s.until.set(p, t + 2);
        if (valid) {
          // A manual jump lets you leave anywhere. The top stop lands beside the sled.
          const dock = lift && progress >= 1;
          const tx = (dock ? 29.7 : x) + seatX[i] * 1.45,
            tz = (dock ? -42 : z) + seatZ[i] * 1.67;
          const height = art.elevation(tx, tz);
          p.launchTo(new T.Vector3(tx, height, tz), Math.max(height, y) + (progress >= 1 ? 1.95 : 3.1));
        }
      } else {
        s.seat
          .set(seatX[i], 0.77 + 0.46 * p.size, seatZ[i])
          .applyQuaternion(g.quaternion)
          .add(g.position);
        p.hold(s.seat, false, lift ? Math.PI : g.rotation.y, s);
      }
    }
    if (!s.riders.size && s.start >= 0) {
      if (progress >= 1) playTwinkle(g.position);
      s.start = -1;
      s.reset = t + (lift ? 4 : 1.4);
      g.userData.from = z;
      s.hit.clear();
      s.fork = s.steer = 0;
      g.visible = lift;
    }
  });
  return (
    <>
      <mesh name={lift ? 'Stoeltjeslift' : 'Sneeuwhaas'} ref={vehicle} geometry={model} castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      {!lift && (
        <group ref={bells}>
          {art.chimes.map((_, i) => (
            <mesh key={i} geometry={chime}>
              <meshLambertMaterial vertexColors />
            </mesh>
          ))}
        </group>
      )}
    </>
  );
}

function CrystalCaves() {
  const walls = useMemo(art.cave, []),
    roof = useMemo(art.caveRoof, []),
    jewels = useMemo(() => art.gems.map((_, i) => art.crystal(i)), []);
  const ceiling = useRef<T.MeshLambertMaterial>(null);
  const stage = useRef<T.Group>(null);
  const state = useRef({ lit: new Set<number>(), until: 0 });
  useGameFrame((_, dt) => {
    if (!dt || !ceiling.current || !stage.current) return;
    const t = gameClock.time,
      s = state.current;
    let indoors = false;
    for (const p of players.values()) {
      if (!active(p)) continue;
      const { x, y, z } = p.position;
      if (x < -12 && x > -48 && z < -23 && z > -51 && y < 5.4) indoors = true;
      if (y > 3 || s.until > 0) continue;
      art.gems.forEach(([gx, gz], i) => {
        if (s.lit.has(i) || Math.hypot(x - gx, z - gz) > 1.86) return;
        s.lit.add(i);
        playXylo(i * 2 + 1, p.position);
        ring([gx, 0.18, gz], { color: '#ffcf52', radius: 2.5 });
        emit('star', [gx, 1.8, gz], { count: 16, color: '#fff996' });
        if (s.lit.size === 4) {
          s.until = t + 12;
          playTwinkle(p.position);
          for (const [a, b] of art.gems) burstConfetti([a, 2.4, b], 22);
        }
      });
    }
    if (s.until && s.until < t) {
      s.until = 0;
      s.lit.clear();
    }
    ceiling.current.opacity = T.MathUtils.damp(ceiling.current.opacity, indoors ? 0.08 : 1, 12, dt);
    stage.current.children.forEach((node, i) => {
      const m = node as T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>;
      m.rotation.y = t * 0.66;
      m.position.y = 0.12 + 0.13 * Math.sin(i + t * 2);
      if (s.lit.has(i)) {
        if (s.until) m.material.emissive.setHSL((i * 0.25 + t * 0.32) % 1, 0.86, 0.54);
        else m.material.emissive.set('#ffc048');
      } else m.material.emissive.set('#000000');
    });
  });
  return (
    <>
      <mesh geometry={walls} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={roof}>
        <meshLambertMaterial ref={ceiling} transparent vertexColors depthWrite={false} />
      </mesh>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider position={[-30, 4.65, -33]} args={[14.5, 0.97, 8.17]} />
        {art.walls.map((pos) => (
          <CuboidCollider key={pos[0]} position={pos} args={[2.3, 2, 8]} />
        ))}
      </RigidBody>
      <group name="IJskristallen" ref={stage}>
        {jewels.map((geo, i) => (
          <mesh key={i} geometry={geo} position={[art.gems[i][0], 0, art.gems[i][1]]}>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
    </>
  );
}

function IcePond() {
  const lake = useRef<RapierCollider>(null),
    flock = useRef<T.Group>(null);
  useSurface(lake, ice);
  const model = useMemo(chick, []);
  const state = useRef({ follow: 0, child: null as PlayerRuntime | null, cue: 0 });
  // Skate past any penguin. The family then traces the child's turns across the ice.
  useGameFrame((_, dt) => {
    if (!dt || !flock.current) return;
    const s = state.current,
      t = gameClock.time;
    if (
      s.child &&
      (s.follow < t || players.get(s.child.slot) !== s.child || Math.hypot(s.child.position.x + 30, s.child.position.z - 29) > 14.2)
    )
      s.child = null;
    for (const p of players.values()) {
      if (!active(p) || Math.hypot(p.position.x + 30, p.position.z - 29) > 13.9 || p.position.y > 1.8) continue;
      if (!s.child && flock.current.children.some((m) => m.position.distanceTo(p.position) < 2.3)) {
        s.child = p;
        s.follow = t + 11;
        playCheep(p.position);
        emit('heart', p.position, { count: 5 });
      }
      if (t > s.cue && p.velocity.lengthSq() > 4) {
        s.cue = t + 0.09;
        emit('star', [p.position.x, 0.16, p.position.z], { count: 2, color: snowflakes, life: 0.37, size: 0.1 });
      }
    }
    flock.current.children.forEach((m, i) => {
      const a = t * 0.47 - i * 0.37;
      const prev = i > 0 ? flock.current!.children[i - 1].position : s.child?.position;
      const x = s.child && prev ? prev.x : -30 + Math.sin(a) * 9;
      const z = s.child && prev ? prev.z : 29 + Math.sin(2 * a) * 5;
      const dx = x - m.position.x,
        dz = z - m.position.z;
      const l = Math.hypot(dx, dz);
      const k = s.child ? Math.max(0, Math.min(l - 1.41, dt * 7.7)) / Math.max(0.01, l) : 1;
      if (k > 0) m.rotation.y = Math.atan2(dx, dz);
      m.position.set(m.position.x + k * dx, 0.09 + 0.047 * Math.sin(t * 4 + i), m.position.z + k * dz);
      m.rotation.z = 0.1 * Math.sin(t * 4 + i);
    });
  });
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CylinderCollider ref={lake} position={[-30, -0.04, 29]} args={[0.12, 13.8]} friction={0} />
      </RigidBody>
      <group ref={flock} name="IJsdans">
        {[1, 0.73, 0.68, 0.6].map((scale, i) => (
          <mesh key={i} scale={scale} geometry={model} castShadow>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
    </>
  );
}

export function WinterRange() {
  const mountain = useMemo(art.mountain, []),
    resort = useMemo(art.resort, []);
  const slope = useRef<RapierCollider>(null);
  useSurface(slope, snow);
  return (
    <>
      <mesh geometry={mountain.geo} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={resort} receiveShadow castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <RigidBody type="fixed" colliders={false}>
        <TrimeshCollider ref={slope} args={[mountain.vertices, mountain.faces]} friction={0} />
        {art.steps.map(([x, y, z], i) => (
          <CylinderCollider key={i} position={[x, y / 2, z]} args={[y / 2, 1.35]} />
        ))}
      </RigidBody>
      <CrystalCaves />
      <IcePond />
      <Toboggan lift />
      <Toboggan />
    </>
  );
}
