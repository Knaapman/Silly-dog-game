import * as T from 'three';
import { Model } from '../village/market-models';
import { colours, star } from './fair-art';
import { court, rubber } from './fair-arcade';

const ink = '#282557',
  ivory = '#fff5cf',
  yellow = '#ffc236',
  coral = '#ff4269',
  mint = '#68ffec',
  grape = '#7b4ecb';

export function bumperCourt() {
  const m = new Model(),
    h = court.half;
  m.box(ink, [0, 0.034, 0], [2 * h, 0.074, 2 * h]);
  // One merged, low-contrast chequerboard. Keep the four parking spaces
  // open to the path so even a player who never jumps can reach a car.
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++) {
      m.box(
        (i + j) % 2 ? '#464496' : '#5551a5',
        [((i - 3.5) * h) / 4, 0.077, ((j - 3.5) * h) / 4],
        [h / 4 - 0.028, 0.02, h / 4 - 0.028]
      );
    }
  for (const [x, z, w, d] of [
    [-h, 0, 0.47, h * 2],
    [h, 0, 0.47, h * 2],
    [0, -h, h * 2, 0.47],
    [-8, h, 3, 0.47],
    [8, h, 3, 0.47]
  ]) {
    m.box(ink, [x, 0.37, z], [w, 0.69, d], 0.16);
    m.box(w > d ? coral : grape, [x, 0.71, z], [w, 0.23, d], 0.08);
    for (let i = 0, n = Math.round(Math.max(w, d) / 1.44); i < n; i++) {
      const offset = (i + 0.5) / n - 0.5;
      m.box(
        i % 2 ? mint : ivory,
        [x + (w > d ? w * offset : 0), 0.84, z + (d > w ? d * offset : 0)],
        [w > d ? 0.68 : 0.17, 0.074, d > w ? 0.68 : 0.17]
      );
    }
  }
  m.box(grape, [0, 2.1, -h], [6.76, 1.84, 0.39], 0.17);
  m.box(ink, [0, 2.1, -h + 0.18], [6.39, 1.51, 0.22], 0.1);
  for (const x of [-1.5, -0.5, 0.5, 1.5]) m.oval('#5e4d99', [x * 1.41, 2.1, -h + 0.29], [0.537, 0.537, 0.03]);
  for (const side of [-1, 1]) {
    m.rod(grape, [side * 2.35, 0.2, -h], [side * 2.35, 1.5, -h], 0.156);
    for (const z of [-h, h]) {
      const x = side * h;
      m.rod(grape, [x, 0, z], [x, 1.63, z], 0.26);
      m.oval(yellow, [x, 1.68, z], [0.43, 0.43, 0.43]);
      m.oval(ivory, [x - 0.19, 1.83, z + 0.31], [0.091, 0.11, 0.08]);
    }
    for (let i = 0; i < 5; i++) {
      m.box(i % 2 ? yellow : mint, [side * 1.72, 0.1, 8.13 - i * 0.19], [0.32, 0.024, 0.15], 0, [0, side * 0.44, 0]);
    }
    for (let i = -1; i <= 1; i++) m.box(mint, [side * 0.47, 0.11, i * 2.35], [1.18, 0.03, 0.24], 0, [0, -side * 0.55, 0]);
  }
  return m.finish();
}

export function bumperCar(color: string) {
  const m = new Model();
  m.add(ink, new T.CylinderGeometry(rubber, rubber, 0.32, 20), [0, 0.34, 0], [0, 0, 0]);
  m.add(ivory, new T.TorusGeometry(1.028, 0.07, 6, 24), [0, 0.52, 0], [Math.PI / 2, 0, 0]);
  m.oval(color, [0, 0.57, 0], [1.032, 0.47, 1.056], undefined, 16);
  m.oval(ink, [0, 0.883, 0], [0.74, 0.19, 0.68]);
  m.box(color, [0, 1.05, -0.65], [1.35, 0.93, 0.46], 0.21);
  m.box(ink, [0, 1.11, -0.49], [1.12, 0.68, 0.26], 0.12);
  for (const k of [-1, 1]) {
    m.oval(yellow, [k * 0.52, 0.7, 0.83], [0.214, 0.212, 0.107]);
    m.oval(ivory, [k * 0.52, 0.725, 0.91], [0.15, 0.146, 0.069]);
    m.box(coral, [k * 0.55, 0.66, -0.839], [0.311, 0.136, 0.111], 0.05);
    // Padded armrests double as seats for the children's little friends.
    m.oval(color, [k * .81, .818, 0], [.274, .154, .518]);
    m.oval(ivory, [k * .81, .922, .035], [.254, .086, .34]);
  }
  m.box(ink, [0, 0.647, 1.02], [0.434, 0.085, 0.081], 0.03);
  m.rod(ivory, [0.73, 0.65, -0.59], [0.8, 2.54, -0.84], 0.035);
  m.oval(yellow, [0.8, 2.56, -0.84], [0.16, 0.16, 0.16]);
  star(m, 0, 1.11, -0.93, 0.268);
  return m.finish();
}

export function cabinet(expert: boolean) {
  const m = new Model(),
    color = expert ? coral : '#02bba9';
  m.box(grape, [0, 2.39, -1.13], [6.62, 4.76, 0.39], 0.16);
  m.box(ink, [0, 2.48, -0.927], [6.11, 4.08, 0.16], 0.08);
  m.box(color, [0, 0.534, 0], [6.63, 1.04, 2.81], 0.17);
  m.box(ivory, [0, 1.048, 0], [6.73, 0.19, 2.78], 0.08);
  m.box(ink, [0, 0.585, 1.41], [2.09, 0.57, 0.122], 0.06);
  m.box(color, [0, 4.73, -1.07], [6.84, 0.858, 0.829], 0.21);
  m.rod(ivory, [-3.14, 4.56, 0.25], [3.14, 4.56, 0.25], 0.08);
  for (const k of [-1, 1]) {
    m.box(color, [k * 3.18, 2.48, -0.34], [0.32, 4.52, 1.88], 0.13);
    for (let i = 0; i < 6; i++) m.oval(i % 2 ? yellow : ivory, [k * 3.18, 1.45 + i * 0.55, 0.604], [0.128, 0.128, 0.09]);
    star(m, k * 2.16, 0.51, 1.416, 0.31);
    if (expert) star(m, k * 0.96, 4.94, -0.55, 0.47);
    for (let i = 0; i < 4; i++) m.oval(ivory, [k * (1.71 + i * 0.414), 4.76, -0.654], [0.11, 0.11, 0.11]);
  }
  star(m, 0, 4.94, -0.55, 0.526);
  for (let i = 0; i < 15; i++) m.oval(colours[i % 4], [(i - 7) * 0.4, 1.17, -0.41], [0.26, 0.238, 0.29]);
  for (const [i, tone] of [ink, color, ivory].entries()) {
    m.add(tone, new T.CylinderGeometry(1.62 - i * 0.21, 1.62 - i * 0.21, 0.043, 28), [0, 0.064 + i * 0.036, 3.06], [0, 0, 0]);
  }
  return m.finish();
}

export function grip() {
  const m = new Model();
  m.oval(coral, [0, 0.025, 0], [0.326, 0.295, 0.324]);
  m.box(ivory, [0, -0.077, 0], [0.84, 0.18, 0.38], 0.071);
  return m.finish();
}

export function finger() {
  const m = new Model();
  m.rod(ivory, [0, 0, 0], [0.481, -0.416, 0], 0.083);
  m.rod(yellow, [0.481, -0.416, 0], [0.357, -0.813, 0], 0.113);
  m.oval(coral, [0.48, -0.416, 0.085], [0.14, 0.14, 0.08]);
  return m.finish();
}

export function teddy(color: string) {
  const m = new Model();
  m.oval(color, [0, -0.206, 0], [0.407, 0.423, 0.372]);
  m.oval(ivory, [0, -0.246, 0.239], [0.284, 0.27, 0.15]);
  m.oval(color, [0, 0.203, 0], [0.515, 0.458, 0.444], undefined, 14);
  for (const k of [-1, 1]) {
    m.oval(color, [k * 0.376, 0.544, -0.051], [0.203, 0.192, 0.153]);
    m.oval('#ff8c99', [k * 0.376, 0.544, 0.065], [0.117, 0.114, 0.068]);
    m.oval(color, [k * 0.312, -0.454, 0.155], [0.194, 0.197, 0.229]);
    m.oval(color, [k * 0.426, -0.142, 0.022], [0.178, 0.245, 0.178], [0, 0, 0.48 * k]);
    m.oval(ink, [k * 0.196, 0.24, 0.397], [0.064, 0.079, 0.047]);
    m.oval(ivory, [k * 0.178, 0.269, 0.432], [0.022, 0.025, 0.02]);
    m.oval('#ff828e', [k * 0.288, 0.129, 0.345], [0.072, 0.048, 0.045]);
  }
  m.oval(ivory, [0, 0.101, 0.412], [0.179, 0.122, 0.098]);
  m.oval(ink, [0, 0.146, 0.502], [0.067, 0.049, 0.043]);
  return m.finish();
}
