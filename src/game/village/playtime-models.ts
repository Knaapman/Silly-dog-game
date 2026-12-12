import { Sculpt, type Point } from '../player/sculpt';

const tau = Math.PI * 2;
const cream = '#fff6db',
  red = '#fd5144',
  gold = '#ffbf2c',
  teal = '#17b8a4',
  ink = '#342345';

// A shared shape for the pond family and the eventual visitor at the button.
export function mallard(crowned = false) {
  const d = new Sculpt();
  d.oval('#ffb224', [0, 0.38, -0.18], [0.48, 0.36, 0.57]);
  d.oval('#ffdc43', [0, 0.79, 0.16], [0.5, 0.47, 0.45], [0, 0, 0], 20, 0.45);
  d.oval('#ff8038', [0, 0.67, 0.59], [0.225, 0.075, 0.18]);
  d.oval('#f96028', [0, 0.62, 0.56], [0.165, 0.055, 0.14]);
  for (const k of [-1, 1]) {
    d.oval('#ffd645', [k * 0.405, 0.44, -0.21], [0.13, 0.185, 0.33], [-0.26, 0, 0]);
    d.oval(ink, [k * 0.205, 0.83, 0.57], [0.077, 0.104, 0.05]);
    d.oval('#ffffff', [k * 0.205 - 0.018, 0.874, 0.61], [0.027, 0.03, 0.015], undefined, 8);
    d.oval('#ff934b', [k * 0.307, 0.66, 0.505], [0.08, 0.042, 0.034], [0, k * 0.46, 0], 10);
    d.oval('#fa832c', [k * 0.185, 0.08, 0.04], [0.15, 0.077, 0.205]);
  }
  if (crowned) {
    d.oval('#ed741e', [0, 1.22, 0.12], [0.29, 0.109, 0.27]);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * tau;
      const tip: Point = [0.28 * Math.sin(a), 1.47, 0.12 + 0.28 * Math.cos(a)];
      d.sweep(gold, [[0.16 * Math.sin(a), 1.22, 0.12 + 0.16 * Math.cos(a)], tip], [0.16, 0.025], 0.65);
      d.oval('#ffe76a', tip, [0.049, 0.049, 0.049], undefined, 10);
    }
    d.oval('#04cac7', [0, 1.28, 0.376], [0.071, 0.082, 0.048]);
  } else {
    d.oval('#ffc327', [0.03, 1.24, 0.14], [0.085, 0.14, 0.08], [-0.4, 0, -0.7]);
    d.oval('#ffe54d', [-0.08, 1.24, 0.14], [0.077, 0.11, 0.08], [-0.4, 0, 0.25]);
  }
  return d.finish();
}

export function reedsAndPads() {
  const p = new Sculpt();
  p.oval('#efd18d', [0, -0.02, 0], [6.28, 0.08, 4.27], undefined, 48);
  p.oval('#82f1e2', [0, 0, 0], [6.05, 0.095, 4.02], undefined, 48);
  p.oval((x, _, z) => (Math.hypot(x / 5.6, z / 3.6) > 0.87 ? '#52dfd6' : '#30c6e4'), [0, 0.065, 0], [5.87, 0.074, 3.8], undefined, 48);
  for (const [x, z, r] of [
    [-4, -1, 0.71],
    [-3.4, 0.15, 0.35],
    [3.3, 1.45, 0.65],
    [4.12, 0.52, 0.45],
    [0.8, -2.62, 0.49]
  ]) {
    p.oval('#148b8a', [x, 0.146, z], [r, 0.04, r]);
    p.oval('#75c835', [x, 0.188, z], [r, 0.052, r]);
    if (r < 0.6) continue;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * tau;
      p.oval(
        i % 2 ? '#ff8dac' : '#ffcfd2',
        [x + 0.16 * Math.sin(a), 0.31, z + 0.16 * Math.cos(a)],
        [0.115, 0.115, 0.22],
        [0, a, 0],
        10
      );
    }
    p.oval('#ffba28', [x, 0.38, z], [0.144, 0.128, 0.144], undefined, 10);
  }
  for (const a of [0.04, 0.35, 1.99, 2.1, 2.9, 3.46, 4.35, 5.75]) {
    const x = 6 * Math.cos(a),
      z = 4 * Math.sin(a);
    p.oval('#bcac95', [x, 0.06, z], [0.32, 0.19, 0.3], undefined, 9);
    p.oval('#edd6bc', [x + 0.38, 0.055, z + 0.16], [0.23, 0.14, 0.18], undefined, 9);
    for (let i = -1; i <= 1; i++) {
      p.oval(i === 0 ? '#99cf35' : '#5cb53a', [x + 0.2 * i, 0.35, z + 0.17], [0.125, 0.48, 0.082], [0.14, 0, -i * 0.45], 8);
    }
    if (a < 0.2 || (a > 2 && a < 2.8)) continue;
    const h = 1 + 0.3 * Math.sin(a * 7);
    p.sweep(
      '#439339',
      [
        [x, 0, z],
        [x + 0.09, h, z - 0.04]
      ],
      [0.036, 0.025],
      1,
      undefined,
      6
    );
    p.oval('#aa5527', [x + 0.09, h, z - 0.04], [0.104, 0.26, 0.1], [0, 0, -0.092], 9);
  }
  for (const [x, z] of [
    [-2.6, -1.7],
    [-2, 2.09],
    [2, -0.54],
    [0.9, 2.7],
    [-4.8, 0.8],
    [4.4, -1.5]
  ]) {
    p.oval('#9af5f3', [x, 0.148, z], [0.4, 0.009, 0.066], undefined, 10);
    p.oval('#9af5f3', [x + 0.57, 0.148, z], [0.093, 0.009, 0.055], undefined, 8);
  }
  return p.finish();
}

// The slide profile is sampled both for the toy and for the riders' feet.
export function slidePoint(t: number): Point {
  return [21 - 5.8 * t, 0.41 + 2.25 * (0.5 + 0.5 * Math.cos(Math.PI * t)), 1];
}

export function slideModel() {
  const slide = new Sculpt();
  const path = Array.from({ length: 13 }, (_, i) => slidePoint(i / 12));
  slide.sweep('#f39e25', path, [0.12, 0.12], 8.5);
  for (const side of [-1, 1]) {
    const rail = path.map(([x, y, z]): Point => [x, y + 0.17, z + side * 0.92]);
    slide.sweep(red, rail, [0.15, 0.15]);
    for (const end of [rail[0], rail[12]]) slide.oval(red, end, [0.15, 0.15, 0.15]);
    for (const [x, h] of [
      [21, 2.68],
      [18, 1.27],
      [16, 0.5]
    ]) {
      const z = 1 + side * 0.68;
      slide.sweep(
        teal,
        [
          [x, 0, z],
          [x, h, z]
        ],
        [0.13, 0.13]
      );
      slide.oval('#087283', [x, 0.129, z], [0.22, 0.14, 0.22]);
    }
    const z = 1 + side * 0.97;
    slide.sweep(
      teal,
      [
        [20.56, 2.78, z],
        [20.56, 3.26, z],
        [21, 3.37, z],
        [21.4, 3.11, z],
        [23.25, 1.06, z],
        [23.25, 0.25, z]
      ],
      [0.085, 0.085]
    );
    slide.oval(gold, [20.62, 3.33, z], [0.17, 0.17, 0.17]);
  }
  slide.oval('#7bbb43', [18.95, 0.016, 1], [4.74, 0.026, 1.52], undefined, 24);
  return slide.finish();
}

export function bounceModel() {
  const pad = new Sculpt();
  pad.oval('#61a23f', [0, 0.019, 0], [2.65, 0.025, 2.65], undefined, 32);
  pad.oval('#1a7984', [0, 0.095, 0], [2.51, 0.107, 2.51], undefined, 32);
  pad.oval('#234065', [0, 0.192, 0], [2.21, 0.055, 2.21], undefined, 32);
  const stripes = [gold, red, '#16cbb4', '#ff8271'];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * tau;
    const mark = (r: number, angle: number, y: number): Point => [r * Math.sin(angle), y, r * Math.cos(angle)];
    pad.oval(stripes[i % 4], mark(2.23, a, 0.206), [0.51, 0.147, 0.31], [0, a, 0], 12);
    pad.oval(cream, mark(1.76, a, 0.24), [0.16, 0.018, 0.036], [0, a, 0], 8);
  }
  for (const d of [0, 0.6]) {
    pad.sweep(
      d ? cream : gold,
      [
        [-0.82, 0.262, d + 0.08],
        [0, 0.262, d - 0.39],
        [0.82, 0.262, d + 0.08]
      ],
      [0.105, 0.105],
      0.17,
      [0, 1, 0]
    );
  }
  return pad.finish();
}

export function buttonBase() {
  const base = new Sculpt();
  base.oval('#6caa47', [0, 0.006, 0], [2.65, 0.033, 2.62], undefined, 32);
  base.oval('#193856', [0, 0.056, 0], [2.5, 0.165, 2.5], undefined, 40);
  base.oval('#f7ab23', [0, 0.127, 0], [2.27, 0.14, 2.27], undefined, 40);
  base.oval('#393550', [0, 0.212, 0], [1.84, 0.113, 1.84], undefined, 40);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * tau;
    base.oval('#223450', [2 * Math.sin(a), 0.191, 2 * Math.cos(a)], [0.17, 0.033, 0.23], [0, a + 0.3, 0], 10);
  }
  // Standing traffic lights on either side count the presses. The top has a duck finial.
  for (const side of [-1, 1]) {
    const x = side * 2.83;
    base.sweep(
      '#244361',
      [
        [x, 0, -0.73],
        [x, 2.34, -0.73]
      ],
      [0.125, 0.125]
    );
    base.oval('#26697a', [x, 1.72, -0.74], [0.45, 1.13, 0.33]);
    base.oval('#244361', [x, 1.72, -0.67], [0.399, 1.05, 0.336]);
    base.oval('#ffbd24', [x, 0.16, -0.73], [0.48, 0.21, 0.47]);
    base.oval('#ffdb32', [x, 2.94, -0.73], [0.38, 0.36, 0.364]);
    base.oval('#f88a28', [x, 2.9, -0.366], [0.172, 0.067, 0.117]);
    for (const k of [-1, 1]) base.oval(ink, [x + k * 0.15, 2.99, -0.399], [0.045, 0.067, 0.034], undefined, 10);
  }
  return base.finish();
}

export function buttonCap() {
  const cap = new Sculpt();
  cap.oval('#bb223a', [0, 0.264, 0], [1.62, 0.17, 1.62], undefined, 40);
  cap.oval('#ff293f', [0, 0.339, 0], [1.58, 0.176, 1.58], undefined, 40);
  cap.oval('#ff9f93', [-0.89, 0.457, -0.59], [0.34, 0.019, 0.083], [0, 0.56, 0.056]);
  cap.oval(cream, [0, 0.517, -0.27], [0.17, 0.034, 0.56]);
  cap.oval(cream, [0, 0.508, 0.58], [0.18, 0.042, 0.18]);
  return cap.finish();
}
