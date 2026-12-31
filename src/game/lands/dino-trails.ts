import * as T from 'three';
import { nursery } from '../campaign/catalog';
import { Model } from '../village/market-models';
import { seededRandom } from '../clock';
import type { Vec2, Vec3 } from '../layout';

const ivory = '#fff4c4',
  honey = '#ffb92c',
  ink = '#442345',
  pink = '#ff779c';
const tau = 2 * Math.PI;
const zero: Vec3 = [0, 0, 0];

export const digs: Vec2[] = [
  [-39, 29],
  [-33, 31],
  [-27, 29]
];
export const song: Vec2[] = [
  [18, 20],
  [23, 23],
  [27, 27],
  [32, 26],
  [37, 23],
  [40, 28],
  [39, 34]
];
export const petal = ['#fa5969', '#ff8939', '#ffcd37', '#88d255', '#30c5ab', '#408bfb', '#b251ea'];
export const summit: Vec3 = [30, 7, -31];
export const hops: Vec3[] = Array.from({ length: 5 }, (_, i) => [13.7 + i * 3, 1.15 * (i + 1), -31 + 1.25 * Math.sin(i * 1.6)]);

function patch(m: Model, color: string, x: number, z: number, rx: number, rz: number, y = 0.015) {
  m.add(color, new T.CircleGeometry(1, rx < 0.3 ? 7 : rx < 2 ? 12 : 20).scale(rx, rz, 1), [x, y, z], [-Math.PI / 2, 0, 0]);
}

function palm(m: Model, x: number, z: number, r: number) {
  m.add('#b06b46', new T.CylinderGeometry(0.28 * r, 0.48 * r, 3.8 * r, 7), [x, 1.9 * r, z], zero);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * tau,
      p = (d: number, h: number): Vec3 => [x + Math.sin(a) * d * r, h * r, z + Math.cos(a) * d * r];
    m.oval(
      ['#239e71', '#3abe67', '#77ce46'][i % 3],
      p(1, 3.88 + (i % 2) * 0.29),
      [0.58 * r, 0.18 * r, 1.37 * r],
      [i % 2 ? 0.28 : -0.24, a, 0],
      6
    );
    if (i < 3) m.oval(i % 2 ? honey : '#ff7549', p(0.36, 3.49), [r * 0.32, r * 0.39, r * 0.32], zero, 6);
  }
}
export const thickets: Vec2[] = [
  [-45, -42],
  [-14, -38],
  [13, -41],
  [42, -42],
  [-47, -20],
  [-16, -19],
  [14, -12],
  [41, -15],
  [-47, 12],
  [-19, 14],
  [16, 12],
  [44, 12],
  [-46, 39],
  [-18, 38],
  [10, 36],
  [28, 39],
  [46, 39]
];
export function trees(seed: number) {
  const m = new Model(),
    rand = seededRandom(seed + 948);
  for (const [x, z, r] of [
    [0, 0, 1.34],
    [3.1, -0.8, 0.85],
    [-2.8, 1.2, 0.72]
  ])
    palm(m, x, z, r * (0.87 + 0.28 * rand()));
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * tau,
      r = 1.6 + rand() * 2.9,
      x = r * Math.sin(a),
      z = r * Math.cos(a);
    m.oval(['#4cbc51', '#13966a', '#90d244'][i % 3], [x, 0.32, z], [0.47, 0.38 + rand() * 0.65, 0.39], [0.37, a, 0.38], 6);
    if (i % 3 === 0) m.oval(i % 2 ? pink : honey, [x, 0.97, z], [0.26, 0.3, 0.26], zero, 6);
  }
  return m.finish();
}
function path(m: Model, stops: Vec2[], tint: string) {
  const curve = new T.CatmullRomCurve3(stops.map(([x, z]) => new T.Vector3(x, 0, z)));
  const size = curve.getLength(),
    n = Math.ceil(size / 2);
  for (let i = 0; i < n; i++) {
    const p = curve.getPointAt(i / n),
      d = curve.getTangentAt(i / n);
    patch(m, tint, p.x, p.z, 1.85, 1.87, 0.022);
    for (const side of [-1, 1]) {
      const x = p.x + d.z * side * 0.31 + d.x * 0.47 * side,
        z = p.z - d.x * side * 0.31 + d.z * 0.47 * side;
      patch(m, '#c7a86f', x, z, 0.21, 0.23, 0.033);
      for (let k = -1; k <= 1; k++)
        patch(m, '#c7a86f', x + 0.25 * d.x + 0.15 * k * d.z, z + 0.25 * d.z - 0.15 * k * d.x, 0.078, 0.09, 0.033);
    }
  }
}
export function trails() {
  const m = new Model();
  path(
    m,
    [
      [-11, -6],
      [-20, -13],
      [-31, -14],
      [-41, -14],
      [-42, -21],
      [-33, -28]
    ],
    '#efda8b'
  );
  path(
    m,
    [
      [11, -6],
      [14, -21],
      [10, -28],
      [12, -34],
      [24, -39],
      [43, -37],
      [49, -31]
    ],
    '#efda8b'
  );
  path(
    m,
    [
      [9, 8],
      [17, 17],
      [26, 26],
      [34, 21],
      [40, 30],
      [31, 34],
      [15, 26],
      [6, 33]
    ],
    '#efda8b'
  );
  path(
    m,
    [
      [-9, 9],
      [-19, 19],
      [-31, 27],
      [-42, 30],
      [-43, 22],
      [-37, 15]
    ],
    '#efda8b'
  );
  for (const [x, z] of thickets) patch(m, '#83c859', x, z, 5.9, 4.9);
  const r = seededRandom(321);
  for (let i = 0; i < 140; i++) {
    const x = r() * 96 - 48,
      z = r() * 86 - 43;
    if (Math.hypot(x, z) < 19 || Math.abs(x) < 4 || Math.abs(z) < 4) continue;
    if (Math.abs(x-nursery.x)<5 && Math.abs(z-nursery.z)<4) continue;
    patch(m, i % 2 ? '#9ad257' : '#bee674', x, z, 1.6, 0.88, 0.012);
    for (const k of [-1, 1]) m.oval('#5eaf50', [x + k * 0.15, 0.22, z], [0.14, 0.36, 0.15], [0, 0, -0.55 * k], 5);
    if (i % 2) m.oval(i % 3 ? ivory : pink, [x, 0.6, z], [0.19, 0.18, 0.18], zero, 6);
  }
  // Wading through this stream is always possible, even for the youngest visitor.
  for (let z = -30; z <= 15; z += 2) {
    const x = -32 + 2 * Math.cos(z * 0.2);
    patch(m, '#e6df87', x, z, 7, 5, 0.04);
    patch(m, '#3ebeb5', x, z, 6, 4, 0.05);
    patch(m, '#57e0ea', x, z, 5.5, 3.45, 0.06);
    for (const d of [-1, 1]) patch(m, '#c8ffff', x + 4.4 * d, z, 0.17 + (z % 3) * 0.03, 0.51, 0.07);
  }
  for (let i = 0; i < 7; i++) m.oval('#90a489', [-38 + i * 2, 0.03, -6 + 0.57 * Math.sin(i * 2)], [0.93, 0.19, 0.83], zero, 8);
  patch(m, '#e5af67', -33, 30, 11, 7, 0.051);
  patch(m, '#ffcd7a', -33, 30, 10.45, 6.52, 0.055);
  for (let i = 0; i < song.length; i++) {
    const [x, z] = song[i];
    for (let j = 0; j < 7; j++) {
      const a = (j * tau) / 7;
      m.oval(petal[i], [x + Math.sin(a) * 1.25, 0.078, z + Math.cos(a) * 1.25], [0.64, 0.18, 0.93], [0, a, 0], 7);
    }
    m.oval(ivory, [x, 0.146, z], [1.22, 0.19, 1.22], zero, 10);
  }
  return m.finish();
}

export function stage() {
  const m = new Model();
  for (const [x, y, z] of hops) {
    m.add('#ab633c', new T.CylinderGeometry(1.11, 1.22, y, 11), [x, y / 2, z], zero);
    m.add('#f9c372', new T.CylinderGeometry(1.12, 1.14, 0.19, 11), [x, y - 0.08, z], zero);
    patch(m, '#da8855', x, z, 0.77, 0.77, y + 0.02);
    patch(m, '#f8bc79', x, z, 0.64, 0.64, y + 0.03);
  }
  // Sloped walkway to the right of the volcano. Log ends and rope are visual guides.
  for (let i = 0; i <= 12; i++) {
    const x = 33.25 + (i * 16) / 12,
      y = 7.1 * (1 - i / 12);
    for (const d of [-1, 1]) {
      const z = -31 + 2.32 * d;
      m.rod('#a16338', [x, y - 0.5, z], [x, y + 0.6, z], 0.135);
      if (i !== 12) m.rod('#ffe283', [x, y + 0.58, z], [x + 16 / 12, y + 0.58 - 7.1 / 12, z], 0.062);
    }
    if (i % 2 === 0 && i !== 12) m.box('#fdd484', [x + 0.63, y - 0.26, -31], [0.22, 0.054, 4.48], 0, [0, 0, -Math.atan2(7.1, 16)]);
  }
  for (const d of [-1, 1]) {
    const x = -32 + d * 6.28;
    m.box('#476679', [x, 3.1, -33], [5.3, 6.2, 9], 0.75);
    for (let i = 0; i < 5; i++) {
      const z = -29 - i * 1.97;
      m.oval('#50ac78', [x, 5.65, z], [2.99, 1.55, 2.4], zero, 8);
      m.oval('#88d84a', [x, 6.49, z], [2.47, 1.08, 1.74], zero, 8);
      m.oval('#3eafad', [x + d * 0.81, 0.82, z + 1.46], [2.82, 1.27, 1.9], zero, 8);
    }
  }
  m.box('#354b64', [-32, 3.12, -37.4], [9, 6.24, 2.4], 0.45);
  for (let i = 0; i < 12; i++) {
    const x = -35 + i * 0.55;
    m.add(i % 2 ? '#dca4ff' : '#54e7d2', new T.OctahedronGeometry(1).scale(0.57, 0.84 + 0.76 * (i % 3), 0.56), [x, 0.56, -35.88], zero);
  }
  for (const [x, z] of [
    [-34, -32],
    [-30, -33],
    [-31, -35]
  ]) {
    m.rod('#ffeed7', [x, 0, z], [x, 1.41, z], 0.32);
    m.oval('#ff5eae', [x, 1.38, z], [1, 0.61, 1], zero, 10);
    for (let i = 0; i < 6; i++)
      m.oval(ivory, [x + 0.63 * Math.sin((i * tau) / 6), 1.81, z + 0.63 * Math.cos((i * tau) / 6)], [0.17, 0.11, 0.17], zero, 7);
  }
  return m.finish();
}
export function canopy() {
  const m = new Model();
  m.box('#536d82', [-32, 5.9, -32.7], [10, 1.6, 9.3], 0.65);
  m.box('#69b350', [-32, 6.59, -32.7], [10.45, 1.08, 9.51], 0.45);
  m.box('#47e6fa', [-32, 7.12, -32.7], [7.24, 0.32, 9.9], 0.14);
  for (let i = 0; i < 11; i++) m.oval('#eaffff', [-35.2 + 0.65 * i, 7.22, -27.92], [0.67, 0.43, 0.65], zero, 8);
  return m.finish();
}
export function longneck() {
  const m = new Model(),
    skin = '#4ab9bc',
    pearl = '#9df4c8';
  m.oval(skin, [-32, 0.12, -14], [4.54, 2.36, 2.52], zero, 18);
  for (const d of [-1, 1]) for (const k of [-1, 1]) m.oval(skin, [-32 + d * 2.12, 0.34, -14 + k * 1.8], [0.98, 1.13, 0.77], zero, 9);
  for (let i = 0; i < 9; i++) {
    const p = i / 8;
    m.oval(skin, [-32, 1.14 + 3.46 * p, -15.65 - 3.1 * p], [1.05 - 0.42 * p, 1.14 - 0.35 * p, 1.01 - 0.42 * p], zero, 9);
  }
  m.oval(skin, [-32, 4.89, -19.2], [1.48, 1.31, 1.54], zero, 16);
  m.oval(pearl, [-32, 4.53, -18.28], [1.37, 0.79, 1.22], zero, 13);
  for (const d of [-1, 1]) {
    m.oval(ink, [-32 + d * 0.64, 5.32, -18.18], [0.24, 0.31, 0.22]);
    m.oval('#fff', [-32 + d * 0.64 - 0.045, 5.431, -18.035], [0.09, 0.12, 0.08]);
    m.oval(ink, [-32 + d * 0.42, 4.86, -17.21], [0.096, 0.08, 0.11]);
    m.oval(pink, [-32 + d * 0.94, 4.66, -17.61], [0.22, 0.12, 0.11]);
    m.oval('#77e78d', [-32 + d * 0.53, 6.21, -19.4], [0.23, 0.53, 0.21], [0, 0, -d * 0.35]);
  }
  for (let i = 0; i < 8; i++) m.oval('#ffbe3b', [-32, 1.51 + i * 0.55, -16.71 - i * 0.43], [0.19, 0.56, 0.47], zero, 8);
  for (let i = 0; i < 20; i++) {
    const x = -41.5 + i;
    const y = 2.49 * Math.min(1, (10 - Math.abs(x + 32)) / 7);
    m.box(i % 2 ? '#79dea0' : '#a2ed8b', [x, y - 0.18, -14], [1.15, 0.36, 3.42], 0.12, [
      0,
      0,
      Math.abs(x + 32) > 3 ? (x < -32 ? 1 : -1) * Math.atan2(2.49, 7) : 0
    ]);
  }
  return m.finish();
}
export function leaf() {
  const m = new Model();
  m.oval('#37ad60', [0, 0.05, 0], [1.44, 0.19, 2.04], zero, 14);
  m.oval('#bdec42', [0, 0.17, 0], [1.24, 0.13, 1.78], zero, 14);
  m.rod('#faff91', [0, 0.28, -1.89], [0, 0.32, 1.72], 0.075);
  for (let k = -1; k <= 1; k++)
    for (const d of [-1, 1]) m.rod('#faff91', [0, 0.29, k * 0.69], [d * (k === 0 ? 1.12 : 0.9), 0.244, k * 0.69 + 0.53], 0.046);
  return m.finish();
}
export function mound() {
  const m = new Model();
  m.oval('#bf743e', [0, 0.13, 0], [2.43, 0.76, 2.34], zero, 11);
  m.oval('#de9850', [0, 0.31, 0], [2.14, 0.71, 2.08], zero, 11);
  for (let i = 0; i < 4; i++) m.oval(ivory, [Math.sin(i * 2) * 0.82, 1, Math.cos(i * 2) * 0.67], [0.39, 0.24, 0.22], zero, 7);
  return m.finish();
}
// Each mound hides a different section of the same smiling stegosaur.
export function skeleton(i: number) {
  const m = new Model();
  m.rod(ivory, [-3, 0.42, 0], [3, 0.42, 0], 0.23);
  if (i === 2) {
    m.oval(ivory, [0.98, 1.04, 0], [1.94, 1.36, 1.39], zero, 12);
    for (const d of [-1, 1]) {
      m.oval(ink, [0.69, 1.33, d * 1.18], [0.59, 0.66, 0.29]);
      m.oval(honey, [0.69, 1.4, d * 1.36], [0.26, 0.26, 0.18]);
    }
    m.oval(ink, [2.32, 1.24, 0.78], [0.31, 0.27, 0.25]);
    m.box('#fffaf1', [1.77, 0.27, 0.98], [1.83, 0.24, 0.41], 0.1);
  } else {
    for (let j = 0; j < 5; j++) {
      const x = (j - 2) * 1.2,
        h = i === 1 ? 1 : 0.24 + j * 0.14;
      m.rod(ivory, [x, 0.42, 0], [x, 0.39, 1.8 * h], 0.19 * h);
      m.rod(ivory, [x, 0.42, 0], [x, 0.39, -1.8 * h], 0.19 * h);
      m.add('#fff3bc', new T.OctahedronGeometry(1).scale(0.71 * h, 1.46 * h, 0.31), [x, 1.26 * h, 0], zero);
    }
  }
  return m.finish();
}
