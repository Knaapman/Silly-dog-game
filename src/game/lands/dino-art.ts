import { Sculpt, type Point } from '../player/sculpt';
import { seededRandom } from '../clock';

const tau = Math.PI * 2;
const jade = '#2bc5ae',
  mint = '#99eeae',
  pink = '#ff8794',
  ink = '#352344',
  honey = '#ffbf37',
  cream = '#fff5c8';
const sides = [-1, 1];

export function torso() {
  const s = new Sculpt();
  s.oval(jade, [0, 1.42, 0], [1.51, 1.13, 2.1], undefined, 24);
  s.oval(mint, [0, 1.09, 0.15], [1.43, 0.86, 1.9]);
  s.sweep(
    jade,
    [
      [0, 1.45, -1],
      [0, 1.37, -2],
      [0.16, 1.03, -3.3],
      [0.22, 1.48, -4.15]
    ],
    [1.04, 0.74, 0.36, 0.065],
    1,
    [1, 0, 0]
  );
  for (let i = 0; i < 5; i++) {
    s.oval(
      i % 2 ? honey : '#ff7653',
      [0.04 * i, 2.04 - 0.16 * i + Math.max(0, i - 3) * 0.36, -1.96 - i * 0.47],
      [0.13, 0.37 - 0.033 * i, 0.29],
      [-0.44, 0, 0],
      9
    );
  }
  for (const k of sides) {
    for (let i = 0; i < 4; i++)
      s.oval(
        mint,
        [k * (1.38 - Math.abs(i - 1) * 0.067), 1.68 + 0.18 * (i % 2), -0.97 + i * 0.53],
        [0.105, i % 2 ? 0.13 : 0.2, 0.19],
        undefined,
        9
      );
  }
  // Cushioned howdah, with two pairs of seats.
  s.oval('#dc5355', [0, 2.34, -0.24], [1.64, 0.37, 1.97]);
  s.oval(honey, [0, 2.51, -0.24], [1.66, 0.27, 1.93]);
  for (const x of sides) for (const z of sides) s.oval('#a6446b', [x * 0.73, 2.675, z * 0.79 - 0.24], [0.69, 0.14, 0.71]);
  return s.finish();
}

export function head() {
  const s = new Sculpt();
  s.oval('#178883', [0, 0.36, -0.55], [1.53, 1.36, 0.41], [-0.1, 0, 0], 22);
  for (let i = 0; i < 11; i++) {
    const a = -1.95 + i * 0.39;
    s.oval(honey, [1.34 * Math.sin(a), 0.33 + 1.24 * Math.cos(a), -0.56], [0.34, 0.36, 0.23], undefined, 11);
    s.oval('#46ddc2', [1.18 * Math.sin(a), 0.31 + 1.12 * Math.cos(a), -0.36], [0.35, 0.34, 0.22], undefined, 11);
  }
  s.oval(jade, [0, 0.09, 0], [1.21, 1, 0.91], undefined, 24, 0.24);
  for (const k of sides) {
    s.sweep(
      cream,
      [
        [k * 0.68, 0.66, 0.28],
        [k * 0.82, 1.12, 0.62],
        [k * 0.93, 1.47, 0.86]
      ],
      [0.222, 0.143, 0.01]
    );
    s.oval(cream, [k * 0.65, 0.23, 0.69], [0.334, 0.387, 0.154], [0, k * 0.46, 0]);
    s.oval(ink, [k * 0.64, 0.22, 0.78], [0.244, 0.316, 0.142], [0, k * 0.46, 0]);
    s.oval('#fff', [k * 0.64 - 0.045, 0.355, 0.901], [0.091, 0.095, 0.044], undefined, 10);
    s.oval('#8effeb', [k * 0.65 + 0.073, 0.082, 0.902], [0.037, 0.041, 0.03], undefined, 8);
    s.oval(pink, [k * 0.928, -0.092, 0.538], [0.22, 0.11, 0.08], [0, k * 0.6, 0], 10);
    s.oval('#126163', [k * 0.68, 0.732, 0.548], [0.16, 0.048, 0.045], [0, k * 0.4, k * 0.2], 10);
  }
  s.oval(mint, [0, -0.32, 0.71], [0.86, 0.572, 0.678], undefined, 22);
  s.oval(cream, [0, 0.225, 0.973], [0.14, 0.244, 0.16], [0.27, 0, 0], 12);
  for (const k of sides) s.oval('#246568', [0.276 * k, -0.152, 1.316], [0.092, 0.067, 0.041], undefined, 9);
  s.oval(ink, [0, -0.497, 1.326], [0.264, 0.178, 0.065]);
  s.oval('#fa676f', [0, -0.566, 1.375], [0.173, 0.073, 0.035]);
  return s.finish();
}

export function leg() {
  const s = new Sculpt();
  s.oval('#22ae9f', [0, -0.4, 0], [0.442, 0.8, 0.485]);
  s.oval(jade, [0, -0.948, 0.04], [0.476, 0.304, 0.535]);
  for (const k of [-1, 0, 1]) s.oval(cream, [k * 0.21, -1.056, 0.49 - k * k * 0.071], [0.096, 0.097, 0.113], undefined, 8);
  return s.finish();
}

export const colours = ['#ff6791', '#ff9136', '#9758fc'];
export const blooms = [
  [-13, 6],
  [0, -10],
  [13, 6]
];
export function flower(col: string) {
  const s = new Sculpt();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * tau;
    s.oval(col, [0.83 * Math.sin(a), 0.83 * Math.cos(a), 0], [0.384, 0.62, 0.23], [0, 0, -a], 12);
  }
  s.oval(honey, [0, 0, 0.074], [0.665, 0.665, 0.382]);
  s.star([0, 0, 0.462], 0.442);
  return s.finish();
}
export function egg(col: string) {
  const s = new Sculpt();
  s.oval(cream, [0, 0.8, 0], [0.698, 0.89, 0.698], undefined, 20, 0.36);
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10,
      upper = i % 2 === 0;
    const r = upper ? 0.53 : 0.68;
    s.oval(col, [Math.sin(a) * r, upper ? 1.26 : 0.63, Math.cos(a) * r], [0.18, 0.19, 0.094], [upper ? -0.61 : 0.16, a, 0], 10);
  }
  s.oval(col, [0, 1.67, 0], [0.216, 0.066, 0.216]);
  return s.finish();
}

export const nestX = -6,
  nestZ = -5;
export const eggs = [
  [0, 0],
  [-1.68, 0.7],
  [1.68, 0.7],
  [0, -1.68]
];
export function nest() {
  const s = new Sculpt();
  s.oval('#d69253', [nestX, 0.01, nestZ], [3.3, 0.32, 3]);
  s.oval('#ffcc59', [nestX, 0.22, nestZ], [2.82, 0.18, 2.59]);
  for (let i = 0; i < 23; i++) {
    const a = (tau * i) / 23;
    s.oval(
      i % 3 ? '#ac5725' : '#de8943',
      [nestX + 3 * Math.sin(a), 0.31 + 0.046 * (i % 2), nestZ + 2.55 * Math.cos(a)],
      [0.91, 0.222, 0.193],
      [0, a, 0.15],
      9
    );
    s.oval(
      i % 2 ? '#64b928' : '#27ad62',
      [nestX + 3.36 * Math.sin(a), 0.256, nestZ + 2.92 * Math.cos(a)],
      [0.38, 0.13, 0.74],
      [-0.32, a, 0],
      8
    );
  }
  return s.finish();
}

function palm(s: Sculpt, x: number, z: number, r: number) {
  s.sweep(
    '#a8623a',
    [
      [x, 0, z],
      [x + 0.26 * r, 1.66 * r, z],
      [x, 3.54 * r, z]
    ],
    [0.445 * r, 0.303 * r, 0.37 * r],
    1,
    [0, 0, 1],
    9
  );
  for (let i = 0; i < 9; i++) {
    const a = (tau * i) / 9;
    const tip = i % 2 === 0;
    const p = (d: number, h: number): Point => [x + Math.sin(a) * d * r, h * r, z + Math.cos(a) * d * r];
    s.sweep(
      tip ? '#8edd40' : '#1da976',
      [p(0, 3.45), p(0.9, tip ? 4.38 : 3.98), p(1.7, tip ? 4.36 : 3.67), p(2.4, tip ? 3.77 : 2.6)],
      [0.081 * r, 0.644 * r, 0.517 * r, 0.012 * r],
      0.22,
      [Math.sin(a), 0, Math.cos(a)],
      7
    );
  }
  for (const k of sides) s.oval('#e98531', [x + k * 0.309 * r, r * 3.27, z + 0.36 * r], [0.36 * r, 0.445 * r, 0.36 * r], undefined, 9);
}
export function cliffs() {
  const s = new Sculpt(),
    rand = seededRandom(735);
  for (let i = 0; i < 16; i++) {
    const x = i * 3.2 - 24,
      h = 3 + rand() * 5;
    s.oval(i % 2 ? '#5ea384' : '#319d8e', [x, 0, -24], [3.5, h, 3.95], undefined, 11);
    s.oval('#7ec442', [x, h * 0.75, -24], [2.592, h * 0.33, 3], undefined, 10);
    for (const k of sides) s.oval(i % 2 ? '#2aa685' : '#5cb85b', [24 * k, 0, x], [3, 1 + rand() * 3, 3.6], undefined, 9);
    if (i % 2 === 0) for (const k of sides) palm(s, 21.5 * k, x, rand() * 0.45 + 0.78);
  }
  for (const i of [-17, -10, -6, 6, 11, 18]) palm(s, i, -20.4, rand() * 0.65 + 1);
  // A sherbet volcano with a dripping, peach-coloured rim.
  s.sweep(
    '#986051',
    [
      [0, -0.14, -18],
      [0, 2, -18],
      [0, 4.2, -18],
      [0, 6.43, -18]
    ],
    [6.36, 4.4, 3.15, 2.4],
    1,
    [1, 0, 0],
    20
  );
  s.oval('#ff8545', [0, 6.36, -18], [2.56, 0.54, 2.56]);
  s.oval('#ffd266', [0, 6.66, -18], [2.25, 0.285, 2.25]);
  s.oval('#d34231', [0, 6.88, -18], [1.63, 0.118, 1.63]);
  for (let i = 0; i < 19; i++) {
    const a = (tau * i) / 19,
      h = 4.57 + rand() * 1.38;
    s.oval(
      '#ff8545',
      [Math.sin(a) * 2.617, (h + 6.32) / 2, Math.cos(a) * 2.617 - 18],
      [0.447, (6.78 - h) / 2, 0.327],
      [0.34, -a, 0],
      9
    );
  }
  for (const k of sides) {
    s.oval(ink, [k * 1.35, 3.78, -15.006], [0.336, 0.534, 0.207], undefined, 12);
    s.oval('#fffbd4', [k * 1.35 - 0.045, 3.94, -14.825], [0.115, 0.143, 0.074], undefined, 9);
    s.oval(pink, [k * 2.03, 3.37, -15.063], [0.49, 0.227, 0.162], [0, k * 0.6, 0], 9);
  }
  s.sweep(
    ink,
    [
      [-0.56, 3.41, -14.44],
      [0, 3.19, -14.23],
      [0.56, 3.41, -14.44]
    ],
    [0.104, 0.094, 0.1]
  );
  return s.finish();
}

export function glade() {
  const s = new Sculpt(),
    rand = seededRandom(617);
  for (const [x, z] of blooms) {
    s.oval('#62bb63', [x, 0.025, z], [2.68, 0.072, 2.68]);
    for (let j = 0; j < 7; j++) {
      const a = (tau * j) / 7;
      s.oval(j % 2 ? '#a1e34d' : '#3aa861', [x + Math.sin(a), 0.194, z + Math.cos(a)], [0.55, 0.092, 1.2], [-0.17, a, 0], 9);
    }
  }
  // Sandy trails connect play spots. The tracks lead back to the flowers.
  const trail = Array.from({ length: 25 }, (_, i): Point => {
    const a = (tau * i) / 24;
    return [13 * Math.sin(a), 0.007, 1 - 11 * Math.cos(a)];
  });
  s.sweep('#ead380', trail, [1.32, 1.32], 0.013, [0, 1, 0], 8);
  s.sweep(
    '#f6df92',
    [
      [-6, 0.008, -4.1],
      [-4, 0.008, -0.6],
      [0, 0.008, 2.4],
      [4, 0.008, 0.9],
      [6, 0.008, -4]
    ],
    [1.44, 1.21, 1.62, 1.22, 1.37],
    0.016,
    [0, 1, 0],
    8
  );
  s.oval('#f6df92', [0, 0.023, 2.96], [2.43, 0.019, 2.31], undefined, 20);
  for (const k of sides) {
    for (let i = 0; i < 4; i++) {
      const x = k * (3.92 + i * 1.1),
        z = 5.1 + Math.sin(i * 1.73 + k) * 1.25;
      s.oval('#89c74c', [x, 0.007, z], [0.62, 0.043, 0.48], undefined, 8);
      for (let j = 0; j < 4; j++) {
        const angle = (tau * j) / 4;
        s.oval(
          i % 2 ? '#fffad1' : '#ff9193',
          [x + 0.143 * Math.cos(angle), 0.114, z + 0.143 * Math.sin(angle)],
          [0.122, 0.095, 0.122],
          undefined,
          7
        );
      }
      s.oval(honey, [x, 0.144, z], [0.119, 0.12, 0.12], undefined, 7);
    }
  }
  for (let i = 0; i < 38; i++) {
    const a = (tau * i) / 38,
      x = Math.sin(a) * (13 + 0.37 * (i % 2)),
      z = 1 - Math.cos(a) * (11 + 0.37 * (i % 2));
    if (blooms.some(([bx, bz]) => Math.hypot(x - bx, z - bz) < 2.9)) continue;
    s.oval('#caaa62', [x, 0.037, z], [0.266, 0.04, 0.377], [0, -a, 0], 8);
    for (const k of [-1, 0, 1])
      s.oval(
        '#caaa62',
        [x + 0.316 * Math.cos(a) + 0.21 * k * Math.sin(a), 0.038, z + 0.316 * Math.sin(a) - 0.21 * k * Math.cos(a)],
        [0.109, 0.04, 0.088],
        undefined,
        7
      );
  }
  for (let i = 0; i < 48; i++) {
    const a = (tau * i) / 48,
      x = 18 * Math.sin(a),
      z = 18 * Math.cos(a);
    if (Math.abs(x) < 4 || (Math.abs(x) < 5 && z > 13)) continue;
    const r = 0.68 + rand() * 0.87;
    s.oval(i % 2 ? '#518d53' : '#369477', [x, 0.019, z], [r, 0.27, r * 0.73], undefined, 8);
    for (let j = -1; j < 2; j++)
      s.oval(
        ['#a1d843', '#3fb454', '#5dc96b'][j + 1],
        [x + j * 0.39 * r, 0.371 * r, z],
        [0.301 * r, (j ? 0.675 : 0.946) * r, 0.21 * r],
        [0.32, j, -j * 0.76],
        7
      );
  }
  for (let i = 0; i < 36; i++) {
    const x = rand() * 30 - 15,
      z = rand() * 25 - 12;
    if (Math.abs(x) < 3 || Math.hypot(x + 6, z + 5) < 3.8) continue;
    for (const k of sides) s.oval('#58aa36', [x + k * 0.122, 0.12, z], [0.083, 0.252, 0.098], [0, 0, -k * 0.68], 7);
    if (i % 2) s.oval(i % 3 ? '#fff16e' : pink, [x, 0.353, z], [0.155, 0.171, 0.155], undefined, 7);
  }
  return s.finish();
}
