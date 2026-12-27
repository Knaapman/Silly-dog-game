import { CylinderGeometry, TorusGeometry } from 'three';
import { Model } from '../village/market-models';
import { star } from './fair-art';

const pink = '#ff386c', berry = '#bf1453', blush = '#ff8aa3', cream = '#fff6db';
const teal = '#12d3c4', blue = '#355ad2', gold = '#ffbd18', navy = '#2c2348';
const flat: [number, number, number] = [Math.PI / 2, 0, 0];

// Twists of one long balloon. The head and tail wobble around their knots.
export function balloonPup() {
  const body = new Model(), head = new Model(), tail = new Model();
  body.oval(pink, [0, 1.06, 0], [0.46, 0.46, 1.09], undefined, 20);
  body.oval(blush, [-0.31, 1.36, 0], [0.058, 0.065, 0.38]);
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      body.oval(end < 0 ? berry : pink, [0.26 * side, 0.6, end * 0.86], [0.218, 0.6, 0.24], [0.14 * -end, 0, 0.17 * side], 14);
      body.oval(blush, [0.27 * side - 0.13, 0.54, end * 0.86 + 0.16], [0.036, 0.23, 0.032]);
    }
  }
  body.oval(pink, [0, 1.54, 0.86], [0.36, 0.63, 0.34], [0.22, 0, 0], 14);
  body.add(teal, new TorusGeometry(0.35, 0.106, 8, 24), [0, 1.6, 0.87], flat);
  star(body, 0, 1.48, 1.35, 0.155);
  tail.oval(pink, [0, 0.35, -0.29], [0.18, 0.56, 0.18], [-0.69, 0, 0], 12);
  tail.oval(gold, [0, 0.77, -0.63], [0.205, 0.205, 0.205]);
  head.oval(pink, [0, 0.43, 0.15], [0.79, 0.77, 0.71], undefined, 22);
  for (const d of [-1, 1]) {
    head.oval(berry, [0.73 * d, 0.44, 0], [0.33, 0.77, 0.34], [0.4, 0, d * 0.41], 14);
    head.oval(blush, [d * 0.77, 0.58, 0.33], [0.055, 0.19, 0.04], [0.41, 0, 0.41 * d]);
    head.oval(navy, [0.313 * d, 0.51, 0.815], [0.093, 0.15, 0.068]);
    head.oval('#ffffff', [0.313 * d - 0.018, 0.57, 0.872], [0.034, 0.041, 0.022]);
    head.oval(cream, [0.164 * d, 0.206, 0.795], [0.249, 0.232, 0.295]);
    head.oval(blush, [d * 0.49, 0.3, 0.697], [0.106, 0.058, 0.061]);
  }
  head.oval(navy, [0, 0.359, 1.042], [0.166, 0.124, 0.122]);
  head.oval('#ffffff', [-0.059, 0.403, 1.14], [0.032, 0.026, 0.017]);
  head.oval('#ff7295', [0, -0.029, 0.89], [0.13, 0.207, 0.081], [0, 0, -0.21]);
  head.oval('#fff9dc', [-0.305, 0.912, 0.583], [0.139, 0.044, 0.061], [0, 0.26, 0.51]);
  head.add(teal, new CylinderGeometry(0.023, 0.39, 0.74, 16), [0, 1.46, 0.13], [0, 0, -0.16]);
  head.add(gold, new TorusGeometry(0.39, 0.061, 7, 18), [-0.06, 1.08, 0.13], [Math.PI / 2, -0.16, 0]);
  head.oval(gold, [0.06, 1.87, 0.13], [0.14, 0.14, 0.14]);
  return { body: body.finish(), head: head.finish(), tail: tail.finish() };
}

export function bellows() {
  const m = new Model();
  for (const [i, colour] of [navy, teal, cream, blue].entries()) {
    m.add(colour, new CylinderGeometry(2.2 - i * 0.13, 2.25 - i * 0.13, 0.058, 36), [0, 0.068 + i * 0.057, 0], [0, 0, 0]);
  }
  for (let i = 0; i < 22; i++) {
    const a = i * Math.PI / 11;
    m.oval(i % 2 ? gold : cream, [Math.sin(a) * 1.59, 0.267, Math.cos(a) * 1.59], [0.104, 0.061, 0.104]);
  }
  // Big upward arrow on the foot pedal.
  m.box(cream, [0, 0.275, 0.2], [0.4, 0.044, 1.53]);
  for (const d of [-1, 1]) {
    m.box(cream, [d * 0.38, 0.278, -0.54], [0.42, 0.047, 1.33], 0, [0, d * 0.82, 0]);
  }
  return m.finish();
}
