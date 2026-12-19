import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import { useMemo, useRef } from 'react';
import * as T from 'three';
import { gameClock, useGameFrame } from '../clock';
import { star } from '../lands/fair-art';
import { Model } from '../village/market-models';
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

function scenery() {
  const m = new Model();
  for (const z of landings) {
    m.box(plum, [0, -1, z], [11.8, 1.4, 7.9], 0.35);
    m.box(gold, [0, -0.46, z], [12.1, 0.32, 8.1], 0.13);
    m.box(rose, [0, -0.16, z], [12, 0.32, 8], 0.15);
    m.box('#ffcbc3', [0, -0.03, z], [11.3, 0.075, 7.22], 0.035);
    for (let i = -5; i <= 5; i++) {
      m.oval(cream, [i, -0.92, z + 3.97], [0.17, 0.17, 0.13]);
    }
    if (z !== -84) {
      for (const [x, c] of [
        [-2.5, teal],
        [4.6, '#dc7704']
      ] as const) {
        for (const side of [-1, 1]) {
          m.box(c, [x + side * 0.42, 0.017, z - 2.85], [1.25, 0.02, 0.38], 0, [0, -side * 0.66, 0]);
        }
      }
    }
  }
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
    const c = [violet, rose, teal][i % 3];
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

export function Fair() {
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
