import { recordPlay } from '../playStats';
import { finishRide } from '../expansion/rides';
import { useMemo, useRef, useEffect } from 'react';
import { RigidBody, CylinderCollider, CuboidCollider, TrimeshCollider, type RapierCollider } from '@react-three/rapier';
import * as T from 'three';
import { useSurface } from '../world/surface';
import { useGameFrame, gameClock } from '../clock';
import { playXylo, playBell, playCheep, playSlideWhistle, playTwinkle } from '../audio';
import { burstConfetti, emit, ring } from '../fx';
import { boarded, readyToHopOff, canBoard, players, rider, type PlayerRuntime } from '../runtime';
import { getInput, type SourceId } from '../input';
import { useGame } from '../store';
import { discover } from '../village/book';
import * as art from './winter-range';
import { easy, runs, sledZ, catches, hopHeight, hopTime, targetX, type Run } from './winter-runs';
import { sled, bell, chick } from './winter-art';

const ice = { slippery: 1.55 };
const snow = { snow: true };
const snowflakes = ['#ffffff', '#8aefff'];
const seatX = [-0.67, 0.67, -0.67, 0.67];
const seatZ = [0.62, 0.62, -0.61, -0.61];
const active = (p: PlayerRuntime) =>
  !p.bot && !p.asleep && useGame.getState().players.some((child) => child.slot === p.slot && !child.picking);
const controls = (p: PlayerRuntime) => getInput(p.source as SourceId);

type BellTotals = WeakMap<PlayerRuntime, number>;
function Toboggan({ lift = false, run = easy, totals }: { lift?: boolean; run?: Run; totals: BellTotals }) {
  const vehicle = useRef<T.Mesh>(null),
    bells = useRef<T.InstancedMesh>(null),
    prizes = useRef<T.Group>(null),
    pointer = useRef<T.Mesh>(null);
  const model = useMemo(() => (lift ? art.chair() : sled(run.colour)), [lift, run]);
  const chime = useMemo(() => (lift ? undefined : bell()), [lift]);
  const activity = run.id === 'green' ? 'Slee groen' : run.id === 'blue' ? 'Slee blauw' : 'Slee zwart';
  const z0 = lift ? -10 : run.startZ,
    x0 = lift ? 26 : run.centre(z0);
  const ride = useRef({
    riders: new Map<PlayerRuntime, number>(),
    start: -1,
    racing: false,
    controlled: false,
    reset: 0,
    steer: 0,
    jumpAt: -10,
    best: 0,
    seat: new T.Vector3(),
    hit: new Set<number>(),
    trail: 0,
    cue: 0,
    matrix: new T.Matrix4(),
    bellPos: new T.Vector3(),
    until: new WeakMap<PlayerRuntime, number>()
  });
  useEffect(() => {
    const s = ride.current;
    return () => {
      if (s.racing) recordPlay(activity, 'leave');
      for (const p of s.riders.keys()) p.hold(null);
      s.riders.clear();
    };
  }, [activity]);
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
          s.steer = 0;
          s.jumpAt = -10;
        }
        s.riders.set(p, index);
        boarded(p);
        playBell(p.position);
      }
    }
    const age = s.start < 0 ? 0 : t - s.start;
    const progress = T.MathUtils.clamp((age - 1.6) / (lift ? 6 : run.seconds), 0, 1);
    const z = lift ? z0 - 32 * T.MathUtils.smoothstep(progress, 0, 1) : sledZ(run, age - 1.6);
    const pilot = s.riders.keys().next().value as PlayerRuntime | undefined;
    if (!lift && pilot && progress > 0) {
      // Count shared downhill runs, not seats, the chairlift or
      // children who jump off before the sled leaves.
      if (!s.racing) {
        recordPlay(activity, 'start');
        s.racing = true;
      }
      const axis = controls(pilot).x;
      if (Math.abs(axis) > 0.1) s.controlled = true;
      s.steer = T.MathUtils.clamp(s.steer + axis * dt * 7.7, -2.02, 2.02);
      // The driver steers. Anyone aboard can time the jump for the team.
      for (const p of s.riders.keys()) {
        if (controls(p).pressed.jump && t - s.jumpAt >= hopTime) {
          s.controlled = true;
          s.jumpAt = t;
          playCheep(g.position);
          break;
        }
      }
      if (age - dt < 1.6) playSlideWhistle('down', g.position);
    }
    const height = lift ? 0 : hopHeight(t - s.jumpAt);
    const x = lift ? x0 : run.centre(z) + s.steer * (1 - T.MathUtils.smoothstep(z, 37, 42)),
      y = art.elevation(x, z) + height;
    g.position.set(x, y + 0.08, z);
    g.rotation.x = !lift ? 0.344 * T.MathUtils.smoothstep(z, -41, -39) * (1 - T.MathUtils.smoothstep(z, -13, -11)) : 0;
    g.rotation.y = !lift ? Math.atan(run.centre(z + 0.5) - run.centre(z - 0.5)) : 0;
    if (!pilot && t > s.cue) {
      s.cue = t + 2;
      if ([...players.values()].some((p) => active(p) && p.position.distanceTo(g.position) < 14))
        ring(g.position, { radius: 2.33, color: lift ? '#ffb03d' : run.colour, duration: 1.4 });
    }
    if (!lift && pilot && t > s.trail && progress > 0 && height < 0.15) {
      s.trail = t + 0.09;
      emit('puff', [x, y + 0.42, z - 1.5], { color: snowflakes, count: 4, speed: 1.6, life: 0.45 });
    }
    // Batch the bells into one draw per run, including in each split-screen view.
    const batch = bells.current;
    if (batch) {
      let visible = 0;
      for (let i = 0; i < run.bells.length; i++) {
        if (s.hit.has(i)) continue;
        const goal = run.bells[i];
        const [, bz, high] = goal;
        const bx = targetX(run, goal, t);
        s.bellPos.set(bx, art.elevation(bx, bz) + (high ? 3.6 : 1.4) + 0.12 * Math.sin(t * 3 + i), bz);
        if (!pilot || !catches(run, goal, t, x, z, height)) {
          batch.setMatrixAt(visible++, s.matrix.makeTranslation(s.bellPos));
          continue;
        }
        s.hit.add(i);
        playXylo(i + 1, s.bellPos);
        emit('star', s.bellPos, { color: '#ffde36', count: 14 });
        for (const child of s.riders.keys()) {
          const n = (totals.get(child) ?? 0) + 1;
          totals.set(child, n);
          if (n === 3) discover('sled', child.slot);
        }
        if (s.hit.size === run.bells.length) burstConfetti(s.bellPos, 45);
      }
      batch.count = visible;
      batch.instanceMatrix.needsUpdate = true;
    }
    if (pointer.current) {
      // Lead the eye to the next bell even when it falls below a split-screen camera.
      const next = run.bells.find((b, i) => !s.hit.has(i) && b[1] > z);
      pointer.current.visible = !!(pilot && next);
      if (pilot && next) {
        const dx = targetX(run, next, t) - run.centre(next[1]) - s.steer;
        const high = next[2];
        pointer.current.position.set(x + dx, y + (high ? 3.35 : 1.15) + 0.09 * Math.sin(t * 6), z + 2.55);
        pointer.current.rotation.z = high ? 0 : Math.PI;
      }
    }
    if (!lift && pilot && progress >= 1) {
      // Leave the best team result on the arch for the rest of the visit.
      const medals = s.hit.size === run.bells.length ? 3 : s.hit.size >= Math.ceil(run.bells.length * 0.6) ? 2 : 1;
      if (medals > s.best) {
        s.best = medals;
        prizes.current?.children.forEach((star, i) => {
          if (i < medals) (star as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>).material.color.set('#ffdd3d');
        });
        burstConfetti(g.position, 15 * medals);
      }
    }
    for (const [p, i] of s.riders) {
      const valid = active(p) && rider(p.slot) === p;
      if (!valid || progress >= 1 || (lift ? readyToHopOff(p) && controls(p).pressed.jump : controls(p).pressed.bonk)) {
        p.hold(null);
        s.riders.delete(p);
        s.until.set(p, t + 2);
        if (valid) {
          // Bonk leaves a sled. On the chair the jump button still lets you jump off.
          const dock = lift && progress >= 1;
          if (progress >= 1) finishRide(p, lift ? 'lift' : 'sled');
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
      if (s.racing) {
        recordPlay(activity, progress >= 1 ? 'finish' : 'leave');
        if (progress >= 1 && s.controlled) {
          // Only count bell opportunities on a completed run where
          // somebody actually steered or jumped.
          if (s.hit.size === run.bells.length) recordPlay(activity, 'goal');
          for (const _ of run.bells) recordPlay(activity, 'attempt');
          for (const _ of s.hit) recordPlay(activity, 'success');
        }
        s.racing = false;
        s.controlled = false;
      }
      if (progress >= 1) playTwinkle(g.position);
      s.start = -1;
      s.reset = t + (lift ? 4 : 1.4);
      g.userData.from = z;
      s.hit.clear();
      s.steer = 0;
      g.visible = lift;
      if (pointer.current) pointer.current.visible = false;
    }
  });
  return (
    <>
      <mesh name={lift ? 'Stoeltjeslift' : 'Sneeuwhaas-' + run.id} ref={vehicle} geometry={model} castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      {!lift && (
        <>
          <mesh ref={pointer} visible={false}>
            <coneGeometry args={[0.41, 0.7, 5]} />
            <meshBasicMaterial color="#ff9a19" />
          </mesh>
          <group ref={prizes} name={'Pisteprijzen-' + run.id} position={[34 + 3.59 * (run.rank - 2), 5.51, 41.59]}>
            {[-1, 0, 1].map((n) => (
              <mesh key={n} position-x={n}>
                <octahedronGeometry args={[0.425]} />
                <meshBasicMaterial color="#97c9e3" />
              </mesh>
            ))}
          </group>
          <instancedMesh ref={bells} args={[chime, undefined, run.bells.length]} frustumCulled={false}>
            <meshLambertMaterial vertexColors />
          </instancedMesh>
        </>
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

// The penguins' figure eight is also a shared skating route. No timer or
// wrong-gate reset: either skater can light the next point on the ice.
const skateMarks = [
  [-39, 29],
  [-35, 24],
  [-30, 29],
  [-25, 34],
  [-21, 29],
  [-25, 24],
  [-30, 29],
  [-35, 34]
];

function IcePond() {
  const lake = useRef<RapierCollider>(null),
    flock = useRef<T.Group>(null),
    marks = useRef<T.Group>(null);
  useSurface(lake, ice);
  const model = useMemo(chick, []);
  const state = useRef({ follow: 0, child: null as PlayerRuntime | null, cue: 0, next: 0, dance: 0 });
  // Skate past any penguin. The family then traces the child's turns across the ice.
  useGameFrame((_, dt) => {
    if (!dt || !flock.current || !marks.current) return;
    const s = state.current,
      t = gameClock.time;
    if (s.dance && s.dance < t) {
      s.dance = 0;
      s.next = 0;
    }
    if (
      s.child &&
      (s.follow < t || players.get(s.child.slot) !== s.child || Math.hypot(s.child.position.x + 30, s.child.position.z - 29) > 14.2)
    )
      s.child = null;
    for (const p of players.values()) {
      if (!active(p) || Math.hypot(p.position.x + 30, p.position.z - 29) > 13.9 || p.position.y > 1.8) continue;
      if (!s.dance) {
        const [mx, mz] = skateMarks[s.next];
        if (Math.hypot(p.position.x - mx, p.position.z - mz) < 1.86) {
          playXylo(s.next, p.position);
          ring([mx, 0.16, mz], { radius: 2.7, color: '#ffca32' });
          s.child = p;
          s.follow = t + 11;
          if (++s.next === skateMarks.length) {
            s.child = null;
            s.dance = t + 9;
            burstConfetti([-30, 3, 29], 44);
            playTwinkle(p.position);
          }
        }
      }
      if (!s.dance && !s.child && flock.current.children.some((m) => m.position.distanceTo(p.position) < 2.3)) {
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
    marks.current.children.forEach((marker, i) => {
      const m = marker as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>;
      // One shared centre mark on the two passes.
      const current = s.next === i || (s.next === 6 && i === 2);
      m.scale.setScalar(current ? 1 + 0.13 * Math.cos(t * 6) : 0.72);
      if (s.dance) m.material.color.setHSL((i * 0.13 + t * 0.4) % 1, 0.87, 0.58);
      else m.material.color.set(current ? '#ff9b0a' : i < s.next ? '#05b296' : '#66aee1');
    });
    flock.current.children.forEach((m, i) => {
      if (s.dance) {
        const theta = (i * Math.PI) / 2 + t * 1.65;
        const x = -30 + Math.sin(theta) * 4;
        const z = 29 + Math.cos(theta) * 4;
        m.position.set(
          T.MathUtils.damp(m.position.x, x, 5, dt),
          0.09 + Math.abs(Math.sin(t * 5 + i)) * 0.82,
          T.MathUtils.damp(m.position.z, z, 5, dt)
        );
        m.rotation.y = theta + Math.PI / 2;
        return;
      }
      const a = t * 0.47 - i * 0.37;
      const prev = i > 0 ? flock.current!.children[i - 1].position : s.child?.position;
      const x = s.child && prev ? prev.x : -30 + Math.sin(a) * 9;
      const z = s.child && prev ? prev.z : 29 + Math.sin(2 * a) * 5;
      const dx = x - m.position.x,
        dz = z - m.position.z;
      const l = Math.hypot(dx, dz);
      const k = Math.max(0, Math.min(l - (s.child ? 1.41 : 0), dt * 7.7)) / Math.max(0.01, l);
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
      <group name="Schaatsacht" ref={marks}>
        {skateMarks.map(([x, z], i) => (
          <mesh key={i} visible={i !== 6} position={[x, 0.119, z]} rotation-x={-Math.PI / 2}>
            <ringGeometry args={[1.07, 1.42, 24]} />
            <meshBasicMaterial />
          </mesh>
        ))}
      </group>
      <group ref={flock} name="IJsdans">
        {[1, 0.73, 0.68, 0.6].map((scale, i) => (
          <mesh key={i} scale={scale} position={[-30 - i * 1.7, 0.1, 29 - i * 1.5]} geometry={model} castShadow>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
    </>
  );
}

export function WinterRange() {
  const totals = useMemo(() => new WeakMap<PlayerRuntime, number>(), []);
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
      <Toboggan lift totals={totals} />
      {runs.map((run) => (
        <Toboggan key={run.id} run={run} totals={totals} />
      ))}
    </>
  );
}
