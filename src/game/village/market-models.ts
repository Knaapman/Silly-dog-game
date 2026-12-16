import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Sculpt } from '../player/sculpt';
import type { Vec3 } from '../layout';

const ivory = '#fff2ce',
  coral = '#ef4e42',
  teal = '#168e86',
  honey = '#ffb52e',
  ink = '#463038',
  mint = '#85daca';
const halfPI = Math.PI / 2;

// Keep the building, stock and outdoor fittings in one draw even on a split screen.
export class Model {
  private parts: T.BufferGeometry[] = [];

  add(color: string, geo: T.BufferGeometry, position: Vec3, tilt: Vec3) {
    if (!geo.index) geo.setIndex(Array.from({ length: geo.attributes.position.count }, (_, i) => i));
    geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...tilt)));
    geo.translate(...position);
    const colors = new Float32Array(geo.attributes.position.count * 3);
    const c = new T.Color(color);
    for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i);
    geo.setAttribute('color', new T.BufferAttribute(colors, 3));
    this.parts.push(geo);
  }

  box(color: string, position: Vec3, size: Vec3, radius = 0, tilt: Vec3 = [0, 0, 0]) {
    const geo = radius ? new RoundedBoxGeometry(...size, 1, radius) : new T.BoxGeometry(...size);
    this.add(color, geo, position, tilt);
  }

  oval(color: string, position: Vec3, size: Vec3, tilt: Vec3 = [0, 0, 0], n = 10) {
    const extent=Math.max(...size);
    const slices=extent<.3?Math.min(n,6):extent<.7?Math.min(n,8):n;
    this.add(color,new T.SphereGeometry(1,slices,Math.max(4,Math.floor(slices*.65))).scale(...size),position,tilt);
  }

  rod(color: string, start: Vec3, end: Vec3, radius: number) {
    const a = new T.Vector3(...start),
      b = new T.Vector3(...end);
    const geo = new T.CylinderGeometry(radius, radius, a.distanceTo(b), 10);
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(T.Object3D.DEFAULT_UP, b.clone().sub(a).normalize()));
    this.add(color, geo, a.lerp(b, 0.5).toArray(), [0, 0, 0]);
  }

  finish() {
    const model = mergeGeometries(this.parts);
    this.parts.forEach((p) => p.dispose());
    return model;
  }
}

// Wooden letters and two happy apples on the crest of the striped canopy.
function sign(m: Model) {
  m.box('#116762', [12.5, 5.25, -15.1], [9.8, 1.9, 0.45], 0.2);
  m.box(teal, [12.5, 5.3, -14.9], [9.55, 1.72, 0.24], 0.12);
  const letters = [
    [
      [0, 0],
      [0, 1],
      [0.41, 0.4],
      [0.82, 1],
      [0.82, 0]
    ],
    [
      [0, 0],
      [0.4, 1],
      [0.8, 0],
      [0.65, 0.35],
      [0.15, 0.35]
    ],
    [
      [0, 0],
      [0, 1],
      [0.56, 1],
      [0.71, 0.85],
      [0.71, 0.67],
      [0.56, 0.5],
      [0.02, 0.5],
      [0.29, 0.5],
      [0.76, 0]
    ],
    [
      [0, 1],
      [0, 0],
      [0, 0.4],
      [0.74, 1],
      [0.23, 0.59],
      [0.8, 0]
    ],
    [
      [0, 1],
      [0.8, 1],
      [0.4, 1],
      [0.4, 0]
    ]
  ];
  letters.forEach((letter, i) => {
    const points = letter.map(([x, y]): Vec3 => [12.1 + (i - 2) * 1.24 + x, 4.76 + y, -14.67]);
    points.forEach((v, j) => {
      m.oval(ivory, v, [0.118, 0.118, 0.118]);
      if (j) m.rod(ivory, points[j - 1], v, 0.118);
    });
  });
  for (const x of [8.62, 16.38]) {
    m.rod(ink, [x, 5.54, -14.63], [x - 0.12, 6.12, -14.63], 0.065);
    m.oval('#b4da48', [x + 0.24, 5.99, -14.58], [0.39, 0.14, 0.12], [0, 0, 0.49]);
    for (const k of [-1, 1]) {
      m.oval(coral, [x + k * 0.22, 5.19, -14.61], [0.49, 0.62, 0.44], [0, 0, -k * 0.32], 18);
      m.oval(ink, [x + k * 0.24, 5.17, -14.18], [0.069, 0.104, 0.053]);
    }
    m.oval('#ffbcb4', [x - 0.39, 5.47, -14.22], [0.074, 0.12, 0.038], [0, 0, -0.34]);
    m.oval('#a12e26', [x, 5, -14.17], [0.12, 0.08, 0.04]);
  }
}

export function marketStall() {
  const m = new Model();
  // Biscuit tiles, teak boards and sea green trim
  m.box('#dc945d', [12.5, -0.05, -11.5], [15, 0.15, 13], 0.08);
  for (let row = 0; row < 10; row++)
    for (let col = 0; col < 15; col++) {
      m.box((row + col) % 2 ? '#fbd9a3' : '#ffebbf', [5.5 + col, 0.035, -5.5 - row], [0.996, 0.02, 0.996]);
    }
  m.box('#ed996c', [12.5, 2.1, -16.3], [14.5, 4.2, 3], 0.16);
  m.box('#ffd39a', [12.5, 2.22, -14.78], [14.55, 3.8, 0.22]);
  m.box('#aa5739', [12.5, 4.3, -16.25], [15, 0.37, 3.5], 0.15);
  for (let i = 0; i < 17; i++) {
    const x = 5.38 + i * 0.89,
      color = i % 2 ? ivory : coral;
    m.box(color, [x, 4.04, -13.6], [0.893, 0.22, 2.86], 0.05, [0.32, 0, 0]);
    m.box(color, [x, 3.49, -12.26], [0.893, 0.48, 0.195], 0.085);
    m.oval(color, [x, 3.295, -12.25], [0.446, 0.295, 0.1]);
  }
  sign(m);
  for (const x of [5.45, 19.55]) {
    m.rod(teal, [x, 0.04, -12.58], [x, 3.67, -12.58], 0.18);
    m.rod(mint, [x, 0.04, -12.58], [x, 0.44, -12.58], 0.29);
    m.rod(honey, [x, 2.94, -12.58], [x, 3.2, -12.58], 0.254);
    m.rod('#95512d', [x, 0.04, -14.67], [x, 4.19, -14.67], 0.185);
    m.rod('#b56334', [x, 2.41, -14.64], [x, 3.65, -12.6], 0.085);
  }
  // Stocked shelves. Large jam jars with gingham lids and paper labels.
  m.box('#985336', [12.5, 1.53, -14.61], [13.46, 2.98, 0.25]);
  const jam = ['#e05740', '#faaf2f', '#92b441', '#c75573', '#8c608c'];
  for (let r = 0; r < 3; r++) {
    const y = 0.14 + 0.9 * r;
    m.box('#e4aa64', [12.5, y, -14.26], [13.7, 0.12, 0.85]);
    for (let i = 0; i < 15; i++) {
      const x = 6.9 + i * 0.8;
      m.rod(jam[(i + 2 * r) % jam.length], [x, y + 0.065, -14.32], [x, y + 0.674, -14.32], 0.254);
      m.rod(i % 3 === 0 ? teal : coral, [x, y + 0.675, -14.32], [x, y + 0.759, -14.32], 0.267);
      m.box(ivory, [x, y + 0.37, -14.071], [0.31, 0.24, 0.055]);
    }
  }
  // Bunny bakery on the left, baskets of ready-to-lick bread
  m.box(teal, [7.85, 0.58, -12.22], [3.65, 1.16, 1.28], 0.09);
  for (let i = 0; i < 6; i++) m.box(mint, [6.36 + i * 0.595, 0.59, -11.57], [0.12, 0.96, 0.08]);
  m.box('#bf683c', [7.85, 1.17, -12.22], [3.88, 0.18, 1.46], 0.075);
  m.box('#fdc778', [7.85, 1.25, -12.22], [3.91, 0.08, 1.47]);
  m.box('#84402b', [6.72, 1.36, -12.2], [1.04, 0.18, 1.02], 0.09);
  m.box('#ed5744', [6.72, 1.68, -12.37], [0.85, 0.56, 0.58], 0.11);
  m.box('#423d45', [6.72, 1.78, -12.066], [0.65, 0.28, 0.05]);
  for (let i = 0; i < 3; i++) m.box('#fff4c2', [6.57 + i * 0.16, 1.79, -12.036], [0.067, 0.14, 0.03]);
  m.box('#208b86', [9.22, 1.42, -12.19], [0.94, 0.34, 0.8], 0.07);
  for (let i = 0; i < 3; i++) {
    const x = 8.95 + 0.27 * i;
    m.oval('#f5a136', [x, 1.86, -12.2], [0.145, 0.65, 0.16], [0.27, 0, 0.28 - 0.26 * i]);
    for (let k = 0; k < 3; k++) {
      m.oval(
        '#ffe8a7',
        [x + (0.26 * i - 0.28) * (0.12 * k + 0.12), 1.98 + 0.12 * k, -12.013 + 0.018 * k],
        [0.104, 0.032, 0.046],
        [0, 0, 0.34]
      );
    }
  }
  // Frosty ice-cream machine. Bright blue insulated door, raspberry popsicle above.
  m.box('#2668ad', [17.8, 1.32, -13.6], [2.5, 2.65, 2.44], 0.23);
  m.box('#a6f1fa', [17.8, 1.33, -12.39], [2.48, 2.58, 0.29], 0.14);
  m.box('#328cce', [17.8, 1.19, -12.22], [2.15, 2.05, 0.2], 0.1);
  m.box('#63dff4', [17.8, 1.29, -12.12], [1.94, 1.69, 0.2], 0.1);
  m.rod(ivory, [17.81, 0.8, -11.99], [17.81, 1.75, -11.99], 0.064);
  for (const k of [-1, 1]) {
    m.rod(ivory, [17.36, 1.29 - 0.25 * k, -11.99], [18.26, 1.29 + 0.25 * k, -11.99], 0.065);
    m.rod('#efffff', [17.61, 0.91 + (0.76 * (k + 1)) / 2, -11.99], [17.81, 1.06 + (0.46 * (k + 1)) / 2, -11.99], 0.035);
    m.rod('#efffff', [18.01, 0.91 + (0.76 * (k + 1)) / 2, -11.99], [17.81, 1.06 + (0.46 * (k + 1)) / 2, -11.99], 0.035);
  }
  m.box('#185385', [17.8, 0.25, -12.08], [1.93, 0.16, 0.07]);
  m.rod('#ffdc85', [17.8, 2.41, -11.93], [17.8, 3.36, -11.93], 0.095);
  m.box('#fc6584', [17.8, 3.15, -11.93], [0.74, 1.06, 0.32], 0.16);
  m.box(ivory, [17.75, 3.36, -11.75], [0.37, 0.11, 0.037], 0.018);
  // Shallow wood bin at the melon tower
  m.box('#c67944', [12, 0.086, -8], [4.3, 0.085, 1.59], 0.04);
  for (const k of [-1, 1]) {
    m.box('#ffa348', [12, 0.123, -8 + 0.77 * k], [4.43, 0.16, 0.1], 0.05);
    m.box('#e28a3d', [12 + 2.17 * k, 0.123, -8], [0.13, 0.16, 1.51], 0.05);
  }
  return m.finish();
}

export function bunnyModel() {
  const s = new Sculpt();
  const cream = '#fff4e1';
  s.oval(cream, [0, 0.33, 0], [0.415, 0.43, 0.325]);
  s.oval(teal, [0, 0.23, 0.04], [0.444, 0.271, 0.33]);
  s.oval(cream, [0, 0.83, 0], [0.612, 0.524, 0.479]);
  for (const k of [-1, 1]) {
    s.oval(cream, [k * 0.236, 1.46, 0], [0.163, 0.473, 0.132], [0, 0, -k * 0.24]);
    s.oval('#fb9996', [k * 0.24, 1.46, 0.075], [0.095, 0.346, 0.065], [0, 0, -k * 0.24]);
    s.oval(ink, [k * 0.218, 0.846, 0.438], [0.09, 0.118, 0.064]);
    s.oval('#ffffff', [k * 0.218 - 0.031, 0.892, 0.49], [0.028, 0.036, 0.022]);
    s.oval('#ffb5a2', [k * 0.368, 0.73, 0.37], [0.123, 0.067, 0.053]);
    s.oval(cream, [k * 0.39, 0.344, 0.235], [0.126, 0.21, 0.122], [0, 0, -k * 0.41]);
    s.sweep(
      ink,
      [
        [0, 0.738, 0.49],
        [0.074 * k, 0.683, 0.48],
        [0.139 * k, 0.709, 0.46]
      ],
      [0.018, 0.02, 0.011]
    );
  }
  s.oval('#ee736a', [0, 0.773, 0.485], [0.081, 0.052, 0.04]);
  s.star([0, 0.31, 0.378], 0.12);
  return s.finish();
}

export function trolleyModel() {
  const m = new Model();
  const trim = '#32baa8',
    dark = '#116968';
  // Wide open basket with a red rim, wheels point along local +Z.
  m.box(trim, [0, 0.585, 0], [1.56, 0.185, 2.36], 0.085);
  m.box(ink, [0, 0.39, 0], [1.18, 0.12, 2.1], 0.06);
  for (const k of [-1, 1]) {
    for (const n of [-1, 1]) {
      const z = n * 0.82;
      m.rod(ink, [0.53 * k, 0.265, z], [0.76 * k, 0.265, z], 0.265);
      m.rod(honey, [0.63 * k, 0.265, z], [0.79 * k, 0.265, z], 0.145);
      m.rod(dark, [0.7 * k, 0.59, n * 1.08], [0.79 * k, 1.22, n * 1.17], 0.068);
    }
    m.box(coral, [k * 0.788, 1.22, 0], [0.135, 0.158, 2.57], 0.06);
    m.box(coral, [0, 1.219, 1.195 * k], [1.67, 0.164, 0.146], 0.06);
    m.box(trim, [k * 0.748, 0.882, 0], [0.074, 0.089, 2.35]);
    m.box(trim, [0, 0.882, 1.139 * k], [1.49, 0.089, 0.073]);
    for (let i = -4; i <= 4; i++) m.rod(trim, [0.709 * k, 0.654, i * 0.23], [0.785 * k, 1.155, i * 0.245], 0.039);
    for (let i = -2; i <= 2; i++) m.rod(trim, [i * 0.225, 0.654, 1.081 * k], [i * 0.241, 1.155, k * 1.168], 0.041);
    m.rod(ink, [0.705 * k, 1.216, -1.15], [0.715 * k, 1.56, -1.455], 0.066);
  }
  m.rod(coral, [-0.84, 1.56, -1.46], [0.84, 1.56, -1.46], 0.108);
  m.box(honey, [0, 0.905, 1.198], [0.695, 0.465, 0.126], 0.063);
  m.oval('#e44533', [0, 0.87, 1.269], [0.195, 0.17, 0.054]);
  m.oval(teal, [0.071, 1.055, 1.272], [0.114, 0.061, 0.041], [0, 0, 0.31]);
  m.oval('#ffffff', [-0.085, 0.915, 1.305], [0.032, 0.046, 0.017], [0, 0, -halfPI * 0.2]);
  return m.finish();
}

// A short wicker hamper on a gingham blanket. A low silhouette and no solid
// collider let a child drive straight over it even when the cart is turning.
export function picnicBasket() {
  const m = new Model();
  m.box('#d54e44', [0, 0.043, 0], [2.28, 0.061, 1.9], 0.03);
  for (let i = -2; i <= 2; i++)
    for (let j = -2; j <= 2; j++) {
      const c = (i % 2 === 0 ? 1 : 0) + (j % 2 === 0 ? 1 : 0);
      m.box([coral, '#ffb0a7', ivory][c], [i * 0.429, 0.08, j * 0.348], [0.43, 0.017, 0.349]);
    }
  m.oval('#9c532d', [0, 0.29, 0], [0.83, 0.21, 0.6]);
  for (let i = 0; i < 3; i++) {
    const y = 0.26 + i * 0.17;
    m.box(i === 2 ? '#fbb134' : '#e68c39', [0, y, 0], [1.41 + i * 0.09, 0.18, 1.03 + i * 0.05], 0.08);
  }
  m.oval('#9b5327', [0, 0.67, 0], [0.714, 0.054, 0.486]);
  for (const k of [-1, 1]) {
    m.box('#ffca68', [k * 0.48, 0.402, 0.542], [0.12, 0.523, 0.1], 0.047, [0.08, 0, -0.08 * k]);
    m.rod('#a55b27', [k * 0.706, 0.64, -0.15], [k * 0.54, 1.29, -0.16], 0.068);
    m.rod('#ca7935', [k * 0.54, 1.29, -0.16], [k * 0.28, 1.45, -0.16], 0.069);
  }
  m.rod('#af6425', [-0.31, 1.45, -0.16], [0.31, 1.45, -0.16], 0.076);
  m.oval(ivory, [0, 0.423, 0.556], [0.218, 0.218, 0.048]);
  for (const k of [-1, 1]) m.oval(coral, [k * 0.05, 0.405, 0.61], [0.088, 0.103, 0.036]);
  m.oval(teal, [0.035, 0.535, 0.606], [0.086, 0.034, 0.024], [0, 0, 0.38]);
  return m.finish();
}

export function picnicApple() {
  const m = new Model();
  for (const k of [-1, 1]) m.oval('#fd393b', [k * 0.128, 0, 0], [0.284, 0.363, 0.353], [0, 0, -k * 0.226], 16);
  m.rod(ink, [0, 0.24, 0], [-0.045, 0.515, 0], 0.038);
  m.oval('#81dd4b', [0.15, 0.473, 0], [0.19, 0.079, 0.086], [0, 0, 0.47]);
  m.oval('#fff3bc', [-0.188, 0.192, 0.295], [0.039, 0.091, 0.032], [0, 0, -0.338]);
  return m.finish();
}

// The same yellow speaker as the touch control, drawn in 3D over a basket in range.
export function picnicCue() {
  const m = new Model();
  m.oval(ivory, [0, 0, 0], [0.598, 0.598, 0.09], [0, 0, 0], 24);
  m.oval('#ffb220', [0, 0, 0.054], [0.525, 0.525, 0.082], [0, 0, 0], 24);
  m.rod('#256c96', [-0.2, 0, 0.14], [-0.102, -0.26, 0.15], 0.073);
  m.rod('#1c8bbb', [-0.345, 0.055, 0.148], [-0.095, 0.055, 0.15], 0.138);
  m.add(ivory, new T.CylinderGeometry(0.225, 0.091, 0.276, 14), [0.018, 0.055, 0.153], [0, 0, -Math.PI / 2]);
  m.rod(coral, [0.162, 0.055, 0.162], [0.229, 0.055, 0.162], 0.248);
  for (let j = -1; j <= 1; j++) m.rod(ink, [0.287, 0.048 + j * 0.098, 0.145], [0.39, 0.05 + j * 0.153, 0.145], 0.026);
  return m.finish();
}
