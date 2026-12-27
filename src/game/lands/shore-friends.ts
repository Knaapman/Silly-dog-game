import { Parts, amber, gold, ink, milk, cherry, sea } from '../yard/toys';

export const tints = ['#fd4763', '#19bfaa', '#9856f5'];
const cream = '#fff5db';

function eyes(m: Parts, height: number, front: number, stalks: boolean) {
  for (const d of [-1, 1]) {
    const x = d * 0.254;
    if (stalks) {
      m.rod(cherry, [x, height - 0.4, front], [x, height, front], 0.093);
      m.oval(cream, [x, height, front], [0.222, 0.252, 0.215]);
    }
    const z = front + (stalks ? 0.179 : 0);
    m.oval(ink, [x, height, z], [0.095, 0.126, 0.073]);
    m.oval('#ffffff', [x - 0.022, height + 0.047, z + 0.063], [0.034, 0.037, 0.02], 8);
  }
}

function crab(i: number) {
  const m = new Parts();
  m.oval(cherry, [0, 0.53, 0], [0.87, 0.54, 0.59]);
  m.oval('#ffbb7a', [0, 0.46, 0.41], [0.53, 0.26, 0.186]);
  eyes(m, 1.18, 0.36, true);
  for (const d of [-1, 1]) {
    for (const z of [-0.36, 0, 0.36]) {
      m.rod(cherry, [0.54 * d, 0.47, z], [0.92 * d, 0.31, z * 1.24], 0.083);
      m.rod('#e73842', [0.92 * d, 0.31, z * 1.24], [1.01 * d, 0.06, z * 1.43], 0.077);
    }
    m.rod(ink, [0, 0.44, 0.605], [0.14 * d, 0.51, 0.601], 0.026);
    m.oval('#ff8c82', [0.51 * d, 0.64, 0.49], [0.111, 0.057, 0.036]);
    m.oval(tints[i], [0.57 * d, 1.16, 0.22], [0.16, 0.248, 0.196]);
  }
  // Headphones and matching shell buttons identify the three musicians.
  m.rod(tints[i], [-0.54, 1.25, 0.21], [-0.33, 1.57, 0.21], 0.065);
  m.rod(tints[i], [0.54, 1.25, 0.21], [0.33, 1.57, 0.21], 0.065);
  m.rod(tints[i], [-0.35, 1.57, 0.21], [0.35, 1.57, 0.21], 0.065);
  return m.merge();
}

function claw() {
  const m = new Parts();
  m.rod('#e5393e', [0, 0, 0], [0.34, 0.25, -0.02], 0.104);
  m.oval(cherry, [0.39, 0.3, 0], [0.272, 0.282, 0.261]);
  for (const d of [-1, 1]) m.oval(cherry, [0.39 + 0.155 * d, 0.52, 0.06], [0.108, 0.216, 0.16]);
  m.oval('#ff9a79', [0.32, 0.32, 0.24], [0.103, 0.063, 0.04]);
  return m.merge();
}

function shell(i: number) {
  const m = new Parts();
  m.disc(ink, [0, 0.044, 0], 1.335, 0.075);
  m.disc(tints[i], [0, 0.102, 0], 1.249, 0.071);
  for (let j = -3; j <= 3; j++) {
    const a = j * 0.345;
    const end: [number, number, number] = [Math.sin(a), 0.174, 0.185 - 1.07 * Math.cos(a)];
    m.rod(j % 2 ? '#ffcf80' : cream, [0, 0.16, 0.78], end, 0.135);
    m.oval(cream, end, [0.173, 0.11, 0.18]);
  }
  m.oval(milk, [0, 0.22, 0.68], [0.46, 0.14, 0.22]);
  return m.merge();
}

function note(i: number) {
  const m = new Parts();
  m.oval(tints[i], [-0.109, 0, 0], [0.26, 0.196, 0.132]);
  m.rod(tints[i], [0.068, 0, 0], [0.068, 0.78, 0], 0.074);
  m.rod(tints[i], [0.068, 0.78, 0], [0.41, 0.64, 0], 0.092);
  return m.merge();
}

function penguin(i: number) {
  const m = new Parts();
  m.oval(ink, [0, 0.81, 0], [0.715, 0.82, 0.64]);
  m.oval(ink, [0, 1.5, 0], [0.76, 0.687, 0.644]);
  m.oval('#fffdf6', [0, 0.72, 0.25], [0.566, 0.65, 0.465]);
  for (const d of [-1, 1]) {
    m.oval(amber, [0.313 * d, 0.116, 0.19], [0.292, 0.121, 0.373]);
    m.oval('#ffffff', [d * 0.24, 1.49, 0.407], [0.383, 0.383, 0.246]);
    m.oval('#ff9782', [d * 0.456, 1.4, 0.61], [0.114, 0.066, 0.03]);
  }
  m.oval(gold, [0, 1.355, 0.637], [0.21, 0.115, 0.242]);
  eyes(m, 1.554, 0.646, false);
  m.oval(tints[i], [0, 2.047, 0], [0.671, 0.436, 0.555]);
  m.disc(tints[i], [0, 1.974, 0], 0.696, 0.179);
  m.disc(milk, [0, 2.001, 0], 0.706, 0.061);
  m.oval(milk, [0, 2.481, 0], [0.167, 0.19, 0.164]);
  m.disc(tints[i], [0, 1.074, 0], 0.72, 0.167);
  m.box(tints[i], [-0.356, 0.872, 0.623], [0.23, 0.47, 0.11], 0.05, [0, 0, -0.38]);
  return m.merge();
}

function flipper() {
  const m = new Parts();
  m.oval(ink, [0.245, -0.23, 0], [0.23, 0.411, 0.215]);
  return m.merge();
}

function floe() {
  const m = new Parts();
  m.box('#4dd4ff', [0, 0.51, 0], [2.41, 0.98, 1.99], 0.19);
  for (const d of [-1, 1]) {
    m.box('#c6ffff', [0.96 * d, 0.58, 0.97], [0.105, 0.595, 0.06], 0.03, [0, 0, -0.42]);
    m.oval('#ffffff', [d, 0.99, -0.51], [0.209, 0.138, 0.34]);
  }
  m.rod('#098ae2', [-0.32, 0.91, 1.002], [0.095, 0.566, 1.002], 0.038);
  m.rod('#098ae2', [0.095, 0.566, 1.002], [-0.16, 0.09, 1.002], 0.038);
  m.rod('#098ae2', [0.095, 0.566, 1.002], [0.515, 0.66, 1.002], 0.038);
  return m.merge();
}

function up() {
  const m = new Parts();
  for (const d of [-1, 1]) {
    m.rod(sea, [0.377 * d, 0, 0], [0, 0.34, 0], 0.127);
    m.rod(milk, [0.377 * d, 0, 0.081], [0, 0.34, 0.081], 0.083);
  }
  return m.merge();
}

export function friends(band: boolean) {
  return {
    bodies: tints.map((_, i) => band ? crab(i) : penguin(i)),
    arm: band ? claw() : flipper(),
    pads: band ? tints.map((_, i) => shell(i)) : [floe()],
    marks: band ? tints.map((_, i) => note(i)) : [up()]
  };
}
