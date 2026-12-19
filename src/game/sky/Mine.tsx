import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import { useMemo, useRef } from 'react';
import * as T from 'three';
import { Model } from '../village/market-models';
import { gameClock, useGameFrame } from '../clock';
import { Marker, useCourse } from './course';

const plum = '#502d48',
  wood = '#975035',
  wheat = '#ffcb45',
  milk = '#fff3d4',
  berry = '#e63549',
  teal = '#168785',
  grass = '#8ed64f',
  iron = '#435173';
type Deck = [x: number, y: number, z: number, width: number, depth: number];
const decks: Deck[] = [];
for (let i = 0; i <= 3; i++) decks.push([0, 0, -28 * i, 12, 8]);
decks.push(
  [-1.6, 0, -14, 7, 20],
  [-1.6, 0, -36, 6.6, 8],
  [-1.6, 0, -48, 6.6, 8],
  [-1, 0, -62.5, 5, 5],
  [-2.2, 0, -70, 5, 4],
  [-1, 0, -77.5, 5, 5]
);

// The gold freight route forks before every crossing and rejoins on the next station.
// Keep the largest single ascent within a running jump, even without a second jump.
const freight: Deck[][] = [
  [
    [6.9, 0.8, -8, 4, 4],
    [9, 1.6, -14, 5, 5],
    [6.9, 0.8, -20, 4, 4]
  ],
  [
    [6.9, 0.9, -36, 3.8, 4],
    [10, 2, -42, 4, 5],
    [6.9, 0.9, -48, 3.8, 4]
  ],
  [
    [6.9, 1.2, -64, 3.4, 3.4],
    [11.5, 2.4, -70, 3.8, 4.6],
    [6.9, 1.2, -76, 3.4, 3.4]
  ]
];
decks.push(...freight.flat(), [-10, 1, -57, 3.6, 3.6], [-15, 2, -53, 3, 3], [-20, 2.8, -57, 4.5, 4.5]);

// Running direction, start offset and period are independent per crossing.
// Shorter headways on the last two crossings still leave room to walk through.
function lane(z: number, speed: number, phase: number, x = -7.7, y = 0) {
  return { x, y, z, speed, phase, reach: y ? 6.2 : 11 };
}
const lanes = [
  lane(-9, 6, 0),
  lane(-19, -6.8, 0.6),
  lane(-35, -7.5, 0.1),
  lane(-38, 7.5, 0.45),
  lane(-48, 8.5, 0.7),
  lane(-63, 9, 0.3),
  lane(-70, -9.6, 0.8),
  lane(-77, 10.3, 0),
  lane(-42, -6, 0.5, 10, 2),
  lane(-70, 7.3, 0.2, 11.5, 2.4)
];

function apple(m: Model, x: number, y: number, z: number, r: number, color = berry) {
  m.oval(color, [x, y, z], [r, r * 0.94, r], undefined, 8);
  m.oval('#5ebe32', [x + r * 0.22, y + r, z], [r * 0.54, r * 0.21, r * 0.22], [0, 0, 0.56]);
}

function wagon() {
  const m = new Model();
  m.box(plum, [0, 0.47, 0], [2.5, 0.2, 1.5]);
  m.box(berry, [0, 0.92, 0], [2.2, 0.9, 1.42], 0.13);
  m.box('#ff9843', [0, 1.34, 0], [2.36, 0.14, 1.56], 0.04);
  for (const s of [-1, 1]) {
    m.box(wheat, [s * 0.91, 0.9, 0], [0.12, 0.8, 1.48]);
    m.rod(iron, [s * 0.76, 0.35, -0.83], [s * 0.76, 0.35, 0.83], 0.31);
    m.rod(wheat, [s * 0.76, 0.35, 0.83], [s * 0.76, 0.35, 0.9], 0.13);
    m.rod(milk, [-0.22, 0.89 + s * 0.23, 0.726], [0.24, 0.89, 0.726], 0.07);
    apple(m, s * 0.66, 1.45, 0, 0.36);
  }
  apple(m, 0, 1.51, 0, 0.39, '#ffb321');
  m.box(milk, [1.14, 0.88, 0], [0.14, 0.46, 0.65], 0.05);
  return m.finish();
}

const orchards = [-1, 1].flatMap((s) =>
  Array.from({ length: 5 }, (_, i) => ({
    x: s * (20 + 3 * (i % 2)),
    z: -i * 22,
    barn: i % 2 === (s > 0 ? 1 : 0)
  }))
);

function trestle() {
  const m = new Model();
  for (const [x, y, z, w, d] of decks) {
    const station = w === 12;
    const edge = station ? grass : y ? wheat : teal;
    m.box(wood, [x, y - 0.47, z], [w, 0.7, d]);
    m.box(edge, [x, y - 0.23, z], [w + 0.05, 0.23, d + 0.02]);
    const n = Math.round(d);
    for (let i = 0; i < n; i++) {
      const color = station ? ['#a4de58', '#98d657'] : y ? ['#f39c40', '#ffb957'] : ['#d98651', '#eea566'];
      m.box(color[i % 2], [x, y - 0.08, z - d / 2 + ((i + 0.5) * d) / n], [w, 0.16, d / n - 0.02]);
    }
    for (const s of [-1, 1]) {
      const u = x + s * (w / 2 - 0.2);
      m.box(edge, [u, y + 0.014, z], [0.31, 0.028, d]);
      for (const end of [-1, 1]) {
        const v = z + end * (d / 2 - 0.4);
        m.box(wood, [u, y - 2.6, v], [0.32, 5, 0.32]);
        m.box(plum, [u, y - 4.9, v], [0.38, 0.22, 0.38]);
      }
      m.rod(wood, [u, y - 4.6, z - d / 2 + 0.4], [u, y - 0.7, z + d / 2 - 0.4], 0.12);
      if (station && z > -84) {
        // Twin arrows on the grass, one to each route.
        for (const a of [-1, 1]) {
          const cx = s < 0 ? -1.6 : 4.7;
          m.rod(s < 0 ? teal : '#f09616', [cx + a * 0.95, 0.05, z - 2.3], [cx, 0.05, z - 3.1], 0.16);
          m.rod(milk, [cx + a * 0.95, 0.05, z - 1.8], [cx, 0.05, z - 2.6], 0.1);
        }
      }
    }
  }
  for (const { x, y, z, reach, speed } of lanes) {
    for (let u = -reach; u <= reach; u += 1) m.box(wood, [x + u, y - 0.05, z], [0.35, 0.15, 1.8]);
    for (const s of [-1, 1]) {
      m.box(iron, [x, y + 0.02, z + s * 0.62], [reach * 2 + 1, 0.1, 0.16]);
      m.box('#bfccda', [x, y + 0.08, z + s * 0.62], [reach * 2 + 1, 0.03, 0.1]);
      // Covered mouths conceal the wagon looping back to the other side.
      const u = x + s * reach;
      m.box(plum, [u, y + 0.85, z], [2.9, 2.35, 2.5]);
      m.box(s * speed < 0 ? berry : teal, [u, y + 2.1, z], [3.1, 0.32, 2.84], 0.14);
      for (const a of [-1, 1]) m.rod(milk, [u - a * 0.74, y + 0.25, z + 1.26], [u + a * 0.74, y + 1.65, z + 1.26], 0.09);
    }
  }
  // Golden fruit marks a short spur to the hidden orchard behind the loading yard.
  for (const x of [-4, -5.2]) apple(m, x, 0.31, -56, 0.27, wheat);
  for (const { x, z, barn } of orchards) {
    m.oval('#ba6b42', [x, -5, z], [5.3, 4.5, 6.4], undefined, 9);
    m.oval(grass, [x, -2, z], [5.8, 2.2, 6.8], undefined, 10);
    if (barn) {
      m.box(berry, [x, 1.6, z], [6, 4, 5]);
      for (const a of [-1, 1]) {
        m.box(iron, [x + a * 1.6, 4.48, z], [4.05, 0.4, 5.9], 0, [0, 0, -a * 0.55]);
        m.box(milk, [x + a * 1.6, 4.48, z + 3], [4.05, 0.28, 0.2], 0, [0, 0, -a * 0.55]);
        m.rod(milk, [x + a * 1.14, 0, z + 2.56], [x - a * 1.14, 2.9, z + 2.56], 0.12);
      }
      m.box(wood, [x, 1.48, z + 2.47], [2.6, 3, 0.13]);
    } else
      for (const a of [-1, 1]) {
        const tx = x + 2 * a;
        m.rod(wood, [tx, -0.9, z], [tx, 3, z], 0.42);
        m.oval('#36b26e', [tx, 3, z], [2.3, 2.6, 2.2]);
        for (let j = 0; j < 3; j++) apple(m, tx + j - 1, 2.9 + (j % 2), z + 1.95, 0.39);
      }
  }
  return m.finish();
}

export function Mine() {
  const course = useCourse();
  const art = useMemo(() => ({ deck: trestle(), cart: wagon() }), []);
  const carts = useRef<T.Group>(null);
  useGameFrame((_, dt) => {
    if (!dt || !carts.current) return;
    const team = course.players().map((p) => ({ p, pos: course.local(p) }));
    // Danger is tied to the visible wagon. The advancing red stripe gives
    // a consistent half-second warning regardless of rail speed.
    lanes.forEach(({ x, y, z, reach, speed, phase }, i) => {
      const cart = carts.current.children[i];
      const u = ((((gameClock.time * Math.abs(speed)) / (2 * reach) + phase) % 1) * 2 - 1) * reach;
      const cx = x + u * Math.sign(speed);
      cart.position.x = cx;
      const stripe = cart.children[1];
      const length = Math.min(reach - u, Math.abs(speed) * 0.55);
      stripe.scale.x = length;
      stripe.position.x = length / 2;
      for (const { p, pos } of team) {
        if (Math.abs(pos.x - cx) < 1.5 && Math.abs(pos.z - z) < 1 && pos.y > y - 0.4 && pos.y < y + 1.8) course.reset(p);
      }
    });
  });
  return (
    <>
      <mesh geometry={art.deck} name="Appelspoor" receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <RigidBody type="fixed" colliders={false}>
        {decks.map(([x, y, z, w, d], i) => (
          <CuboidCollider key={i} position={[x, y - 0.4, z]} args={[w / 2, 0.4, d / 2]} />
        ))}
        {lanes.map(({ x, y, z, reach }, i) => (
          <group key={'tracks' + i}>
            <CuboidCollider position={[x, y - 0.06, z]} args={[reach, 0.06, 0.86]} />
            {[-1, 1].map((s) => (
              <CuboidCollider key={s} position={[x + s * reach, y + 1, z]} args={[1.45, 1.26, 1.25]} />
            ))}
          </group>
        ))}
        {orchards.map(({ x, z, barn }, i) => (
          <group key={'island' + i} position={[x, 0, z]}>
            <CylinderCollider position={[0, -0.8, 0]} args={[0.8, 5.3]} />
            {barn ? (
              <CuboidCollider position={[0, 2, 0]} args={[3, 2, 2.5]} />
            ) : (
              [-2, 2].map((a) => <CylinderCollider key={a} position={[a, 2.1, 0]} args={[2.1, 1.3]} />)
            )}
          </group>
        ))}
      </RigidBody>
      <group ref={carts}>
        {lanes.map(({ x, y, z, speed }, i) => (
          <group key={i} name={'Appelkar ' + i} position={[x, y, z]} scale-x={Math.sign(speed)}>
            <mesh geometry={art.cart}>
              <meshLambertMaterial vertexColors />
            </mesh>
            <mesh position={[0, 0.11, 0]}>
              <boxGeometry args={[1, 0.02, 1.92]} />
              <meshBasicMaterial color="#ff303f" transparent opacity={0.72} depthWrite={false} />
            </mesh>
          </group>
        ))}
      </group>
      {freight.map(([, [x, y, z]], i) => (
        <Marker key={i} kind="hard" index={i} x={x} y={y + 1} z={z} />
      ))}
      <Marker kind="secret" index={0} x={-20} y={3.8} z={-57} />
    </>
  );
}
