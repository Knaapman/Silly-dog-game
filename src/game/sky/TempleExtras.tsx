import { useMemo, useRef, useState } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as T from 'three';
import { gameClock, useGameFrame } from '../clock';
import { Model } from '../village/market-models';
import { emit } from '../fx';
import { playSplash, playXylo } from '../audio';
import { Marker, useCourse } from './course';

const blue = '#144c85',
  pink = '#ff73b7',
  aqua = '#51f0e2',
  gold = '#ffbb29',
  milk = '#fff4da',
  purple = '#6b449c';
type Pad = [x: number, top: number, z: number, width: number, depth: number];
const docks: Pad[] = [0, -28, -56, -84].map((z) => [0, 0, z, 12, 8]);
const channels: Pad[] = [
  [0, 0, -9.5, 6, 11],
  [0, 0, -21, 5, 6],
  [-2, 0, -35.5, 4.6, 7],
  [-4, 0, -42, 5, 4],
  [3, 0.3, -42, 3.8, 3.3],
  [-1, 0, -49.5, 4.4, 5],
  [-2, 0, -63, 4.2, 6],
  [1, 0, -70, 4, 5],
  [-2, 0, -77, 4.2, 6]
];
const treasure: Pad[] = [[-10.5, 0.65, -42, 3.8, 4]];
const goldRoute: Pad[] = [];
const shells = [[0], [-3, 3], [0, -5.7, 5.7]];
const pearlSteps: Pad[] = [];
const poolZ = [0, -28, -56];
poolZ.forEach((base, i) => {
  goldRoute.push([7.5, 0.7, base - 8, 3.4, 3.6], [10, 1.35, base - 14, 3.6, 3.6], [7, 0.5, base - 20, 3.2, 3.2]);
  for (const x of shells[i]) pearlSteps.push([x, 0, base - 8, 4.8, 4.4]);
});

// The red warning line is exactly as wide as the spraying nozzles.
// Unlike the submerged paths in level one, an active fountain can be jumped.
type Jet = [x: number, top: number, z: number, width: number, phase: number, period: number];
const jets: Jet[] = [
  [0, 0, -9.5, 6, 0.1, 3.6],
  [0, 0, -21, 5, 0.3, 3.6],
  [-2, 0, -36, 4.6, 0.5, 3],
  [-1, 0, -49.5, 4.4, 0.15, 3],
  [-2, 0, -63, 4.2, 0, 2.7],
  [1, 0, -70, 4, 0.33, 2.7],
  [-2, 0, -77, 4.2, 0.66, 2.7],
  [10, 1.35, -14, 3.6, 0.6, 3.2],
  [10, 1.35, -42, 3.6, 0.2, 2.8],
  [10, 1.35, -70, 3.6, 0.3, 2.5],
  [7, 0.5, -76, 3.2, 0.55, 2.5]
];
function Fountain({ jet: [x, y, z, w, phase, period] }: { jet: Jet }) {
  const c = useCourse(),
    spout = useRef<T.Mesh>(null),
    stripe = useRef<T.MeshBasicMaterial>(null);
  const model = useMemo(() => {
    const m = new Model();
    for (let i = 0; i < Math.floor(w * 2); i++) {
      const u = ((i + 0.5) * w) / Math.floor(w * 2) - w / 2;
      m.oval('#32bfff', [u, 0.5, 0], [0.23, 0.56, 0.25]);
      m.oval(milk, [u, 1, 0], [0.21, 0.17, 0.22]);
      m.oval(aqua, [u, 0.48, 0.19], [0.075, 0.39, 0.09]);
    }
    return m.finish();
  }, [w]);
  useGameFrame((_, dt) => {
    if (!dt) return;
    const t = (gameClock.time + phase * period) % period;
    const lift = T.MathUtils.clamp(Math.min((t - 0.85) * 5, (period * 0.42 + 1.05 - t) * 5), 0, 1);
    spout.current.scale.y = 0.035 + lift;
    stripe.current.color.set(lift > 0 ? '#ff3031' : t < 0.85 ? '#ff8b18' : aqua);
    stripe.current.opacity = t < 0.85 ? 0.67 + 0.32 * Math.cos(t * 17) : 1;
    if (lift < 0.18) return;
    for (const p of c.players()) {
      const q = c.local(p);
      if (Math.abs(q.x - x) > w / 2 + 0.18 || Math.abs(q.z - z) > 0.5 || q.y < y - 0.4 || q.y - 0.43 * p.size > y + lift) continue;
      emit('drop', p.position, { count: 18, up: 5, speed: 3, color: [aqua, milk] });
      playSplash(p.position);
      c.reset(p);
    }
  });
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, 0.045, 0]}>
        <boxGeometry args={[w, 0.06, 1]} />
        <meshBasicMaterial transparent ref={stripe} />
      </mesh>
      <mesh geometry={model} ref={spout} position-y={0.06}>
        <meshLambertMaterial vertexColors />
      </mesh>
    </group>
  );
}
function tile(m: Model, [x, y, z, w, d]: Pad, accent: string, base: string) {
  m.box(base, [x, y - 0.76, z], [w - 0.5, 1.1, d - 0.5], 0.15);
  m.box(accent, [x, y - 0.27, z], [w, 0.43, d], 0.13);
  m.box(milk, [x, y - 0.08, z], [w - 0.17, 0.16, d - 0.17], 0.07);
  for (const side of [-1, 1]) m.box(accent, [x + side * (w / 2 - 0.31), y + 0.008, z], [0.2, 0.016, d - 0.46]);
}
function baseModel(puzzle: boolean) {
  const m = new Model(),
    accent = puzzle ? pink : aqua,
    base = puzzle ? purple : blue;
  m.box(puzzle ? '#5151b5' : '#009ec5', [0, -2.36, -42], [57, 0.4, 116]);
  for (let i = 0; i < 210; i++) {
    const x = ((i * 17.53) % 40) - 20,
      z = ((i * 9.67) % 104) - 94;
    m.oval(i % 3 ? accent : milk, [x, -2.16, z], [0.37 + (i % 5) * 0.21, 0.014, 0.12]);
  }
  for (const d of docks) {
    tile(m, d, accent, base);
    if (d[2] === -84) continue;
    for (const dir of puzzle ? [-1] : [-1, 1]) {
      const x = puzzle ? shells[-d[2] / 28][0] : dir === 1 ? 4.6 : d[2] === 0 ? 0 : -2;
      for (const s of [-1, 1])
        m.box(dir === 1 ? '#e08a14' : base, [x + s * 0.37, 0.03, d[2] - 3], [0.29, 0.06, 1.2], 0.03, [0, 0.86 * s, 0]);
    }
  }
  if (!puzzle) {
    for (const d of channels) tile(m, d, aqua, blue);
    for (const d of goldRoute) tile(m, d, gold, '#e35e19');
  } else {
    for (const d of pearlSteps) {
      tile(m, d, pink, purple);
      const [x, , z] = d;
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.38;
        m.oval(
          i % 2 ? '#e77cae' : '#ffb4d5',
          [x + 0.84 * Math.sin(a), 0.02, z - 0.84 * Math.cos(a) + 0.41],
          [0.38, 0.06, 1.18],
          [0, -a, 0]
        );
      }
    }
  }
  for (const d of treasure) tile(m, d, pink, purple);
  // Columns of blowing whales and luminous jellyfish distinguish the chambers.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const x = side * (17 + (i % 3) * 1.6),
        z = -i * 11,
        h = puzzle ? 1.4 + Math.sin(i) * 2 : 0;
      if (puzzle) {
        for (let j = -2; j <= 2; j++) {
          m.rod(i % 2 ? pink : aqua, [x + j * 0.7, h + 1, z], [x + j * 0.86, h - 1.6 + Math.cos(i + j), z], 0.15);
        }
        m.oval(i % 2 ? '#ea87ff' : '#83c8ff', [x, h + 1.8, z], [2.65, 1.65, 2.6]);
        for (let j = -3; j <= 3; j++) m.oval(milk, [x + j * 0.65, h + 1, z + 2 - j * j * 0.1], [0.48, 0.46, 0.47]);
      } else {
        m.oval(blue, [x, -0.4, z], [3, 2.2, 3.4]);
        m.oval('#b3fbfa', [x, -1.23, z + 0.48], [3, 1.35, 3.08]);
        for (const s of [-1, 1]) m.oval('#5795ed', [x + s * 0.66, 4.2, z], [0.4, 1.5, 0.32], [0, 0, -s * 0.7]);
        m.rod(aqua, [x, 1.1, z], [x, 4, z], 0.41);
      }
      for (const s of [-1, 1]) {
        m.oval(blue, [x + s * 0.76, h + (puzzle ? 2.16 : 0.34), z + (puzzle ? 2.45 : 3.06)], [0.24, 0.32, 0.27]);
        m.oval(milk, [x + s * 0.76, h + (puzzle ? 2.28 : 0.46), z + (puzzle ? 2.67 : 3.29)], [0.09, 0.11, 0.08]);
      }
    }
  }
  for (let i = 0; i < 3; i++)
    m.add([gold, accent, base][i], new T.TorusGeometry(9 - i * 0.8, 0.52, 8, 36, Math.PI), [0, -1, -92], [0, 0, 0]);
  return m.finish();
}
function king() {
  const m = new Model();
  // A tiny crab on the hidden ledge carries its own sideways crown.
  for (const s of [-1, 1]) {
    m.oval('#ff7446', [-10.5 + s * 1.18, 1.3, -43.65], [0.42, 0.46, 0.3]);
    m.oval(milk, [-10.5 + s * 0.42, 1.67, -43.45], [0.24, 0.3, 0.22]);
    m.oval(blue, [-10.5 + s * 0.42, 1.67, -43.24], [0.12, 0.17, 0.09]);
  }
  m.oval('#f7584e', [-10.5, 1.16, -43.65], [0.94, 0.56, 0.48]);
  for (let i = -1; i <= 1; i++) m.add(gold, new T.ConeGeometry(0.24, 0.54, 6), [-10.18 + i * 0.26, 1.91 - i * 0.065, -43.7], [0, 0, -0.25]);

  return m.finish().translate(10.5, -1.16, 43.65);
}
function Crab() {
  const c = useCourse(),
    model = useMemo(king, []),
    crab = useRef<T.Mesh>(null),
    start = useRef(-10);
  useGameFrame((_, dt) => {
    if (!dt || !crab.current) return;
    const t = gameClock.time;
    for (const p of c.players()) {
      if (t - start.current < 2 || !p.noiseAt || t * 1000 - p.noiseAt > 160) continue;
      const q = c.local(p);
      if (Math.hypot(q.x + 10.5, q.z + 42) > 2.35) continue;
      start.current = t;
      emit('heart', p.position, { speed: 1.9, up: 3, count: 7, color: pink });
      playXylo(7, p.position);
    }
    const age = t - start.current,
      dance = age < 2 ? Math.sin((age * Math.PI) / 2) : 0;
    crab.current.position.x = -10.5 + 0.78 * Math.sin(age * 10) * dance;
    crab.current.position.y = 1.16 + 0.94 * Math.abs(Math.sin(age * 8)) * dance;
    crab.current.rotation.z = 0.05 * Math.sin(t * 3) + 0.37 * Math.sin(age * 14) * dance;
  });
  return (
    <mesh ref={crab} name="Krabkoning" geometry={model} position={[-10.5, 1.16, -43.65]}>
      <meshLambertMaterial vertexColors />
    </mesh>
  );
}
function Pads({ pads }: { pads: Pad[] }) {
  return (
    <RigidBody type="fixed" colliders={false}>
      {pads.map(([x, y, z, w, d], i) => (
        <CuboidCollider key={i} position={[x, y - 0.72, z]} args={[w / 2, 0.72, d / 2]} />
      ))}
    </RigidBody>
  );
}
const bridges = poolZ.map((z, i): Pad[] => [
  [i === 1 ? -3 : 0, 0.2, z - 14, 4.6, 4.4],
  [i === 1 ? 2 : 0, 0, z - 20, 4.2, 4.3],
  [5, 0.55, z - 13, 3, 3],
  [10, 1.35, z - 14, 3, 3],
  [7, 0.5, z - 20, 3.2, 3.2]
]);
function Bridge({ index }: { index: number }) {
  const c = useCourse(),
    orb = useRef<T.Group>(null),
    [step, setStep] = useState(0);
  const keys = shells[index],
    open = step === keys.length,
    z = poolZ[index] - 8;
  const geometry = useMemo(() => {
    const m = new Model();
    for (const [j, pad] of bridges[index].entries()) tile(m, pad, j < 2 ? aqua : gold, purple);
    return m.finish();
  }, [index]);
  useGameFrame((_, dt) => {
    if (!dt) return;
    const kids = c.players();
    // Any sibling can make the next jump. Keep the earned bridge after a
    // missed landing, then restore the puzzle once the last player leaves.
    if (!kids.length && step) {
      setStep(0);
      return;
    }
    if (open || !orb.current) return;
    orb.current.position.y = 0.6 + 1.23 * Math.abs(Math.sin(gameClock.time * 2.7));
    for (const p of kids) {
      const q = c.local(p);
      if (Math.abs(q.x - keys[step]) > 2.42 || Math.abs(q.z - z) > 2.24 || q.y > 1.55 || q.y < 0 || gameClock.time * 1000 - p.jumpedAt > 90)
        continue;
      emit('star', p.position, { count: 19, color: [gold, milk], speed: 3, up: 3 });
      playXylo(step + index + 1, p.position);
      setStep(step + 1);
      return;
    }
  });
  return (
    <>
      {keys.map((x, j) => (
        <group position={[x, 0.12, z]} key={x}>
          <mesh rotation-x={-Math.PI / 2}>
            <torusGeometry args={[1.77, 0.08, 6, 24]} />
            <meshBasicMaterial color={step > j ? aqua : step === j ? gold : purple} />
          </mesh>
          {step === j && (
            <group ref={orb} name="Springparel">
              <mesh>
                <sphereGeometry args={[0.53, 12, 10]} />
                <meshLambertMaterial color={milk} emissive="#ffc872" emissiveIntensity={0.42} />
              </mesh>
              {[-1, 1].map((s) => (
                <mesh key={s} position={[s * 0.19, 0.04, 0.5]}>
                  <sphereGeometry args={[0.068, 6, 5]} />
                  <meshBasicMaterial color={blue} />
                </mesh>
              ))}
              {[-1, 1].map((s) => (
                <mesh key={s} position={[s * 0.21, 0.92, 0]} rotation-z={s * 0.76}>
                  <boxGeometry args={[0.17, 0.75, 0.14]} />
                  <meshBasicMaterial color={gold} />
                </mesh>
              ))}
            </group>
          )}
        </group>
      ))}
      {open ? (
        <>
          <mesh geometry={geometry} name={'Parelbrug ' + index} receiveShadow>
            <meshLambertMaterial vertexColors />
          </mesh>
          <Pads pads={bridges[index]} />
          <Marker kind="hard" index={index} x={10} y={2.35} z={z - 6} />
        </>
      ) : (
        <mesh geometry={geometry} position-y={-1.6}>
          <meshBasicMaterial color="#a6deff" transparent opacity={0.32} depthWrite={false} />
        </mesh>
      )}
    </>
  );
}

export function TempleExtras({ puzzle }: { puzzle: boolean }) {
  const art = useMemo(() => baseModel(puzzle), [puzzle]);
  const pads = useMemo(() => [...docks, ...treasure, ...(puzzle ? pearlSteps : channels.concat(goldRoute))], [puzzle]);
  const c = useCourse();
  useGameFrame((_, dt) => {
    if (!dt) return;
    for (const p of c.players()) {
      if (p.position.y > -1.65) continue;
      playSplash(p.position);
      emit('drop', p.position, { count: 14, up: 5, speed: 3, color: [aqua, milk] });
      c.reset(p);
    }
  });
  return (
    <>
      <mesh geometry={art} receiveShadow name={puzzle ? 'Parelbrug' : 'Spuitfonteinen'}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <Pads pads={pads} />
      <Crab />
      {puzzle ? (
        poolZ.map((_, index) => <Bridge key={index} index={index} />)
      ) : (
        <>
          {jets.map((jet, i) => (
            <Fountain key={i} jet={jet} />
          ))}
          {poolZ.map((z, index) => (
            <Marker key={index} kind="hard" index={index} x={10} y={2.35} z={z - 14} />
          ))}
        </>
      )}
      <Marker kind="secret" index={0} x={-10.5} y={1.65} z={-42} />
    </>
  );
}
