import { Parts, sky, sea, ink, cherry, milk, gold } from '../yard/toys';
export const stalls = [-22, -9, 9, 22];
export const tones = [sea, cherry, sky, '#884fd3'];
export function booth(n: number) {
  const m = new Parts(),
    c = tones[n];
  m.box(c, [0, 0.06, 0], [9, 0.12, 7], 0.04);
  for (const d of [-1, 1]) {
    m.box(milk, [4 * d, 1.65, -2.62], [0.27, 3.3, 0.27], 0.07);
    m.box(c, [4 * d, 1, -1.7], [0.32, 2, 2.2], 0.14);
  }
  m.box(c, [0, 1.2, -3], [8, 2.4, 0.28], 0.09);
  for (let i = -4; i <= 4; i++) m.box(i % 2 ? milk : c, [i, 3.34, -2.51], [1.02, 0.37, 2.32], 0.08, [0.21, 0, 0]);
  m.disc(milk, [0, 3.62, -1.22], 1.22, 0.35, [Math.PI / 2, 0, 0]);
  if (n === 0) {
    for (const d of [0, 1]) m.box(cherry, [0, 3.62, -1], [d ? 0.51 : 1.55, d ? 1.55 : 0.51, 0.15], 0.04);
    m.box(milk, [0, 0.84, 0], [3, 0.22, 1.63], 0.12);
    m.disc(ink, [0, 0.44, 0], 0.44, 0.85);
    m.disc(sky, [2.8, 0.4, 1], 1, 0.8);
    m.disc('#84f3ff', [2.8, 0.82, 1], 0.94, 0.09);
    for (const d of [-1, 1]) m.rod(ink, [-2.8 + d * 0.33, 1.6, 0.1], [-2.8, 0.8, 0.1], 0.07);
    m.disc(milk, [-2.8, 0.7, 0.13], 0.28, 0.2, [Math.PI / 2, 0, 0]);
  } else if (n === 1) {
    m.oval(cherry, [0, 3.59, -1], [0.62, 0.59, 0.19]);
    m.oval(sea, [0.33, 4.14, -1], [0.31, 0.15, 0.13]);
    m.box('#ae6639', [0, 0.5, 0], [2.53, 1, 1.5], 0.1);
    m.disc(milk, [0, 1.05, 0], 0.86, 0.13);
    m.disc(gold, [0, 1.15, 0], 0.55, 0.14);
  } else if (n === 2) {
    m.box(sky, [0, 3.63, -1], [1.62, 1.02, 0.14], 0.05);
    for (const d of [-1, 1]) m.rod(milk, [0, 3.51, -0.89], [0.72 * d, 4.07, -0.89], 0.053);
  } else {
    m.disc(ink, [0, 3.6, -1], 0.76, 0.18, [Math.PI / 2, 0, 0]);
    m.disc(gold, [0, 3.6, -0.87], 0.41, 0.2, [Math.PI / 2, 0, 0]);
    for (const x of [-3.35, 3.35]) for (let i = 0; i < 5; i++) m.disc(i % 2 ? milk : sky, [x, 0.4 + i * 0.52, 0.24], 0.55, 0.55);
    for (let i = 0; i < 4; i++) m.disc([sky, cherry, ink, gold][i], [(i - 1.5) * 2, 0.17, 2.35], 0.89, 0.12);
  }
  return m.merge();
}
export function medic() {
  const m = new Parts();
  m.box(milk, [0, 0.83, 0], [2.64, 1.21, 3.85], 0.28);
  m.box(sky, [0, 1.28, 1.63], [2.32, 0.52, 0.62], 0.15);
  m.box(cherry, [0, 1.59, 1.18], [1.12, 0.24, 0.31], 0.07);
  for (const d of [-1, 1]) {
    for (const i of [0, 1]) m.box(cherry, [d * 1.325, 0.97, -0.45], [0.08, i ? 0.76 : 0.23, i ? 0.23 : 0.76], 0.03);
    for (const z of [-1.17, 1.17]) {
      m.disc(ink, [d * 1.27, 0.46, z], 0.46, 0.32, [0, 0, Math.PI / 2]);
      m.disc(milk, [d * 1.45, 0.46, z], 0.23, 0.1, [0, 0, Math.PI / 2]);
    }
  }
  m.smile(0.75, 1.93, 0.89);
  return m.merge();
}
export function uniform(k: number) {
  const m = new Parts();
  const c = [milk, gold, sky, ink][k];
  m.disc(c, [0, 1.47, 0], 0.51, 0.21);
  m.disc(c, [0, 1.34, 0.14], 0.58, 0.075);
  if (k === 0) for (const d of [0, 1]) m.box(cherry, [0, 1.48, 0.53], [d ? 0.1 : 0.34, d ? 0.34 : 0.1, 0.06]);
  if (k === 2) m.box(gold, [0, 1.48, 0.52], [0.27, 0.16, 0.07]);
  m.rod(c, [-0.3, 0.81, 0.38], [0.28, 0.29, 0.45], 0.076);
  return m.merge();
}
