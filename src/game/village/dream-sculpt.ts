import * as T from 'three';
import { Sculpt, type Point } from '../player/sculpt';
import { seededRandom } from '../clock';

const tau = Math.PI * 2;
const ink = '#29204d';
const cream = '#fff9ed';
export const rainbow = ['#ff659b', '#ffad6e', '#ffe880', '#63efcd', '#57cfff', '#a288ff'];
export const radius = 17;

function cloud(s: Sculpt, x: number, y: number, z: number, size: number, col: string) {
  s.oval(col, [x, y, z], [size, size * 0.29, size * 0.52], undefined, 12);
  for (let k = -1; k < 2; k++) {
    const r = (k === 0 ? 0.56 : 0.37) * size;
    s.oval(col, [x + k * 0.57 * size, y + 0.09 * size, z], [r, r, r], undefined, 12);
  }
}

function arc(s: Sculpt, x: number, y: number, z: number, r: number, w: number, color: string) {
  const pos: Point[] = [];
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI;
    pos.push([x + Math.cos(a) * r, y + Math.sin(a) * r, z]);
  }
  s.sweep(color, pos, [w, w], 0.7, [0, 0, 1], 8);
}

function sparkle(s: Sculpt, x: number, y: number, z: number, r: number, col: string) {
  s.oval(col, [x, y, z], [r * 0.2, r, r * 0.18], undefined, 7);
  s.oval(col, [x, y, z], [r * 0.72, r * 0.18, r * 0.16], undefined, 7);
}

// A velvet blanket of clouds. The playable surface has no gaps; the darker
// swirls between the islands are just as safe to land on as the islands.
export function blanket() {
  const g = new T.PlaneGeometry(2, 2, 101, 101).rotateX(-Math.PI / 2);
  const a = g.getAttribute('position');
  const colors = new Float32Array(a.count * 3);
  const tint = new T.Color(),
    core = new T.Color('#ffe6ff'),
    sea = new T.Color('#757de0');
  const peach = new T.Color('#ff9ac6'),
    teal = new T.Color('#5ccedb');
  for (let i = 0; i < a.count; i++) {
    // Warp the grid into a disk so there are no corners outside the cloud rim.
    const u = a.getX(i),
      v = a.getZ(i);
    const x = 17.8 * u * Math.sqrt(1 - 0.5 * v * v),
      z = 17.8 * v * Math.sqrt(1 - 0.5 * u * u);
    a.setXYZ(i, x, 0, z);
    const d = Math.hypot(x, z - 1) + 0.35 * Math.cos(x * 2) + 0.47 * Math.sin(z);
    const m = Math.hypot(x + 10, z),
      f = Math.hypot(x - 10, z);
    const shore = Math.min(d / 6.7, m / 4.5, f / 4.5, Math.hypot(x, z + 6) / 4.3, Math.hypot(x, z - 10) / 3.7);
    tint.copy(core).lerp(sea, 0.13 + 0.75 * T.MathUtils.smoothstep(shore, 0.65, 1.58));
    tint.lerp(x > 0 ? teal : peach, 0.48 * T.MathUtils.smoothstep(Math.abs(x), 2, 12));
    tint.multiplyScalar(1 - 0.06 * Math.sin(shore * 22 + Math.sin(x)));
    tint.toArray(colors, i * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(colors, 3));
  return g;
}

export function horizon() {
  const s = new Sculpt();
  const random = seededRandom(808);
  for (let i = 0; i < 53; i++) {
    const angle = (tau * i) / 53,
      x = Math.cos(angle),
      z = Math.sin(angle);
    const r = 1.8 + random() * 1.25;
    s.oval(i % 3 === 0 ? '#ffd4ec' : '#f7ecff', [x * (radius + 1), -0.5, z * (radius + 1)], [r, r * 0.5, r], undefined, 12);
    s.oval('#ffeeff', [x * (radius - 0.3), -0.29, z * (radius - 0.3)], [1.32, 0.56, 1.32], undefined, 12);
    if (i % 3 !== 0) cloud(s, x * 28, random() * 4 - 2, z * 28, 3 + random() * 3, i % 2 ? '#f5bcf3' : '#ace6ff');
  }
  for (const [x, y, z, r] of [
    [0, 0, -18, 8.4],
    [15, -1, -15, 4.8],
    [-19, 0, -12, 6.8]
  ]) {
    rainbow.forEach((c, i) => arc(s, x, y, z, r * (1 - i * 0.05), r * 0.03, c));
    for (const k of [-1, 1]) cloud(s, x + k * r * 0.88, y + 0.14, z + 0.8, r * 0.45, cream);
  }
  for (let i = 0; i < 62; i++) {
    const x = random() * 53 - 26;
    sparkle(s, x, random() * 11 + 0.8, -19 - random() * 6, random() * 0.23 + 0.08, i % 4 === 0 ? '#fff5a8' : cream);
  }
  // Orbital paths across the blanket, like a child's embroidered quilt.
  for (let i = 0; i < 114; i++) {
    const x = random() * 30 - 15,
      z = random() * 30 - 15;
    if (Math.hypot(x, z) > 15.8) continue;
    const r = random() * 0.055 + 0.026;
    s.oval(cream, [x, 0.005, z], [r, 0.01, r], undefined, 6);
  }
  for (const [x, z, r] of [
    [0, -6, 3.2],
    [-10, 0, 3.1],
    [10, 0, 2.1],
    [0, 10, 2.6]
  ]) {
    for (let i = 0; i < 24; i++) {
      const t = (i * tau) / 24;
      const a = i % 3 === 0 ? 0.133 : 0.058;
      s.oval(i % 3 === 0 ? '#ffbf35' : cream, [x + r * Math.cos(t), 0.015, z + r * Math.sin(t)], [a, 0.016, a], undefined, 8);
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const x = side * (2 + i * 0.71);
      s.oval(cream, [x, 0.012, 3 - 0.27 * i + 0.46 * Math.sin(i * 0.89)], [0.19, 0.018, 0.12], [0, side * 0.26, 0], 8);
    }
  }
  for (let i = 0; i < 6; i++) s.oval(cream, [Math.sin(i * 0.73) * 0.29, 0.012, 1.74 - i * 0.71], [0.16, 0.015, 0.11], undefined, 8);
  return s.finish();
}

export function saturn() {
  const s = new Sculpt();
  s.oval(
    (_, y) => (y > 0.56 ? '#ff8b96' : y > 0 ? '#ffb759' : y > -0.5 ? '#ffda78' : '#ffa28f'),
    [0, 0, 0],
    [1.73, 1.55, 1.73],
    undefined,
    28
  );
  const ring: Point[] = [];
  for (let i = 0; i <= 24; i++) ring.push([3 * Math.cos((tau * i) / 24), 0, 3 * Math.sin((tau * i) / 24)]);
  s.sweep('#fff7ab', ring, [0.22, 0.22], 0.4, [0, 1, 0]);
  s.sweep(
    '#ee95ff',
    ring.map(([x, y, z]) => [x * 0.84, y, z * 0.84]),
    [0.13, 0.13],
    0.45,
    [0, 1, 0]
  );
  s.oval('#7ee6ff', [3, 0, 0.2], [0.53, 0.53, 0.53]);
  return s.finish();
}

function eyes(s: Sculpt, x: number, y: number, z: number, r: number) {
  for (const k of [-1, 1]) {
    s.oval(ink, [x * k, y, z], [r, r * 1.22, r * 0.65]);
    s.oval(cream, [x * k - r * 0.22, y + r * 0.48, z + r * 0.56], [r * 0.35, r * 0.35, r * 0.26], undefined, 10);
  }
}

export function whaleBody() {
  const s = new Sculpt();
  s.oval(
    (_, y, z) => (y < -0.18 + Math.max(0, z - 1.6) * 0.23 ? '#fffce7' : y > 1 ? '#67deff' : '#3eaeed'),
    [0, 0, 0],
    [2.5, 1.65, 2.03],
    undefined,
    42
  );
  s.sweep(
    '#47baf8',
    [
      [1.5, -0.05, -0.36],
      [2.4, -0.14, -0.47],
      [3.3, 0.33, -0.57],
      [3.66, 1.22, -0.62]
    ],
    [1.25, 0.78, 0.45, 0.28]
  );
  s.oval('#7aebff', [-0.88, 1.28, 0.6], [0.51, 0.13, 0.28], [0.1, 0, 0.28]);
  for (let i = 0; i < 4; i++) s.oval('#98f5ff', [1.61 + i * 0.25, 0.56 - i * 0.2, 1.33 - i * 0.32], [0.114, 0.114, 0.09]);
  eyes(s, 1.03, 0.12, 1.85, 0.236);
  for (const k of [-1, 1]) s.oval('#ffa8c4', [1.32 * k, -0.085, 1.76], [0.206, 0.105, 0.093]);
  s.sweep(
    ink,
    [
      [-0.38, 0.06, 2.024],
      [0, -0.106, 2.047],
      [0.38, 0.06, 2.024]
    ],
    [0.018, 0.055, 0.018]
  );
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.4;
    const line: Point[] = [];
    for (let j = 0; j <= 6; j++) {
      const px = x * (1 + j * 0.08),
        y = -0.54 - j * 0.14;
      line.push([px, y, 2.03 * Math.sqrt(1 - (px / 2.5) ** 2 - (y / 1.65) ** 2)]);
    }
    s.sweep('#c2c3dd', line, [0.012, 0.029, 0.008]);
  }
  return s.finish();
}

export function flukes() {
  const s = new Sculpt();
  for (const k of [-1, 1])
    s.sweep(
      '#46c4ff',
      [
        [0, 0, 0],
        [k * 0.6, 0.36, 0],
        [k * 1.16, 0.78, 0.03],
        [k * 1.46, 1.33, 0.07]
      ],
      [0.22, 0.44, 0.38, 0.015],
      0.5
    );
  return s.finish();
}

export function flipper() {
  const s = new Sculpt();
  s.sweep(
    '#349bed',
    [
      [0, 0, 0],
      [0.44, -0.16, 0.22],
      [0.88, -0.22, 0.37],
      [1.24, 0.15, 0.39]
    ],
    [0.31, 0.45, 0.31, 0.015],
    0.75
  );
  return s.finish();
}

export function moonFace() {
  const s = new Sculpt();
  s.oval((_, y) => (y > 0.7 ? '#fff094' : '#ffce53'), [0, 0, 0], [1.64, 1.64, 1.64], undefined, 36);
  // A tiny cap with a sleepy pompom.
  s.sweep(
    '#7954d9',
    [
      [-0.03, 1.05, 0],
      [-0.21, 1.71, 0],
      [-0.86, 2.04, 0],
      [-1.85, 1.43, 0.31]
    ],
    [1.26, 0.93, 0.6, 0.035]
  );
  s.oval('#ecdfff', [0, 1.045, 0], [1.4, 0.29, 1.4], undefined, 24);
  s.oval(cream, [-1.85, 1.43, 0.31], [0.34, 0.34, 0.34]);
  s.star([-0.6, 1.72, 0.839], 0.19);
  for (const k of [-1, 1]) {
    s.oval('#ff8c83', [k * 0.99, -0.29, 1.288], [0.255, 0.122, 0.089], [0, k * 0.57, 0]);
    s.oval('#e89e3a', [k * 1.34, 0.6, 0.73], [0.18, 0.19, 0.18]);
  }
  s.sweep(
    ink,
    [
      [-0.23, -0.27, 1.615],
      [0, -0.42, 1.593],
      [0.23, -0.27, 1.615]
    ],
    [0.016, 0.046, 0.016]
  );
  return s.finish();
}

export function moonEyes(awake: boolean) {
  const s = new Sculpt();
  if (awake) eyes(s, 0.635, 0.066, 1.506, 0.16);
  else
    for (const k of [-1, 1]) {
      s.sweep(
        ink,
        [
          [k * 0.39, 0.06, 1.61],
          [k * 0.61, -0.066, 1.53],
          [k * 0.88, 0.06, 1.388]
        ],
        [0.02, 0.067, 0.02]
      );
    }
  return s.finish();
}

export function door() {
  const s = new Sculpt();
  for (const k of [-1, 1]) {
    s.oval('#7b66db', [1.6 * k, 1.02, 0], [0.21, 1.41, 0.2]);
    cloud(s, 1.57 * k, 0.09, 0, 1.11, cream);
  }
  arc(s, 0, 2.05, 0, 1.6, 0.21, '#8565e5');
  for (let i = 0; i < 11; i++) {
    const a = (Math.PI * i) / 10;
    s.oval('#ffdd6e', [Math.cos(a) * 1.6, 2.05 + Math.sin(a) * 1.6, 0.15], [0.095, 0.095, 0.095]);
  }
  s.oval('#513c9e', [0, 3.47, 0.1], [0.89, 0.89, 0.24]);
  s.sweep(
    cream,
    [
      [-0.47, 3.43, 0.32],
      [0, 3.84, 0.34],
      [0.47, 3.43, 0.32]
    ],
    [0.07, 0.07]
  );
  s.sweep(
    cream,
    [
      [-0.32, 3.47, 0.34],
      [-0.28, 3.14, 0.34],
      [0.28, 3.14, 0.34],
      [0.32, 3.47, 0.34]
    ],
    [0.067, 0.067]
  );
  return s.finish();
}

export function speakHere() {
  const s = new Sculpt();
  s.oval('#453a93', [0, 0, 0], [0.58, 0.58, 0.18]);
  s.oval(cream, [-0.21, 0, 0.17], [0.114, 0.122, 0.063]);
  s.sweep(
    cream,
    [
      [-0.194, 0, 0.17],
      [-0.089, 0, 0.17],
      [-0.035, 0, 0.17]
    ],
    [0.096, 0.195, 0.261],
    0.25
  );
  for (const a of [0.22, 0.365])
    s.sweep(
      cream,
      [
        [a * 0.72, -a * 0.7, 0.17],
        [a, 0, 0.17],
        [a * 0.72, a * 0.7, 0.17]
      ],
      [0.028, 0.051, 0.028]
    );
  return s.finish();
}

export function starPad() {
  const s = new Sculpt();
  s.oval('#6c58e8', [0, 0.02, 0], [1.87, 0.11, 1.87], undefined, 30);
  for (let i = 0; i < 18; i++) {
    const t = (tau * i) / 18;
    s.oval(rainbow[Math.floor(i / 3)], [Math.cos(t) * 1.64, 0.08, Math.sin(t) * 1.64], [0.285, 0.19, 0.289], undefined, 10);
  }
  return s.finish();
}
