import { useMemo, useRef } from 'react';
import { CuboidCollider, CylinderCollider, RigidBody, type RapierCollider, type RapierRigidBody } from '@react-three/rapier';
import * as T from 'three';
import { gameClock, useGameFrame } from '../clock';
import { owlet } from '../lands/wildwood-nest-art';
import type { Surface } from '../runtime';
import { Model } from '../village/market-models';
import { useSurface } from '../world/surface';
import { Marker, useCourse } from './course';

const wood = '#884a3b',
  honey = '#ffbd62',
  gold = '#ffce35',
  cream = '#fff6db';
const pine = '#11615f',
  mint = '#47cd88',
  lime = '#bbeb54',
  cherry = '#ec4760';
const docks = [0, -28, -56, -84];
const branches = [1, -1, 1];
type Step = { x: number; y: number; z: number; r: number; amp?: number; rate?: number; phase?: number; high?: boolean };
const secret = { x: -21, y: 1, z: -42, r: 1.75 };
const steps: Step[] = [
  { x: 0, y: 0, z: -7.5, r: 2.45 },
  { x: 0, y: 0.35, z: -14, r: 2.3, amp: 1.85, rate: 1.2 },
  { x: 0, y: 0, z: -20.5, r: 2.35 },
  { x: -1.6, y: 0.4, z: -63.5, r: 2.35, amp: 1.45, rate: 1.4 },
  { x: 1.7, y: 0.9, z: -70, r: 2.12, amp: 1.5, rate: 1.4, phase: Math.PI },
  { x: -1.1, y: 0.35, z: -76.5, r: 2.1, amp: 1.95, rate: 1.25, phase: 1.2 },
  secret
];
// The pink branch climbs away from the straight route. The way back down
// is always towards the next dock, even if a player misses the collectible.
branches.forEach((s, i) => {
  const z = -14 - i * 28;
  steps.push(
    { x: s * 9, y: 1.25, z: z + 6.6, r: 1.85, high: true, amp: i ? 1.65 : 0, rate: 1.5 },
    { x: s * 14, y: 2.55, z, r: 1.8, high: true },
    { x: s * 9, y: 1.3, z: z - 6.6, r: 1.75, high: true, amp: 1.35 + i * 0.4, rate: 1.4, phase: Math.PI }
  );
});

function arrow(m: Model, x: number, z: number, angle: number, color: string, y = 0.03) {
  for (const s of [-1, 1]) {
    const c = Math.cos(angle),
      d = Math.sin(angle);
    m.rod(color, [x + d * 0.52, y, z - c * 0.52], [x + c * s * 0.68 - d * 0.18, y, z + c * 0.18 + d * s * 0.68], 0.085);
  }
}

function forestModel() {
  const m = new Model();
  for (const [i, z] of docks.entries()) {
    m.rod(wood, [0, -17, z], [0, -0.55, z], 2.65);
    m.box(wood, [0, -0.47, z], [12, 0.65, 8], 0.18);
    for (let j = 0; j < 12; j++) {
      m.box([honey, '#ffaa54', '#f99954'][j % 3], [j - 5.5, -0.13, z], [0.986, 0.26, 8], 0.045);
    }
    for (const s of [-1, 1]) {
      m.rod(wood, [s * 1.6, -5, z], [s * 5.4, -0.54, z], 0.56);
      for (let j = 0; j < 4; j++) m.oval(j % 2 ? pine : mint, [6 * s, -0.85, z + j * 1.9 - 2.85], [1.3, 0.65, 1.5], undefined, 8);
      for (const d of [-1, 1]) {
        m.rod(wood, [s * 5.8, -1, z + d * 3.76], [s * 5.8, 0.78, z + d * 3.76], 0.14);
        m.oval(gold, [s * 5.8, 0.79, z + d * 3.76], [0.22, 0.22, 0.22]);
      }
    }
    if (i < 3) {
      m.box(pine, [0, 0.012, z - 3.1], [2.5, 0.022, 1.6], 0.01);
      arrow(m, 0, z - 3, 0, cream, 0.055);
      const side = branches[i];
      m.box('#df772e', [4.35 * side, 0.012, z - 3], [2.15, 0.022, 1.84], 0.01);
      arrow(m, 4.35 * side, z - 3, 0.9 * side, '#fff484', 0.055);
    }
  }

  // Layer the canopy below the jumping silhouettes. Tall trees stay at
  // the lateral edges, outside the camera corridor of either route.
  for (let i = 0; i < 17; i++) {
    const z = 4 - i * 6;
    for (let j = -3; j <= 3; j++) {
      const t = i * 73 + j * 9;
      const x = j * 8 + 2 * Math.cos(t);
      const top = Math.abs(j) === 3 && (x > 0 || Math.abs(z + 42) > 13) ? 2 + Math.sin(t) * 5 : -11 + 1.6 * Math.cos(t);
      if (top > -7) m.rod(wood, [x, -22, z], [x, top, z], 1.28);
      m.oval([pine, '#288479', '#278f78', '#42b48a'][(i + j + 3) % 4], [x, top, z], [5.7, 4.4, 5.6], undefined, 8);
      m.oval([mint, '#81d05e', '#3cbb85'][(i + 3 + j) % 3], [x + 1, top + 2.35, z + 0.68], [3.85, 2.52, 3.54], undefined, 8);
    }
  }
  for (const p of steps)
    if (!p.amp) {
      m.rod(wood, [p.x, -14, p.z], [p.x, p.y - 0.32, p.z], p.r * 0.61);
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 0.4;
        m.oval(
          i % 2 ? mint : pine,
          [p.x + Math.sin(a) * p.r * 0.9, p.y - 0.79, p.z + Math.cos(a) * p.r * 0.9],
          [0.9, 0.45, 1.35],
          [0.13, a, 0],
          8
        );
      }
    }
  // Crossbars are above the follow camera. A thin vine joins each pivot
  // to the bough, leaving the animal and the next landing in clear view.
  m.rod(wood, [21, -16, -42], [21, 23, -42], 1.6);
  for (const d of [-1, 1]) {
    const z = -42 + 4.88 * d;
    m.rod(wood, [21, 15, -42], [-4, 22, z], 0.65);
    m.oval(pine, [-4, 23, z], [6, 2.7, 4]);
    for (const s of [-1, 1]) {
      m.rod(pine, [2.27 * s, 9.4, z], [2.27 * s, 21.5, z], 0.06);
      m.oval(gold, [2.27 * s, 9.4, z], [0.16, 0.16, 0.16]);
    }
  }
  // An emerald nest tucked below the second fork, hinted by three feathers.
  for (let k = 1; k <= 3; k++) {
    const x = -15.7 - 0.98 * k;
    m.oval(gold, [x, 2.6 - k * 0.28, -42], [0.4, 0.07, 0.17], [0, 0.4, 0.27]);
    m.rod(cream, [x - 0.41, 2.56 - k * 0.28, -42], [x + 0.42, 2.8 - k * 0.28, -42], 0.03);
  }
  // A pair of amber lanterns on each side of the final roost.
  for (const s of [-1, 1]) {
    const x = s * 5;
    m.rod(wood, [x, -1, -88], [x, 3.6, -88], 0.21);
    m.rod(wood, [x, 3.5, -88], [x + s * 2, 3.5, -88], 0.13);
    m.rod(cream, [x + s * 1.55, 3.5, -88], [x + s * 1.55, 2.7, -88], 0.053);
    m.oval(honey, [x + s * 1.55, 2.1, -88], [0.5, 0.65, 0.5]);
    m.oval(wood, [x + s * 1.55, 2.57, -88], [0.56, 0.31, 0.56]);
    m.oval(lime, [x, 3.65, -88], [0.88, 0.32, 0.49], [0, 0, 0.4 * s]);
  }
  return m.finish();
}

function perch(r: number, high: boolean) {
  const m = new Model();
  for (const [radius, y, h, color] of [
    [r, -0.36, 0.5, high ? '#a83752' : pine],
    [r, -0.125, 0.1, cream],
    [r - 0.13, -0.04, 0.08, high ? '#ff9b2b' : mint]
  ] as const) {
    m.add(color, new T.CylinderGeometry(radius, radius, h, 24), [0, y, 0], [0, 0, 0]);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    m.oval(high ? gold : lime, [Math.sin(a) * (r - 0.32), 0.004, Math.cos(a) * (r - 0.32)], [0.085, 0.024, 0.085]);
    m.oval(high ? '#f67769' : pine, [Math.sin(a) * r * 0.77, -0.56, Math.cos(a) * r * 0.77], [0.55, 0.29, 0.75], [0.26, a, 0], 7);
  }
  m.oval(cream, [0, 0.006, 0.12], [0.36, 0.031, 0.31]);
  for (let k = -1; k <= 1; k++) m.oval(cream, [k * 0.34, 0.006, -0.4 + 0.12 * Math.abs(k)], [0.13, 0.027, 0.154]);
  return m.finish();
}

function planks() {
  const m = new Model();
  for (let i = 0; i < 14; i++) {
    m.box(i % 2 ? honey : '#ed9151', [0, -0.15, ((i - 6.5) * 10) / 14], [4.8, 0.3, 10 / 14 - 0.029], 0.055);
  }
  for (const s of [-1, 1]) {
    m.rod(wood, [2.27 * s, -0.34, -5], [2.27 * s, -0.34, 5], 0.15);
    for (let k = -2; k <= 2; k++) {
      const z = 2.44 * k;
      m.rod(wood, [2.27 * s, -0.33, z], [2.27 * s, 0.91, z], 0.099);
      m.oval(cherry, [2.27 * s, 0.97, z], [0.16, 0.16, 0.16]);
      if (k < 2) for (const h of [0.4, 0.82]) m.rod(cream, [2.27 * s, h, z], [2.27 * s, h, z + 2.44], 0.052);
    }
  }
  for (const z of [-3, 0, 3]) arrow(m, 0, z, 0, cream);
  return m.finish();
}

const bridge: Step = { x: 0, y: 0, z: -42, r: 2.4, amp: 2.65, rate: 1.14 };
function Vines() {
  const ropes = useRef<T.Group>(null);
  const art = useMemo(() => {
    const m = new Model();
    for (const d of [-1, 1]) {
      m.rod(honey, [0, 0, d * 4.88], [0, -8.57, d * 4.88], 0.055);
      for (const k of [1, 2, 3])
        m.oval(k % 2 ? mint : lime, [k % 2 ? 0.13 : -0.13, -k * 0.68, d * 4.88], [0.29, 0.12, 0.19], [0, 0, k % 2 ? 0.7 : -0.7]);
    }
    return m.finish();
  }, []);
  useGameFrame(() => {
    if (!ropes.current) return;
    const angle = Math.asin((bridge.amp / 8.57) * Math.sin(gameClock.time * bridge.rate));
    for (const rope of ropes.current.children) rope.rotation.z = angle;
  });
  return (
    <group ref={ropes} position={[0, 9.4, bridge.z]}>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 2.27, 0, 0]} geometry={art}>
          <meshLambertMaterial vertexColors />
        </mesh>
      ))}
    </group>
  );
}
function Platform({ p }: { p: Step }) {
  const { x, y, z, amp = 0, rate = 0, phase = 0, r } = p;
  const swing = p === bridge;
  const art = useMemo(() => (swing ? planks() : perch(r, !!p.high)), [p, swing, r]);
  const body = useRef<RapierRigidBody>(null);
  const deck = useRef<RapierCollider>(null);
  const origin = useRef<T.Group>(null);
  const next = useMemo(() => new T.Vector3(), []);
  const surface = useMemo<Surface>(
    () => ({
      velocityAt: (_, out) => {
        const a = gameClock.time * rate + phase;
        return out.set(amp * rate * Math.cos(a), swing ? 0.42 * rate * Math.sin(2 * a) : 0, 0);
      }
    }),
    [amp, phase, rate, swing]
  );
  useSurface(deck, surface);
  useGameFrame(() => {
    if (!amp || !body.current || !origin.current) return;
    const a = gameClock.time * rate + phase;
    origin.current.getWorldPosition(next);
    next.x += x + amp * Math.sin(a);
    next.y += y + (swing ? 0.42 * Math.sin(a) ** 2 : 0);
    next.z += z;
    body.current.setNextKinematicTranslation(next);
  });
  return (
    <group ref={origin}>
      <RigidBody ref={body} type={amp ? 'kinematicPosition' : 'fixed'} colliders={false} position={[x, y, z]}>
        {swing ? (
          <>
            <CuboidCollider ref={deck} position={[0, -0.17, 0]} args={[2.4, 0.17, 5]} />
            {[-1, 1].map((s) => (
              <CuboidCollider key={s} position={[s * 2.27, 0.45, 0]} args={[0.09, 0.49, 5]} />
            ))}
          </>
        ) : (
          <CylinderCollider ref={deck} position={[0, -0.3, 0]} args={[0.3, r]} />
        )}
        <mesh geometry={art} receiveShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
      </RigidBody>
    </group>
  );
}

export function Forest() {
  const art = useMemo(forestModel, []);
  const course = useCourse();
  const host = useRef<T.Mesh>(null);
  useGameFrame(() => {
    if (!host.current) return;
    // The small owl at the far end of the swing watches the crossing.
    const lead = course.players()[0];
    const x = lead ? course.local(lead).x : 0;
    host.current.rotation.y = Math.atan2(x - 5.8, 8);
    host.current.rotation.z = 0.085 * Math.sin(3 * gameClock.time);
  });
  const owl = useMemo(() => owlet('#f48342'), []);
  return (
    <group name="Springbos • Boomtoppen">
      <mesh geometry={art} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <Vines />
      <mesh ref={host} position={[5.8, 1, -59.76]} geometry={owl}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <RigidBody type="fixed" colliders={false}>
        {docks.map((z) => (
          <CuboidCollider key={z} args={[6, 0.34, 4]} position={[0, -0.34, z]} />
        ))}
      </RigidBody>
      {[...steps, bridge].map((p) => (
        <Platform key={p.x + ':' + p.z} p={p} />
      ))}
      {branches.map((s, i) => (
        <Marker key={i} kind="hard" index={i} x={14 * s} y={3.55} z={-14 - i * 28} />
      ))}
      <Marker kind="secret" index={0} x={secret.x} y={secret.y + 1} z={secret.z} />
      {[-1, 1].map((s) => (
        <mesh key={s} position={[5 * s, 3.8, -88]} scale={1.5} geometry={owl}>
          <meshLambertMaterial vertexColors />
        </mesh>
      ))}
    </group>
  );
}
