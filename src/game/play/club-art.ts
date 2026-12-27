import { CylinderGeometry, TorusGeometry } from 'three';
import { Parts, amber, cherry, gold, ink, milk, sea, shades, sky } from '../yard/toys';
import { cups, themes, type Piece, type Treasure } from './club-rewards';
import { decor } from './gardenArt';
import { makeToy } from './toyArt';

const wood = '#975035', peach = '#ffc17a', blue = '#264e69', cream = '#fff8df';
const front: [number, number, number] = [Math.PI / 2, 0, 0];
export const mats = Array.from({ length: 8 }, (_, j) => ({ x: (j % 4 - 1.5) * 2.86, z: j < 4 ? -1.6 : 1.6 }));
export const ledge = (i: number) => (i - 2) * 1.27;
const ribbons = ['#fa4763', sky, '#9360df', sea, amber];

export function deck() {
  const m = new Parts();
  for (let i = -7; i <= 7; i++) {
    m.box(i % 2 ? '#f5ae6a' : peach, [0, 0.008, i * 0.61], [14, 0.09, 0.605], 0.03);
  }
  m.box(wood, [0, 0, 4.66], [14.1, 0.14, 0.28], 0.06);
  m.box(cream, [0, 0.06, 0], [11.4, 0.04, 6.35], 0.02);
  m.box('#f16b57', [0, 0.082, 0], [11.18, 0.015, 6.13]);
  for (const { x, z } of mats) {
    m.disc('#ffb983', [x, 0.1, z], 1.15, 0.025);
    m.disc('#ff9066', [x, 0.116, z], 1, 0.018);
    for (const yaw of [0, Math.PI / 2]) m.box(milk, [x, 0.132, z], [0.77, 0.025, 0.19], 0, [0, yaw, 0]);
  }
  for (const d of [-1, 1]) {
    for (let j = -4; j <= 4; j++) m.box(cream, [d * 6.86, 0.44, j * 0.97], [0.19, 0.85, 0.65], 0.09);
    m.box(wood, [d * 6.86, 0.68, 0], [0.2, 0.17, 8.86], 0.06);
    m.disc(wood, [d * 6.14, 0.43, 2.6], 0.56, 0.75);
    m.disc(peach, [d * 6.14, 0.85, 2.6], 0.62, 0.13);
  }
  // Paint pots with an oversized brush, and a radio with a brass aerial.
  m.disc(milk, [-6.14, 1, 2.6], 0.5, 0.18);
  themes.forEach((c, i) => m.disc(c, [-6.14 + (i % 2 ? 0.23 : -0.23), 1.13, 2.4 + (i >> 1) * 0.4], 0.17, 0.15));
  m.rod(amber, [-6.14, 1.09, 2.6], [-5.91, 1.91, 2.6], 0.09);
  m.oval(cherry, [-5.88, 1.98, 2.6], [0.18, 0.27, 0.18]);
  m.box(blue, [6.14, 1.35, 2.6], [1.32, 0.94, 0.75], 0.13);
  m.box(sky, [6.14, 1.38, 2.94], [1.18, 0.74, 0.17], 0.06);
  for (const x of [5.86, 6.42]) {
    m.disc(ink, [x, 1.36, 3.04], 0.25, 0.09, front);
    m.disc(gold, [x, 1.36, 3.1], 0.13, 0.06, front);
  }
  m.rod(milk, [5.82, 1.76, 2.6], [6.52, 2.35, 2.6], 0.035);
  m.oval(cherry, [6.52, 2.35, 2.6], [0.11, 0.11, 0.11]);
  return m.merge();
}

export function lodge(color: string) {
  const m = new Parts();
  for (let i = -9; i <= 9; i++) {
    const h = 4.76 - Math.abs(i) * 0.168;
    m.box(color, [i * 0.72, h / 2, -4.46], [0.72, h, 0.36], 0.065);
  }
  for (const d of [-1, 1]) {
    m.box(wood, [d * 6.72, 1.62, -4.29], [0.38, 3.27, 0.66], 0.07);
    m.box(cream, [d * 3.48, 3.96, -4.42], [7.6, 0.43, 1.84], 0.14, [0, 0, -d * 0.23]);
    m.box(blue, [d * 3.48, 4.16, -4.42], [7.7, 0.42, 2.03], 0.16, [0, 0, -d * 0.23]);
    const x = d * 5.12;
    m.box(cream, [x, 1.74, -4.25], [2.05, 2.12, 0.25], 0.11);
    for (const u of [-1, 1]) for (const v of [-1, 1])
      m.box(v < 0 ? '#79cbdc' : '#ace8ef', [x + u * 0.46, 1.76 + v * 0.46, -4.11], [0.79, 0.78, 0.09], 0.04);
    m.box(wood, [x, 0.78, -3.96], [2.4, 0.19, 0.7], 0.08);
    for (let i = 1; i < 7; i++) {
      const y = 3.92 - i * 0.132 - Math.sin(i / 7 * Math.PI) * 0.35;
      m.rod(ink, [d * (i - 0.5), 4.052 - i * 0.132 - Math.sin((i - 1) / 7 * Math.PI) * 0.35, -3.43], [d * (i + 0.5), y, -3.43], 0.028);
      m.oval(shades[i - 1], [d * (i + 0.5), y - 0.13, -3.43], [0.14, 0.19, 0.14]);
    }
  }
  m.disc(blue, [0, 3.92, -3.57], 1.05, 0.38, front);
  m.disc(gold, [0, 3.92, -3.34], 0.92, 0.18, front);
  m.oval(wood, [0, 3.68, -3.21], [0.49, 0.33, 0.1]);
  for (const x of [-0.55, -0.19, 0.19, 0.55])
    m.oval(wood, [x, 4.38 - Math.abs(x) * 0.55, -3.21], [0.15, 0.19, 0.09]);
  m.box(blue, [0, 1.66, -4.19], [6.88, 1.95, 0.28], 0.12);
  m.box(wood, [0, 0.86, -3.76], [7.23, 0.35, 1.18], 0.11);
  m.box(peach, [0, 1, -3.76], [7.18, 0.15, 1.21], 0.07);
  cups.forEach((_, i) => {
    m.disc(ribbons[i], [ledge(i), 1.11, -3.75], 0.47, 0.09);
    m.add(new TorusGeometry(0.35, 0.042, 6, 16), '#537792', [ledge(i), 1.79, -4.02]);
  });
  return m.merge();
}

export function clubPiece(kind: Piece) {
  const m = new Parts();
  const cup = cups.findIndex(c => c === kind);
  if (cup >= 0) {
    m.box(ink, [0, 0.12, 0], [0.72, 0.24, 0.61], 0.065);
    m.box(ribbons[cup], [0, 0.14, 0.31], [0.51, 0.12, 0.04]);
    m.disc(amber, [0, 0.39, 0], 0.12, 0.32);
    for (const d of [-1, 1]) m.add(new TorusGeometry(0.2, 0.055, 6, 14), amber, [d * 0.35, 0.83, 0]);
    m.add(new CylinderGeometry(0.41, 0.17, 0.6, 16), gold, [0, 0.79, 0]);
    m.disc('#fff078', [0, 1.1, 0], 0.45, 0.11);
    m.disc(ribbons[cup], [0, 0.81, 0.32], 0.17, 0.1, front);
    m.oval(milk, [0, 0.82, 0.38], [0.077, 0.077, 0.03]);
  } else if (kind === 'sofa') {
    m.box('#912b49', [0, 0.26, 0], [1.9, 0.39, 1.16], 0.11);
    m.box(cherry, [0, 0.84, -0.49], [1.93, 1.19, 0.48], 0.21);
    for (const d of [-1, 1]) {
      m.box('#ff8c83', [0.37 * d, 0.56, 0.18], [0.73, 0.35, 0.93], 0.13);
      m.box(cherry, [0.9 * d, 0.63, 0.13], [0.37, 0.72, 1.19], 0.17);
      m.box(d < 0 ? gold : sea, [d * 0.45, 1, -0.11], [0.54, 0.53, 0.23], 0.11, [-0.28, 0, -0.26 * d]);
    }
  } else if (kind === 'drum') {
    m.disc(sky, [0, 0.46, 0], 0.71, 0.88);
    for (const y of [0.12, 0.88]) m.disc(gold, [0, y, 0], 0.77, 0.17);
    m.disc(milk, [0, 0.97, 0], 0.67, 0.06);
    m.smile(0.56, 0.71, 0.66);
  } else if (kind === 'table') return decor(2);
  else if (kind === 'bed') return decor(0);
  else if (kind === 'plant') return decor(9);
  else if (kind === 'lamp') return decor(5);
  else {
    const toy = makeToy(kind as Treasure);
    toy.computeBoundingBox();
    return toy.translate(0, -toy.boundingBox!.min.y, 0);
  }
  return m.merge();
}
