import * as T from 'three';
import type { Vec3 } from '../layout';
import { Model } from '../village/market-models';
import { colours, crown, star } from './fair-art';

const coral = '#ed385f',
  cream = '#fff5cf',
  grape = '#603696',
  blue = '#0a9db7',
  sun = '#ffbd25',
  ink = '#30305e';
const mint = '#58ffe0';

function disk(m: Model, c: string, x: number, z: number, r: number, y = 0.05) {
  m.add(c, new T.CylinderGeometry(r, r, 0.036, 16), [x, y, z], [0, 0, 0]);
}
function dotTrail(m: Model, dx: number, dz: number, ex: number, ez: number, c: string) {
  const count = Math.floor(Math.hypot(ex - dx, ez - dz) / 1.23);
  for (let i = 0; i < count; i++) {
    const t = i / count;
    disk(m, i % 2 ? c : cream, dx + (ex - dx) * t, dz + (ez - dz) * t, 0.235);
  }
}
export function pathways() {
  const m = new Model();
  for (const side of [-1, 1]) {
    const tone = side < 0 ? grape : blue;
    dotTrail(m, side * 5, 4, side * 19, 6, tone);
    dotTrail(m, side * 19, 6, side * 28, 8, tone);
    dotTrail(m, side * 6, 7, side * 10, 33, tone);
    dotTrail(m, side * 8, -5, side * 22, -5, sun);
    for (const z of [-8, 5, 16, 30]) {
      if (side < 0 && z === -8) continue;
      const x = side * 39;
      m.rod(tone, [x, 0, z], [x, 3.8, z], 0.086);
      m.oval(cream, [x, 3.84, z], [0.41, 0.63, 0.41]);
      m.oval(sun, [x, 3.28, z], [0.38, 0.13, 0.38]);
      m.add(tone, new T.ConeGeometry(0.52, 0.56, 8), [x, 4.52, z], [0, 0, 0]);
      m.oval(sun, [x, 4.8, z], [0.107, 0.11, 0.11]);
    }
  }
  dotTrail(m, -20, -5, -27, -20, coral);
  dotTrail(m, 22, -5, 25, -6, coral);
  dotTrail(m, -10, 33, -33, 33, grape);
  dotTrail(m, 10, 33, 15, 32, blue);
  dotTrail(m, -20, 6, -18, 28, grape);
  dotTrail(m, -26, -18, -8, -18, sun);
  dotTrail(m, -7, -9, -8, -19, blue);
  dotTrail(m, -27, -5, -39, -7, coral);
  dotTrail(m, 5, -27, 22, -32, blue);
  // A safe approach and a more technical sequence of jumps reach the same stage.
  for (const b of stage) {
    m.box(b.color, b.pos, b.size, 0, [b.pitch, 0, 0]);
    const y = b.pos[1] + b.size[1] / 2;
    if (!b.pitch) m.box(cream, [b.pos[0], y - 0.167, b.pos[2] + b.size[2] / 2], [b.size[0], 0.21, 0.081]);
  }
  for (let i = 0; i <= 11; i++) {
    const k = i / 11;
    disk(m, i % 2 ? sun : cream, -33, 31 - k * 11, 0.177, 0.14 + 3.03 * k);
  }
  return m.finish();
}
export type Building = { pos: Vec3; size: Vec3; color: string; pitch: number };
export const stage: Building[] = [
  { pos: [-27, 1.56, 17], size: [16, 3.12, 6], color: grape, pitch: 0 },
  { pos: [-33, 1.37, 25.5], size: [4, 0.39, Math.hypot(11, 3.12)], color: coral, pitch: Math.atan2(3.12, 11) },
  ...[0, 1, 2].map((i) => ({
    pos: [-21, 0.39 * (i + 1), 28.4 - i * 3.1] as Vec3,
    size: [2.64, 0.78 * (i + 1), 2.57] as Vec3,
    color: colours[i],
    pitch: 0
  }))
];
export function theatre() {
  const m = new Model();
  m.box(ink, [-27, 5.21, 14.18], [15.4, 4.62, 0.57], 0.17);
  for (const k of [-1, 1]) {
    const x = -27 + k * 7.26;
    m.box(grape, [x, 5.67, 14.66], [1.99, 5.22, 2.1], 0.12);
    m.add(ink, new T.ConeGeometry(1.82, 3.1, 7), [x, 9.81, 14.66], [0, 0, 0.13 * k]);
    m.oval(sun, [x - 0.19 * k, 11.38, 14.66], [0.22, 0.22, 0.22]);
    for (const y of [5, 7]) {
      m.box(sun, [x, y, 15.75], [0.69, 1.16, 0.11], 0.051);
      m.box(grape, [x, y, 15.84], [0.81, 0.12, 0.08]);
      m.box(grape, [x, y, 15.84], [0.09, 1.18, 0.08]);
    }
  }
  for (let i = -1; i <= 1; i++) {
    const x = -27 + 3.94 * i;
    m.box('#8954df', [x, 4.88, 14.56], [3.32, 3.8, 0.47], 0.18);
    m.oval(mint, [x, 5.27, 14.87], [1.32, 1.55, 0.09]);
    m.oval(ink, [x, 5.21, 14.94], [1.11, 1.39, 0.09]);
    m.box(coral, [x, 3.78, 15.19], [3.22, 0.32, 0.82], 0.08);
  }
  m.box('#fb773e', [-27, 7.46, 14.72], [13.17, 0.43, 1.75], 0.14);
  for (let i = -6; i <= 6; i++) {
    m.oval(i % 2 ? cream : sun, [-27 + i, 7.43, 15.58], [0.18, 0.18, 0.18]);
  }
  m.oval(grape, [-27, 7.85, 15.47], [2.65, 1.06, 0.24]);
  for (const d of [-1, 1]) {
    m.oval(cream, [-27 + d * 0.55, 7.95, 15.74], [0.45, 0.59, 0.22]);
    m.oval(ink, [-27 + d * 0.46, 7.92, 15.92], [0.21, 0.28, 0.11]);
    m.oval(cream, [-27 + d * 0.46 - 0.08, 8.05, 16.01], [0.065, 0.077, 0.046]);
    star(m, -27 + d * 1.72, 7.81, 15.75, 0.41);
  }
  return m.finish();
}
export function ghost(color: string) {
  const m = new Model();
  m.oval(color, [0, 0.06, 0], [0.75, 0.88, 0.62]);
  for (let i = -1; i <= 1; i++) m.oval(color, [i * 0.46, -0.49, 0], [0.303, 0.35, 0.55]);
  for (const side of [-1, 1]) {
    m.oval(color, [side * 0.76, 0.043, 0], [0.38, 0.214, 0.33], [0, 0, 0.36 * side]);
    m.oval(ink, [side * 0.249, 0.135, 0.58], [0.092, 0.157, 0.058]);
    m.oval('#ff6488', [side * 0.378, -0.069, 0.533], [0.126, 0.067, 0.05]);
  }
  m.oval(ink, [0, -0.116, 0.62], [0.128, 0.128, 0.045]);
  m.oval(coral, [0, -0.183, 0.645], [0.089, 0.062, 0.032]);
  return m.finish();
}

export const mirrors = Array.from({ length: 4 }, (_, i) => ({ x: i % 2 ? 26.5 : 21.5, z: 29 - 5 * i, starX: i % 2 ? 14.6 : 33.4 }));
export const walls = [
  ...mirrors.map(({ x, z }) => ({ x, z, w: 19, d: 0.34 })),
  { x: 12, z: 21.47, w: 0.34, d: 19.4 },
  { x: 36, z: 21.47, w: 0.34, d: 19.4 }
];
export function mazeFrame() {
  const m = new Model();
  for (const { x, z, w, d } of walls) {
    for (const y of [0.22, 2.47]) {
      m.box(y > 1 ? blue : grape, [x, y, z], [w, 0.21, d], 0.07);
    }
    for (let i = -2; i <= 2; i++) {
      const px = x + (i * (w > 0.5 ? w : 0)) / 4,
        pz = z + (i * (d > 0.5 ? d : 0)) / 4;
      m.box(blue, [px, 1.29, pz], [0.29, 2.59, 0.29], 0.084);
      m.oval(sun, [px, 2.63, pz], [0.23, 0.23, 0.23]);
    }
  }
  for (const { x, z, starX } of mirrors) {
    disk(m, blue, starX, z, 1.61);
    disk(m, cream, starX, z, 1.43, 0.098);
    disk(m, grape, starX, z, 1.21, 0.138);
    for (let i = -1; i <= 1; i++) {
      m.box('#e4fdff', [x + i * 4.75 - 1.42, 1.74, z + 0.11], [0.102, 0.87, 0.082], 0, [0, 0, -0.37]);
      m.box('#e4fdff', [x + i * 4.75 - 1.13, 1.61, z + 0.11], [0.082, 0.55, 0.082], 0, [0, 0, -0.37]);
    }
  }
  return m.finish();
}
export function marketStall(pink: boolean) {
  const m = new Model();
  const color = pink ? coral : blue;
  m.box(cream, [0, 0.66, 0], [5.16, 1.32, 2.54], 0.128);
  m.box(color, [0, 1.31, 0], [5.36, 0.26, 2.76], 0.106);
  m.box(color, [0, 0.23, 0], [5.31, 0.27, 2.73], 0.106);
  for (const side of [-1, 1]) {
    m.rod(grape, [side * 2.15, 1.32, 0], [side * 2.15, 3.7, 0], 0.136);
    star(m, side * 1.74, 0.787, 1.28, 0.34);
  }
  crown(m, 0, 3.82, 0, 3.15, 1.96, 12);
  for (let i = -1; i <= 1; i++) {
    const x = i * 1.23;
    if (pink) {
      m.rod(grape, [x, 1.38, 0.7], [x, 1.96, 0.7], 0.058);
      m.oval(['#ffd260', '#fe83d6', mint][i + 1], [x, 2.39, 0.7], [0.52, 0.62, 0.47]);
      m.oval(cream, [x - 0.24, 2.59, 1.09], [0.096, 0.15, 0.062]);
    } else {
      m.add(sun, new T.CylinderGeometry(0.42, 0.34, 0.57, 9), [x, 1.712, 0.7], [0, 0, 0]);
      for (let j = 0; j <= 2; j++) m.oval([cream, mint, '#ffbbae'][j], [x, 2 + j * 0.25, 0.7], [0.41, 0.26, 0.4]);
      m.oval(coral, [x, 2.85, 0.7], [0.17, 0.17, 0.17]);
    }
  }
  return m.finish();
}
