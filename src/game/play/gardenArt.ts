import { Parts, sky, milk, sea, cherry, amber, gold, ink } from '../yard/toys';
import { makeToy } from './toyArt';
const wood = '#ac6346',
  grass = '#7ed850',
  leaf = '#26995b',
  pink = '#ef77bf';
function chest(m: Parts, x: number, y: number, z: number) {
  m.box(amber, [x, y + 0.42, z], [1.52, 0.82, 1], 0.1);
  m.box(sea, [x, y + 0.89, z], [1.62, 0.24, 1.11], 0.09);
}
export function gardenFloor(color: string) {
  const m = new Parts();
  m.box('#a6df83', [0, 0.025, -22.4], [10.2, 0.05, 6.45]);
  for (const d of [-1, 1]) m.box(color, [5.14 * d, 0.08, -22.4], [0.15, 0.16, 6.5]);
  chest(m, -5, 0, -19.01);
  return m.merge();
}
export function decor(k: number) {
  const m = new Parts(),
    c = [sky, gold, pink, cherry, sea][k % 5];
  if (k === 4) return makeToy('bear').translate(0, 0.64, 0);
  if (k <= 3) {
    const w = k === 1 ? 0.92 : 1.55;
    for (const x of [-1, 1]) for (const z of [-1, 1]) m.rod(wood, [x * w * 0.37, 0, 0.4 * z], [x * w * 0.37, 0.6, 0.4 * z], 0.1);
    m.box(k === 2 ? wood : c, [0, 0.56, 0], [w, 0.25, 1.14], 0.09);
    if (k === 0) m.box(milk, [-0.48, 0.77, 0], [0.52, 0.23, 0.99], 0.1);
    if (k === 1 || k === 3) m.box(c, [0, 0.93, -0.43], [w, 0.9, 0.27], 0.11);
  }
  if (k === 5 || k === 18) {
    m.disc(ink, [0, 0.8, 0], 0.06, 1.6);
    m.disc(wood, [0, 0.1, 0], 0.35, 0.2);
    if (k === 5) m.oval('#fff279', [0, 1.6, 0], [0.42, 0.49, 0.42]);
    else m.box(cherry, [0.44, 1.35, 0], [0.88, 0.59, 0.09], 0.03);
  }
  if (k === 6) {
    m.box(wood, [0, 0.8, 0], [1.5, 1.22, 0.24], 0.09);
    m.box(sky, [0, 0.8, 0.14], [1.25, 1, 0.05]);
    m.oval(gold, [0.28, 1, 0.18], [0.22, 0.22, 0.02]);
    m.box(grass, [0, 0.52, 0.18], [1.26, 0.43, 0.04]);
  }
  if (k === 7 || k === 9 || k === 10) {
    m.disc(wood, [0, 0.17, 0], 0.42, 0.34);
    if (k === 10) {
      m.disc(wood, [0, 0.8, 0], 0.18, 1.55);
      m.oval(leaf, [0, 1.7, 0], [0.9, 0.86, 0.84]);
      m.oval(cherry, [0.32, 1.66, 0.77], [0.18, 0.18, 0.18]);
    } else
      for (const x of [-0.42, 0, 0.42]) {
        m.rod(leaf, [0, 0.3, 0], [x, 0.99, 0], 0.05);
        m.oval(k === 7 ? grass : x === 0 ? pink : gold, [x, 1, 0.03], [0.22, 0.33, 0.2]);
      }
  }
  if (k === 8) {
    m.box(wood, [0, 0.51, 0], [1.8, 0.22, 0.21]);
    for (const x of [-0.75, -0.25, 0.25, 0.75]) m.box(milk, [x, 0.61, 0], [0.29, 1.22, 0.24], 0.06);
  }
  if (k === 11 || k === 12) {
    m.disc(k === 11 ? grass : cherry, [0, 0.16, 0], 0.94, 0.28);
    m.disc(k === 11 ? sky : ink, [0, 0.32, 0], 0.76, 0.08);
    if (k === 12) m.smile(0.17, 0.95, 0.46);
  }
  if (k === 13) {
    m.box(sky, [0, 0.7, 0], [1.22, 0.17, 2.1], 0.07, [0.55, 0, 0]);
    for (const x of [-0.55, 0.55]) m.rod(gold, [x, 0.2, 0.9], [x, 1.36, -0.9], 0.12);
  }
  if (k === 14) {
    for (const x of [-0.82, 0.82]) m.disc(amber, [x, 1, 0], 0.088, 2);
    m.rod(amber, [-0.82, 2, 0], [0.82, 2, 0], 0.09);
    for (const x of [-0.42, 0.42]) m.disc(ink, [x, 1.26, 0], 0.035, 1.4);
    m.box(cherry, [0, 0.58, 0], [1, 0.14, 0.56]);
  }
  if (k === 15) {
    m.box(amber, [0, 0.58, 0], [1.46, 1.15, 1.35], 0.08);
    m.box(ink, [0, 0.45, 0.69], [0.74, 0.91, 0.06], 0.08);
    for (const x of [-1, 1]) m.box(cherry, [x * 0.42, 1.34, 0], [1.09, 0.24, 1.63], 0.06, [0, 0, -x * 0.56]);
  }
  if (k === 16) {
    m.disc(cherry, [0, 0.18, 0], 0.64, 0.36);
    m.disc(ink, [0, 0.37, 0], 0.48, 0.04);
    for (const x of [-0.28, 0, 0.28]) m.oval(amber, [x, 0.42, 0], [0.16, 0.14, 0.17]);
  }
  if (k === 17) {
    chest(m, 0, 0, 0);
    m.smile(0.46, 0.51, 0.73);
  }
  if (k === 19) {
    m.box(ink, [0, 0.06, 0], [1.82, 0.12, 1.93]);
    for (const x of [-0.77, 0.77]) m.box(milk, [x, 0.13, 0], [0.09, 0.04, 1.8]);
    m.box(milk, [0, 0.13, 0], [0.13, 0.05, 0.97]);
    m.box(milk, [0.2, 0.13, -0.22], [0.5, 0.05, 0.5]);
  }
  return m.merge();
}
export function resident(color: string) {
  const m = new Parts();
  m.oval(color, [0, 0.45, 0], [0.44, 0.52, 0.55]);
  m.oval(color, [0, 1, 0.26], [0.5, 0.46, 0.48]);
  m.oval(milk, [0, 0.4, 0.32], [0.27, 0.33, 0.3]);
  m.smile(0.99, 0.74, 0.72);
  for (const x of [-1, 1]) m.oval(color, [x * 0.33, 0.19, 0.3], [0.21, 0.2, 0.31]);
  for (const z of [0, 0.16, 0.32]) m.oval(gold, [0, 1.42, z], [0.1, 0.16, 0.1]);
  return m.merge();
}
