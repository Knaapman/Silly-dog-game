import { Sculpt, type Point } from '../player/sculpt';

const snow = '#ffffff',
  navy = '#33345c',
  gold = '#ffca28',
  coral = '#f64156';
const spruce = ['#1a8091', '#369ca1', '#52bcc7'];

export const bells: Point[] = [
  [7, 1.3, -8],
  [4.4, 1.3, -0.25],
  [9.6, 1.3, 7.5]
];
export const balls: Point[] = [
  [-4, 0.66, -1.3],
  [-11.3, 0.66, -2.4],
  [-7, 0.66, -7.3]
];

export const marshmallows: Point[] = [
  [-12.3, 1.31, -10],
  [-8.6, 1.31, -11.6],
  [-4.9, 1.31, -8.92]
];
export function landscape() {
  const g = new Sculpt();
  for (let i = 0; i < 37; i++) {
    const side = i % 2 === 0;
    const x = side ? (i % 4 ? 1 : -1) * 23.35 : -20 + 2.25 * (i % 19);
    const z = side ? -19 + 2.2 * (Math.floor(i / 2) % 18) : i % 4 === 1 ? -23.45 : 24.5;
    const m = 1.14 + 0.24 * Math.cos(i * 14);
    g.oval(i % 3 ? '#d8f6ff' : '#bde6fe', [x, 0.16, z], [3.3, 1.08 * m, 3.8], undefined, 9);
    if (z > 15 || i % 5 === 0) continue;
    const h = m * (3.7 + 0.7 * (i % 4));
    for (let k = 0; k < 3; k++) {
      const y = 0.5 + k * h * 0.226,
        r = m * (1.9 - 0.33 * k);
      g.sweep(
        spruce[k],
        [
          [x, y, z],
          [x, y + 0.42, z],
          [x, y + h * 0.54, z]
        ],
        [r * 0.9, r, 0.08],
        1,
        undefined,
        10
      );
      g.sweep(
        snow,
        [
          [x, y + 0.51, z],
          [x, y + 0.72, z],
          [x, y + h * 0.6, z]
        ],
        [r * 0.84, r * 0.9, 0.09],
        1,
        undefined,
        10
      );
    }
    if (i % 3 === 0) {
      g.star([x, h * 1.04 + 0.76, z], 0.45);
      for (let j = 0; j < 5; j++) {
        const a = 1.16 * (j - 2),
          r = m * (1.72 - 0.3 * (j % 3));
        g.oval(
          [coral, gold, '#a06cee'][j % 3],
          [x + Math.sin(a) * r, 1.01 + (j % 3) * h * 0.226, z + Math.cos(a) * r],
          [0.23, 0.26, 0.23],
          undefined,
          8
        );
      }
    }
  }
  for (let i = 0; i < 9; i++) {
    const x = -29 + 7 * i,
      h = 9 + 4 * Math.sin(i * 18),
      z = -25 - 3 * (i % 2);
    g.sweep(
      '#92b7ed',
      [
        [x, 0, z],
        [x, h * 0.55, z],
        [x, h, z]
      ],
      [7, 4, 0.2],
      1,
      undefined,
      8
    );
    g.sweep(
      '#ecfaff',
      [
        [x, h * 0.65, z],
        [x, h * 0.76, z],
        [x, h + 0.35, z]
      ],
      [3.6, 2.9, 0.05],
      1,
      undefined,
      8
    );
  }
  // Frozen lake, tracks and the peppermint slalom poles.
  g.oval('#8bd9f4', [7, -0.02, 0], [8.65, 0.058, 17.4], undefined, 44);
  g.oval('#98eaff', [7, 0, 0], [8.2, 0.049, 17], undefined, 46);
  for (let i = -1; i <= 1; i += 2) {
    for (let j = 0; j < 14; j++) {
      const x = 7 + i * (5.14 + Math.sin(j * 0.7) * 0.4),
        z = -13 + j * 2;
      g.oval(j % 2 ? snow : '#ff5d70', [x, 0.04, z], [0.34, 0.33, 1.15], undefined, 10);
      if (j % 3 === 0) {
        g.sweep(
          '#5d4d70',
          [
            [x, 0, z],
            [x, 1.65, z]
          ],
          [0.071, 0.071]
        );
        g.oval(gold, [x, 1.72, z], [0.155, 0.155, 0.155], undefined, 8);
        g.sweep(
          j % 2 ? coral : '#2784eb',
          [
            [x, 1.29, z],
            [x + i * 0.68, 1.39, z],
            [x + i * 1.17, 1.29, z]
          ],
          [0.33, 0.29, 0.03],
          0.15
        );
      }
    }
    const x = 7 + i * 0.89;
    g.sweep(
      '#c2ffff',
      [
        [x, 0.055, -13],
        [x, 0.055, 0],
        [x, 0.055, 13]
      ],
      [0.07, 0.07, 0.07],
      0.02,
      [0, 1, 0]
    );
  }
  for (let j = 0; j < 7; j++) {
    const x = 7 + Math.sin(j * 1.72) * 3.3,
      z = -11 + 3.45 * j;
    g.oval('#d3ffff', [x, 0.05, z], [0.89, 0.008, 0.14], undefined, 8);
    g.oval('#d3ffff', [x + 0.83, 0.05, z + 0.36], [0.48, 0.008, 0.09], undefined, 8);
  }
  // Snowman garden
  g.oval('#b4daff', [-8, 0, -4], [5.3, 0.04, 5.25], undefined, 32);
  g.oval('#d9faff', [-8, 0.04, -4], [5.08, 0.04, 5], undefined, 32);
  for (const [x, , z] of balls) {
    for (const a of [0.28, 0.5, 0.72]) {
      g.oval('#89c7ef', [x + (-8 - x) * a, 0.09, z + (-4 - z) * a], [0.132, 0.045, 0.132], undefined, 8);
    }
  }
  // Three iced gingerbread trampolines, one for each note of the chord.
  marshmallows.forEach(([x, y, z], j) => {
    g.oval('#9edbff', [x, 0, z], [1.73, 0.18, 1.64], undefined, 12);
    g.sweep(
      '#c6734e',
      [
        [x, 0.01, z],
        [x, 0.5, z],
        [x, 0.94, z]
      ],
      [1.16, 1.3, 1.2],
      1,
      undefined,
      18
    );
    g.oval([coral, '#8a61e9', '#ffaf16'][j], [x, 0.85, z], [1.46, 0.32, 1.44], undefined, 16);
    g.oval(snow, [x, 1.04, z], [1.35, 0.29, 1.34], undefined, 16);
    for (const k of [-1, 1]) {
      g.oval(navy, [x + k * 0.47, 0.52, z + 1.18], [0.102, 0.125, 0.09], undefined, 8);
      g.oval('#ff858f', [x + k * 0.71, 0.35, z + 1.026], [0.14, 0.074, 0.11], undefined, 8);
    }
    g.sweep(
      navy,
      [
        [x - 0.17, 0.41, z + 1.28],
        [x, 0.32, z + 1.29],
        [x + 0.17, 0.41, z + 1.28]
      ],
      [0.031, 0.034, 0.031]
    );
    for (let i = 0; i < 7; i++) {
      const a = i * 0.89;
      g.oval(
        [coral, '#8a61e9', gold, '#2aba99'][i % 4],
        [x + 0.78 * Math.cos(a), y - 0.03, z + 0.8 * Math.sin(a)],
        [0.175, 0.07, 0.07],
        [0, a, 0],
        7
      );
    }
  });
  // String lights over the tow end, well behind the riders' silhouettes.
  for (const x of [1.4, 12.6]) {
    g.sweep(
      '#8b5072',
      [
        [x, 0, -16],
        [x, 4.7, -16]
      ],
      [0.16, 0.12]
    );
    g.star([x, 4.86, -16], 0.53);
    for (let i = 0; i < 6; i++) g.oval(snow, [x, 0.4 + i * 0.69, -16], [0.208, 0.216, 0.2], [0, 0, 0.7], 8);
  }
  g.sweep(
    '#374263',
    [
      [1.4, 4.5, -16],
      [7, 3.54, -16],
      [12.6, 4.5, -16]
    ],
    [0.046, 0.043, 0.046]
  );
  for (let i = -5; i <= 5; i++) {
    const x = 7 + i * 0.95,
      y = 3.54 + 0.96 * ((i * 0.95) / 5.6) ** 2;
    g.oval('#373352', [x, y - 0.08, -16], [0.103, 0.14, 0.103], undefined, 8);
    g.oval([gold, coral, '#40e6b5', '#9064ff'][Math.abs(i) % 4], [x, y - 0.32, -16], [0.21, 0.29, 0.21], undefined, 10);
    g.oval(snow, [x - 0.066, y - 0.24, -15.816], [0.056, 0.056, 0.056], undefined, 7);
  }
  // Ice fishing holes where rosy-cheeked puffins peek out.
  for (let i = 0; i < 5; i++) {
    const x = -15.2 + i * 3,
      z = 7.6 + 1.36 * Math.sin(i * 2);
    g.oval('#b7e7fa', [x, 0, z], [1.64, 0.12, 1.4]);
    g.oval('#53c8f5', [x, 0.035, z], [1.43, 0.14, 1.17]);
    g.oval('#348bd6', [x, 0.08, z], [1.1, 0.14, 0.95]);
  }
  return g.finish();
}

export function chick() {
  const g = new Sculpt();
  g.oval(navy, [0, 0.64, 0], [0.7, 0.92, 0.6]);
  g.oval(snow, [0, 0.57, 0.29], [0.57, 0.65, 0.41]);
  for (const k of [-1, 1]) {
    g.oval(navy, [k * 0.72, 0.51, 0.02], [0.2, 0.44, 0.28], [0, 0, k * 0.73]);
    g.oval(snow, [k * 0.21, 1, 0.29], [0.34, 0.37, 0.31]);
    g.oval(navy, [k * 0.226, 1, 0.59], [0.092, 0.123, 0.062]);
    g.oval(snow, [k * 0.226 + 0.02, 1.05, 0.635], [0.035, 0.035, 0.038], undefined, 7);
    g.oval('#fc8e99', [k * 0.365, 0.812, 0.53], [0.112, 0.069, 0.056]);
  }
  g.oval('#ff8c17', [0, 0.83, 0.68], [0.172, 0.092, 0.183]);
  g.oval(gold, [0, 1.49, 0], [0.47, 0.26, 0.44]);
  g.oval(coral, [0, 1.79, 0], [0.18, 0.18, 0.18]);
  return g.finish();
}

export function layer(index: number) {
  const g = new Sculpt();
  const r = [1.32, 1.07, 0.886][index];
  g.oval(snow, [0, 0, 0], [r, r * 0.94, r], undefined, 24);
  if (index < 2) g.oval(navy, [0, 0.03, r], [0.11, 0.12, 0.08]);
  if (index === 1) {
    for (const k of [-1, 1]) {
      g.sweep(
        '#995333',
        [
          [k * 0.76, 0.05, 0],
          [k * 1.56, 0.36, 0],
          [k * 1.9, 0.76, 0]
        ],
        [0.11, 0.09, 0.04]
      );
      g.sweep(
        '#995333',
        [
          [k * 1.56, 0.36, 0],
          [k * 1.99, 0.44, 0]
        ],
        [0.085, 0.06]
      );
    }
    g.oval(coral, [0, 0.74, 0], [1, 0.239, 1]);
    g.sweep(
      coral,
      [
        [0.42, 0.8, 0.67],
        [0.52, 0.36, 0.91],
        [0.74, -0.08, 0.82]
      ],
      [0.232, 0.244, 0.22],
      0.39
    );
    g.oval(gold, [0.7, 0.08, 0.91], [0.223, 0.083, 0.101]);
  }
  if (index === 2) {
    for (const k of [-1, 1]) {
      g.oval(navy, [k * 0.337, 0.093, 0.805], [0.091, 0.126, 0.055]);
      g.oval('#ffa2a7', [k * 0.514, -0.109, 0.71], [0.16, 0.093, 0.07], [0, k * 0.58, 0]);
    }
    g.sweep(
      navy,
      [
        [-0.27, -0.23, 0.8],
        [0, -0.339, 0.814],
        [0.27, -0.23, 0.8]
      ],
      [0.033, 0.042, 0.033]
    );
    g.sweep(
      '#ff8a23',
      [
        [0, 0, 0.8],
        [0.082, -0.02, 1.2],
        [0.22, 0.04, 1.59]
      ],
      [0.175, 0.113, 0.008],
      1,
      [0, 1, 0]
    );
    g.oval('#795be4', [0, 0.69, 0], [0.98, 0.134, 0.98]);
    g.sweep(
      '#6442bd',
      [
        [0, 0.69, 0],
        [-0.046, 1.07, 0],
        [-0.165, 1.48, 0]
      ],
      [0.608, 0.64, 0.706]
    );
    g.oval(gold, [0, 0.91, 0], [0.665, 0.123, 0.665]);
    g.star([-0.016, 1.198, 0.652], 0.201);
  }
  return g.finish();
}

export function sled() {
  const g = new Sculpt();
  for (const k of [-1, 1]) {
    g.sweep(
      coral,
      [
        [k * 1.04, 0.24, -1.48],
        [k * 1.04, 0.24, 0.82],
        [k * 1.04, 0.37, 1.61],
        [k * 1.04, 0.72, 1.82],
        [k * 1.04, 0.95, 1.63]
      ],
      [0.139, 0.165, 0.149, 0.106, 0.067],
      1,
      [1, 0, 0]
    );
    g.oval(gold, [k * 1.04, 0.972, 1.63], [0.18, 0.19, 0.18]);
  }
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.563;
    g.sweep(
      i % 2 ? '#f69d43' : '#ffce65',
      [
        [x, 0.52, -1.34],
        [x, 0.52, 0.79],
        [x, 0.59, 1.24]
      ],
      [0.29, 0.29, 0.29],
      0.52,
      [0, 1, 0]
    );
  }
  g.oval(coral, [0, 0.76, 1.33], [1.166, 0.35, 0.15]);
  g.star([0, 0.81, 1.51], 0.274);
  return g.finish();
}

export function bell() {
  const g = new Sculpt();
  g.oval('#d07616', [0, -0.55, 0], [0.19, 0.228, 0.19]);
  g.sweep(
    gold,
    [
      [0, -0.4, 0],
      [0, -0.15, 0],
      [0, 0.24, 0],
      [0, 0.45, 0]
    ],
    [0.58, 0.44, 0.405, 0.095]
  );
  g.oval('#fff17e', [0, -0.4, 0], [0.66, 0.111, 0.66]);
  g.oval(coral, [-0.22, 0.44, 0], [0.274, 0.137, 0.147], [0, 0, -0.38]);
  g.oval(coral, [0.22, 0.44, 0], [0.274, 0.137, 0.147], [0, 0, 0.38]);
  g.oval('#fffacf', [-0.176, 0.12, 0.345], [0.049, 0.132, 0.066], [0, 0, -0.24]);
  return g.finish();
}
