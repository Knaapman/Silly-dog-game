import * as T from 'three';
import { Model } from '../village/market-models';
import { channel, gates, pier } from './beach-surf';

const foam = '#faffed',
  ocean = '#08b6cd',
  blue = '#086b9e',
  yellow = '#ffd23a',
  red = '#ff4c54';

export function surfBoard(color: string) {
  const m = new Model();
  m.oval(blue, [0, 0, 0], [0.74, 0.116, 1.66], undefined, 16);
  m.oval(color, [0, 0.06, 0], [0.711, 0.116, 1.61], undefined, 16);
  m.oval(foam, [0, 0.143, 0], [0.17, 0.048, 1.38]);
  for (const d of [-1, 1]) {
    m.rod(yellow, [0, 0.164, -1.34], [d * 0.387, 0.155, -0.83], 0.063);
    m.rod(foam, [0, 0.164, 0.72], [d * 0.478, 0.145, 1.01], 0.055);
  }
  return m.finish();
}

export function surfShore() {
  const m = new Model();
  // Same shallow layers as the lagoons. Rounded sandbars at both
  // ends make an exit onto solid ground even at full speed.
  for (const [j, color] of [foam, '#8ef3e8', '#33dbdc', '#17c2da'].entries()) {
    const x = 51.3,
      r = 7.78 - 0.55 * j;
    const shape = new T.Shape();
    shape.moveTo(r, -31);
    shape.absarc(0, 31, r, 0, Math.PI, false);
    shape.absarc(0, -31, r, Math.PI, 2 * Math.PI, false);
    m.add(color, new T.ShapeGeometry(shape, 14), [x, 0.026 + j * 0.012, 0], [-Math.PI / 2, 0, 0]);
  }
  for (const side of [-1, 1]) {
    const z = side * pier;
    for (const [i, c] of [foam, '#f3bb64', '#ffe7a0'].entries())
      m.add(
        c,
        new T.CircleGeometry(1, 28).scale(5.2 - 0.35 * i, 2.88 - 0.32 * i, 1),
        [51.55, 0.099 + 0.021 * i, z + side * 2],
        [-Math.PI / 2, 0, 0]
      );
    // Candy striped mooring posts, pennants and takeoff arrows.
    for (const d of [-1, 1]) {
      const x = channel + 3.19 * d;
      for (let j = 0; j < 5; j++) m.rod(j % 2 ? foam : red, [x, 0.61 * j, z], [x, 0.61 * (j + 1), z], 0.101);
      m.oval(yellow, [x, 3.07, z], [0.18, 0.18, 0.18]);
      m.add(d > 0 ? yellow : red, new T.ConeGeometry(0.51, 1.17, 3), [x + 0.57 * d, 2.53, z], [0, 0, (-d * Math.PI) / 2]);
      for (let j = 0; j < 2; j++)
        m.rod(foam, [channel, 0.145, z - side * (2.2 + j)], [channel + d * 0.76, 0.145, z - side * (1.71 + j)], 0.1);
    }
    for (let i = 0; i < 5; i++) {
      const x = 48.2 + i * 0.64;
      m.oval(i % 2 ? yellow : red, [x, 0.17, z + side * 1.6], [0.21, 0.06, 0.21]);
    }
  }
  for (let i = 0; i < 30; i++) {
    const z = 2 * i - 29;
    for (const side of [-1, 1]) {
      const x = channel + side * (3.25 + 0.29 * Math.sin(i * 4));
      m.oval(i % 5 ? foam : yellow, [x, 0.09, z], [0.125, i % 5 ? 0.038 : 0.22, 0.43], undefined, 6);
    }
  }
  return m.finish();
}

// Open scallops with radiating ridges. A pearl hovers just above the hinge.
export function shells() {
  const m = new Model();
  for (const { x, z, action } of gates) {
    if (action !== 'dive') continue;
    m.oval(blue, [x, 0.074, z], [1.44, 0.05, 1.53]);
    for (const d of [-1, 1])
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.36;
        m.oval(
          i % 2 ? '#ff739e' : '#ffafad',
          [x + 0.5 * Math.sin(a), 0.28, z + d * 0.59 * Math.cos(a)],
          [0.237, 0.147, 0.74],
          [d * -0.36, d * a, 0],
          8
        );
      }
    m.oval(foam, [x, 0.74, z], [0.438, 0.438, 0.438], undefined, 12);
    m.oval('#ffdb6a', [x + 0.11, 0.86, z + 0.11], [0.29, 0.29, 0.29]);
  }
  return m.finish();
}

export function surfWaves() {
  const m = new Model();
  for (const { x, z, action } of gates) {
    if (action !== 'jump') continue;
    m.oval(ocean, [x, 0.047, z], [2.28, 0.599, 1.47], undefined, 14);
    for (let i = -5; i <= 5; i++)
      m.oval(i % 2 ? foam : '#9ffffe', [x + i * 0.37, 0.55 - i * i * 0.011, z + 0.14 * Math.sin(i)], [0.4, 0.15, 0.37], undefined, 6);
    m.add('#ff8c17', new T.TorusGeometry(1.33, 0.16, 7, 30), [x, 2.12, z], [0, 0, 0]);
    m.add(yellow, new T.TorusGeometry(1.32, 0.128, 7, 30), [x, 2.18, z], [0, 0, 0]);
    for (const d of [-1, 1]) m.oval(foam, [x + d * 1.33, 2.12, z], [0.19, 0.25, 0.19]);
  }
  return m.finish();
}

// A little school with two stripes and forked tails, facing positive X.
export function fish() {
  const m = new Model();
  for (let i = 0; i < 3; i++) {
    const x = -i * 0.95,
      y = -i * 0.26,
      z = i % 2 ? 0.54 : -0.36;
    const color = i === 0 ? '#fe6559' : '#ffaf30';
    m.oval(color, [x, y, z], [0.62, 0.35, 0.254]);
    for (const dx of [-0.26, 0.18]) m.oval(foam, [x + dx, y, z], [0.101, 0.353, 0.257]);
    for (const d of [-1, 1]) {
      m.oval(color, [x - 0.64, y + d * 0.128, z], [0.239, 0.103, 0.08], [0, 0, -0.68 * d]);
      m.oval('#263456', [x + 0.361, y + 0.052, z + 0.19 * d], [0.073, 0.089, 0.056]);
    }
  }
  return m.finish();
}
