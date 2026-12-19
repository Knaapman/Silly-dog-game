import * as T from 'three';
import { Model } from '../village/market-models';
import { landingRails, bridgeWidth, bridgeZ, spans, nestHeight, nestX, nestZ, perches, netHeight, trunks, perchRadius } from './wildwood-canopy';

const bark = '#8d4a2d',
  amber = '#e1833e',
  grain = '#ffb567',
  rope = '#ffe5ad',
  ruby = '#ed4b54',
  butter = '#ffd13e',
  pine = '#187869',
  jade = '#39b871',
  spring = '#9eda3d',
  milk = '#fff4d8',
  ink = '#352543';

export function walkway() {
  const m = new Model();
  for (const { x, z, depth } of landingRails) {
    for (const h of [6.46, 7.1]) m.rod(rope, [x, h, z - depth / 2], [x, h, z + depth / 2], 0.065);
    const end = z + Math.sign(z - bridgeZ) * depth / 2;
    m.rod(bark, [x, 5.8, end], [x, 7.24, end], 0.09);
    m.oval(butter, [x, 7.25, end], [0.16, 0.16, 0.16]);
  }
  spans.forEach(({ x, lo, hi, tilt, length }, i) => {
    for (let j = 0; j < 3; j++) {
      const u = (j + 0.5) / 3,
        y = lo * (1 - u) + hi * u;
      m.box(
        [amber, grain, '#f3994d'][(j + i) % 3],
        [x + 2 * u, y - 0.119, bridgeZ],
        [length / 3 - 0.02, 0.24, bridgeWidth + 0.08],
        0,
        [0, 0, tilt]
      );
    }
    // A daisy chain of brass bells and painted trail arrows.
    const mid = (lo + hi) * 0.5;
    for (const s of [-1, 1]) {
      const z = bridgeZ + s * (bridgeWidth / 2 - 0.14);
      m.rod(bark, [x, lo - 0.28, z], [x, lo + 1.24, z], 0.086);
      m.oval(i % 2 ? ruby : butter, [x, lo + 1.25, z], [0.16, 0.16, 0.16]);
      m.rod(rope, [x, lo + 1.1, z], [x + 1, mid + 0.94, z], 0.065);
      m.rod(rope, [x + 1, mid + 0.94, z], [x + 2, hi + 1.1, z], 0.065);
      m.rod(rope, [x, lo + 0.46, z], [x + 2, hi + 0.46, z], 0.046);
      m.rod(bark, [x, lo - 0.17, z], [x + 2, hi - 0.17, z], 0.17);
      if (i % 3 === 0)
        m.rod(
          milk,
          [x + 0.63, mid + 0.039 - (hi - lo) * 0.185, bridgeZ + 0.53 * s],
          [x + 1.31, mid + 0.039 + (hi - lo) * 0.155, bridgeZ],
          0.09
        );
      if (i === spans.length - 1) m.rod(bark, [x + 2, hi - 0.28, z], [x + 2, hi + 1.25, z], 0.097);
    }
  });
  return m.finish();
}

export function nest() {
  const m = new Model();
  // A walkable rope net is about one jump below the leaf platforms.
  for (let i = 0; i <= 26; i++) {
    const x = 26 + (21 * i) / 26,
      z = -33 + (19 * i) / 26;
    m.box(i % 2 ? rope : '#e4b46a', [x, netHeight - 0.07, -23.5], [0.09, 0.12, 19]);
    m.box(i % 2 ? '#dd9b51' : rope, [36.5, netHeight - 0.11, z], [21, 0.12, 0.095]);
  }
  for (const z of [-33, -14]) m.rod(amber, [26, netHeight, z], [47, netHeight, z], 0.14);
  for (const x of [26, 47]) m.rod(amber, [x, netHeight, -33], [x, netHeight, -14], 0.14);
  for (const [x, z] of trunks) {
    m.add(bark, new T.CylinderGeometry(0.63, 1.05, 5.62, 8), [x, 2.81, z], [0, 0, 0]);
    for (const s of [-1, 1]) {
      m.rod(bark, [x, 3, z], [x + s * 2.7, 4.87, z - s * 1.6], 0.3);
      m.oval(pine, [x + 2.25 * s, 3.95, z], [2.65, 0.84, 2.1], undefined, 8);
      m.oval(jade, [x + s, 4.1, z + 1.3], [2.4, 0.74, 2.5], undefined, 8);
    }
  }
  for (let i = 0; i < 10; i++) m.box(i % 2 ? grain : amber, [nestX - 3.6 + i * 0.8, nestHeight - 0.17, nestZ], [0.77, 0.34, 8], 0.05);
  perches.forEach(({ x, z, y, color }, i) => {
    m.add(bark, new T.CylinderGeometry(perchRadius - 0.15, 1.72, y - netHeight, 12), [x, (y + netHeight) / 2, z], [0, 0, 0]);
    m.add(pine, new T.CylinderGeometry(perchRadius, perchRadius - 0.16, 0.44, 18), [x, y - 0.25, z], [0, 0, 0]);
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      m.oval(k % 2 ? spring : jade, [x + Math.sin(a) * 1.46, y - 0.27, z + Math.cos(a) * 1.46], [0.8, 0.29, 1.04], [0, a, 0], 8);
    }
    m.add(milk, new T.CylinderGeometry(perchRadius - 0.33, perchRadius - 0.2, 0.09, 18), [x, y - 0.025, z], [0, 0, 0]);
    m.add(color, new T.CylinderGeometry(1.63, 1.66, 0.08, 18), [x, y + 0.01, z], [0, 0, 0]);
    for (let j = 0; j <= i; j++) m.oval(milk, [x + (j - i * 0.5) * 0.43, y + 0.05, z + 0.85], [0.16, 0.048, 0.16], undefined, 6);
  });
  return m.finish();
}

// Fade this roof separately so children can see behind it without losing
// the platforms they are trying to land on.
export function shelter() {
  const m = new Model();
  for (const s of [-1, 1]) {
    const x = 30 + 2.52 * s;
    m.rod(bark, [x, 6, -21.6], [x, 10, -21.6], 0.22);
    m.box(pine, [30 + 1.6 * s, 10.31, -21.55], [3.93, 0.45, 3.8], 0.18, [0, 0, -s * 0.44]);
    for (let j = 0; j < 5; j++)
      m.oval(j % 2 ? jade : spring, [30 + (j * 0.66 + 0.5) * s, 11.27 - j * 0.31, -20.4], [0.59, 0.48, 1.08], [0, 0, -0.43 * s]);
    m.oval(pine, [30 + 3 * s, 7.26, -22], [1.56, 1.55, 1.24]);
    m.oval(jade, [30 + 3 * s, 8.35, -22], [1.16, 1.01, 1.36]);
    m.rod(rope, [x, 9.52, -20], [x, 8.86, -20], 0.04);
    m.oval(butter, [x, 8.6, -20], [0.29, 0.34, 0.29]);
  }
  m.rod(bark, [26.98, 7, -20.23], [33.02, 7, -20.23], 0.19);
  for (let i = 0; i < 5; i++) {
    const hue = perches[i].color;
    m.oval(hue, [27.84 + i * 1.08, 7.13, -20.23], [0.5, 0.16, 0.47]);
    m.oval(milk, [27.84 + i * 1.08, 7.24, -20.23], [0.4, 0.09, 0.36]);
  }
  m.rod(bark, [28.3, 8.38, -21.22], [31.7, 8.38, -21.22], 0.22);
  return m.finish();
}

// One painted chick geometry per plumage, plus two lightweight hinged wings.
export function owlet(color: string) {
  const m = new Model();
  m.oval(color, [0, 0.56, 0], [0.58, 0.63, 0.54]);
  m.oval(milk, [0, 0.39, 0.33], [0.4, 0.36, 0.23]);
  for (const s of [-1, 1]) {
    m.oval(color, [s * 0.37, 1.01, 0], [0.134, 0.29, 0.135], [0, 0, -s * 0.46]);
    m.oval(milk, [s * 0.225, 0.754, 0.42], [0.266, 0.29, 0.147]);
    m.oval(ink, [s * 0.225, 0.75, 0.53], [0.145, 0.178, 0.081]);
    m.oval('#ffffff', [s * 0.202, 0.83, 0.611], [0.044, 0.045, 0.02]);
    m.oval(butter, [s * 0.18, 0.069, 0.17], [0.13, 0.087, 0.19]);
  }
  m.add(butter, new T.OctahedronGeometry(1).scale(0.121, 0.15, 0.166), [0, 0.581, 0.574], [0, 0, 0]);
  return m.finish();
}

export function tiara() {
  const m = new Model();
  m.add(butter, new T.CylinderGeometry(0.6, 0.51, 0.28, 10), [0, 0.1, 0], [0, 0, 0]);
  for (let i = 0; i < 5; i++) {
    const a = (2 * Math.PI * i) / 5;
    m.add(butter, new T.ConeGeometry(0.294, 0.53, 5), [Math.sin(a) * 0.44, 0.47, Math.cos(a) * 0.44], [0, a, 0]);
    m.oval(perches[i].color, [Math.sin(a) * 0.44, 0.735, Math.cos(a) * 0.44], [0.097, 0.097, 0.097]);
  }
  return m.finish();
}
