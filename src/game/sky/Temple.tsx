import { TempleExtras } from './TempleExtras';
import { useMemo, useRef } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as T from 'three';
import { gameClock, useGameFrame } from '../clock';
import { Model } from '../village/market-models';
import { emit } from '../fx';
import { playSplash } from '../audio';
import { Marker, useCourse } from './course';

const jade = '#167a81',
  mint = '#73f2ce',
  sand = '#ffe5ae',
  sun = '#ffc148',
  coral = '#ff7059',
  lapis = '#225172';
type Slab = [x: number, top: number, z: number, width: number, depth: number, route: 'dock' | 'jade' | 'sun' | 'pearl'];
const slabs: Slab[] = [[0, 0, 0, 12, 8, 'dock']];
const pools = [0, 1, 2];
for (const i of pools) {
  const z = -28 * i;
  const near = [0, -1.5, -2][i];
  const mid = [0, -4, 2][i];
  const width = 5.2 - i * 0.65;
  // Each pair of low steps has a permanent refuge between them.
  slabs.push(
    [near, -0.9, z - 8, width, 4.2, 'jade'],
    [mid, 0.25, z - 14, width, 4.5, 'jade'],
    [near, -0.9, z - 20, width, 4.2, 'jade'],
    [6.8, 0.65, z - 8, 3.2 - i * 0.35, 3.1, 'sun'],
    [9, -1.1, z - 14, 3.4 - i * 0.4, 3.2, 'sun'],
    [6.8, 0.65, z - 20, 3.2 - i * 0.35, 3.1, 'sun'],
    [0, 0, z - 28, 12, 8, 'dock']
  );
}
// The shell detour crosses the second basin so a gold-route player can
// visit the hidden pearl and continue via the jade route without backtracking.
slabs.push([2.35, 0.05, -43.1, 3.1, 3.1, 'pearl'], [-11, 0.65, -42, 3.4, 3.4, 'pearl']);

function ruins() {
  const m = new Model();
  for (const [x, y, z, w, d, route] of slabs) {
    const dock = route === 'dock';
    const rim = route === 'sun' ? sun : route === 'pearl' ? '#ff9fc4' : mint;
    const face = route === 'sun' ? '#bf6025' : route === 'pearl' ? '#975988' : jade;
    m.box(lapis, [x, y - 2.25, z], [w - 0.5, 4, d - 0.5]);
    m.box(face, [x, y - 0.56, z], [w, 0.88, d], 0.16);
    m.box(rim, [x, y - 0.23, z], [w + 0.03, 0.18, d + 0.03], 0.06);
    m.box(sand, [x, y - 0.085, z], [w, 0.17, d], 0.08);
    if (dock) {
      for (let j = -2; j <= 2; j++) {
        m.box('#e0ac74', [x + j * 2.15, 0.007, z], [0.045, 0.014, d]);
      }
      for (const s of [-1, 1]) {
        m.box(jade, [x + s * 5.7, 0.012, z], [0.28, 0.024, d]);
        for (let j = -3; j <= 3; j++) m.box(sand, [x + s * 5.7, 0.03, z + j], [0.24, 0.02, 0.24], 0, [0, 0.785, 0]);
      }
      if (z > -84) {
        // A fork in the mosaic points at the two take-offs.
        for (const [offset, c] of [
          [0, jade],
          [4.5, '#c45d26']
        ] as const)
          for (const s of [-1, 1]) m.box(c, [offset + 0.34 * s, 0.03, z - 3], [0.32, 0.06, 1.04], 0.03, [0, 0.84 * s, 0]);
      }
    } else {
      m.box(face, [x, y + 0.01, z], [1.45, 0.02, 1.45], 0, [0, 0.785, 0]);
      m.box(rim, [x, y + 0.03, z], [0.91, 0.02, 0.91], 0, [0, 0.785, 0]);
      if (y < 0)
        for (const side of [-1, 1]) {
          // Permanent pairs of posts show where to aim when a step is submerged.
          const u = x + side * (w * 0.5 - 0.16);
          m.rod(lapis, [u, y, z - d * 0.41], [u, 0.35, z - d * 0.41], 0.11);
          m.oval(rim, [u, 0.38, z - d * 0.41], [0.19, 0.23, 0.19]);
        }
    }
  }
  // A trail of tiny pearls leads into the coral cove. Its fan-shaped
  // wall is behind the landing so they never occlude a jumping player.
  for (let j = 0; j < 4; j++) m.oval('#fff3ef', [-5.65 - j * 1.35, 1.05 + Math.sin(j) * 0.57, -42], [0.12, 0.12, 0.12]);
  for (let j = -4; j <= 4; j++) {
    const a = j * 0.33;
    m.oval(j % 2 ? coral : '#ffa399', [-11 + 2 * Math.sin(a), 0.2 + Math.cos(a), -44.8], [0.54, 2.1, 0.4], [0, 0, -a]);
  }
  m.box('#149bbd', [0, -3.12, -42], [46, 1, 111]);
  // Sunken colonnades with shell-pink corals and tiered, glazed capitals.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const x = s * (16 + (i % 3) * 1.6),
        z = 1 - i * 10,
        h = 3 + ((i * 5) % 7);
      m.box('#bd855c', [x, h / 2 - 2, z], [3, h + 4, 3], 0.24);
      m.box(sand, [x, h / 2 - 1, z], [2.65, h + 2, 3.18], 0.16);
      m.box(jade, [x, h / 2 - 1, z], [1.25, h + 2, 3.24]);
      m.box(sun, [x, h - 1.6, z + 1.68], [0.96, 0.14, 0.12]);
      m.box(jade, [x, h - 0.55, z], [3.6, 0.8, 3.6], 0.15);
      m.box(sun, [x, h - 0.06, z], [3.86, 0.24, 3.86], 0.1);
      m.box('#29b9b1', [x, h + 0.35, z], [3.05, 0.63, 3.05], 0.2);
      m.add(jade, new T.CylinderGeometry(0.8, 2, 1.5, 4), [x, h + 1.32, z], [0, 0.785, 0]);
      m.oval(sun, [x, h + 2.25, z], [0.44, 0.52, 0.44]);
      for (let j = -2; j <= 2; j++) {
        m.oval(j % 2 ? coral : '#ffa074', [x - 2 * s, 0.2, z + j * 0.56], [0.28, 2.2 - 0.34 * Math.abs(j), 0.35], [j * 0.38, 0, s * 0.22]);
      }
      m.box('#274a72', [s * 24, -1, z], [5, 7 + (i % 4) * 2, 11], 0.6);
      m.box('#169f91', [s * 24, 2.45 + (i % 4), z], [5.3, 1.2, 11.1], 0.4);
    }
  }
  // Finish shrine: a pearl with a scalloped fan and its own reflected moon.
  for (let i = 0; i < 5; i++) {
    m.box(i % 2 ? jade : lapis, [0, i * 1.1 - 1, -97], [36 - i * 4, 2.2, 12 - i], 0.27);
    m.box(sun, [0, i * 1.1 + 0.05, -97], [36.15 - i * 4, 0.18, 12.15 - i]);
  }
  for (let j = -5; j <= 5; j++) {
    const a = j * 0.245;
    m.oval(j % 2 ? coral : '#ffa980', [Math.sin(a) * 4.3, 4.3 + Math.cos(a) * 4.3, -95], [1.21, 4.6, 1], [0, 0, -a]);
  }
  m.oval('#ffdac4', [0, 5.65, -92.8], [3.1, 3.1, 3.1], [0, 0, 0], 24);
  m.oval('#fff7e2', [0, 5.9, -92.5], [3.03, 3.03, 3.03], [0, 0, 0], 24);
  for (const s of [-1, 1]) {
    m.oval(lapis, [s, 6.1, -89.66], [0.22, 0.33, 0.2]);
    m.oval('#ff9492', [1.52 * s, 5.62, -89.91], [0.32, 0.16, 0.19]);
  }
  m.add(lapis, new T.TorusGeometry(0.44, 0.07, 6, 16, Math.PI), [0, 5.74, -89.47], [0, 0, Math.PI]);
  return m.finish();
}

function water() {
  const m = new Model();
  m.box('#149bbd', [0, -2.5, 0], [46, 5, 28]);
  for (let i = 0; i < 76; i++) {
    const x = ((i * 17.53) % 40) - 20,
      z = ((i * 9.67) % 27) - 13.5;
    m.oval(i % 3 ? '#3fcccf' : '#a0f7ed', [x, 0.003, z], [0.37 + (i % 5) * 0.21, 0.014, 0.12]);
  }
  for (const side of [-1, 1]) {
    m.box('#47e8db', [side * 19, -0.12, 0], [4, 0.3, 28]);
    for (let j = -3; j <= 3; j++) m.oval('#fff9dc', [side * 18, 0.1, j * 4], [1.3, 0.22, 0.85]);
  }
  return m.finish();
}

function Pool({ index }: { index: number }) {
  const course = useCourse();
  const surface = useRef<T.Mesh>(null);
  const warning = useRef<T.MeshBasicMaterial>(null);
  const z = -14 - index * 28;
  const sea = useMemo(water, []);
  const lights = useMemo(() => {
    const m = new Model();
    for (const [x, y, v, w, d] of slabs)
      if (y < 0 && Math.abs(v - z) < 14)
        for (const s of [-1, 1]) m.oval('#ffffff', [x + s * (w * 0.5 - 0.16), 0.32, v - z - d * 0.41], [0.16, 0.19, 0.16]);
    return m.finish();
  }, [z]);
  useGameFrame((_, dt) => {
    if (!dt) return;
    const phase = (gameClock.time * 2 * Math.PI) / [7.6, 6.3, 5.1][index] + index;
    const level = -1.42 - 0.99 * Math.cos(phase);
    surface.current.position.y = level;
    const rising = Math.sin(phase) > 0;
    warning.current.color.set(level > -1.02 ? '#ff4b32' : rising && level > -1.67 ? '#ffae20' : '#89ffec');
    warning.current.opacity = rising && level > -1.67 ? 0.72 + 0.27 * Math.sin(8 * phase) : 0.92;
    for (const p of course.players()) {
      const q = course.local(p);
      if (q.z <= z - 14 || q.z > z + 14 || q.y - 0.5 * p.size > level - 0.09) continue;
      emit('drop', p.position, { count: 22, up: 5, speed: 3, size: 0.14, color: ['#e8ffff', '#4ccfe0'] });
      playSplash(p.position);
      course.reset(p);
    }
  });
  return (
    <>
      <mesh ref={surface} geometry={sea} position={[0, -1.42, z]} name={'Temple tide ' + index}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh position={[0, 0.4, z]} geometry={lights}>
        <meshBasicMaterial ref={warning} transparent />
      </mesh>
    </>
  );
}

function Tide() {
  const stone = useMemo(ruins, []);
  return (
    <>
      <mesh geometry={stone} receiveShadow name="Parelpaleis">
        <meshLambertMaterial vertexColors />
      </mesh>
      <RigidBody type="fixed" colliders={false}>
        {slabs.map(([x, y, z, w, d], i) => (
          <CuboidCollider key={i} position={[x, y - 2, z]} args={[w / 2, 2, d / 2]} />
        ))}
      </RigidBody>
      {pools.map((i) => (
        <Pool key={i} index={i} />
      ))}
      {pools.map((i) => (
        <Marker key={i} kind="hard" index={i} x={9} y={-0.1} z={-14 - 28 * i} />
      ))}
      <Marker kind="secret" index={0} x={-11} y={1.65} z={-42} />
    </>
  );
}

export function Temple({ level = 1 }: { level?: number }) {
  return level === 1 ? <Tide /> : <TempleExtras puzzle={level === 3} />;
}
