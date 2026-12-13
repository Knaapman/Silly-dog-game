import { seededRandom } from '../clock';
import { Sculpt } from '../player/sculpt';
import { PUDDLE } from './talent-ground';

// Dirt, bonbons, tracks and wool all use the same curved primitives as the toys.
// Each item that moves independently is just one draw.
export function makeMound() {
  const shape = new Sculpt();
  const rnd = seededRandom(841);
  shape.oval('#805033', [0, 0.025, 0], [1.01, 0.058, 0.82]);
  shape.oval('#b66a40', [0, 0.035, 0], [0.94, 0.29, 0.76]);
  shape.oval('#e59853', [0, 0.102, 0], [0.79, 0.255, 0.62]);
  for (let i = 0; i < 19; i++) {
    const theta = i * 2.4;
    const r = 0.69 + rnd() * 0.4;
    const w = 0.08 + 0.15 * rnd();
    shape.oval(
      ['#925032', '#ce7946', '#efaf68'][i % 3],
      [r * Math.cos(theta), 0.044, 0.82 * r * Math.sin(theta)],
      [w, 0.085 + rnd() * 0.11, w * 0.88],
      undefined,
      8
    );
  }
  for (const k of [-1, 1]) {
    shape.oval('#41984b', [k * 0.82, 0.17, -0.16], [0.09, 0.255, 0.09], [0, 0, -0.52 * k], 10);
    shape.oval('#a4d940', [k * 0.96, 0.14, -0.12], [0.095, 0.2, 0.08], [0, 0, -1.13 * k], 10);
  }
  return shape.finish();
}

// The glint and the colour of the stripe telegraph which treat is under the soil.
export function makeBone(stripe: string) {
  const shape = new Sculpt();
  shape.sweep(
    '#ffc03a',
    [
      [-0.44, 0, 0],
      [0, 0, 0],
      [0.44, 0, 0]
    ],
    [0.142, 0.125, 0.142]
  );
  for (const k of [-1, 1]) {
    for (const j of [-1, 1]) {
      shape.oval(
        (_, y) => (y > 0.16 ? '#fff39a' : y < -0.1 ? '#f68f23' : '#ffce38'),
        [k * 0.46, 0.105 * j, 0],
        [0.164, 0.16, 0.148],
        [0, 0, k * j * 0.35]
      );
    }
    shape.oval('#fffcbb', [k * 0.49, 0.177, 0.125], [0.051, 0.023, 0.024], [0, 0, -0.22 * k], 8);
  }
  shape.sweep(
    stripe,
    [
      [-0.17, 0, 0],
      [0, 0, 0],
      [0.17, 0, 0]
    ],
    [0.15, 0.146, 0.15]
  );
  shape.star([0, 0, 0.15], 0.125);
  return shape.finish();
}

export function makePuddle() {
  const { rx, rz } = PUDDLE;
  const shape = new Sculpt();
  const rnd = seededRandom(427);
  // Nested ellipses, with scalloped borders to break up the straight path.
  for (let k = 0; k < 3; k++) {
    const r = 1 - 0.075 * k;
    const col = ['#c0874a', '#784330', '#9d593c'][k];
    const y = 0.016 + 0.03 * k;
    shape.oval(col, [0, y, 0], [r * rx, 0.027, r * rz], undefined, 30);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      shape.oval(
        col,
        [Math.sin(a) * r * rx * 0.84, y, Math.cos(a) * r * rz * 0.86],
        [0.55, 0.026, 0.55 * (1 - k * 0.09)],
        undefined,
        12
      );
    }
  }
  for (let i = 0; i < 25; i++) {
    const a = 2.4 * i;
    const d = 1.18 + rnd() * 0.24;
    const s = 0.04 + rnd() * 0.17;
    shape.oval(
      i % 3 ? '#8a4930' : '#b97846',
      [d * rx * Math.sin(a), 0.02, d * rz * Math.cos(a)],
      [s, s * 0.29, s * 0.77],
      undefined,
      8
    );
  }
  for (const d of [-1, 1]) {
    shape.sweep(
      '#efad73',
      [
        [-1.45 * d, 0.117, -0.28 * d],
        [-1.24 * d, 0.118, -0.58 * d],
        [-0.69 * d, 0.117, -0.77 * d]
      ],
      [0.012, 0.045, 0.009],
      0.3,
      [0, 1, 0],
      6
    );
    shape.oval('#ffc688', [-0.39 * d, 0.118, -0.8 * d], [0.095, 0.015, 0.05], undefined, 8);
    for (let j = -1; j < 2; j++) {
      shape.oval(
        j ? '#5ea63c' : '#94cd36',
        [2.22 * d + 0.13 * j, 0.108, 0.97 * d],
        [0.065, 0.24 - j * j * 0.05, 0.094],
        [0, 0, -0.65 * j],
        8
      );
    }
  }
  return shape.finish();
}

export function makeWool() {
  const shape = new Sculpt();
  for (let i = 0; i < 14; i++) {
    const a = (i * Math.PI) / 7;
    shape.oval(
      i % 3 ? '#fff9ed' : '#fff0c7',
      [0.66 * Math.sin(a), 0.1 * Math.sin(a * 4), 0.66 * Math.cos(a)],
      [0.295, 0.28 + 0.06 * Math.sin(5 * a), 0.26],
      undefined,
      10
    );
  }
  return shape.finish();
}

// A white mesh allows colour and size to vary per print in the instanced trail.
export function makePaw() {
  const shape = new Sculpt();
  shape.oval('#ffffff', [0, 0, -0.06], [0.135, 0.013, 0.105], undefined, 8);
  for (const j of [-1, 1]) {
    shape.oval('#ffffff', [j * 0.061, 0, 0.095], [0.05, 0.011, 0.068], undefined, 8);
    shape.oval('#ffffff', [j * 0.16, 0, 0.015], [0.041, 0.011, 0.055], undefined, 8);
  }
  return shape.finish();
}

// Leave the face peeking over the front while the rest of the fleece
// puffs into a round cloud. The tuft hanging below acts like a balloon knot.
export function balloonCoat() {
  const s = new Sculpt();
  s.oval('#fff7e6', [0, 0.01, -0.19], [0.77, 0.67, 0.71]);
  for (let i = 0; i < 13; i++) {
    const a = (i * 2 * Math.PI) / 13;
    const front = Math.max(0, Math.cos(a));
    s.oval(
      i % 3 ? '#fff9ef' : '#fff3db',
      [0.65 * Math.sin(a), 0.04 - front * 0.26, 0.65 * Math.cos(a) - 0.17],
      [0.275, 0.31, 0.26],
      undefined,
      11
    );
  }
  for (let i = 0; i < 7; i++) {
    const a = (i * 2 * Math.PI) / 7;
    s.oval('#fffdf3', [0.46 * Math.sin(a), 0.42, 0.4 * Math.cos(a) - 0.27], [0.26, 0.24, 0.25], undefined, 9);
  }
  s.oval('#ff7380', [0, -0.655, -0.16], [0.14, 0.073, 0.12]);
  for (const d of [-1, 1]) s.oval('#ff6382', [d * 0.085, -0.75, -0.16], [0.103, 0.119, 0.076], [0, 0, d * 0.6]);
  return s.finish();
}
