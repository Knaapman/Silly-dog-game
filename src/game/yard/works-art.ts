import * as T from 'three';
import { Parts, amber, cherry, gold, ink, milk, sea, sky } from './toys';
import { bridges, deckHeight, pits, sites } from './buildings';
import type { Vec3 } from '../layout';

export const slope = Math.atan(deckHeight / 7);
export const span = Math.hypot(deckHeight, 7);

// Raised road, two banks of stepping blocks and low flags. The animals can
// run up the easy incline, or take the staggered construction steps by hand.
export function viaduct(z: number) {
  const m = new Parts();
  for (const d of [-1, 1]) {
    const x = 14 + d * 6.5;
    m.box('#61778b', [x, 1.27, z], [span, 0.32, 5.3], 0, [0, 0, -d * slope]);
    for (const e of [-1, 1]) {
      m.box(gold, [x, 1.4, z + e * 2.52], [span, 0.19, 0.24], 0, [0, 0, -d * slope]);
      for (let i = 1; i <= 5; i++)
        m.box('#c98552', [14 + d * (3 + i), 0.5 * (7 - i) * 0.4, z + e * 2.3], [0.44, (7 - i) * 0.4 - 0.18, 0.35]);
    }
    for (let i = -1; i <= 1; i++) m.box(milk, [x + i * 2, 1.6 - i * d * 0.4, z], [1.24, 0.05, 0.22], 0, [0, 0, -d * slope]);
    const p = 14 + d * 2.4;
    m.box(ink, [p, 1.3, z], [0.68, 2.6, 4.87]);
    m.box(milk, [p, 1.32, z], [0.73, 0.65, 4.93]);
    m.rod('#1c766e', [p, 2.8, z - 2.5], [p, 5.4, z - 2.5], 0.086);
    m.box(cherry, [p + d * 0.64, 4.92, z - 2.5], [1.24, 0.81, 0.084]);
    m.oval(gold, [p, 5.42, z - 2.5], [0.18, 0.18, 0.18], 7);
    m.box(gold, [14, 2.75, z + 2.55 * d], [6, 0.2, 0.26]);
  }
  m.box('#536d82', [14, 2.62, z], [6, 0.36, 5.3]);
  m.box(milk, [14, 2.82, z], [1.3, 0.03, 0.22]);
  for (let i = 0; i < 3; i++) {
    const h = 0.7 * (i + 1),
      x = 14 + (i % 2 ? 1 : -1) * 0.84;
    m.box([cherry, sea, gold][i], [x, h / 2, z + 9.3 - 2.17 * i], [2.28, h, 1.98], 0.075);
    for (const d of [-1, 1]) m.disc(milk, [x + d * 0.52, h, 0.0 + z + 9.3 - 2.17 * i], 0.31, 0.074);
  }
  return m.merge();
}

export function quarry() {
  const m = new Parts();
  for (const d of [-1, 1]) {
    m.box(ink, [d * 1.1, 0.55, 0], [0.71, 1.06, 3.8], 0.28);
    for (let i = -1; i <= 1; i++) {
      m.disc('#4c6180', [d * 1.45, 0.54, 1.09 * i], 0.419, 0.08, [0, 0, Math.PI / 2]);
      m.disc(gold, [d * 1.513, 0.54, 1.09 * i], 0.202, 0.09, [0, 0, Math.PI / 2]);
    }
    for (let i = -3; i <= 3; i++) m.box('#4c6180', [d * 1.1, 1.061, i * 0.51], [0.72, 0.13, 0.31]);
  }
  m.box(amber, [0, 0.86, 0], [2.38, 0.42, 3.1], 0.13);
  m.disc(ink, [0, 1.144, 0], 1.29, 0.257);
  return m.merge();
}
export function cab() {
  const m = new Parts();
  m.box(gold, [0, 1.49, 0], [2.8, 0.52, 3.09], 0.21);
  m.box(amber, [0, 1.94, -1.147], [2.78, 0.85, 1.08], 0.2);
  for (let i = -2; i <= 2; i++) m.box(ink, [0.41 * i, 1.95, -1.7], [0.17, 0.43, 0.045]);
  m.box(sea, [-0.6, 1.87, 0.245], [1.3, 0.31, 1.34], 0.12);
  m.box(sea, [-0.6, 2.19, -0.38], [1.3, 0.79, 0.25], 0.09);
  m.box(milk, [0.64, 1.96, 0.21], [1.04, 0.59, 1.08], 0.13);
  m.disc(cherry, [0.65, 2.34, -1.21], 0.255, 0.4);
  m.oval('#fa6543', [0.65, 2.56, -1.21], [0.26, 0.23, 0.26]);
  for (const x of [-1, 1]) m.oval('#fffad0', [x, 1.53, 1.51], [0.21, 0.17, 0.08]);
  return m.merge();
}
export function arm() {
  const m = new Parts();
  const a: Vec3 = [0, 0, 0],
    b: Vec3 = [0, 1.48, 2.18],
    end: Vec3 = [0, 0, 4.45];
  m.rod(gold, a, b, 0.297);
  m.rod(amber, b, end, 0.227);
  m.rod(ink, [0, 0.08, 0.28], [0, 0.57, 1.58], 0.115);
  m.rod(milk, [0, 0.57, 1.58], [0, 1.4, 2.28], 0.059);
  for (const p of [a, b, end]) {
    m.disc(amber, p, 0.39, 0.66, [0, 0, Math.PI / 2]);
    m.disc(ink, p, 0.2, 0.709, [0, 0, Math.PI / 2]);
  }
  return m.merge();
}
export function bucket() {
  const m = new Parts();
  m.box('#455465', [0, -0.55, 0.13], [1.56, 0.36, 1.39], 0.09);
  m.box('#455465', [0, -0.1, 0.659], [1.55, 1.1, 0.33], 0.09);
  for (const d of [-1, 1]) m.box(ink, [0.74 * d, -0.12, 0.154], [0.16, 0.94, 1.34], 0.06);
  for (let j = -2; j < 3; j++) m.box(gold, [j * 0.297, -0.558, -0.642], [0.21, 0.24, 0.63], 0.044);
  return m.merge();
}

export function cottage(color: string, stage: number) {
  const m = new Parts();
  m.box('#6a7485', [0, 0.15, 0], [6.26, 0.29, 4.27], 0.11);
  for (let i = -2; i <= 2; i++) m.box(milk, [1.13 * i, 0.32, 0], [1.096, 0.124, 3.8]);
  for (let i = 0; i < 3; i++) m.disc(i < stage ? color : '#798e96', [(i - 1) * 0.78, 0.085, 2.656], 0.302, 0.116);
  if (stage > 0) {
    for (const d of [-1, 1]) {
      for (const e of [-1, 1]) m.box('#d38c48', [2.7 * d, 1.78, e * 1.67], [0.34, 2.97, 0.34]);
      m.box(milk, [0, 3.24, 1.67 * d], [5.87, 0.36, 0.33]);
      m.rod('#f4ba65', [d * 2.73, 3.22, 1.66], [0, 4.84, 1.66], 0.145);
    }
  }
  if (stage > 1) {
    m.box('#ffe297', [0, 1.81, 0], [5.42, 2.87, 3.46]);
    m.box(color, [0, 1.29, 1.805], [1.25, 1.94, 0.18], 0.082);
    m.oval(gold, [0.38, 1.23, 1.956], [0.1, 0.1, 0.1], 7);
    for (const d of [-1, 1]) {
      m.box(milk, [d * 1.62, 1.85, 1.827], [1.5, 1.45, 0.21], 0.06);
      m.box('#248baf', [d * 1.62, 1.85, 1.946], [1.26, 1.19, 0.084]);
      m.box(milk, [d * 1.62, 1.85, 2], [0.077, 1.2, 0.06]);
      m.box(milk, [d * 1.62, 1.85, 2], [1.27, 0.077, 0.06]);
      m.box(color, [d * 1.62, 1.08, 1.99], [1.62, 0.26, 0.4]);
    }
  }
  if (stage > 2) {
    m.add(new T.CylinderGeometry(3.2, 3.2, 3.63, 3).scale(1, 1, 0.33), '#ffc354', [0, 3.74, 0], [-Math.PI / 2, 0, 0]);
    for (const d of [-1, 1]) {
      m.box(color, [1.55 * d, 3.956, 0], [3.91, 0.37, 4.67], 0.104, [0, 0, -d * 0.529]);
      m.box(milk, [1.55 * d, 3.968, 2.36], [3.91, 0.35, 0.15], 0.055, [0, 0, -d * 0.529]);
      m.disc('#ffe687', [d * 2.37, 2.846, 1.836], 0.123, 0.152, [Math.PI / 2, 0, 0]);
    }
    m.box(cherry, [1.8, 4.37, -0.81], [0.71, 1.6, 0.7], 0.07);
    m.box(milk, [1.8, 5.14, -0.81], [0.89, 0.23, 0.93], 0.05);
    m.disc(milk, [0, 3.91, 1.89], 0.427, 0.16, [Math.PI / 2, 0, 0]);
    m.disc(sky, [0, 3.91, 2], 0.32, 0.1, [Math.PI / 2, 0, 0]);
  }
  return m.merge();
}

export function hammer() {
  const m = new Parts();
  m.box('#b76834', [0, 0, 0], [0.22, 1.26, 0.25], 0.08);
  m.box('#4e6278', [0, 0.57, 0], [1.09, 0.55, 0.46], 0.088);
  m.box(milk, [-0.53, 0.57, 0], [0.21, 0.61, 0.49], 0.059);
  return m.merge();
}
export function banks() {
  const m = new Parts();
  for (const z of pits) {
    for (let i = 0; i < 8; i++) {
      const x = -39 + Math.cos(i * 0.9) * 1.12,
        h = 1.3 + Math.sin(i * 1.1) * 0.59;
      m.oval(i % 2 ? '#e98d47' : '#ffa354', [x, 0.16, z - 5 + 2 * i], [1.61, h, 2.4], 8);
      m.oval('#ffd166', [x, 0.52 * h, z - 5 + 2 * i], [1.44, 0.63 * h, 2], 8);
    }
    // Leave the entire swing of the bucket clear for the aiming ring.
    m.box(ink, [-35.1, 0.88, z - 6.8], [3.39, 0.46, 1.26], 0.11);
    m.box(gold, [-35.1, 0.58, z - 6.8], [3.08, 0.68, 1.05], 0.09);
    for (const d of [-1, 1]) {
      for (let j = 0; j < 3; j++) m.oval('#fad06c', [-31 + (3 + 0.38 * j) * d, 0.064, z + 6.37 + j], [1.21, 0.83, 1.32], 8);
    }
  }
  for (const { x, z, color } of sites) {
    m.box('#bd854e', [x + 4.63, 0.66, z], [0.15, 1.28, 5.86]);
    for (let i = -2; i <= 2; i++) m.box(milk, [x + 4.63, 0.72, z + 1.2 * i], [0.29, 1.43, 0.74], 0.06);
    m.rod(ink, [x - 4.16, 0, z], [x - 4.16, 3.8, z], 0.086);
    m.oval(color, [x - 4.16, 3.94, z], [0.37, 0.37, 0.37]);
    m.box('#fffdde', [x - 4.16, 3.58, z], [0.56, 0.27, 0.54], 0.06);
  }
  for (const z of bridges) {
    for (const i of [-17, -12, -7, 7, 12, 17]) {
      if (z > 0 && i < 0) continue;
      const x = i,
        z1 = z + Math.sign(z) * 9;
      m.rod('#996634', [x, 0, z1], [x, 1.37, z1], 0.285);
      m.oval(i % 2 ? '#1e9969' : '#77be43', [x, 2.033, z1], [1.32, 1.64, 1.34], 8);
      m.oval('#a5d752', [x + 0.5, 2.64, z1], [0.89, 0.94, 1], 8);
    }
  }
  return m.merge();
}
