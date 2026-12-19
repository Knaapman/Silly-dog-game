import { CuboidCollider, CylinderCollider, RigidBody, type RapierCollider, type RapierRigidBody } from '@react-three/rapier';
import { useMemo, useRef } from 'react';
import * as T from 'three';
import { gameClock, useGameFrame } from '../clock';
import { star } from '../lands/fair-art';
import { Model } from '../village/market-models';
import { playXylo, playSquawk, playClack } from '../audio';
import { emit } from '../fx';
import { useSurface } from '../world/surface';
import type { PlayerRuntime, Surface } from '../runtime';
import { Marker, useCourse } from './course';

const teal = '#00aeb2',
  mint = '#47eee1',
  plum = '#502969',
  violet = '#9851ed';
const gold = '#ffae21',
  cream = '#fff6cb',
  crimson = '#ef2343',
  rose = '#fc568b';
const tau = Math.PI * 2;
const landings = [0, -28, -56, -84];
type Drum = { x: number; y: number; z: number; r: number; paint: string; speed: number; double?: boolean };
const drums: Drum[] = [];

// First learn to clear one clock hand, then reverse direction and finally
// alternate between two-handed clocks. The gold detour trades width for height.
for (let i = 0; i < 3; i++) {
  const z = landings[i];
  drums.push(
    { x: -2.5, y: 0, z: z - 9, r: 4, paint: teal, speed: [0, -1.65, 1.95][i], double: i === 2 },
    { x: -2.5, y: 0, z: z - 19, r: 4, paint: teal, speed: [1.32, 1.9, -2.2][i], double: i === 2 },
    { x: 5, y: 0.65, z: z - 7, r: 2.15, paint: gold, speed: i ? 2.1 : 0 },
    { x: 9, y: 1.25, z: z - 14, r: 2.35, paint: gold, speed: -2.4 - 0.28 * i, double: i > 0 },
    { x: 5, y: 0.65, z: z - 21, r: 2.15, paint: gold, speed: i === 2 ? -2.85 : 0 }
  );
}
drums.push(
  { x: -9, y: 0.6, z: -43, r: 1.8, paint: violet, speed: 0 },
  { x: -14, y: 1.2, z: -46, r: 2.35, paint: violet, speed: 0 },
  { x: -9, y: 0.6, z: -50, r: 1.8, paint: violet, speed: 0 }
);

function scenery(chapter = 1) {
  const m = new Model();
  for (const z of landings) {
    m.box(plum, [0, -1, z], [11.8, 1.4, 7.9], 0.35);
    m.box(gold, [0, -0.46, z], [12.1, 0.32, 8.1], 0.13);
    m.box(chapter === 1 ? rose : chapter === 2 ? violet : teal, [0, -0.16, z], [12, 0.32, 8], 0.15);
    m.box(chapter === 1 ? '#ffcbc3' : chapter === 2 ? '#ccbafd' : '#95f2dd', [0, -0.03, z], [11.3, 0.075, 7.22], 0.035);
    for (let i = -5; i <= 5; i++) {
      m.oval(cream, [i, -0.92, z + 3.97], [0.17, 0.17, 0.13]);
    }
    if (z !== -84) {
      for (const [x, c] of [
        [chapter === 1 ? -2.5 : 0, teal],
        [4.6, '#dc7704']
      ] as const) {
        for (const side of [-1, 1]) {
          m.box(c, [x + side * 0.42, 0.017, z - 2.85], [1.25, 0.02, 0.38], 0, [0, -side * 0.66, 0]);
        }
      }
    }
  }
  if (chapter === 2) keyboard(m);
  if (chapter === 3) skyRide(m);
  if (chapter === 1)
    for (const { x, y, z, r, paint } of drums) {
      const disk = (c: string, dy: number, radius: number, height: number) =>
        m.add(c, new T.CylinderGeometry(radius, radius, height, 36), [x, y + dy, z], [0, 0, 0]);
      disk(plum, -0.91, r - 0.12, 1.42);
      disk(paint, -0.75, r, 0.84);
      disk(gold, -1.32, r, 0.18);
      disk(cream, -0.17, r, 0.34);
      disk(paint === teal ? mint : paint === gold ? '#ffe46b' : '#d6a4ff', -0.033, r * 0.9, 0.084);
      disk(plum, 0, r * 0.2, 0.044);
      disk(cream, 0.022, r * 0.14, 0.02);
      for (let i = 0; i < 12; i++) {
        const a = (i * tau) / 12;
        const dx = Math.sin(a),
          dz = Math.cos(a);
        m.box(i % 3 ? paint : plum, [x + dx * r * 0.73, y + 0.018, z + dz * r * 0.73], [r * 0.065, 0.02, r * (i % 3 ? 0.13 : 0.22)], 0, [
          0,
          a,
          0
        ]);
        m.oval(cream, [x + dx * r, y - 0.75, z + dz * r], [0.13, 0.13, 0.13]);
        m.box(plum, [x + dx * r * 0.94, y - 1.6, z + dz * r * 0.94], [r * 0.24, 0.34, 0.44], 0, [0, a, 0]);
      }
    }
  // Floating fairground on both sides. Keep tall silhouettes out of the
  // shared camera's approach and leave the violet music-box path visible.
  for (let i = 0; i < 6; i++) {
    const x = i % 2 ? 21 : -22,
      z = -10 - 15 * i;
    const c = [violet, rose, teal][(i + chapter - 1) % 3];
    if (chapter === 2) {
      for (let j = 0; j < 7; j++) {
        m.box([violet, teal, rose][j % 3], [x + j - 3, -4 + j * 0.43, z], [0.95, 10 + j * 0.86, 2], 0.24);
        m.oval(gold, [x + j - 3, 1 + j * 0.86, z], [0.48, 0.5, 0.5]);
      }
      continue;
    }
    if (chapter === 3) {
      m.oval(c, [x, 3, z], [4, 4.6, 4]);
      m.oval(cream, [x, 2, z], [4.12, 2.4, 4.12]);
      m.box(gold, [x, -3, z], [3, 1.8, 2], 0.3);
      for (const s of [-1, 1]) m.rod(plum, [x + s * 1.38, -3, z], [x + s * 2.9, 1, z], 0.085);
      star(m, x, 3, z + 4.12, 1.3);
      continue;
    }
    m.add(plum, new T.CylinderGeometry(4.2, 1.3, 4, 16), [x, -4, z], [0, 0, 0]);
    m.add(gold, new T.CylinderGeometry(4.4, 4.4, 0.4, 16), [x, -2, z], [0, 0, 0]);
    for (let j = 0; j < 12; j++) {
      const a = (j * tau) / 12;
      const dx = Math.sin(a),
        dz = Math.cos(a);
      m.add(j % 2 ? c : cream, new T.CylinderGeometry(0.23, 4.65, 4, 2, 1, false, a, tau / 12), [x, 4, z], [0, 0, 0]);
      m.oval(j % 2 ? c : cream, [x + dx * 4.09, 2, z + dz * 4.09], [1.14, 0.55, 1.14]);
      if (j % 2) m.rod(gold, [x + dx * 3.6, -2, z + dz * 3.6], [x + dx * 3.6, 2, z + dz * 3.6], 0.11);
    }
    m.rod(gold, [x, -2, z], [x, 7.2, z], 0.26);
    star(m, x, 7.5, z, 0.95);
  }
  return m.finish();
}

function hands({ r, double }: Drum) {
  const m = new Model();
  for (const s of double ? [-1, 1] : [1]) {
    const d = (r - 1.12) / 5;
    for (let i = 0; i < 5; i++) {
      const a = s * (1.12 + i * d);
      m.rod(i % 2 ? cream : crimson, [a, 0.49, 0], [a + s * d, 0.49, 0], 0.22);
    }
    m.oval(crimson, [s * r, 0.49, 0], [0.31, 0.31, 0.31]);
  }
  return m.finish();
}

const rotating = drums.filter((d) => d.speed !== 0);

function Clockwork() {
  const course = useCourse();
  const deck = useMemo(scenery, []);
  const bars = useMemo(() => rotating.map(hands), []);
  const refs = useRef<T.Mesh[]>([]);
  useGameFrame((_, dt) => {
    if (!dt) return;
    const group = course.players().map((p) => ({ p, pos: course.local(p) }));
    for (let i = 0; i < rotating.length; i++) {
      const d = rotating[i];
      const a = gameClock.time * d.speed + i * 1.31;
      refs.current[i].rotation.y = a;
      // Use the rendered hand's centre line as a capsule. The hub is a
      // safe spot to stop, watch the next hand and time a jump.
      for (const { p, pos } of group) {
        const x = pos.x - d.x,
          z = pos.z - d.z;
        if (x * x + z * z > (d.r + 1) ** 2) continue;
        const along = x * Math.cos(a) - z * Math.sin(a);
        const across = z * Math.cos(a) + x * Math.sin(a);
        const length = d.double ? Math.abs(along) : along;
        const end = Math.max(0, 1.12 - length, length - d.r);
        if (end ** 2 + across ** 2 + (pos.y - d.y - 0.49) ** 2 < (0.23 + 0.45 * p.size) ** 2) course.reset(p);
      }
    }
  });
  return (
    <group name="Kermis-klokwerk">
      <mesh geometry={deck} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      {rotating.map(({ x, y, z }, i) => (
        <mesh
          key={i}
          position={[x, y, z]}
          geometry={bars[i]}
          ref={(el) => {
            refs.current[i] = el;
          }}
        >
          <meshLambertMaterial vertexColors />
        </mesh>
      ))}
      <RigidBody type="fixed" colliders={false}>
        {landings.map((z) => (
          <CuboidCollider key={z} position={[0, -0.8, z]} args={[6, 0.8, 4]} />
        ))}
        {drums.map(({ x, y, z, r }, i) => (
          <CylinderCollider key={'drum' + i} position={[x, y - 0.81, z]} args={[0.81, r]} />
        ))}
      </RigidBody>
      {[0, 1, 2].map((index) => (
        <Marker key={index} kind="hard" index={index} x={9} y={2.25} z={-14 - 28 * index} />
      ))}
      <Marker kind="secret" index={0} x={-14} y={2.2} z={-46} />
    </group>
  );
}

// A row plays one note. Match the shape on its two side boards.
// Later rows swap the positions of all three colours. The gold
// keys take a narrow, ascending detour with a chord of their own.
const notes = ['#09b6c4', '#e64692', '#9650df'];
type Key = { x: number; y: number; z: number; width: number; note: number; right: boolean; row: number };
const keys: Key[] = [];
const tune = [0, 0, 1, 1, 2, 0, 2, 1, 0];
const melodyLane = [0, 1, 1, -1, 0, 1, 1, 0, -1];
for (let row = 0; row < 9; row++) {
  const z = -Math.floor(row / 3) * 28 - 7.5 - (row % 3) * 6.5;
  for (let lane = -1; lane <= 1; lane++) {
    const right = lane === melodyLane[row],
      bonus = lane === 1 && row % 3 !== 1 && !right;
    keys.push({
      x: lane * 4.85,
      y: bonus ? 0.4 : 0,
      z,
      width: bonus ? 3.2 : 4.08,
      note: bonus ? 3 : (tune[row] + lane - melodyLane[row] + 3) % 3,
      right: right || bonus,
      row
    });
  }
  if (row % 3 === 1) keys.push({ x: 9.7, y: 1, z, width: 3.55 - row * 0.085, note: 3, right: true, row });
}
keys.push({ x: 15.5, y: 1.35, z: -42, width: 3.4, note: 4, right: true, row: 4 });

function keyboard(m: Model) {
  for (const { x, y, z, width: w, note } of keys) {
    const c = notes[note] ?? (note === 3 ? gold : rose);
    m.box(plum, [x, y - 0.68, z], [w, 1.18, w], 0.18);
    m.box(note === 3 ? cream : c, [x, y - 0.65, z], [w + 0.03, 0.16, w + 0.03]);
    m.box(c, [x, y - 0.16, z], [w, 0.32, w], 0.1);
    if (note === 3) {
      m.box(cream, [x, y + 0.016, z], [1.3, 0.03, 1.3], 0, [0, Math.PI / 4, 0]);
      continue;
    }
    if (note === 4) {
      // A pink duck hides with the rare note.
      m.oval(cream, [x, y + 0.04, z], [1.28, 0.05, 1.27]);
      for (const s of [-1, 1]) m.oval(plum, [x + s * 0.43, y + 0.1, z - 0.32], [0.16, 0.045, 0.26]);
      m.oval(gold, [x, y + 0.1, z + 0.36], [0.8, 0.06, 0.36]);
      continue;
    }
    m.add(cream, new T.CylinderGeometry(1.13, 1.13, 0.043, [24, 3, 4][note]), [x, y + 0.02, z], [0, note === 2 ? Math.PI / 4 : Math.PI, 0]);
  }
  for (const [row, note] of tune.entries()) {
    const z = -Math.floor(row / 3) * 28 - 7.5 - (row % 3) * 6.5;
    for (const side of [-1, 1]) {
      const x = side * (side === 1 ? 12.5 : 8.45);
      m.rod(gold, [x, -3, z - 1.6], [x, 1.1, z - 1.6], 0.11);
      m.box(plum, [x, 1.33, z - 1.6], [2.55, 2.55, 0.33], 0.14);
      m.box(notes[note], [x, 1.33, z - 1.39], [2.29, 2.29, 0.17], 0.08);
      m.add(
        cream,
        new T.CylinderGeometry(0.89, 0.89, 0.075, [24, 3, 4][note]),
        [x, 1.33, z - 1.26],
        [-Math.PI / 2, note === 2 ? Math.PI / 4 : 0, 0]
      );
    }
  }
}

function KeyJump() {
  const course = useCourse();
  const last = useRef(new WeakMap<PlayerRuntime, Key>());
  useGameFrame((_, dt) => {
    if (!dt) return;
    for (const p of course.players()) {
      if (!p.grounded) continue;
      const pos = course.local(p);
      const key = keys.find((k) => Math.abs(k.x - pos.x) < k.width / 2 + 0.24 && Math.abs(k.z - pos.z) < k.width / 2 + 0.24);
      if (!key) {
        last.current.delete(p);
        continue;
      }
      if (last.current.get(p) === key) continue;
      last.current.set(p, key);
      if (!key.right) {
        playClack(p.position);
        emit('puff', p.position, { color: '#ff5351', speed: 2, count: 12, up: 2 });
        course.reset(p);
      } else {
        playXylo([0, 2, 4, 7, 5][key.note], p.position);
        if (key.note === 4) playSquawk(p.position);
        emit('star', p.position, { color: notes[key.note] ?? cream, speed: 2, count: 7, up: 3 });
      }
    }
  });
  return (
    <RigidBody type="fixed" colliders={false}>
      {keys.map(({ x, y, z, width }, i) => (
        <CuboidCollider key={i} position={[x, y - 0.6, z]} args={[width / 2, 0.6, width / 2]} />
      ))}
    </RigidBody>
  );
}

// Level three trades the rhythm puzzle for physical transfers between
// orbiting gondolas. The middle pair meet head on. The last pair are
// offset, so players must steer across the gap once both line up.
const rings = [
  { x: 0, z: -14, r: 6, count: 3, size: 2.72, rate: 0.58 },
  { x: 0, z: -36.95, r: 2.38, count: 2, size: 2.05, rate: 0.94 },
  { x: 0, z: -47.05, r: 2.38, count: 2, size: 2.05, rate: -0.94 },
  { x: -1.55, z: -64.95, r: 2.38, count: 2, size: 1.9, rate: 1.13 },
  { x: 1.55, z: -75.05, r: 2.38, count: 2, size: 1.9, rate: 1.13 }
];
const booths = [
  { x: 10, y: 0.6, z: -14 },
  { x: 6.8, y: 0.6, z: -42 },
  { x: 6.3, y: 0.6, z: -70 },
  { x: 12.8, y: 1.25, z: -42 }
];
function skyRide(m: Model) {
  for (const { x, z, r } of rings) {
    m.add(gold, new T.TorusGeometry(r, 0.08, 6, 36), [x, -1.7, z], [Math.PI / 2, 0, 0]);
    m.rod(plum, [x, -10, z], [x, -1.63, z], 0.41);
    m.oval(rose, [x, -1.62, z], [1, 0.55, 1]);
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8;
      m.rod(plum, [x, -1.75, z], [x + r * Math.sin(a), -1.75, z + r * Math.cos(a)], 0.074);
    }
  }
  for (const [i, { x, y, z }] of booths.entries()) {
    m.add(plum, new T.CylinderGeometry(2, 1.34, 1.75, 16), [x, y - 0.88, z], [0, 0, 0]);
    m.add(i === 3 ? rose : gold, new T.CylinderGeometry(2, 2, 0.25, 16), [x, y - 0.12, z], [0, 0, 0]);
    for (let j = 0; j < 12; j++) {
      const a = (j * tau) / 12;
      m.oval(cream, [x + 1.6 * Math.sin(a), y, z + 1.6 * Math.cos(a)], [0.14, 0.11, 0.14]);
    }
  }
}

function gondola(size: number) {
  const m = new Model();
  m.add(plum, new T.CylinderGeometry(size, size * 0.7, 1.1, 24), [0, -0.55, 0], [0, 0, 0]);
  m.add(teal, new T.CylinderGeometry(size, size, 0.3, 24), [0, -0.15, 0], [0, 0, 0]);
  m.add(mint, new T.CylinderGeometry(size * 0.85, size * 0.85, 0.04, 24), [0, 0, 0], [0, 0, 0]);
  for (let i = 0; i < 14; i++) {
    const a = (i * tau) / 14;
    m.oval(i % 2 ? gold : cream, [Math.sin(a) * size * 0.9, -0.6, Math.cos(a) * size * 0.9], [0.16, 0.16, 0.16]);
  }
  for (const s of [-1, 1]) {
    m.box(cream, [s * 0.38, 0.026, 0], [1, 0.033, 0.29], 0, [0, -s * 0.64, 0]);
  }
  return m.finish();
}
function Gondola({ ring, phase }: { ring: (typeof rings)[number]; phase: number }) {
  const body = useRef<RapierRigidBody>(null);
  const deck = useRef<RapierCollider>(null);
  const root = useRef<T.Group>(null);
  const { x, z, r, size, rate } = ring;
  const geometry = useMemo(() => gondola(size), [size]);
  const next = useMemo(() => new T.Vector3(), []);
  const surface = useMemo<Surface>(
    () => ({
      velocityAt: (_, out) => {
        const a = rate * gameClock.time + phase;
        return out.set(rate * r * Math.cos(a), 0, -rate * r * Math.sin(a));
      }
    }),
    [r, rate, phase]
  );
  useSurface(deck, surface);
  useGameFrame(() => {
    if (!body.current || !root.current) return;
    const a = rate * gameClock.time + phase;
    root.current.getWorldPosition(next);
    next.x += x + r * Math.sin(a);
    next.z += z + r * Math.cos(a);
    body.current.setNextKinematicTranslation(next);
  });
  const a = useMemo(() => rate * gameClock.time + phase, [rate, phase]);
  return (
    <group ref={root}>
      <RigidBody ref={body} type="kinematicPosition" colliders={false} position={[x + r * Math.sin(a), 0, z + r * Math.cos(a)]}>
        <CylinderCollider ref={deck} position={[0, -0.55, 0]} args={[0.55, size]} />
        <mesh geometry={geometry} receiveShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
      </RigidBody>
    </group>
  );
}
function LaterFair({ level }: { level: number }) {
  const deck = useMemo(() => scenery(level), [level]);
  const music = level === 2;
  const prizes = music ? keys.filter((k) => k.note === 4 || (k.note === 3 && k.row % 3 === 1)) : booths;
  return (
    <group name={music ? 'Notensprong' : 'Zweefmolen'}>
      <mesh geometry={deck} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <RigidBody type="fixed" colliders={false}>
        {landings.map((z) => (
          <CuboidCollider key={z} position={[0, -0.8, z]} args={[6, 0.8, 4]} />
        ))}
        {!music && booths.map(({ x, y, z }, i) => <CylinderCollider key={i} position={[x, y - 0.875, z]} args={[0.875, 2]} />)}
      </RigidBody>
      {music ? (
        <KeyJump />
      ) : (
        rings.map((ring, i) =>
          Array.from({ length: ring.count }, (_, j) => <Gondola key={i + '-' + j} ring={ring} phase={(j * tau) / ring.count} />)
        )
      )}
      {prizes.map(({ x, y, z }, i) => (
        <Marker key={i} kind={i === 3 ? 'secret' : 'hard'} index={i % 3} x={x} y={y + 1} z={z} />
      ))}
    </group>
  );
}

export function Fair({ level = 1 }: { level?: number }) {
  return level === 1 ? <Clockwork /> : <LaterFair level={level} />;
}
