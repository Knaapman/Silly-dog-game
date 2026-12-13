import * as T from 'three';
import { Model } from '../village/market-models';
import type { Vec3 } from '../layout';

const gold = '#ffa82b',
  cream = '#fff3c9',
  pink = '#ff3d77',
  berry = '#c82658',
  turquoise = '#00c4bb',
  ink = '#333669';
export const colours = [pink, turquoise, '#8664ff', '#ff9b21'];
const tau = 2 * Math.PI;
function coin(m: Model, x: number, y: number, z: number, r: number, c: string, h = 0.062) {
  m.add(c, new T.CylinderGeometry(r, r, h, 40), [x, y, z], [0, 0, 0]);
}
function ring(m: Model, x: number, y: number, z: number, r: number, w: number, c: string) {
  m.add(c, new T.TorusGeometry(r, w, 6, 40), [x, y, z], [Math.PI / 2, 0, 0]);
}
function balloon(m: Model, x: number, y: number, z: number, c: string) {
  m.rod(cream, [x, 0.14, z], [x, y - 0.68, z], 0.024);
  m.oval(c, [x, y, z], [0.63, 0.812, 0.63], undefined, 14);
  m.oval('#fff', [x - 0.292, y + 0.32, z + 0.468], [0.088, 0.167, 0.064], [0, 0, -0.43]);
  m.oval(c, [x, y - 0.77, z], [0.096, 0.145, 0.096]);
}

function star(m: Model, x: number, y: number, z: number, r: number) {
  const path = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * tau,
      radius = i % 2 ? r * 0.56 : r;
    const point: [number, number] = [Math.sin(a) * radius, Math.cos(a) * radius];
    if (i) path.lineTo(...point);
    else path.moveTo(...point);
  }
  path.closePath();
  m.add(
    '#ffd435',
    new T.ExtrudeGeometry(path, { depth: 0.052, bevelThickness: 0.027, bevelSize: 0.034, bevelSegments: 2 }),
    [x, y, z],
    [0, 0, 0]
  );
}

function crown(m: Model, x: number, y: number, z: number, rad: number, height: number, n: number) {
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n;
    const geo = new T.CylinderGeometry(0.065, rad, height, 4, 1, false, a, tau / n);
    const colour = i % 2 ? cream : pink;
    m.add(colour, geo, [x, y + height / 2, z], [0, 0, 0]);
    const xx = x + Math.sin(a + Math.PI / n) * rad,
      zz = z + Math.cos(a + Math.PI / n) * rad;
    m.oval(colour, [xx, y - 0.05, zz], [rad * Math.sin(Math.PI / n) * 1.12, 0.32, 0.187], [0, a + Math.PI / n, 0]);
  }
  m.oval(gold, [x, y + height + 0.05, z], [0.218, 0.218, 0.218]);
  m.rod(gold, [x, y + height, z], [x, y + height + 1.24, z], 0.05);
  m.add(turquoise, new T.ConeGeometry(0.39, 1.14, 3), [x + 0.57, y + height + 0.9, z], [0, 0, -Math.PI / 2]);
}

export function fairground() {
  const m = new Model();
  // Marbled midway and the painted runner point straight at the game.
  m.box('#ffb996', [0, 0.016, -1.9], [6.68, 0.024, 10], 0.01);
  for (let i = -1; i < 5; i++) {
    for (let j = -2; j < 3; j++) {
      m.box((j + i) % 2 === 0 ? '#ffe6b7' : '#ffc89e', [j * 1.29, 0.032, 1.26 - i * 1.47], [1.262, 0.027, 1.419], 0.01);
    }
  }
  for (const k of [-1, 1]) {
    m.box(pink, [3.32 * k, 0.027, -1.8], [0.158, 0.048, 10.22]);
    for (let i = 0; i < 10; i++) coin(m, k * 3.32, 0.055, 2.52 - i, 0.089, cream);
    for (let i = 0; i < 8; i++) {
      coin(m, k * (3.45 + i * 1.02), 0.029, 3.55 * Math.cos(((i / 7) * Math.PI) / 2), 0.23, i % 2 ? cream : gold);
    }
    for (const z of [-8, 10]) {
      const x = (z > 0 ? 14.1 : 7.6) * k;
      for (let i = 0; i < 3; i++) balloon(m, x + (i - 1) * 0.92, 2.3 + [0.9, 1.76, 0.31][i], z, [turquoise, gold, pink][i]);
    }
  }
  for (const [x, z, r] of [
    [0, 3, 3.85],
    [12, 0, 5.04],
    [-12, 0, 5.04]
  ]) {
    coin(m, x, 0.075, z, r, cream, 0.041);
    coin(m, x, 0.1, z, r - 0.26, x ? turquoise : '#ff6c92', 0.04);
    coin(m, x, 0.122, z, r - 0.57, x ? '#ffd072' : '#ffeebd', 0.02);
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * tau;
      coin(m, x + Math.sin(a) * (r - 0.417), 0.129, z + Math.cos(a) * (r - 0.417), 0.089, cream, 0.023);
    }
  }
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * tau;
    const x = Math.sin(a) * 1.86,
      z = 3 - Math.cos(a) * 1.86;
    coin(m, x, 0.15, z, 0.55, [gold, pink, turquoise][i]);
    m.add(cream, new T.ConeGeometry(0.252, 0.45, 3), [x, 0.183, z], [-Math.PI / 2, 0, a]);
  }
  coin(m, 0, 0.145, 3, 0.78, '#ffb329');
  coin(m, 0, 0.185, 3, 0.496, cream);
  for (const k of [-1, 1]) {
    kiosk(m, 14 * k, -12.66);
    // Stands and flagpoles sit beyond the rails.
    m.rod(turquoise, [-14, 6, -21.81], [-14 + k * 2.65, 0.17, -21.81], 0.29);
    for (let i = 0; i < 8; i++) {
      const a = (i / 7) * Math.PI;
      coin(m, k * (12 + Math.cos(a) * 6.26), 0.035, -Math.sin(a) * 6.26, 0.205, i % 2 ? cream : gold);
    }
    for (let i = 0; i < 14; i++) {
      coin(m, k * (4.64 + i * 0.648), 0.045, 11.67 + Math.sin(i * 0.4), 0.178, i % 2 ? turquoise : cream);
    }
  }
  for (const [x, z, r] of [
    [15, -24, 5.75],
    [8, -24, 3.95],
    [22, -23.9, 3.64],
    [-23, -13, 4.43]
  ]) {
    m.add(cream, new T.CylinderGeometry(r * 0.879, r * 0.884, 4.26, 16), [x, 2.1, z], [0, 0, 0]);
    crown(m, x, 4.24, z, r, r * 0.79, 16);
  }
  // Garland along the far wall, far enough away never to obscure a player.
  for (const x of [-20, -10, 0, 10, 20]) {
    m.rod(berry, [x, 0, -18], [x, 6.18, -18], 0.099);
    m.oval(gold, [x, 6.36, -18], [0.25, 0.25, 0.25]);
    if (x === 20) continue;
    for (let i = 0; i < 10; i++) {
      const y = (f: number) => 6 - 1.6 * Math.sin((f / 10) * Math.PI);
      m.rod(ink, [x + i, y(i), -18], [x + i + 1, y(i + 1), -18], 0.035);
      m.add(colours[i % 4], new T.ConeGeometry(0.43, 0.88, 3), [x + i + 0.5, y(i + 0.5) - 0.39, -18], [0, 0, Math.PI]);
    }
  }
  return m.finish();
}

export function booth() {
  const m = new Model();
  m.box(ink, [0, 2.21, -11.7], [10.78, 4.35, 0.49], 0.19);
  m.box('#30b6df', [0, 2.131, -11.36], [10.29, 3.93, 0.246], 0.12);
  for (const k of [-1, 1]) {
    for (let i = 0; i < 3; i++) m.oval(cream, [k * (3.3 + i * 0.55), 3.11 + Math.sin(i * 2.35) * 0.24, -11.12], [0.665, 0.36, 0.15]);
    m.rod(berry, [k * 5.12, 0.12, -9.38], [k * 5.12, 4.27, -9.38], 0.228);
    for (let i = 0; i < 4; i++) m.rod(cream, [k * 5.12, 0.28 + i, -9.38], [k * 5.12, 0.748 + i, -9.38], 0.242);
  }
  m.box('#ffc63e', [0, 0.76, -10.07], [10.85, 1.52, 2.46], 0.173);
  m.box('#25b9c9', [0, 1.437, -9.98], [10.72, 0.24, 2.04], 0.114);
  m.box('#ffc63e', [0, 1.513, -8.92], [10.966, 0.29, 0.26], 0.111);
  for (let i = -6; i <= 6; i++) {
    const c = i % 2 ? cream : pink;
    const x = i * 0.836;
    m.box(c, [x, 0.775, -8.815], [0.85, 1.167, 0.14], 0.053);
    m.box(c, [x, 4.43, -10.27], [0.847, 0.29, 3.69], 0.094, [0.224, 0, 0]);
    m.oval(c, [x, 3.988, -8.51], [0.447, 0.479, 0.173]);
    m.oval('#fffadb', [x, 3.905, -8.31], [0.096, 0.096, 0.079]);
  }
  m.box(ink, [0, 4.656, -8.74], [4.47, 1.204, 0.347], 0.17);
  for (let i = -2; i <= 2; i++) star(m, i * 0.8, 4.639, -8.54, 0.34);
  // Soft throwing lane with three little balls for visual direction.
  for (const x of [-3.6, -1.8, 0, 1.8, 3.6]) {
    coin(m, x, 0.068, -5.7, 0.83, cream);
    coin(m, x, 0.112, -5.7, 0.71, turquoise);
    coin(m, x, 0.145, -5.7, 0.516, '#1c9aab', 0.041);
    for (let j = 0; j < 3; j++)
      coin(m, x + 0.37 * (j - 1), 0.177, -5.7 - 0.16 * Math.cos(Math.PI * 0.5 * (j - 1)), 0.134, cream, 0.026);
  }
  return m.finish();
}

export function carousel() {
  const m = new Model();
  coin(m, 0, 0.15, 0, 3.67, pink, 0.15);
  ring(m, 0, 0.258, 0, 3.54, 0.082, gold);
  coin(m, 0, 0.23, 0, 3.31, cream, 0.109);
  m.rod(berry, [0, 0, 0], [0, 4.95, 0], 0.48);
  for (let i = 0; i < 7; i++) m.rod(cream, [0, 0.15 + 0.7 * i, 0], [0, 0.49 + 0.7 * i, 0], 0.493);
  crown(m, 0, 4.43, 0, 3.95, 1.75, 16);
  return m.finish();
}

export function fairCup(c: string) {
  const m = new Model();
  m.rod(ink, [0, -0.24, 0], [0, 0.075, 0], 0.718);
  m.add(c, new T.CylinderGeometry(1.02, 0.712, 0.796, 24), [0, 0.357, 0], [0, 0, 0]);
  ring(m, 0, 0.74, 0, 1.02, 0.071, cream);
  coin(m, 0, 0.768, 0, 0.9, '#aa3964', 0.033);
  m.add(gold, new T.TorusGeometry(0.376, 0.083, 7, 24), [1.035, 0.371, 0], [0, 0, 0]);
  for (let i = 0; i < 7; i++)
    m.oval(cream, [0.935 * Math.sin((i / 7) * tau), 0.423, 0.935 * Math.cos((i / 7) * tau)], [0.108, 0.108, 0.108]);
  return m.finish();
}

export function drum() {
  const m = new Model();
  coin(m, 0, 0.3, 0, 3.042, berry, 0.514);
  coin(m, 0, 0.57, 0, 3.07, '#ff8065', 0.064);
  ring(m, 0, 0.62, 0, 3.06, 0.105, gold);
  ring(m, 0, 0.12, 0, 3.05, 0.091, turquoise);
  for (let i = 0; i < 18; i++) {
    const p = (n: number): Vec3 => [Math.sin((n / 18) * tau) * 3.056, n % 2 ? 0.54 : 0.184, Math.cos((n / 18) * tau) * 3.056];
    m.rod(cream, p(i), p(i + 1), 0.05);
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * tau;
    m.add(cream, new T.ConeGeometry(0.87, 2.31, 3), [Math.sin(a) * 1.242, 0.63, Math.cos(a) * 1.242], [Math.PI / 2, 0, -a]);
  }
  coin(m, 0, 0.668, 0, 1.056, cream);
  coin(m, 0, 0.69, 0, 0.74, gold);
  return m.finish();
}

export function boothBall(colour: string) {
  const m = new Model();
  m.oval(colour, [0, 0, 0], [0.39, 0.39, 0.39], undefined, 16);
  ring(m, 0, 0, 0, 0.371, 0.038, cream);
  m.oval(cream, [-0.156, 0.22, 0.266], [0.055, 0.084, 0.042]);
  return m.finish();
}

// A candy shop and a popcorn stall, out of the way of the throwing lanes.
function kiosk(m: Model, x: number, z: number) {
  const candy = x > 0;
  const accent = candy ? '#8352e8' : pink;
  m.box(accent, [x, 0.71, z], [4.83, 1.42, 2.38], 0.155);
  m.box(cream, [x, 1.412, z], [5.09, 0.212, 2.57], 0.101);
  m.box(gold, [x, 0.147, z], [4.89, 0.234, 2.43], 0.106);
  for (const k of [-1, 1]) {
    m.rod(turquoise, [x + k * 2.236, 1.23, z], [x + k * 2.236, 3.54, z], 0.085);
    m.oval(gold, [x + k * 2.236, 3.54, z], [0.28, 0.28, 0.28]);
    star(m, x + k * 1.27, 0.793, z + 1.19, 0.408);
  }
  for (let i = -3; i <= 3; i++) {
    const c = i % 2 ? accent : cream;
    m.box(c, [x + i * 0.706, 3.45, z], [0.722, 0.186, 2.896], 0.08, [0.194, 0, 0]);
    m.oval(c, [x + i * 0.706, 3.174, z + 1.361], [0.387, 0.361, 0.192]);
    if (i === -3 || i === 3) continue;
    const px = x + i * 0.768;
    if (candy) {
      const py = 2.24 + 0.15 * Math.cos(i * 3);
      m.rod('#fff', [px, 1.494, z + 0.5], [px, py, z + 0.5], 0.059);
      const colour = [pink, gold, turquoise, pink, gold][i + 2];
      m.oval(colour, [px, py, z + 0.51], [0.383, 0.383, 0.226]);
      for (let j = 0; j < 12; j++) {
        const a = (j / 12) * tau;
        m.oval(cream, [px + Math.sin(a) * 0.231, py + Math.cos(a) * 0.231, z + 0.681], [0.052, 0.137, 0.032], [0, 0, 0.68 - a], 6);
      }
    } else {
      m.add(pink, new T.CylinderGeometry(0.31, 0.24, 0.576, 12), [px, 1.838, z + 0.47], [0, 0, 0]);
      for (let j = 0; j < 6; j++) {
        const a = (j / 6) * tau;
        m.rod(
          cream,
          [px + Math.sin(a) * 0.24, 1.584, z + 0.47 + Math.cos(a) * 0.24],
          [px + Math.sin(a) * 0.31, 2.135, z + 0.47 + Math.cos(a) * 0.31],
          0.052
        );
        m.oval(
          j % 2 ? cream : '#ffdb83',
          [px + 0.231 * Math.sin(a), 2.139 + 0.063 * Math.sin(j), z + 0.473 + 0.23 * Math.cos(a)],
          [0.149, 0.141, 0.15],
          undefined,
          7
        );
      }
      m.oval(cream, [px, 2.25, z + 0.51], [0.202, 0.184, 0.182]);
    }
  }
}

export function fairWheel() {
  const m = new Model();
  for (const r of [3.65, 4.745]) m.add('#fff2c2', new T.TorusGeometry(r, 0.116, 6, 56), [0, 0, 0], [0, 0, 0]);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * tau;
    const x = 4.745 * Math.sin(a),
      y = 4.745 * Math.cos(a);
    m.rod(i % 2 ? pink : turquoise, [0, 0, 0], [x, y, 0], 0.065);
    m.oval(colours[i % 4], [x, y, 0.26], [0.683, 0.69, 0.52]);
    m.oval(cream, [x, y, 0.69], [0.45, 0.45, 0.155]);
  }
  m.oval(pink, [0, 0, 0.125], [1.135, 1.135, 0.49]);
  star(m, 0, 0, 0.607, 0.78);
  return m.finish();
}

// A floor medallion and matching floating star. One mesh for all seven
// stripes of the rainbow that appears above the booth when the song ends.
export function starPad() {
  const m = new Model();
  coin(m, 0, 0.224, 0, 0.84, ink);
  coin(m, 0, 0.258, 0, 0.747, pink);
  ring(m, 0, 0.307, 0, 0.748, 0.073, cream);
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8;
    m.oval(gold, [0.955 * Math.sin(a), 0.24, 0.955 * Math.cos(a)], [0.085, 0.077, 0.085]);
  }
  return m.finish();
}
export function shootingStar() {
  const m = new Model();
  star(m, 0, 0, 0, 0.492);
  for (const k of [-1, 1]) m.oval(ink, [k * 0.106, 0.02, 0.067], [0.043, 0.061, 0.041]);
  m.oval(ink, [0, -0.099, 0.074], [0.064, 0.037, 0.021]);
  return m.finish();
}
export function duckRainbow() {
  const m = new Model();
  [pink, '#ff9344', '#ffe842', '#84e659', '#18d7bf', '#4bb8ff', '#b586ff'].forEach((colour, i) => {
    const r = 3.48 - 0.142 * i;
    m.add(colour, new T.TorusGeometry(r, 0.085, 6, 36, Math.PI), [0, 3.98, -10.51], [0, 0, 0]);
  });
  for (const k of [-1, 1])
    for (let i = -1; i <= 1; i++) m.oval(cream, [k * 3 + i * 0.55, 4.15, -10.37], [0.61, i === 0 ? 0.81 : 0.52, 0.58]);
  return m.finish();
}
