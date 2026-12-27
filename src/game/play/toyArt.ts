import { Parts, ink, amber, cherry, sky, gold, milk, sea } from '../yard/toys';
import type { Kind } from './items';
import { apple } from '../lands/farm-country';

// Keep the same striped scarf on the patient, on the table and during the hug.
export function rescueBear(healed: boolean) {
  const m = new Parts();
  const fur = '#aa582e';
  m.oval(fur, [0, -0.07, 0], [0.46, 0.53, 0.36]);
  m.oval('#ed974d', [0, 0.47, 0], [0.59, 0.51, 0.44]);
  m.oval('#ffc887', [0, 0.29, 0.39], [0.26, 0.19, 0.1]);
  m.oval(ink, [0, 0.35, 0.49], [0.082, 0.06, 0.04]);
  for (const d of [-1, 1]) {
    const droop = !healed && d > 0;
    const x = droop ? 0.56 : 0.44 * d, y = droop ? 0.44 : 0.83;
    m.oval(fur, [x, y, 0.07], [0.23, droop ? 0.33 : 0.23, 0.15]);
    m.oval('#ffab99', [x, y, 0.19], [0.139, droop ? 0.22 : 0.13, 0.065]);
    m.oval(fur, [d * 0.31, -0.43, 0.2], [0.22, 0.21, 0.24]);
    m.oval(fur, [d * 0.46, healed ? 0 : -0.16, healed ? 0.33 : 0], [0.15, 0.19, healed ? 0.42 : 0.18]);
    m.oval(ink, [0.24 * d, 0.53, 0.407], [0.073, 0.091, 0.051]);
    m.oval(milk, [0.24 * d - 0.02, 0.56, 0.451], [0.026, 0.026, 0.01]);
    m.rod(ink, [0, healed ? 0.2 : 0.262, 0.486], [0.116 * d, healed ? 0.27 : 0.196, 0.48], 0.021);
  }
  m.disc(cherry, [0, 0.034, 0], 0.443, 0.172);
  m.disc(milk, [0, 0.034, 0], 0.45, 0.042);
  if (healed) {
    m.box(milk, [0.42, 0.82, 0.23], [0.49, 0.24, 0.14], 0.06, [0, 0, -0.44]);
    m.box(cherry, [0.42, 0.82, 0.31], [0.12, 0.12, 0.04], 0.025);
  } else {
    m.oval(sky, [-0.29, 0.362, 0.398], [0.058, 0.097, 0.048]);
    m.rod(fur, [-0.32, 0.68, 0.37], [-0.156, 0.752, 0.37], 0.026);
  }
  return m.merge();
}

export function makeToy(k: Kind) {
  if (k === 'rescue') return rescueBear(false);
  const m = new Parts();
  if (k === 'plate') {
    m.disc(milk, [0, 0, 0], 0.68, 0.14);
    m.disc(gold, [0, 0.1, 0], 0.51, 0.19);
    for (const d of [-1, 1]) m.oval(d === 1 ? cherry : sea, [d * 0.21, 0.23, 0], [0.19, 0.15, 0.19]);
  }
  if (k === 'square' || k === 'round') {
    if (k === 'square') m.box(cherry, [0, 0, 0], [0.96, 0.95, 0.96], 0.08);
    else m.disc(sky, [0, 0, 0], 0.54, 0.9);
    m.box(milk, [0, 0, 0], [0.15, 1, k === 'square' ? 1 : 1.13]);
    m.box(gold, [0, 0.47, 0], [1, 0.09, 0.16]);
    for (const d of [-1, 1]) m.oval(gold, [0.12 * d, 0.6, 0], [0.15, 0.12, 0.09]);
  }
  if (k === 'apple') return apple();
  if (k === 'ball') {
    m.oval(milk, [0, 0, 0], [0.5, 0.5, 0.5]);
    m.disc(cherry, [0, 0, 0], 0.505, 0.19);
    for (const d of [-1, 1]) m.disc(sky, [0, d * 0.37, 0], 0.38, 0.13);
  }
  if (k === 'carrot') {
    m.oval(amber, [0, 0, 0], [0.28, 0.53, 0.28]);
    for (const d of [-1, 0, 1]) m.rod(sea, [0, 0.36, 0], [d * 0.25, 0.74, 0], 0.09);
  }
  if (k === 'block') {
    m.box(gold, [0, 0, 0], [0.87, 0.78, 0.87], 0.1);
    for (const d of [-1, 1]) m.disc(gold, [0.2 * d, 0.4, 0], 0.14, 0.11);
    m.smile(0, 0.44, 0.63);
  }
  if (k === 'snow') m.oval('#d9faff', [0, 0, 0], [0.48, 0.48, 0.48]);
  if (k === 'bucket') {
    m.disc(sky, [0, 0, 0], 0.44, 0.64);
    m.disc(ink, [0, 0.33, 0], 0.39, 0.02);
    m.disc(milk, [0, 0.29, 0], 0.47, 0.05);
    m.rod(gold, [-0.42, 0.25, 0], [0, 0.68, 0], 0.052);
    m.rod(gold, [0, 0.68, 0], [0.42, 0.25, 0], 0.052);
    m.smile(0, 0.44, 0.55);
  }
  if (k === 'balloon') {
    m.oval('#ff529c', [0, 0.54, 0], [0.5, 0.61, 0.5]);
    m.oval(milk, [-0.18, 0.83, 0.4], [0.093, 0.14, 0.05]);
    m.rod(milk, [0, 0, 0], [0, -0.45, 0], 0.022);
    m.smile(0.41, 0.5, 0.6);
  }
  if (k === 'bear') {
    m.oval(amber, [0, -0.14, 0], [0.34, 0.4, 0.27]);
    m.oval('#ffb961', [0, 0.26, 0], [0.44, 0.36, 0.33]);
    for (const d of [-1, 1]) {
      m.oval(amber, [d * 0.33, 0.52, 0], [0.16, 0.16, 0.13]);
      m.oval(amber, [d * 0.26, -0.4, 0.15], [0.17, 0.19, 0.2]);
    }
    m.smile(0.25, 0.33, 0.62);
    m.disc(sea, [0, -0.035, 0], 0.35, 0.1);
  }
  return m.merge();
}
export function trailer(n: number) {
  const m = new Parts(),
    len = n > 3 ? 1.42 : 0.82;
  m.box(ink, [0, 0, 0], [2, 0.14, len], 0.05);
  for (const d of [-1, 1]) {
    m.box(amber, [0, 0.12, d * len * 0.5], [2, 0.23, 0.09], 0.035);
    m.box(gold, [d * 0.95, 0.12, 0], [0.12, 0.24, len], 0.035);
    if (n === 4) {
      m.disc(ink, [d * 0.87, -0.37, 0], 0.49, 0.18, [0, 0, Math.PI / 2]);
      m.disc(gold, [d, -0.37, 0], 0.24, 0.15, [0, 0, Math.PI / 2]);
    }
  }
  if (n === 4) m.rod(ink, [0, -0.06, 0], [0, -0.06, 2], 0.085);
  for (let i = 0; i < n; i++) m.disc(milk, [((i % 3) - 1) * 0.58, 0.08, (n > 3 ? 0.325 : 0) - Math.floor(i / 3) * 0.65], 0.2, 0.03);
  return m.merge();
}
