import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { seededRandom } from '../clock';
import type { Vec3 } from '../layout';
import { Model } from './market-models';
import { rainbow } from './dream-sculpt';

const milk = '#fff6ff',
  berry = '#6542a8',
  gold = '#ffdb69';
const tau = Math.PI * 2;
export const slope = Math.atan2(6, 19);
export const ramp: Vec3 = [-34, 3 - 0.16 * Math.cos(slope), -16.5 - 0.16 * Math.sin(slope)];
export const towers = [
  [-40, -39, 6],
  [-28, -39, 6],
  [-37, -43, 8],
  [-31, -43, 8]
];
// x, landing height, z, radius. The path up to the castle can also be walked.
export const islands = [
  [-34, 6, -37, 10],
  [-9, 1, -37, 2.7],
  [-15, 2.5, -36, 2.5],
  [-21, 4.1, -38, 2.45],
  [11, 1, 25, 3],
  [18, 2.4, 28, 2.85],
  [25, 3.8, 25, 2.7],
  [31, 5.1, 29, 2.4],
  [37, 6.4, 34, 2.3],
  [34, 7.7, 41, 2.4],
  [27, 9, 44, 4.5],
  [46, 1, 18, 3],
  [45, 2.3, 25, 3],
  [43, 3.6, 32, 3],
  [43, 4.9, 39, 3.25],
  [-40, 1.3, 28, 4.1],
  [-46, 2.8, 35, 3.4],
  [-44, 4.2, 43, 4],
  [-36, 5.6, 46, 5.2]
];
// Big Dipper. Each star can be visited in any order.
export const plough = [
  [12, -24],
  [20, -28],
  [27, -27],
  [34, -32],
  [44, -27],
  [48, -39],
  [37, -43]
];
export const lines = plough.map((_, i) => [i, i === 6 ? 3 : i + 1]);
export function gem(m: Model, color: string, pos: Vec3, r: number) {
  m.add(color, new T.OctahedronGeometry(r).scale(0.52, 1, 0.52), pos, [0, 0, 0]);
  m.add(color, new T.OctahedronGeometry(r).scale(0.32, 0.85, 0.32), pos, [0, 0, Math.PI / 2]);
}
function pennant(m: Model, x: number, y: number, z: number) {
  m.rod(gold, [x, y, z], [x, y + 1.6, z], 0.05);
  m.add('#ff517e', new T.ConeGeometry(0.54, 1.44, 4).scale(1, 1, 0.16), [x + 0.72, y + 1.05, z], [0, 0, -Math.PI / 2]);
  m.oval(gold, [x, y + 1.63, z], [0.16, 0.16, 0.16]);
}
export function turrets() {
  const m = new Model();
  for (const [x, z, h] of towers) {
    m.rod(milk, [x, 6, z], [x, 6 + h, z], 1.53);
    m.rod('#ffc7ec', [x, 6 + h - 0.33, z], [x, 6 + h + 0.1, z], 1.76);
    m.add(berry, new T.ConeGeometry(1.95, 3.4, 12), [x, 7.8 + h, z], [0, 0, 0]);
    m.add('#f888cf', new T.ConeGeometry(1.36, 2.24, 12), [x, 8.46 + h, z], [0, 0, 0]);
    pennant(m, x, 9.5 + h, z);
    for (const dy of [1.4, 3.8]) {
      m.oval(berry, [x, 6 + dy, z + 1.47], [0.48, 0.93, 0.12]);
      m.oval(gold, [x, 6 + dy, z + 1.52], [0.34, 0.77, 0.1]);
    }
  }
  for (const [i, c] of rainbow.entries()) {
    m.add(c, new T.TorusGeometry(4.5 - 0.21 * i, 0.116, 6, 26, Math.PI), [-34, 10, -39], [0, 0, 0]);
  }
  gem(m, gold, [-34, 11.8, -39], 1.45);
  return m.finish();
}
export function garden() {
  const parts: T.BufferGeometry[] = [];
  for (const [index, [x, y, z, r]] of islands.entries()) {
    const m = new Model();
    const color = rainbow[index % 6];
    const depth = Math.min(y, 0.76);
    m.add('#dbaaff', new T.CylinderGeometry(r * 0.99, r * 0.72, depth, 32), [x, y - depth / 2 - 0.02, z], [0, 0, 0]);
    m.add(milk, new T.CylinderGeometry(r, r, 0.18, 32), [x, y - 0.09, z], [0, 0, 0]);
    m.add(color, new T.TorusGeometry(r * 0.74, 0.072, 5, 32), [x, y, z], [Math.PI / 2, 0, 0]);
    const n = index === 0 ? 32 : 10;
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n,
        s = (r / n) * 3.1;
      m.oval(
        i % 2 ? '#f4dbff' : '#caceff',
        [x + Math.sin(a) * r * 0.83, y - s * 0.77, z + Math.cos(a) * r * 0.83],
        [s, s * 0.75, s],
        undefined,
        8
      );
    }
    if (!index) {
      m.add('#bd95ed', new T.CylinderGeometry(r - 0.08, r, 5.6, 44), [x, 2.8, z], [0, 0, 0]);
      for (let i = 0; i < 20; i++) {
        const a = (i * tau) / 20;
        m.oval('#dfb5ff', [x + Math.sin(a) * 9.1, 2.4, z + Math.cos(a) * 9.1], [1.2, 2.75, 1.2]);
      }
    }
    parts.push(m.finish());
  }
  let m = new Model();
  // The level landing reaches out from the curved edge so even the outer lanes connect.
  m.box(milk, [-34, 5.83, -27], [6, 0.32, 2]);
  rainbow.forEach((c, i) => m.box(c, [ramp[0] + i - 2.5, ramp[1], ramp[2]], [1, 0.32, Math.hypot(19, 6)], 0, [slope, 0, 0]));
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 7; i++) gem(m, milk, [-34 + s * 2.85, (i * 6) / 7 + 0.43, -7 - (19 / 7) * i], 0.29);
  }
  parts.push(m.finish());
  m = new Model();
  for (const [i, j] of lines) {
    const [x, z] = plough[i],
      [a, b] = plough[j];
    m.rod('#c3bcff', [x, 0.025, z], [a, 0.025, b], 0.16);
    m.add(berry, new T.CylinderGeometry(2.5, 2.5, 0.07, 24), [x, 0.036, z], [0, 0, 0]);
    m.add('#ffdbfb', new T.TorusGeometry(2.4, 0.09, 6, 24), [x, 0.08, z], [Math.PI / 2, 0, 0]);
  }
  // Sewing threads from the central blanket to the dock and the first jumps.
  for (const [x, z, a, b] of [
    [-13, 12, -30, 20],
    [8, 16, 11, 25],
    [16, -9, 12, -24],
    [-17, -4, -34, -7],
    [-30, 20, -40, 28],
    [34, 5, 46, 18],
    [-5, -28, -9, -37]
  ]) {
    for (let i = 0; i < 11; i++) {
      const u = i / 11;
      m.oval(rainbow[i % 6], [x + (a - x) * u, 0.02, z + (b - z) * u], [0.37, 0.04, 0.37], undefined, 7);
    }
  }
  m.add('#f5baff', new T.CylinderGeometry(4, 4, 0.06, 36), [-30, 0.03, 20], [0, 0, 0]);
  m.add(milk, new T.TorusGeometry(3.6, 0.105, 6, 32), [-30, 0.08, 20], [Math.PI / 2, 0, 0]);
  parts.push(m.finish());
  const geometry = mergeGeometries(parts, true);
  parts.forEach((part) => part.dispose());
  // Keep the entire garden in one draw unless a child is hidden by a cloud.
  // Reuse the same buffers and only split out the occluding pieces.
  const ranges = geometry.groups.slice();
  let old = -1;
  function fade(mask: number) {
    if (mask === old) return;
    old = mask;
    geometry.clearGroups();
    for (const [i, range] of ranges.entries()) {
      const material = (mask >> i) & 1;
      const previous = geometry.groups[geometry.groups.length - 1];
      if (previous?.materialIndex === material) previous.count += range.count;
      else geometry.addGroup(range.start, range.count, material);
    }
  }
  fade(0);
  return { geometry, fade };
}
export function canopy() {
  const m = new Model(),
    random = seededRandom(226);
  for (let i = 0; i < 180; i++) {
    const x = random() * 108 - 54,
      z = random() * 108 - 54;
    gem(m, [gold, milk, '#f9b9ff', '#80efff'][i % 4], [x, 12 + random() * 9, z], 0.14 + random() * 0.42);
  }
  return m.finish();
}
export function bunny() {
  const m = new Model();
  m.oval('#ffe3f1', [0, 0, 0], [1.84, 1.12, 2.28], undefined, 18);
  m.oval(milk, [0, 0.1, 1.76], [1.44, 1.34, 1.19], undefined, 18);
  m.oval(milk, [0, 0.24, -2.16], [0.73, 0.73, 0.73]);
  for (const s of [-1, 1]) {
    m.oval(milk, [s * 0.76, 1.71, 1.52], [0.45, 1.27, 0.41], [0, 0, -s * 0.25]);
    m.oval('#ff99be', [s * 0.76, 1.71, 1.74], [0.31, 1.04, 0.26], [0, 0, -s * 0.25]);
    m.oval('#412a69', [s * 0.55, 0.21, 2.86], [0.17, 0.23, 0.09]);
    m.oval(milk, [s * 0.55 - 0.04, 0.31, 2.944], [0.056, 0.058, 0.025]);
    m.oval('#ffabca', [s * 0.89, -0.12, 2.66], [0.21, 0.11, 0.08], [0, s * 0.53, 0]);
    m.oval(milk, [s * 0.78, -0.63, 1.03], [0.46, 0.46, 0.91]);
  }
  m.oval('#db75ad', [0, -0.045, 2.958], [0.15, 0.095, 0.07]);
  return m.finish();
}
export function wing() {
  const m = new Model();
  for (let i = 0; i < 4; i++)
    m.oval(i % 2 ? '#ffdeef' : milk, [1 - i * 0.11, 0, 0.61 - i * 0.49], [1.62 - i * 0.12, 0.24, 0.46], [0, 0.1, 0]);
  gem(m, gold, [1, 0.2, 0], 0.37);
  return m.finish();
}
