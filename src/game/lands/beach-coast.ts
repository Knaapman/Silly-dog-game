import * as T from 'three';
import { Model } from '../village/market-models';
import type { Vec3 } from '../layout';

const white = '#fffae5',
  gold = '#ffbc2e',
  teal = '#177984',
  navy = '#2c4869',
  red = '#f84556';
const beam = '#91502e',
  plank = '#eb9c4c',
  tau = Math.PI * 2;
const palette = [red, '#ff9644', gold, '#37bd96', '#219dcf', '#9261e3', '#f9589b'];

// A family can always wade through the shallows. All optional jumps have
// a walking alternative and every raised surface has a corresponding collider.
export const islands: Vec3[] = [
  [-43, 25, 8.6],
  [-25, 34, 4],
  [-13, 30, 5.2],
  [-46, -33, 5.4],
  [-21, -32, 5],
  [-10, -28, 3.8],
  [12, -32, 5],
  [26, -32, 4.6],
  [40, -25, 10.1],
  [43, 29, 8.4],
  [46, 11, 5.1],
  [17, 31, 5.3]
];
export const keys: Vec3[] = [
  [14, 0.39, 24],
  [18, 0.65, 26],
  [22, 0.96, 28],
  [26, 1.3, 30],
  [30, 1.02, 31],
  [34, 0.72, 31],
  [38, 0.42, 30]
];
export const steps: Vec3[] = [
  [40, 0.94, -6],
  [43, 2.01, -9],
  [40, 3.08, -12],
  [43, 4.15, -15],
  [40, 5.22, -18]
];
export const docks = [
  { start: [-21, 9], end: [-35, 25], color: red },
  { start: [21, 9], end: [37, 25], color: '#299bf6' }
] as const;
export type Walk = { center: Vec3; half: Vec3; angle: number };
function bridge(x1: number, x2: number, y: number, z: number, breadth: number): Walk {
  const width = Math.hypot(x2 - x1, y + 0.09);
  const a = Math.atan((y + 0.09) / (x2 - x1));
  return {
    center: [(x1 + x2) / 2 + 0.13 * Math.sin(a), (y - 0.09) / 2 - 0.13 * Math.cos(a), z],
    half: [width / 2, 0.13, breadth / 2],
    angle: a
  };
}
export const ramps = [bridge(-20, -29.3, 2.22, -17, 3.9), bridge(19, 36.1, 6.32, -23, 4.4)];
export const platforms: Walk[] = [
  { center: [-37, 1.12, -17], half: [8, 1.08, 3.5], angle: 0 },
  { center: [40.5, 6.14, -23], half: [4.6, 0.16, 2.6], angle: 0 }
];

function round(m: Model, color: string, pos: Vec3, r: number, height: number, foot = r, n = 16) {
  m.add(color, new T.CylinderGeometry(r, foot, height, n), pos, [0, 0, 0]);
}
function oval(m: Model, c: string, x: number, z: number, r: number, d: number, y: number) {
  m.add(c, new T.CircleGeometry(1, 38).scale(r, d, 1), [x, y, z], [-Math.PI / 2, 0, 0]);
}
function frond(m: Model, x: number, z: number, s: number) {
  m.rod(beam, [x, 0.12, z], [x + s * 0.75, s * 3, z], s * 0.2);
  for (let i = 0; i < 7; i++) {
    const a = (i * tau) / 7;
    m.oval(
      i % 2 ? '#14af67' : '#82ce32',
      [x + s * (0.75 + 0.97 * Math.sin(a)), s * 2.88, z + s * 0.97 * Math.cos(a)],
      [s * 0.43, s * 0.17, s * 1.35],
      [0, a, 0],
      7
    );
  }
  for (const d of [-1, 1])
    m.oval('#b05032', [x + s * (0.75 + d * 0.21), s * 2.69, z + s * 0.29], [s * 0.27, s * 0.27, s * 0.27], undefined, 7);
}
function star(m: Model, x: number, z: number, color: string, size: number, y = 0.182) {
  for (let j = 0; j < 5; j++) {
    const a = x + (j * tau) / 5;
    m.oval(color, [x + size * 0.43 * Math.sin(a), y, z + size * 0.43 * Math.cos(a)], [size * 0.22, 0.082, size * 0.62], [0, a, 0], 6);
  }
}
function plankway(m: Model, ramp: Walk) {
  const {
    center: [x, y, z],
    angle: a,
    half: [w, h, d]
  } = ramp;
  const n = Math.ceil(w * 2.5);
  for (let i = 0; i < n; i++) {
    const t = -w + ((i + 0.5) * 2 * w) / n;
    const px = x + t * Math.cos(a),
      py = y + t * Math.sin(a);
    m.box(i % 2 ? '#d58142' : '#e9a856', [px, py, z], [(w * 2) / n - 0.033, 2 * h, 2 * d], 0, [0, 0, a]);
    if (i % 4 === 1) {
      for (const dir of [-1, 1]) {
        const pz = z + dir * (d - 0.1);
        m.rod(beam, [px, 0, pz], [px, py + 0.94, pz], 0.122);
        m.rod(white, [px, py + 0.72, pz], [px, py + 0.95, pz], 0.13);
      }
    }
  }
  for (const dir of [-1, 1]) m.box('#f8df93', [x, y + 0.71, z + d * dir], [2 * w, 0.075, 0.075], 0, [0, 0, a]);
}
export function shallows() {
  const m = new Model();
  for (const dx of [-1, 1])
    for (const dz of [-1, 1]) {
      for (const [j, c] of [white, '#8ef3e8', '#33dbdc', '#17c2da'].entries()) {
        oval(m, c, 38 * dx, 22.2 * dz, 17.92 - 0.77 * j, 18.3 - 0.88 * j, 0.024 + 0.012 * j);
        oval(m, c, 23 * dx, 30 * dz, 18.74 - 0.85 * j, 10.45 - 0.77 * j, 0.025 + 0.012 * j);
      }
      for (let i = 0; i < 37; i++) {
        const a = i * 2.4,
          r = Math.sqrt((i + 0.5) / 39);
        oval(
          m,
          i % 4 ? '#bafdf2' : white,
          38 * dx + 16 * r * Math.cos(a),
          22.2 * dz + 15.73 * r * Math.sin(a),
          0.31 + 0.137 * (i % 4),
          0.072,
          0.079 + i * 0.00012
        );
      }
      // Little coloured stars pulling a child's eye out to the corners.
      for (let i = 0; i < 8; i++)
        star(m, dx * (16 + 2.9 * i), dz * (6.4 + Math.sin(i * 0.83)), i % 2 ? '#fa6d5f' : '#ffb537', 0.48, 0.085);
    }
  for (const [i, [x, z, r]] of islands.entries()) {
    oval(m, white, x, z, r, r * 0.94, 0.094);
    oval(m, '#f3bb64', x, z, r - 0.39, r * 0.94 - 0.39, 0.12);
    oval(m, '#ffe7a0', x, z, r - 0.72, r * 0.94 - 0.72, 0.142);
    for (let j = 0; j < 4; j++)
      star(m, x + (r - 1.42) * Math.cos(j * 2.4), z + (r - 1.42) * 0.84 * Math.sin(j * 2.4), palette[(i + j) % 7], 0.38);
  }
  return m.finish();
}
export function reefs() {
  const m = new Model();
  for (const [x, z, r] of islands) {
    if (x === 40 || x === -43 || x === 26) continue;
    frond(m, x + r * 0.35, z - r * 0.32, 0.8 + r * 0.065);
    for (let j = 0; j < 3; j++)
      m.oval(
        j % 2 ? '#49bc7d' : '#83d758',
        [x + r * 0.3 + j * 0.44, 0.4, z - r * 0.34 + 0.65],
        [0.54, 0.48 + j * 0.12, 0.58],
        undefined,
        7
      );
  }
  ramps.forEach((r) => plankway(m, r));
  for (const [i, [x, h, z]] of keys.entries()) {
    round(m, navy, [x, h * 0.5, z], 1.19, h - 0.12, 1.27);
    round(m, white, [x, h - 0.14, z], 1.4, 0.175);
    round(m, palette[i], [x, h - 0.041, z], 1.23, 0.081);
    oval(m, white, x - 0.21, z + 0.28, 0.34, 0.23, h + 0.009);
    m.box(white, [x + 0.06, h + 0.009, z - 0.1], [0.144, 0.021, 0.78]);
    m.box(white, [x + 0.29, h + 0.009, z - 0.44], [0.49, 0.02, 0.15]);
  }
  for (const [i, [x, h, z]] of steps.entries()) {
    round(m, teal, [x, h / 2, z], 1.29, h, 1.48, 10);
    for (let k = 0; k < 2; k++) round(m, k === 0 ? white : red, [x, h - 0.3 + k * 0.195, z], 1.39, 0.195, 1.39, 10);
    star(m, x, z, gold, 0.67, h + 0.017);
    if (i > 0) round(m, '#32aab8', [x, 0.32, z], 1.43, 0.34, 1.5, 10);
  }
  return m.finish();
}
export function pirate() {
  const m = new Model();
  m.box('#83412c', [-37, 1.08, -17], [16, 2.17, 6.9], 0.48);
  for (let i = 0; i < 18; i++) m.box(i % 2 ? plank : '#edb263', [-44.55 + i * 0.889, 2.13, -17], [0.875, 0.14, 7]);
  for (const d of [-1, 1]) {
    for (const [i, c] of [navy, gold, teal, gold].entries())
      m.box(c, [-37, [0.55, 0.97, 1.5, 2][i], -17 + d * 3.43], [15.68, [0.72, 0.13, 0.86, 0.16][i], 0.26]);
    for (let i = 0; i < 7; i++) {
      const x = -43 + i * 2;
      for (const [k, c] of [gold, navy, '#71e6ef'].entries())
        m.add(
          c,
          new T.CylinderGeometry([0.394, 0.32, 0.217][k], [0.394, 0.32, 0.217][k], 0.092, 12),
          [x, 1.48, -17 + d * (3.59 + 0.049 * k)],
          [Math.PI / 2, 0, 0]
        );
      m.rod(beam, [x, 2.13, -17 + 3.46 * d], [x, 2.89, -17 + 3.46 * d], 0.112);
    }
    m.rod('#fbedb2', [-44, 2.83, -17 + 3.46 * d], [-30, 2.83, -17 + 3.46 * d], 0.053);
  }
  // Ship bell with a bright, oversized clapper.
  m.rod(beam, [-44, 2.2, -17], [-44, 4.53, -17], 0.12);
  m.rod(beam, [-44, 4.5, -17], [-42.54, 4.5, -17], 0.117);
  round(m, gold, [-43, 3.9, -17], 0.23, 0.97, 0.56);
  round(m, '#ff7b32', [-43, 3.42, -17], 0.64, 0.18);
  m.oval(gold, [-43, 3.23, -17], [0.225, 0.222, 0.226]);
  for (const x of [-36, -32])
    for (const z of [-19.5, -14.5]) {
      round(m, beam, [x, 2.79, z], 0.55, 1.18, 0.55, 10);
      for (const y of [2.4, 3.17]) round(m, navy, [x, y, z], 0.57, 0.14, 0.57, 10);
    }
  return m.finish();
}
export function sail() {
  const m = new Model();
  m.rod(beam, [-37, 2.2, -18.95], [-37, 12, -18.95], 0.216);
  m.rod(beam, [-41, 9.82, -18.95], [-33, 9.82, -18.95], 0.16);
  for (let i = 0; i < 9; i++) {
    const u = i / 8;
    m.box(i % 2 ? '#fffad4' : red, [-37, 5.37 + u * 4.04, -18.74 + 0.78 * Math.sin(u * Math.PI)], [7 - u * 0.94, 0.62, 0.22], 0.067);
  }
  // White paw on a midnight medallion and a pennant with forked streamers.
  m.oval(navy, [-37, 7.44, -17.84], [1.84, 1.84, 0.23], undefined, 16);
  m.oval(white, [-37, 7, -17.6], [0.81, 0.59, 0.12]);
  for (const d of [-1, 1])
    for (const k of [0, 1]) m.oval(white, [-37 + d * (0.37 + k * 0.54), 8.33 - k * 0.47, -17.62], [0.27, 0.34, 0.11]);
  m.box(navy, [-35.9, 11.06, -18.95], [2.25, 1.35, 0.13]);
  for (const d of [-1, 1]) m.box(red, [-34.34, 11.1 + d * 0.41, -18.95], [1.34, 0.4, 0.13], 0, [0, 0, d * 0.28]);
  m.oval(gold, [-37, 12.16, -18.95], [0.34, 0.34, 0.34]);
  return m.finish();
}
export function tower() {
  const m = new Model();
  for (let i = 0; i < 5; i++) {
    const y = 1 + i * 2;
    round(m, i % 2 ? white : red, [40.5, y, -26.8], 3.05 - 0.27 * i, 2, 3.32 - 0.27 * i, 24);
    if (i % 2) for (const d of [-1, 1]) m.oval(navy, [40.5 + d * (2.88 - 0.27 * i), y, -25.34], [0.39, 0.62, 0.42]);
  }
  round(m, navy, [40.5, 10.12, -26.8], 2.42, 0.34);
  round(m, '#ffe867', [40.5, 11.25, -26.8], 1.69, 2);
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8,
      x = 40.5 + 1.72 * Math.cos(a),
      z = -26.8 + 1.72 * Math.sin(a);
    m.rod(navy, [x, 10.25, z], [x, 12.35, z], 0.085);
  }
  round(m, red, [40.5, 13, -26.8], 0.31, 1.58, 2.43);
  m.oval(gold, [40.5, 13.89, -26.8], [0.369, 0.369, 0.369]);
  m.box(teal, [40.5, 6.12, -23], [9.2, 0.36, 5.2], 0.14);
  for (let i = 0; i < 10; i++) m.box(i % 2 ? plank : '#ffcb7a', [36.45 + i * 0.899, 6.26, -23], [0.88, 0.08, 5.15]);
  for (const x of [37, 44]) for (const z of [-21, -25]) m.rod(beam, [x, 0, z], [x, 6.22, z], 0.21);
  oval(m, white, 40.5, -22.67, 1.36, 1.36, 6.317);
  oval(m, gold, 40.5, -22.67, 1.14, 1.14, 6.328);
  star(m, 40.5, -22.67, red, 0.87, 6.35);
  return m.finish();
}
export function light() {
  const m = new Model();
  m.add('#fff7a1', new T.CylinderGeometry(0.63, 0.98, 2.78, 14), [1.9, 0, 0], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 3; i++) m.oval('#fff29d', [3.8 + i * 1.21, 0, 0], [0.45, 0.13 + i * 0.08, 0.13 + i * 0.08]);
  return m.finish();
}
export function grotto() {
  const m = new Model();
  for (let i = 0; i <= 10; i++) {
    const a = (Math.PI * i) / 10;
    const x = -43 + 5.33 * Math.cos(a),
      y = 5.56 * Math.sin(a);
    m.oval(['#656ca3', '#697bb4', '#8c8bc3'][i % 3], [x, y, 25], [1.77, 1.74, 4.75], [0, 0, a], 8);
    if (i > 1 && i < 9) {
      m.add(
        i % 2 ? '#80ffec' : '#f1bcff',
        new T.OctahedronGeometry(0.84).scale(0.52, 1.57, 0.63),
        [x, y - 1.76, 28.16],
        [0, 0, 0.24 * Math.sin(i)]
      );
      m.oval('#34ae75', [x, y + 1.39, 25], [1.59, 0.66, 3.87], undefined, 8);
    }
  }
  frond(m, -46, 19, 1.17);
  return m.finish();
}
export function chest() {
  const m = new Model();
  m.box(beam, [-43, 0.72, 25], [3, 1.14, 1.88], 0.19);
  for (const d of [-1, 1]) {
    m.box(gold, [-43 + d * 1.08, 0.72, 25], [0.221, 1.21, 1.95]);
    m.oval('#45e8f4', [-43 + d * 4.25, 0.67, 29], [0.52, 0.88, 0.53], undefined, 7);
  }
  m.box(gold, [-43, 0.82, 25.99], [0.61, 0.62, 0.14], 0.09);
  m.oval(navy, [-43, 0.83, 26.063], [0.087, 0.139, 0.032]);
  for (let i = 0; i < 13; i++)
    m.oval(
      i % 3 ? '#ffd633' : '#f5fff3',
      [-43 + Math.cos(i * 2.4) * 1.13, 1.26 + 0.26 * Math.sin(i), 25 + Math.sin(i * 2.4) * 0.64],
      [0.21, 0.21, 0.21],
      undefined,
      7
    );
  return m.finish();
}
export function lid() {
  const m = new Model();
  m.box(beam, [0, 0.352, 0.956], [3.02, 0.721, 1.91], 0.24);
  for (const d of [-1, 1]) m.box(gold, [d * 1.08, 0.36, 0.95], [0.23, 0.77, 1.98], 0.11);
  return m.finish();
}
export function raft(color: string) {
  const m = new Model();
  for (let i = -3; i <= 3; i++) m.rod(i % 2 ? '#ebaf5f' : '#f1c778', [i * 0.58, 0.11, -1.89], [i * 0.58, 0.11, 1.89], 0.31);
  for (const d of [-1, 1]) m.box(beam, [0, 0.345, d * 1.37], [4.05, 0.118, 0.24]);
  m.rod(beam, [-1.76, 0.2, -1.48], [-1.76, 3.37, -1.48], 0.108);
  m.box(color, [-1.07, 2.84, -1.48], [1.44, 0.95, 0.1], 0.084);
  m.oval(white, [-1.11, 2.84, -1.42], [0.26, 0.26, 0.061]);
  for (const d of [-1, 1]) {
    m.rod(gold, [2.09 * d, 0.2, -1.73], [2.09 * d, 0.2, 1.73], 0.217);
    m.oval(red, [2.09 * d, 0.23, 1.66], [0.23, 0.23, 0.29]);
  }
  return m.finish();
}
