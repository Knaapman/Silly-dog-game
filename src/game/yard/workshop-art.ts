import * as T from 'three';
import { Parts, cherry, sky, amber, ink, sea, milk, gold } from './toys';
import { hammer } from './works-art';
import { bench } from './workshop';

export const colors = [cherry, sky, gold, sea, '#9b69f5', ink];
export const jewels = ['#34f7ea', '#ff6eaf', '#ffd439'];

export function piece(kind: number) {
  if (kind === 5) return hammer().rotateZ(-0.62);
  const m = new Parts(),
    c = colors[kind];
  m.box(c, [0, 0, 0], [2.035, 1.05, 2.1], 0.106);
  // A lip on each side and two moulded studs make a stack easy to read
  // from above. Its playable top is flat, whatever the child picked.
  m.box('#fff2c6', [0, 0.391, 1.05], [1.84, 0.069, 0.026]);
  for (const s of [-1, 1]) {
    m.disc(c, [s * 0.5, 0.552, 0], 0.326, 0.1);
    m.disc(milk, [s * 0.5, 0.59, 0], 0.234, 0.025);
  }
  if (kind === 0) {
    for (const k of [-1, 1]) m.box('#ce3646', [0.41 * k, -0.199, 1.057], [0.73, 0.306, 0.05], 0.024);
    m.box('#ff8457', [0, 0.137, 1.057], [0.77, 0.27, 0.05], 0.021);
  } else if (kind === 1) {
    for (const s of [-1, 1]) {
      m.box(milk, [s * 0.424, -0.072, 1.055], [0.676, 0.71, 0.07], 0.034);
      m.box('#2965ab', [s * 0.424, -0.072, 1.099], [0.532, 0.56, 0.058], 0.024);
      m.box('#85efff', [s * 0.424, 0.015, 1.14], [0.079, 0.404, 0.03], 0, [0, 0, -0.55]);
    }
  } else if (kind === 2) {
    m.smile(0.058, 1.055, 1.13);
  } else if (kind === 3) {
    for (const s of [-1, 1]) {
      m.box('#096f74', [s * 0.348, -0.071, 1.056], [0.59, 0.204, 0.062], 0.015, [0, 0, s * 0.71]);
      m.oval('#8de87b', [s * 0.58, 0.088, 1.098], [0.225, 0.17, 0.078], 7);
      m.oval(milk, [s * 0.218, -0.044, 1.11], [0.093, 0.079, 0.06], 7);
    }
    m.oval('#ff769c', [0, -0.077, 1.109], [0.21, 0.19, 0.107], 9);
  } else {
    m.box('#5e4d9b', [0, -0.296, 1.057], [0.91, 0.427, 0.052]);
    m.disc('#5e4d9b', [0, -0.12, 1.055], 0.46, 0.058, [Math.PI / 2, 0, 0]);
    m.add(new T.TorusGeometry(0.45, 0.072, 6, 16, Math.PI), milk, [0, -0.12, 1.087]);
    for (const k of [-1, 1]) m.box(milk, [k * 0.45, -0.3, 1.085], [0.14, 0.36, 0.13]);
    m.box(amber, [0.23, -0.27, 1.099], [0.082, 0.141, 0.04]);
  }
  return m.merge();
}

export function star() {
  const shape = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      r = i % 2 ? 0.27 : 0.49;
    const x = Math.sin(a) * r,
      y = Math.cos(a) * r;
    if (!i) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const m = new Parts();
  m.add(new T.ExtrudeGeometry(shape, { depth: 0.107, bevelSegments: 1, bevelSize: 0.038, bevelThickness: 0.033 }), gold, [0, 0, 0]);
  m.smile(0.041, 0.148, 0.49);
  return m.merge();
}

export function crystal() {
  const m = new Parts();
  m.add(new T.OctahedronGeometry(0.63).scale(0.82, 1.28, 0.82), '#fdffff', [0, 0, 0]);
  m.add(new T.OctahedronGeometry(0.48).scale(0.86, 0.95, 0.86), '#dbffff', [0, -0.22, 0.065]);
  return m.merge();
}

export function finder() {
  const m = new Parts();
  for (let i = 0; i < 4; i++) {
    const a = Math.PI * 0.5 * i;
    m.add(new T.TorusGeometry(0.98, 0.082, 6, 9, 1.03), '#ffffff', [0, 0, 0], [-Math.PI / 2, 0, a + 0.27]);
    m.rod('#ffffff', [0.7 * Math.sin(a), 0, 0.7 * Math.cos(a)], [1.12 * Math.sin(a), 0, 1.12 * Math.cos(a)], 0.074);
  }
  return m.merge();
}

// Individually visible rungs behind the stars show the desired height,
// even before a child places the first block. The next block covers its rung.
export function plan(levels: number) {
  const m = new Parts();
  for (let i = 0; i < levels; i++) {
    const y = (i + 0.5) * bench.rise;
    for (const s of [-1, 1]) {
      m.box('#188987', [s * 0.926, y, 0], [0.128, 0.76, 0.063]);
      m.box(milk, [s * 0.926, y, 0.036], [0.075, 0.673, 0.046]);
    }
    for (const x of [-0.56, 0, 0.56]) {
      m.box('#188987', [x, y + 0.452, 0], [0.47, 0.128, 0.063]);
      m.box(milk, [x, y + 0.452, 0.036], [0.389, 0.075, 0.046]);
    }
  }
  return m.merge();
}

// A temporary, shared finish arch. The two feet match the different
// heights of the first and last rooftop, like a rainbow climbing a hill.
export function rainbow() {
  const m = new Parts();
  for (const [i, tint] of [cherry, amber, gold, sea, sky, '#ab7bfa'].entries()) {
    const top = 8.75 - i * 0.28,
      d = 6.45 - i * 0.13;
    const curve = new T.CubicBezierCurve3(
      new T.Vector3(-d, 2.48, 0),
      new T.Vector3(-d + 0.66, top - 0.12, 0),
      new T.Vector3(d - 1.42, top, 0),
      new T.Vector3(d, 5.63, 0)
    );
    m.add(new T.TubeGeometry(curve, 24, 0.13, 7, false), tint, [0, 0, 0]);
  }
  for (const side of [-1, 1]) {
    for (let i = -1; i <= 1; i++)
      m.oval('#fffce9', [6.15 * side + i * 0.54, (side === -1 ? 2.54 : 5.67) - Math.abs(i) * 0.14, 0.11], [0.68, 0.48, 0.48], 9);
  }
  return m.merge();
}
