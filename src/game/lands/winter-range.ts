import * as T from 'three';
import { Model } from '../village/market-models';
import type { Vec2, Vec3 } from '../layout';

export const snow = '#fffdff',
  ice = '#8fdbff',
  pine = '#2699a8',
  ink = '#39416d',
  pink = '#ff4370',
  honey = '#ffbb23';
const colours = [pink, '#985ae6', honey, '#28bd9c'];
const zero: Vec3 = [0, 0, 0];

// The same slope drives the mesh, its collision surface, the gondola and both sled lanes.
export function elevation(x: number, z: number) {
  return Math.max(0, Math.min(10, (x - 8) * 0.625, 50 - x, (-z - 12) / 2.8, (50 + z) * 2));
}

export function mountain() {
  const pos: number[] = [],
    indices: number[] = [],
    colours: number[] = [];
  const colour = new T.Color();
  for (let z = -50; z <= -12; z++)
    for (let x = 8; x <= 50; x++) {
      const y = elevation(x, z);
      pos.push(x, y, z);
      colour.set(x >= 29 && x <= 39 ? '#c3eeff' : z < -45 || x > 40 ? '#91b9ed' : y > 7 ? '#ffffff' : '#e0f6ff');
      colour.multiplyScalar(0.976 + 0.024 * Math.cos(x * 2 + z * 3));
      colours.push(colour.r, colour.g, colour.b);
      const i = pos.length / 3 - 1;
      if (z > -50 && x > 8) indices.push(i - 44, i - 1, i - 43, i - 1, i, i - 43);
    }
  const geo = new T.BufferGeometry();
  const vertices = new Float32Array(pos),
    faces = new Uint32Array(indices);
  geo.setAttribute('position', new T.BufferAttribute(vertices, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
  geo.setIndex(new T.BufferAttribute(faces, 1));
  geo.computeVertexNormals();
  return { geo, vertices, faces };
}

function tube(m: Model, c: string, at: Vec3, r: number, top: number, h: number, n = 8) {
  m.add(c, new T.CylinderGeometry(top, r, h, n), at, zero);
}

function fir(m: Model, x: number, z: number, h: number) {
  const y = elevation(x, z);
  tube(m, '#846056', [x, y + h * 0.16, z], 0.18, 0.15, h * 0.32);
  for (let i = 0; i < 2; i++) {
    const r = h * (0.28 - i * 0.07),
      top = y + h * (0.47 + i * 0.32);
    tube(m, i ? pine : '#1e7696', [x, top, z], r, 0.01, h * 0.57);
    tube(m, snow, [x, top + 0.13 * h, z], r * 0.84, 0.01, h * 0.48);
  }
}

function banner(m: Model, at: Vec3, col: string, dir = 1) {
  const [x, y, z] = at;
  m.rod(ink, at, [x, y + 2.55, z], 0.064);
  m.oval(honey, [x, y + 2.6, z], [0.14, 0.14, 0.14]);
  m.box(col, [x + dir * 0.54, y + 2.1, z], [1.08, 0.72, 0.07], 0.04);
  m.box(snow, [x + dir * 0.49, y + 2.1, z], [0.29, 0.29, 0.097], 0, [0, 0, Math.PI / 4]);
}

// The two ski routes part only below the crossroads. A child who lets go
// still makes it all the way down. Steering is for catching the chimes.
export function courseX(z: number, fork: number) {
  if (z <= 6 || z >= 42) return 34;
  return 34 + fork * 7 * Math.sin((Math.PI * (z - 6)) / 36) ** 2;
}
export const chimes: Vec2[] = [
  [0, -34],
  [2.65, -25],
  [-2.8, -15],
  [0, -6],
  [-2, 12],
  [2.55, 24],
  [0, 37]
];

export function resort() {
  const m = new Model();
  for (const [x, z] of [
    [-48, 8],
    [-47, 15],
    [-46, 44],
    [-40, 47],
    [-23, 47],
    [-9, 40],
    [-8, 35],
    [-9, 17],
    [-12, 14],
    [-16, 18],
    [-13, 21],
    [-48, -46],
    [-41, -47],
    [-23, -48],
    [-10, -46],
    [-10, -37],
    [-20, -12],
    [-40, -12],
    [9, -16],
    [11, -24],
    [13, -31],
    [11, -39],
    [18, -44],
    [41, -45],
    [44, -44],
    [46, -36],
    [45, -26],
    [44, -24],
    [47, -13],
    [45, 10],
    [46, 12],
    [46, 30],
    [48, 41],
    [15, 26],
    [18, 29],
    [12, 37],
    [17, 39],
    [15, 43],
    [19, 45],
    [8, 46],
    [9, 27],
    [21, 12],
    [20, 14]
  ]) {
    fir(m, x, z, 3.2 + 1.6 * Math.sin(x * 11 + z));
  }

  // Chairlift and a bright station with a scalloped awning.
  for (const z of [-10, -26, -42]) {
    const y = elevation(26, z),
      top = y + 4.8;
    for (const dir of [-1, 1]) {
      const x = 26 + dir * 2.35;
      m.rod(ink, [x, elevation(x, z), z], [x, top, z], 0.14);
      tube(m, pink, [x, y + 0.66, z], 0.36, 0.34, 1.35);
      m.oval(honey, [x, top, z], [0.3, 0.28, 0.28]);
    }
    m.box(ink, [26, top, z], [5, 0.32, 0.5]);
    if (z === -26) continue;
    m.box('#8ad7f3', [26, y + 0.05, z], [4.4, 0.15, 3.7], 0.07);
    for (let i = 0; i < 9; i++) {
      m.box(i % 2 ? snow : pink, [23.68 + i * 0.58, top + 0.15, z], [0.575, 0.37, 2.4], 0.08);
    }
    const signZ = z + 0.93;
    for (const d of [-1, 1]) {
      m.rod(snow, [26, top - 0.69, signZ], [26 + d * 0.61, top - 1.19, signZ], 0.13);
      m.rod(snow, [26, top - 1.21, signZ], [26 + d * 0.61, top - 1.71, signZ], 0.13);
    }
    m.box(pine, [26, top - 1.16, z + 0.69], [2.1, 1.65, 0.31], 0.13);
  }
  for (const dir of [-1, 1]) {
    for (const [a, b] of [
      [-10, -12],
      [-12, -40],
      [-40, -42]
    ]) {
      const x = 26 + dir * 1.14;
      m.rod(ink, [x, elevation(26, a) + 4.64, a], [x, elevation(26, b) + 4.64, b], 0.067);
    }
  }
  // Wayfinding footprints from the village edge, and from the lift to the sled.
  for (let i = 0; i < 13; i++) {
    m.oval('#709ee3', [14.6 + i * 0.8, 0.016, -9.6 + 0.24 * (i % 2)], [0.24, 0.037, 0.14], zero, 7);
    if (i < 6) m.oval('#6299e5', [28 + i * 0.8, 10.02, -41.7 + 0.3 * (i % 2)], [0.22, 0.04, 0.14], zero, 7);
  }
  // Hand jump shortcut up small rock outcrops.
  steps.forEach(([x, y, z], i) => {
    tube(m, '#798bc7', [x, y / 2 - 0.16, z], 1.61, 1.3, y - 0.09, 9);
    tube(m, i === steps.length - 1 ? honey : snow, [x, y - 0.13, z], 1.42, 1.36, 0.26, 9);
    m.oval('#6c99ca', [x, y + 0.01, z], [0.75, 0.026, 0.29]);
  });

  // Route flags and peppermint banks leave the east–west path open.
  for (let z = -42; z <= 42; z += 2) {
    if (Math.abs(z) < 4) continue;
    for (const fork of z > 6 && z < 42 ? [-1, 1] : [1]) {
      for (const d of [-1, 1]) {
        if (fork !== d && z > 6 && z < 42 && (z < 20 || z > 28)) continue;
        const x = courseX(z, fork) + d * 4.86,
          y = elevation(x, z);
        const colour = fork === 1 ? pink : pine;
        m.oval(z % 4 ? colour : snow, [x, y + 0.08, z], [0.42, 0.3, 0.97], [z >= -39 && z < -12 ? 0.344 : 0, 0, 0], 7);
        if (z % 10 === 0 || z === -42 || z === 42) banner(m, [x, y, z], colour, d);
      }
    }
  }
  for (const z of [-40, -31, -22, -13, 7, 38]) {
    for (const d of [-1, 1]) {
      m.rod('#66c4ee', [34, elevation(34, z) + 0.08, z], [34 + d * 1.05, elevation(34, z - 1) + 0.08, z - 1], 0.12);
    }
  }
  // Giant snow hare marking the fork in the course.
  m.oval(snow, [34, 1.32, 24], [1.75, 1.51, 1.44]);
  m.oval(snow, [34, 3.32, 24], [1.88, 1.58, 1.44]);
  m.oval(pink, [34, 2.21, 24], [1.84, 0.32, 1.43]);
  for (const d of [-1, 1]) {
    const tilt: Vec3 = [0, 0, -0.17 * d];
    m.oval(snow, [34 + d * 0.82, 5.25, 24], [0.6, 1.52, 0.5], tilt);
    m.oval('#ffadc9', [34 + d * 0.82, 5.25, 24.34], [0.39, 1.21, 0.21], tilt);
    m.oval(ink, [34 + d * 0.64, 3.57, 25.32], [0.125, 0.183, 0.09]);
    m.oval('#ffa1be', [34 + d * 1.04, 3.25, 25.16], [0.27, 0.14, 0.09]);
  }
  m.oval(pink, [34, 3.3, 25.43], [0.18, 0.125, 0.11]);
  // Icy pond. A faint spiral of skate scratches guides children to the flock.
  for (const [r, y, c] of [
    [14.8, 0, '#defaff'],
    [14.15, 0.016, '#72bbee'],
    [13.8, 0.028, '#90ecff']
  ] as const) {
    tube(m, c, [-30, y, 29], r, r, 0.1, 52);
  }
  for (let i = 0; i < 60; i++) {
    const angle = i * 0.43,
      r = 2 + i * 0.18;
    m.oval(
      '#cdfaff',
      [-30 + Math.sin(angle) * r, 0.086, 29 + Math.cos(angle) * r],
      [0.18 + 0.36 * Math.abs(Math.sin(i)), 0.013, 0.064],
      [0, angle, 0],
      7
    );
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    m.oval('#fffaff', [-30 + 14.5 * Math.sin(a), 0, 29 + 14.5 * Math.cos(a)], [1.8, 0.43, 1.29], zero, 8);
  }
  return m.finish();
}

export const steps: Vec3[] = Array.from({ length: 7 }, (_, i) => [9 + i * 2.65, 1.43 * (i + 1), -33 - i * 1.39]);
export const walls: Vec3[] = [
  [-42, 2, -33],
  [-30, 2, -33],
  [-18, 2, -33]
];
export const gems: Vec2[] = [
  [-36, -24],
  [-36, -40],
  [-24, -40],
  [-24, -24]
];

export function cave() {
  const m = new Model();
  for (const [x, , z] of walls) {
    m.box('#5d8dcc', [x, 1.84, z], [4.55, 3.68, 16], 0.36);
    m.box('#91e4ff', [x, 3.48, z], [4.55, 1.66, 16], 0.34);
    for (let i = 0; i < 5; i++) {
      for (const d of [-1, 1]) {
        const h = 3.1 + Math.sin(i * x);
        tube(m, i % 2 ? '#7fc5ec' : '#99ecff', [x + d * 2.03, h / 2, z - 6 + i * 3], 0.65, 0.31, h, 6);
      }
    }
    for (const k of [-1, 0, 1]) {
      const h = 2 + Math.cos(x + k * 7);
      tube(m, k === 0 ? '#687cce' : '#a798ff', [x + k * 1.14, h / 2, z + 8.37], 0.62, 0.31, h, 6);
      tube(m, k === 0 ? '#aabaff' : '#cecdff', [x + k * 1.14, h + 0.32, z + 8.37], 0.31, 0, 0.68, 6);
    }
  }
  // A pair of wide tunnels and a path behind their northern openings.
  for (const x of [-36, -24]) {
    m.box('#94e4ff', [x, 0.025, -33], [7.54, 0.06, 16.9]);
    for (let i = 0; i < 12; i++) {
      m.oval(snow, [x + Math.sin(i * 2.13) * 2.1, 0.068, -40 + i * 1.28], [0.47, 0.035, 0.15]);
    }
  }
  return m.finish();
}
export function caveRoof() {
  const m = new Model();
  m.box('#81bbe9', [-30, 4.36, -33], [29, 1.36, 16.35], 0.65);
  m.box('#fffdff', [-30, 5.22, -33], [29.24, 0.82, 16.7], 0.37);
  for (let i = 0; i < 23; i++) {
    const h = 1.25 + 0.58 * Math.sin(i * 67);
    tube(m, '#affaff', [-43.35 + i * 1.22, 4.31 - h / 2, -24.76], 0, 0.33, h, 6);
  }
  for (let i = 0; i < 17; i++) {
    const x = -43 + i * 1.61,
      z = -34 + Math.sin(i * 1.36) * 3.66,
      h = 2.61 + 1.86 * Math.cos(i * 3);
    tube(m, i % 3 ? '#8fb9ff' : '#ac92ec', [x, 5.52 + h / 2, z], 1.92, 0.17, h, 6);
    tube(m, snow, [x, 5.66 + h * 0.83, z], 0.78, 0.02, h * 0.59, 6);
  }
  return m.finish();
}

export function crystal(i: number) {
  const m = new Model();
  for (const k of [-1, 0, 1]) {
    const h = k === 0 ? 1.82 : 0.95;
    tube(m, colours[i], [k * 0.45, h * 0.5, 0], 0.35, 0.27, h, 6);
    tube(m, snow, [k * 0.45, h + 0.22, 0], 0.27, 0, 0.44, 6);
  }
  return m.finish();
}
export function chair() {
  const m = new Model();
  m.box(ink, [0, 0.33, 0], [3.61, 0.39, 3.33], 0.14);
  m.box(pink, [0, 0.64, 0], [3.46, 0.36, 3.28], 0.16);
  m.box(honey, [0, 0.98, 1.43], [3.46, 0.9, 0.42], 0.18);
  for (const d of [-1, 1]) {
    m.rod(ink, [d * 1.66, 0.35, 0], [d * 1.14, 4.64, 0], 0.073);
    m.oval(honey, [d * 1.14, 4.64, 0], [0.26, 0.26, 0.26]);
  }
  // A narrow crossbar leaves all four animals visible from above.
  m.box(pink, [0, 4.18, 0], [2.77, 0.25, 0.36], 0.12);
  m.box(snow, [0, 4.32, 0], [2.77, 0.15, 0.38], 0.07);
  m.rod(pine, [-1.71, 1.37, -1.56], [1.71, 1.37, -1.56], 0.09);
  return m.finish();
}
