import * as T from 'three';
import { Sculpt, type Point } from '../player/sculpt';

const foam = '#fff9dc',
  coral = '#ff4f45',
  mint = '#00b7af',
  sun = '#ffbc27',
  ocean = '#02bace',
  teal = '#007e92',
  sand = '#f0a74c',
  berry = '#ff6795';
const palette = [coral, sun, mint, berry];
const tau = 2 * Math.PI;
export const chute = new T.CatmullRomCurve3(
  [
    [-11, 4.35, -12],
    [-10, 4.32, -14.5],
    [-5, 4.06, -14.3],
    [-3.4, 3.55, -10.8],
    [-4.5, 2.63, -7],
    [-8.75, 1.71, -3.87],
    [-10, 0.59, 1.5],
    [-10, 0.72, 3.9]
  ].map(([x, y, z]) => new T.Vector3(x, y, z))
);

// Bright lane markers on the slide double as optional slalom targets.
export const slidePearls = [
  [0.26, -0.75],
  [0.557, 0.75],
  [0.794, -0.75]
] as const;

export function slide() {
  const m = new Sculpt();
  // Distinct rounded lanes, rails and short foam streaks painted along the same spline used to move the animals.
  const strip = (offset: number, height: number, from = 0, to = 1, n = 36) => {
    const path: Point[] = [];
    for (let i = 0; i <= n; i++) {
      const u = from + ((to - from) * i) / n,
        p = chute.getPointAt(u),
        f = chute.getTangentAt(u);
      path.push([p.x + f.z * offset, p.y + height, p.z - f.x * offset]);
    }
    return path;
  };
  m.sweep(teal, strip(0, -0.196), [1.46, 1.46], 0.157, [0, 1, 0]);
  m.sweep('#47eefa', strip(0, -0.057), [1.317, 1.317], 0.135, [0, 1, 0]);
  for (const side of [-1, 1]) {
    const rail = strip(side * 1.39, 0.19);
    m.sweep(side === -1 ? coral : sun, rail, [0.2, 0.2], 1.61, [0, 1, 0]);
    m.oval(side === -1 ? coral : sun, rail[rail.length - 1], [0.204, 0.32, 0.204]);
    for (let j = 0; j < 7; j++) {
      const u = j / 7 + (side + 1) * 0.025;
      m.sweep('#e8ffff', strip(side * (j % 2 ? 0.58 : 0.78), 0.09, u, u + 0.069, 3), [0.012, 0.052, 0.014], 0.85, [0, 1, 0], 7);
    }
    for (const u of [0, 0.16, 0.29, 0.45, 0.56, 0.71, 0.815]) {
      const [x, y, z] = strip(side * 0.935, -0.17, u, u, 1)[0];
      m.sweep(
        '#078c9b',
        [
          [x, 0, z],
          [x, y, z]
        ],
        [0.16, 0.155]
      );
      m.oval(mint, [x, 0.138, z], [0.332, 0.184, 0.332]);
      m.oval(sun, [x, y - 0.353, z], [0.203, 0.107, 0.203]);
    }
    // Railings at the stairs.
    m.sweep(
      coral,
      [
        [side * 1.21 - 11, 0.12, -7.76],
        [side * 1.21 - 11, 1.36, -7.9],
        [side * 1.21 - 11, 5.51, -11.64],
        [side * 1.21 - 11, 5.52, -12.1],
        [side * 1.21 - 11, 4.58, -12.4]
      ],
      [0.105, 0.105]
    );
  }
  for (let i = 0; i < 10; i++) {
    const y = 0.32 + i * 0.439,
      z = -8 - i * 0.421;
    m.sweep(
      palette[i % 4],
      [
        [-12.22, y, z],
        [-9.78, y, z]
      ],
      [0.165, 0.165],
      1.84
    );
  }
  for (const [u, lane] of slidePearls) {
    const p = chute.getPointAt(u), f = chute.getTangentAt(u);
    const x = p.x + f.z * lane, z = p.z - f.x * lane;
    m.oval(sun, [x, p.y + 0.125, z], [0.49, 0.064, 0.49]);
    m.oval('#fde98b', [x, p.y + 0.61, z], [0.333, 0.333, 0.333]);
    m.oval('#fffef3', [x - 0.124, p.y + 0.791, z + 0.163], [0.118, 0.118, 0.118]);
  }
  // Candy-striped beach arch and star.
  for (const u of [0.21, 0.6]) {
    const p = chute.getPointAt(u),
      f = chute.getTangentAt(u);
    for (let j = 0; j < 7; j++) {
      const points = Array.from({ length: 4 }, (_, i): Point => {
        const a = (Math.PI * (j + i / 3)) / 7;
        return [p.x + 1.43 * Math.cos(a) * f.z, p.y + 0.17 + 2.99 * Math.sin(a), p.z - 1.43 * Math.cos(a) * f.x];
      });
      m.sweep(j % 2 ? foam : berry, points, [0.143, 0.143]);
    }
    m.star([p.x, p.y + 3.33, p.z], 0.493);
  }
  return m.finish();
}

export const palms = [
  [-17, -15, 1.24],
  [-14, -17, 0.84],
  [-18, -4.25, 1.04],
  [-16, 14, 1.13],
  [-5, 16, 0.91],
  [18, 10, 1.13],
  [19, -13, 1.13],
  [15, -15, 0.79],
  [4, -16, 1.16]
];
export function palm() {
  const s = new Sculpt();
  const points: Point[] = [
    [0, 0, 0],
    [0.09, 1, 0],
    [0.32, 2.4, 0.15],
    [0.675, 3.8, 0.244]
  ];
  s.sweep('#aa6234', points, [0.38, 0.29, 0.245, 0.201]);
  for (let j = 0; j < 7; j++) {
    const h = 0.32 + 0.463 * j;
    s.oval('#d58b41', [h * h * 0.035 + h * 0.044, h, h * 0.05], [0.372 - 0.034 * h, 0.136, 0.398 - 0.037 * h], [0, 0, -0.09], 10);
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 2.39,
      c = Math.cos(a),
      d = Math.sin(a),
      r = i % 2 ? 2.45 : 1.75,
      h = i % 2 ? 3.42 : 4.264;
    const point = (k: number, y: number): Point => [0.65 + r * c * k, y, 0.22 + r * d * k];
    s.sweep(
      ['#228d58', '#48b640', '#85d332'][i % 3],
      [point(0, 3.78), point(0.327, h + 0.84), point(0.79, h + 0.539), point(1, h - 0.07)],
      [0.085, 0.529, 0.434, 0.014],
      0.23,
      [0, 1, 0],
      8
    );
    if (i < 3) s.oval('#94421b', point(0.149, 3.581), [0.31, 0.37, 0.31], undefined, 10);
  }
  for (let i = 0; i < 7; i++) {
    const c = Math.cos(2.4 * i),
      d = Math.sin(2.4 * i);
    s.oval(i % 2 ? '#87c736' : '#46a951', [c * 0.47, 0.255, d * 0.47], [0.222, 0.589, 0.21], [0, -2.4 * i, 0.84], 8);
  }
  return s.finish();
}

function starfish(m: Sculpt, x: number, z: number, r: number, c: string) {
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5 + x;
    m.oval(c, [x + r * 0.41 * Math.sin(a), 0.067, z + r * 0.41 * Math.cos(a)], [0.205 * r, 0.092, 0.592 * r], [0, a, 0], 9);
  }
  m.oval(c, [x, 0.081, z], [r * 0.435, 0.137, r * 0.435], undefined, 10);
  for (let d of [-1, 1]) m.oval('#503053', [x + d * r * 0.158, 0.217, z + r * 0.05], [0.046, 0.026, 0.067], undefined, 8);
}
function parasol(m: Sculpt, x: number, z: number, c: string) {
  m.sweep(
    '#f6ebdf',
    [
      [x, 0.06, z],
      [x, 2.87, z]
    ],
    [0.096, 0.074]
  );
  for (let i = 0; i < 10; i++) {
    const a = (tau * i) / 10,
      point = (r: number, h: number): Point => [x + r * Math.cos(a), h, z + r * Math.sin(a)];
    m.sweep(
      i % 2 ? foam : c,
      [point(0, 3.01), point(0.79, 2.93), point(1.81, 2.36), point(1.93, 2.17)],
      [0.11, 0.279, 0.609, 0.514],
      0.25,
      [0, 1, 0],
      8
    );
  }
  m.oval(c, [x, 3.08, z], [0.184, 0.21, 0.184]);
}
export function beach() {
  const s = new Sculpt();
  // Pool rings and foamy curved edges.
  s.oval('#ffca65', [-10, 0, 8.5], [7.54, 0.09, 7.44], undefined, 34);
  s.oval('#fffcdf', [-10, 0.039, 8.5], [7.13, 0.089, 7.02], undefined, 38);
  s.oval('#75f1f0', [-10, 0.077, 8.5], [6.79, 0.084, 6.6], undefined, 40);
  s.oval('#38dce6', [-10, 0.107, 8.5], [6.18, 0.084, 5.95], undefined, 36);
  s.oval(ocean, [-10, 0.152, 8.5], [4.56, 0.061, 4.31], undefined, 34);
  for (let i = 0; i < 35; i++) {
    const a = i * 2.415,
      r = i % 3 === 0 ? 6.79 : 2.86 + (i % 4);
    s.oval(
      i % 5 ? '#c6fbf1' : '#fffbe8',
      [-10 + r * Math.cos(a), 0.218, 8.5 + r * 0.962 * Math.sin(a)],
      [i % 2 ? 0.233 : 0.498, 0.019, 0.069],
      [0, Math.sin(i) * 0.416, 0],
      8
    );
  }
  for (const [x, z, r] of palms) s.oval('#f4ba65', [x, 0.007, z], [r * 1.52, 0.045, r * 1.1], undefined, 10);
  parasol(s, 15, 7, berry);
  parasol(s, 7, 13, teal);
  parasol(s, 0.8, -15, coral);
  parasol(s, -18, -8, mint);
  for (let i = 0; i < 10; i++) starfish(s, 18 * Math.cos(2.46 * i), 16 * Math.sin(2.46 * i), 0.57 + (i % 3) * 0.116, palette[i % 4]);
  // Shells washed up along two arcs of sand.
  for (let i = 0; i < 61; i++) {
    const x = 18 * Math.cos(i * 0.853),
      z = 18 * Math.sin(i * 0.896);
    if ((x + 10) ** 2 + (z - 8.5) ** 2 < 53) continue;
    const c = [foam, '#f19563', '#ffb8a8', '#fff5dc'][i % 4];
    s.oval(c, [x, 0.035, z], [0.127, 0.074, 0.204], [0, i, 0], 8);
    if (i % 3 === 0) s.oval(foam, [x + 0.2, 0.038, z + 0.17], [0.09, 0.07, 0.109], undefined, 8);
  }
  // Spiral shell trail leading to the steps.
  for (let i = 0; i < 11; i++) {
    const d = i / 11;
    s.oval(
      foam,
      [-1.28 - 9.78 * d + 0.15 * (i % 2), 0.034, 1.9 - 9.24 * d + 0.72 * Math.sin(d * 3.14)],
      [0.213, 0.048, 0.29],
      [0, 0.645, 0],
      9
    );
  }
  return s.finish();
}

function turret(m: Sculpt, x: number, z: number, h: number, r: number, c: string) {
  m.sweep(
    sand,
    [
      [x, 0.04, z],
      [x, h, z]
    ],
    [r * 1.18, r]
  );
  m.sweep(
    '#ffcf70',
    [
      [x, h - 0.327, z],
      [x, h + 0.038, z]
    ],
    [r * 1.017, r * 1.135]
  );
  m.oval('#ffdf8a', [x, h, z], [r * 1.14, 0.097, r * 1.14]);
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8;
    m.oval(
      '#ffcf70',
      [x + 0.89 * r * Math.cos(a), h + 0.11, z + 0.89 * r * Math.sin(a)],
      [0.236 * r, 0.285 * r, 0.236 * r],
      undefined,
      8
    );
  }
  for (const d of [-1, 1])
    m.oval('#9a4a25', [x + d * 0.352 * r, h - 0.794, z + 0.941 * r], [0.107, 0.249, 0.087], [0, d * 0.241, 0], 9);
  m.sweep(
    foam,
    [
      [x, h, z],
      [x, h + 1.48, z]
    ],
    [0.058, 0.044]
  );
  m.sweep(
    c,
    [
      [x, h + 1.185, z],
      [x + 0.483, h + 1.171, z + 0.142],
      [x + 1.016, h + 1.074, z]
    ],
    [0.286, 0.206, 0.014],
    0.163
  );
  m.oval(sun, [x, h + 1.51, z], [0.099, 0.113, 0.099]);
}

export function sandcastle() {
  const base = new Sculpt();
  base.oval('#f3b551', [0, 0.051, 0], [4.296, 0.36, 3.029]);
  base.oval('#ffdb85', [0, 0.143, 0], [3.86, 0.42, 2.71]);
  turret(base, 0, -0.57, 2.597, 1.34, coral);
  base.oval('#cb7a3d', [0, 0.87, 0.79], [0.812, 1.041, 0.336]);
  base.oval('#733f44', [0, 0.824, 0.943], [0.626, 0.896, 0.309]);
  base.star([0, 2.03, 1.064], 0.33);
  const towers = palette.map((c, i) => {
    const m = new Sculpt(),
      x = i % 2 === 0 ? -1 : 1,
      back = i < 2;
    turret(m, x * (back ? 2.186 : 1.859), back ? -0.851 : 1.213, back ? 3.215 : 1.936, back ? 0.987 : 0.796, c);
    return m.finish();
  });
  return { base: base.finish(), towers };
}

export const buckets = [
  [4.591, 0.674],
  [11.68, 3.94],
  [13.17, -14.14],
  [5.386, -9]
];
export function pail(i: number) {
  const s = new Sculpt(),
    c = palette[i];
  s.sweep(
    c,
    [
      [0, 0.079, 0],
      [0, 0.91, 0]
    ],
    [0.433, 0.6]
  );
  s.oval(c, [0, 0.089, 0], [0.42, 0.099, 0.42]);
  s.oval(foam, [0, 0.911, 0], [0.657, 0.081, 0.657]);
  s.oval('#ffcf70', [0, 0.91, 0], [0.56, 0.179, 0.56]);
  s.sweep(
    '#ffe262',
    [
      [-0.572, 0.769, 0],
      [-0.43, 1.429, 0],
      [0, 1.589, 0],
      [0.43, 1.429, 0],
      [0.572, 0.769, 0]
    ],
    [0.057, 0.059]
  );
  s.star([0, 0.561, 0.553], 0.279);
  return s.finish();
}

export function buoy() {
  const s = new Sculpt();
  for (let i = 0; i < 8; i++) {
    const arc = Array.from({ length: 5 }, (_, k): Point => {
      const a = ((i + k / 4) * tau) / 8;
      return [1.052 * Math.cos(a), 0, 1.052 * Math.sin(a)];
    });
    s.sweep(i % 2 ? foam : coral, arc, [0.319, 0.319], 1, [0, 1, 0]);
  }
  return s.finish();
}

export function crab() {
  const s = new Sculpt();
  s.oval(coral, [0, 0.481, 0], [0.741, 0.407, 0.54]);
  s.oval('#ffba62', [0, 0.389, 0.25], [0.572, 0.238, 0.343]);
  for (const d of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const z = 0.275 * i - 0.292;
      s.sweep(
        '#f04a23',
        [
          [d * 0.408, 0.344, z],
          [d * 0.746, 0.371, z],
          [d * 0.911, 0.065, z]
        ],
        [0.118, 0.083, 0.051],
        1,
        [0, 0, 1],
        7
      );
    }
    s.sweep(
      coral,
      [
        [d * 0.446, 0.58, 0.211],
        [d * 0.902, 0.625, 0.371],
        [d * 1.013, 0.807, 0.454]
      ],
      [0.125, 0.089, 0.092]
    );
    s.oval(coral, [d * 1.084, 0.915, 0.442], [0.236, 0.309, 0.251], [0, 0, -0.415 * d]);
    for (const k of [-1, 1]) s.oval(coral, [d * 1.126 + 0.161 * k, 1.108, 0.43], [0.099, 0.203, 0.151], [0, 0, -0.504 * k]);
    s.oval(foam, [d * 0.266, 0.875, 0.194], [0.192, 0.234, 0.207]);
    s.oval('#332040', [d * 0.266, 0.929, 0.369], [0.089, 0.125, 0.061]);
    s.oval('#fff', [d * 0.266 - 0.029, 0.981, 0.424], [0.034, 0.037, 0.021], undefined, 8);
  }
  s.sweep(
    '#923030',
    [
      [-0.122, 0.451, 0.581],
      [0, 0.404, 0.601],
      [0.122, 0.451, 0.581]
    ],
    [0.028, 0.028]
  );
  return s.finish();
}

export function kite() {
  const s = new Sculpt();
  s.oval(berry, [0, 0, 0], [0.996, 0.996, 0.087], [0, 0, 0.785], 4);
  for (const d of [-1, 1]) {
    s.sweep(
      d < 0 ? mint : sun,
      [
        [0, -1.62, 0],
        [d * 0.498, 0.341, 0],
        [0, 1.394, 0]
      ],
      [0.036, 0.607, 0.029],
      0.106
    );
  }
  s.star([0, 0.31, 0.095], 0.44);
  s.sweep(
    '#af6936',
    [
      [0, -1.61, 0],
      [0.37, -2.14, 0.21],
      [0.241, -2.867, 0.08],
      [0.76, -3.529, 0.01]
    ],
    [0.043, 0.038]
  );
  for (let i = 0; i < 3; i++)
    for (const d of [-1, 1])
      s.oval(palette[i], [d * 0.157 + (i === 2 ? 0.527 : 0.314), -2.05 - i * 0.565, 0.187], [0.214, 0.124, 0.087], [0, 0, d * 0.287]);
  return s.finish();
}
