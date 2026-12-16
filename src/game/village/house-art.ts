import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PLAYER_COLORS } from '../config';
import type { Find } from './book';

type V = [number, number, number];
const milk = '#fff4d8';
const oak = '#bc6634';
const honey = '#ffb948';
const coral = '#f45144';
const sea = '#189995';
const cocoa = '#532e37';
const mint = '#a6e3c3';
const sky = '#75d9f0';
const zero: V = [0, 0, 0];

/** Pieces that move or disappear together are painted into one mesh. */
export class Toys {
  private parts: T.BufferGeometry[] = [];
  private place(g: T.BufferGeometry, color: string, pos: V, rot: V) {
    if (!g.index) g.setIndex(Array.from({ length: g.getAttribute('position').count }, (_, i) => i));
    g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)));
    g.translate(...pos);
    const count = g.getAttribute('position').count;
    const c = new T.Color(color);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) c.toArray(colors, 3 * i);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    this.parts.push(g);
  }
  block(c: string, p: V, s: V, r = 0, rot: V = zero) {
    this.place(r > 0 ? new RoundedBoxGeometry(...s, 1, r) : new T.BoxGeometry(...s), c, p, rot);
  }
  egg(c: string, p: V, s: V, rot: V = zero) {
    const r=Math.max(...s);
    const segments=r<.22?6:r<.66?9:12;
    this.place(new T.SphereGeometry(1,segments,Math.ceil(segments*2/3)).scale(...s),c,p,rot);
  }
  ring(c: string, p: V, r: number, thickness: number, rot: V = zero) {
    this.place(new T.TorusGeometry(r, thickness, r<.4?5:7, r<.4?14:24), c, p, rot);
  }
  disc(c: string, p: V, r: number, depth: number, rot: V = [Math.PI / 2, 0, 0], n = 24) {
    this.place(new T.CylinderGeometry(r, r, depth, n), c, p, rot);
  }
  star(p: V, r: number, color = honey, rot: V = zero) {
    const s = new T.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      const d = (i % 2 === 0 ? 1 : 0.53) * r;
      if (i === 0) s.moveTo(0, d);
      else s.lineTo(Math.sin(a) * d, Math.cos(a) * d);
    }
    s.closePath();
    this.place(new T.ExtrudeGeometry(s, { depth: 0.045, bevelSegments: 1, bevelSize: 0.02, bevelThickness: 0.015 }), color, p, rot);
  }
  finish() {
    const geo = mergeGeometries(this.parts);
    this.parts.forEach((g) => g.dispose());
    return geo;
  }
}

function windowBox(t: Toys, x: number) {
  t.block('#b66c45', [x, 2.1, -4.99], [3.38, 2.52, 0.23], 0.15);
  t.block(milk, [x, 2.16, -4.94], [3.28, 2.47, 0.24], 0.16);
  t.block('#50adcc', [x, 2.16, -4.83], [2.98, 2.18, 0.15], 0.12);
  for (const d of [-1, 1]) {
    t.block(sky, [x + d * 0.75, 2.35, -4.76], [1.33, 1.52, 0.07], 0.08);
    t.block('#cfffff', [x + d * 0.75, 2.44, -4.72], [0.14, 1.22, 0.025], 0, [0, 0, -0.52]);
    t.block(sea, [x + d * 2.08, 2.14, -5], [0.76, 2.36, 0.18], 0.07);
    for (let i = 0; i < 6; i++) t.block('#40bdae', [x + d * 2.08, 1.35 + 0.31 * i, -4.89], [0.63, 0.18, 0.08], 0.04);
  }
  t.block(milk, [x, 2.16, -4.74], [0.11, 2.2, 0.1]);
  t.block(milk, [x, 2.27, -4.72], [3, 0.11, 0.11]);
  t.block(milk, [x, 1.02, -4.75], [3.62, 0.21, 0.76], 0.1);
  t.block('#d05532', [x, 0.83, -4.52], [2.92, 0.52, 0.53], 0.07);
  t.block('#ff8c53', [x, 1.1, -4.52], [3.06, 0.17, 0.59], 0.05);
  for (let i = 0; i < 7; i++) {
    const dx = x + (i - 3) * 0.39;
    const y = 1.28 + 0.12 * Math.sin(i * 1.6);
    t.egg(i % 2 ? '#69b443' : '#329255', [dx, 1.21, -4.51], [0.39, 0.24, 0.31]);
    t.egg([milk, '#ff7388', honey][i % 3], [dx, y + 0.15, -4.35], [0.19, 0.18, 0.14]);
    t.egg(i % 3 === 2 ? coral : honey, [dx, y + 0.16, -4.22], [0.08, 0.08, 0.04]);
  }
}

/** Front, pitched roof, side walls and dormer. These lift off as one dollhouse lid. */
export function shell() {
  const t = new Toys();
  t.block('#ffd380', [-10, 1.97, -5.27], [17.9, 3.98, 0.43]);
  for (const d of [-1, 1]) {
    const x = -10 + d * 8.79;
    t.block('#f9ad55', [x, 2, -11.5], [0.41, 4, 12.85]);
    for (let i = 0; i < 9; i++) {
      t.block('#ffb95d', [x, 4 + i * 0.238, -11.5], [0.4, 0.258, 13 - i * 1.4]);
    }
    for (const z of [-14.7, -9]) {
      t.block(milk, [x + 0.22 * d, 2, z], [0.15, 2.3, 2.82], 0.1);
      t.block(sky, [x + 0.27 * d, 2, z], [0.18, 2, 2.5], 0.1);
      t.block(milk, [x + 0.36 * d, 2, z], [0.12, 2, 0.14]);
      t.block(milk, [x + 0.36 * d, 2, z], [0.12, 0.14, 2.5]);
    }
    t.block(milk, [x, 2, -5.18], [0.43, 4, 0.45], 0.08);
    windowBox(t, -10 + d * 5.79);
    // Inclined roof with scalloped terracotta tile courses.
    const pitch = Math.atan(0.313);
    const rot: V = [d * pitch, 0, 0];
    t.block('#9f3738', [-10, 5.04, -11.5 + d * 3.48], [18.75, 0.39, 7.44], 0.11, rot);
    for (let j = 0; j < 8; j++) {
      const run = 0.53 + j * 0.88;
      t.block(j % 2 ? '#ed4845' : '#f25745', [-10, 6.32 - run * 0.313, -11.5 + d * run], [18.87, 0.29, 1.09], 0.13, rot);
    }
    for (let j = 0; j < 24; j++) {
      t.block(j % 2 ? '#ff6452' : '#f75246', [-19.01 + j * 0.785, 4.145, -11.5 + d * 7.055], [0.79, 0.34, 0.62], 0.16, rot);
    }
    t.block(milk, [-10, 3.865, -11.5 + d * 6.92], [18.81, 0.22, 0.35], 0.08);
  }
  t.block('#ff6950', [-10, 6.35, -11.5], [19.1, 0.48, 0.56], 0.22);
  // Twin flues with a big cap.
  t.block('#b84233', [-16, 6.23, -12], [1.37, 2.6, 1.35], 0.14);
  for (const h of [6.8, 7.45]) t.block('#ff9766', [-16, h, -12], [1.66, 0.25, 1.65], 0.08);
  for (const x of [-16.34, -15.66]) t.disc('#83443b', [x, 7.7, -12], 0.29, 0.43, zero);
  // The door has a paw sign and two lanterns.
  t.block(milk, [-10, 1.56, -4.99], [3.83, 3.15, 0.42], 0.24);
  t.block('#195664', [-10, 1.48, -4.84], [3.39, 3, 0.32], 0.15);
  for (const d of [-1, 1]) {
    const x = -10 + d * 0.807;
    t.block(sea, [x, 1.45, -4.79], [1.56, 2.84, 0.32], 0.13);
    t.block('#3abdb5', [x, 0.88, -4.63], [1.27, 1.31, 0.1], 0.1);
    t.block(milk, [x, 2.19, -4.63], [1.25, 1.03, 0.12], 0.13);
    t.block(sky, [x, 2.19, -4.57], [1.05, 0.86, 0.12], 0.1);
    t.egg(honey, [-10 + d * 0.27, 1.32, -4.47], [0.16, 0.16, 0.15]);
    const lx = -10 + d * 2.36;
    t.block('#ffd44e', [lx, 2.16, -4.8], [0.44, 0.63, 0.4], 0.13);
    for (const y of [1.83, 2.49]) t.block(cocoa, [lx, y, -4.81], [0.56, 0.16, 0.55], 0.08);
  }
  // Cheerful gable with an enamel paw medallion.
  t.disc('#e67433', [-10, 4.62, -5.79], 1.29, 3.42);
  t.disc(honey, [-10, 4.65, -4.09], 1.26, 0.27);
  t.ring(milk, [-10, 4.65, -3.96], 1.17, 0.1);
  t.egg(milk, [-10, 4.36, -3.92], [0.58, 0.43, 0.13]);
  for (const i of [-1.5, -0.5, 0.5, 1.5]) {
    t.egg(milk, [-10 + i * 0.426, 5.13 - i * i * 0.11, -3.92], [0.19, 0.255, 0.13], [0, 0, -0.42 * i]);
  }
  for (const d of [-1, 1]) {
    t.block('#bd2e37', [-10 + d * 1.35, 5.12, -5.98], [3.77, 0.44, 4.31], 0.18, [0, 0, -d * 0.61]);
    t.block('#ff6753', [-10 + d * 1.35, 5.25, -5.94], [3.81, 0.34, 4.38], 0.16, [0, 0, -d * 0.61]);
    t.block(milk, [-10 + d * 1.35, 5.06, -3.85], [3.63, 0.18, 0.29], 0.08, [0, 0, -d * 0.61]);
  }
  return t.finish();
}

export function awning() {
  const t = new Toys();
  for (let i = 0; i < 11; i++) {
    const x = -12.25 + 0.45 * i;
    const c = i % 2 ? milk : '#29b0a7';
    t.block(c, [x, 3.255, -6.02], [0.457, 0.19, 2.88], 0.06);
    t.egg(c, [x, 3.15, -4.63], [0.23, 0.27, 0.12]);
  }
  for (const d of [-1, 1]) {
    t.block(milk, [-10 + d * 2.39, 1.75, -5.11], [0.21, 3.01, 0.22], 0.05);
    t.block(sea, [-10 + d * 2.39, 0.51, -5.11], [0.34, 0.69, 0.36], 0.05);
    t.block(honey, [-10 + d * 2.39, 2.95, -5.11], [0.37, 0.17, 0.36], 0.05);
    t.block(milk, [-10 + d * 2.39, 2.61, -6.04], [0.13, 0.19, 2.51], 0.05, [0.47, 0, 0]);
  }
  return t.finish();
}

export function room() {
  const t = new Toys();
  for (let i = 0; i < 15; i++) {
    const z = -17.5 + i * 0.853;
    t.block(['#e89b63', '#edab71', '#e8a269', '#eeb272'][i % 4], [-10, 0.011, z], [17.9, 0.05, 0.844]);
    for (let j = 0; j < 3; j++) t.block('#bf7949', [-18 + ((i * 3 + j * 5.33) % 16), 0.036, z], [0.023, 0.008, 0.844]);
  }
  for (const d of [-1, 1]) {
    t.block(milk, [-10 + d * 8.8, 0.079, -11.54], [0.41, 0.17, 12.9], 0.066);
    t.block('#ad6b49', [-10 + d * 8.8, 0.16, -11.54], [0.52, 0.08, 12.94], 0.039);
    t.block(milk, [-10 + 5.33 * d, 0.062, -5.27], [7.19, 0.13, 0.41], 0.04);
    t.block('#ad6b49', [-10 + 5.33 * d, 0.127, -5.27], [7.2, 0.07, 0.43], 0.025);
  }
  // Woven rug on the way to the bunks, scaled to taste for little paws.
  for (const [i, c] of [coral, '#ffb255', milk, '#55bbb0', '#258f8d'].entries()) {
    t.egg(c, [-10, 0.047 + i * 0.008, -10], [3.87 - i * 0.19, 0.012, 3.34 - i * 0.19]);
  }
  t.egg(mint, [-10, 0.088, -9.54], [1.27, 0.022, 0.86]);
  for (const i of [-1.5, -0.5, 0.5, 1.5]) t.egg(mint, [-10 + i * 0.85, 0.09, -11.16 + i * i * 0.21], [0.356, 0.02, 0.51]);
  // Door mat and stitched edge.
  t.block('#bc6739', [-10, 0.041, -5.05], [3.4, 0.07, 1.33], 0.12);
  t.block('#ffbf56', [-10, 0.08, -5.05], [3.14, 0.02, 1.08], 0.08);
  // Toy chest tucked in the corner, just below the armchair.
  t.block('#b96530', [-17.63, 0.32, -6.29], [1.84, 0.59, 1.05], 0.1);
  t.block(honey, [-17.63, 0.6, -6.29], [1.95, 0.19, 1.14], 0.08);
  t.star([-17.63, 0.34, -5.75], 0.213);
  return t.finish();
}

export function chair() {
  const t = new Toys();
  // Armchair.
  t.egg('#ba724a', [-16, 0.055, -10], [2.04, 0.02, 1.65]);
  t.block('#b53546', [-16, 0.44, -10], [2.99, 0.74, 2.34], 0.35);
  t.block('#db3d4c', [-16, 1.49, -10.88], [2.87, 2.64, 0.71], 0.35);
  t.block('#ff7862', [-16, 0.87, -9.82], [2.32, 0.56, 1.92], 0.26);
  for (const d of [-1, 1]) t.block('#eb4d50', [-16 + 1.24 * d, 0.92, -9.96], [0.67, 1.39, 2.46], 0.3);
  return t.finish();
}

export function washer() {
  const t = new Toys();
  t.egg('#c27940', [-4, 0.052, -9], [2.18, 0.015, 1.83]);
  t.block(milk, [-4, 1.46, -9], [3.13, 2.91, 2.21], 0.28);
  t.block('#99dce5', [-4, 2.51, -7.91], [2.83, 0.56, 0.14], 0.09);
  t.block('#275977', [-4.73, 2.52, -7.81], [0.96, 0.28, 0.09], 0.07);
  for (let i = 0; i < 3; i++) t.disc([honey, coral, milk][i], [-3.72 + i * 0.39, 2.53, -7.78], 0.127, 0.14);
  t.disc('#478796', [-4, 1.19, -7.87], 1.055, 0.23);
  t.ring('#c8ffff', [-4, 1.19, -7.72], 0.89, 0.105);
  t.disc('#184c73', [-4, 1.19, -7.73], 0.84, 0.09);
  t.block(coral, [-4.84, 3.14, -9], [0.74, 0.51, 0.73], 0.11);
  t.block('#fff4c6', [-4.84, 3.49, -9], [0.36, 0.23, 0.43], 0.08);
  t.block('#41ab9d', [-3.73, 3.06, -8.92], [1.01, 0.31, 0.87], 0.13);
  t.block(honey, [-3.67, 3.32, -8.92], [0.99, 0.24, 0.88], 0.1);
  return t.finish();
}

export function backWall() {
  const t = new Toys();
  t.block('#fce0a2', [-10, 2, -17.85], [18, 4, 0.34], 0.06);
  for (let i = 0; i < 36; i++) {
    t.block('#fdd48e', [-18.75 + i * 0.5, 2, -17.668], [0.21, 4, 0.026]);
  }
  t.block(milk, [-10, 0.77, -17.59], [18, 1.53, 0.18]);
  t.block('#c98353', [-10, 1.55, -17.52], [18, 0.15, 0.25], 0.05);
  t.block(oak, [-10, 3.96, -17.72], [18, 0.18, 0.5], 0.07);
  return t.finish();
}

export function washerDrum() {
  const t = new Toys();
  for (let i = 0; i < 5; i++) {
    const a = (2 * Math.PI * i) / 5;
    t.egg(['#73d3ed', milk, '#7ebffe', sky, '#ffbc5f'][i], [0.61 * Math.cos(a), 0.61 * Math.sin(a), 0], [0.16, 0.25, 0.07], [0, 0, a]);
  }
  return t.finish();
}

export function bear() {
  const t = new Toys();
  const fur = '#ac6037',
    tan = '#ffd495';
  t.egg('#3c8b87', [0, 0.12, 0], [0.84, 0.88, 0.62]);
  for (const d of [-1, 1]) {
    t.egg(fur, [d * 0.54, -0.22, 0.57], [0.31, 0.36, 0.33]);
    t.egg(tan, [d * 0.54, -0.22, 0.81], [0.235, 0.255, 0.108]);
    t.egg(fur, [d * 0.68, 1.64, 0.06], [0.35, 0.33, 0.23]);
    t.egg(tan, [d * 0.68, 1.64, 0.214], [0.215, 0.216, 0.12]);
  }
  t.egg(fur, [0, 1.18, 0.14], [0.99, 0.82, 0.77]);
  t.egg(tan, [0, 0.99, 0.802], [0.49, 0.348, 0.21]);
  t.egg(cocoa, [0, 1.116, 1.002], [0.171, 0.116, 0.085]);
  for (const d of [-1, 1]) {
    t.egg('#ff9876', [d * 0.62, 1.05, 0.741], [0.146, 0.079, 0.063]);
    t.egg(milk, [d * 0.21, 0.949, 0.961], [0.247, 0.104, 0.094], [0, 0, -d * 0.32]);
    t.egg(milk, [d * 0.407, 1.59, 0.763], [0.19, 0.072, 0.062], [0, 0, d * 0.21]);
    t.ring(cocoa, [d * 0.413, 1.269, 0.951], 0.302, 0.039);
  }
  t.block(cocoa, [0, 1.28, 0.963], [0.22, 0.054, 0.03]);
  t.egg(milk, [0, 1.86, 0.13], [0.61, 0.193, 0.47]);
  t.egg('#ffb54e', [0, 0.56, 0.65], [0.105, 0.105, 0.067]);
  return t.finish();
}

export function napLetters() {
  const t = new Toys();
  for (let i = 0; i < 3; i++) {
    const x = 0.26 * i,
      y = 0.43 * i,
      w = 0.23 + i * 0.039;
    for (const d of [-1, 1]) t.block('#456be6', [x, y + d * w * 0.43, 0], [w + 0.03, 0.07, 0.07], 0.026);
    t.block('#456be6', [x, y, 0], [0.07, w * 1.31, 0.068], 0.026, [0, 0, -0.88]);
  }
  return t.finish();
}

export const BED_X = [-16, -12, -8, -4] as const;
export const THEMES = [
  ['#543895', '#8665d7', '#fac8ff'], // starry night
  ['#0c8aa4', '#50ccdc', '#b5ffff'], // bubbles
  ['#249975', '#77c885', '#edf996'], // flowers
  ['#bd4b6c', '#ff7791', '#fff59b'] // stripes
];

export function bed(slot: number, theme: number) {
  const t = new Toys();
  const c = PLAYER_COLORS[slot];
  const [trim, cover, accent] = THEMES[theme];
  t.egg('#c58249', [0, 0.046, 0], [1.88, 0.015, 2]);
  t.block(oak, [0, 0.23, 0], [3.23, 0.32, 3.54], 0.15);
  t.block(milk, [0, 0.43, 0], [3.14, 0.36, 3.48], 0.17);
  t.block(trim, [0, 0.91, -1.69], [3.32, 1.58, 0.26], 0.15);
  t.block(cover, [0, 0.56, 0.47], [3.2, 0.37, 2.52], 0.18);
  t.block(accent, [0, 0.67, -0.59], [3.23, 0.29, 0.51], 0.14);
  t.block(milk, [0, 0.73, -1.09], [2.32, 0.45, 0.82], 0.225, [0.14, 0, 0]);
  t.block(trim, [0, 0.61, 1.68], [3.28, 0.46, 0.18], 0.09);
  t.block(c, [0, 1.15, -1.56], [2.84, 0.93, 0.12], 0.06);
  // A permanent badge matches the slot's shape and colour above the player.
  t.disc(milk, [0, 1.63, -1.46], 0.57, 0.14);
  t.disc(c, [0, 1.63, -1.37], 0.47, 0.15);
  if (slot === 0) t.disc(milk, [0, 1.61, -1.27], 0.34, 0.04, [Math.PI / 2, 0, Math.PI], 3);
  if (slot === 1) t.disc(milk, [0, 1.63, -1.27], 0.26, 0.04);
  if (slot === 2) t.block(milk, [0, 1.63, -1.27], [0.42, 0.42, 0.04], 0, [0, 0, 0.785]);
  if (slot === 3) t.star([0, 1.63, -1.27], 0.314, milk);
  for (const d of [-1, 1]) {
    t.egg(honey, [d * 1.52, 1.68, -1.7], [0.14, 0.15, 0.14]);
    t.block(c, [d * 1.53, 0.61, 1.675], [0.25, 0.71, 0.24], 0.115);
    t.egg(honey, [d * 1.53, 0.99, 1.67], [0.13, 0.14, 0.13]);
  }
  for (const d of [-1, 0, 1]) {
    if (theme === 0) {
      t.block(accent, [d, 1.33, -1.49], [0.15, 0.16, 0.03], 0, [0, 0, 0.785]);
      t.star([d, 0.749, 0.67 + d * 0.28], d === 0 ? 0.55 : 0.31, d === 0 ? honey : accent, [-Math.PI / 2, 0, 0]);
    } else if (theme === 1) {
      t.ring(accent, [d, 0.751, 0.7 + d * 0.27], d === 0 ? 0.49 : 0.27, 0.047, [Math.PI / 2, 0, 0]);
      t.egg(milk, [d + 0.51, 0.753, 0.43 + d * 0.27], [0.078, 0.025, 0.077]);
      t.egg(trim, [d - 0.34, 0.753, 0.87 + d * 0.27], [0.072, 0.026, 0.076]);
    } else if (theme === 2) {
      for (let i = 0; i < 5; i++) {
        const a = (i * 2 * Math.PI) / 5;
        t.egg(milk, [d + Math.sin(a) * 0.23, 0.75, 0.66 + d * 0.31 + Math.cos(a) * 0.23], [0.157, 0.034, 0.206], [0, a, 0]);
      }
      t.egg(honey, [d, 0.79, 0.66 + d * 0.31], [0.184, 0.054, 0.184]);
    } else {
      t.block([milk, '#ffb738', accent][d + 1], [0, 0.753, 0.67 + d * 0.465], [3.01, 0.021, 0.236], 0.01);
    }
  }
  return t.finish();
}

export function bearArm() {
  const t = new Toys();
  t.egg('#ac6037', [0, -0.23, 0], [0.253, 0.44, 0.275]);
  t.egg('#c87b43', [0, -0.58, 0], [0.303, 0.316, 0.287]);
  t.egg('#ffce9c', [0, -0.63, 0.205], [0.17, 0.16, 0.088]);
  return t.finish();
}

// Opa sends a heart from his paws to his visitors. Sized to read clearly from a distance.
export function heart() {
  const t = new Toys();
  for (const sign of [-1, 1]) {
    t.egg('#ff426d', [sign * 0.154, 0, 0], [0.212, 0.373, 0.151], [0, 0, -0.65 * sign]);
  }
  t.egg('#fff4ec', [-0.22, 0.157, 0.13], [0.069, 0.043, 0.024], [0, 0, 0.45]);
  return t.finish();
}

// The whole family's finds gradually light up the string above the four nooks.
export function trophyShelf(count: number, total: number) {
  const t = new Toys();
  const spacing = 16.48 / total;
  for (let i = 0; i < total; i++) {
    const u = (i + 0.5) / total;
    const angle = Math.PI * 8 * u;
    const x = -18.24 + u * 16.48;
    const y = 3.78 + Math.cos(angle) * 0.118;
    t.block(oak, [x, y, -17.35], [spacing + 0.026, 0.038, 0.04], 0, [0, 0, -0.18 * Math.sin(angle)]);
    if (i < count) t.star([x, y - 0.134, -17.28], Math.min(0.209, spacing * 0.44), i % 3 === 0 ? milk : '#ffce39');
    else t.egg([coral, mint, honey, sky][i % 4], [x, y - 0.112, -17.324], [0.094, 0.128, 0.091]);
  }
  return t.finish();
}

type Toy = 'bear' | 'whale' | 'duck' | 'melon' | 'egg' | 'ball' | 'blocks' | 'tree' | 'moon';
const souvenirs: Partial<Record<Find, Toy>> = {
  cuddle: 'bear',
  ducks: 'duck',
  splash: 'duck',
  beach: 'duck',
  farm: 'duck',
  whale: 'whale',
  dream: 'moon',
  float: 'moon',
  dino: 'egg',
  forest: 'tree',
  winter: 'tree',
  bounce: 'ball',
  carnival: 'ball',
  taxi: 'melon',
  crash: 'melon',
  truck: 'blocks',
  tower: 'blocks',
  crane: 'blocks',
  magic: 'moon'
};

// Keep the newest souvenir on display beside three other toys. A child
// can rotate through an older collection by changing the theme of their bed.
export function displayToys(found: readonly Find[], theme: number) {
  const toys = new Set<Toy>();
  for (let i = found.length - 1; i >= 0; i--) {
    const toy = souvenirs[found[i]];
    if (toy) toys.add(toy);
  }
  const all = [...toys];
  if (all.length <= 4) return all;
  const offset = Math.round(((all.length - 4) * theme) / 3);
  return [all[0], ...all.slice(1 + offset, 4 + offset)];
}

function toy(t: Toys, kind: Toy, x: number) {
  const y = 2.39,
    z = -17.02;
  const dot = (color: string, dx: number, dy: number, dz: number, r: number) => t.egg(color, [x + dx, y + dy, z + dz], [r, r, r]);
  const face = (w: number, h: number, depth: number) => {
    for (const d of [-1, 1]) dot(cocoa, w * d, h, depth, 0.035);
  };
  switch (kind) {
    case 'bear':
      t.egg('#aa633d', [x, y + 0.203, z], [0.213, 0.216, 0.187]);
      for (const d of [-1, 1]) {
        dot('#aa633d', d * 0.206, 0.625, 0, 0.099);
        dot('#e09b5f', d * 0.161, 0.095, 0.12, 0.095);
      }
      dot('#c67c45', 0, 0.475, 0, 0.255);
      t.egg('#ffe0ad', [x, y + 0.41, z + 0.228], [0.12, 0.08, 0.055]);
      face(0.103, 0.505, 0.231);
      dot(cocoa, 0, 0.436, 0.278, 0.035);
      t.egg('#ff5375', [x, y + 0.227, z], [0.238, 0.05, 0.223]);
      break;
    case 'duck':
      t.egg(honey, [x, y + 0.18, z], [0.308, 0.183, 0.233]);
      dot('#ffdc45', 0, 0.397, 0.033, 0.224);
      for (const d of [-1, 1]) t.egg('#ffe88c', [x + d * 0.233, y + 0.214, z + 0.14], [0.133, 0.073, 0.085], [0, 0, d * 0.54]);
      face(0.093, 0.437, 0.233);
      t.egg('#f66b2b', [x, y + 0.351, z + 0.255], [0.136, 0.064, 0.097]);
      break;
    case 'whale':
      t.egg('#3997ef', [x, y + 0.288, z], [0.362, 0.276, 0.242]);
      t.egg('#c3f6ff', [x, y + 0.11, z + 0.049], [0.285, 0.121, 0.192]);
      face(0.157, 0.283, 0.213);
      for (const d of [-1, 1]) t.egg('#90e5ff', [x + d * 0.067, y + 0.599, z], [0.064, 0.142, 0.065], [0, 0, -d * 0.7]);
      break;
    case 'melon':
      dot('#149464', 0, 0.305, 0, 0.315);
      dot('#fff2c2', 0, 0.305, 0.08, 0.286);
      dot('#ff4c63', 0, 0.305, 0.14, 0.246);
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 0.4;
        dot(cocoa, 0.142 * Math.sin(a), 0.305 + 0.14 * Math.cos(a), 0.344, 0.031);
      }
      break;
    case 'egg':
      t.egg('#c3f9cb', [x, y + 0.358, z], [0.282, 0.365, 0.262]);
      for (const [a, b] of [
        [-0.125, 0.28],
        [0.084, 0.49],
        [0.128, 0.158]
      ])
        dot(sea, a, b, 0.198, 0.084);
      break;
    case 'moon':
      dot('#ffd432', 0, 0.324, 0, 0.32);
      face(0.128, 0.309, 0.288);
      for (const d of [-1, 1]) dot('#f79075', 0.17 * d, 0.234, 0.26, 0.046);
      t.star([x + 0.17, y + 0.604, z + 0.121], 0.136, milk);
      break;
    case 'tree':
      t.block(oak, [x, y + 0.165, z], [0.21, 0.324, 0.2], 0.03);
      for (const d of [-1, 0, 1]) dot(d === 0 ? '#84c749' : sea, 0.145 * d, d === 0 ? 0.505 : 0.373, 0, 0.194);
      dot(coral, 0.105, 0.402, 0.177, 0.071);
      break;
    case 'blocks':
      for (const [i, c] of [sky, honey, coral].entries()) {
        t.block(c, [x + (i === 2 ? 0 : i === 0 ? -0.17 : 0.17), y + (i === 2 ? 0.479 : 0.16), z], [0.322, 0.322, 0.322], 0.053, [
          0,
          i * 0.05,
          0
        ]);
      }
      t.star([x, y + 0.488, z + 0.157], 0.114, milk);
      break;
    case 'ball':
      dot(coral, 0, 0.315, 0, 0.314);
      t.ring(milk, [x, y + 0.315, z], 0.267, 0.053, [Math.PI / 2, 0, 0.55]);
      t.ring(sky, [x, y + 0.315, z], 0.277, 0.051, [0, Math.PI / 2, -0.55]);
      break;
  }
}

// Merged into a single draw per player. Shape/colour on the headboard
// always stays recognisable, even after changing the room's palette.
export function nook(theme: number, toys: Toy[]) {
  const [trim, cover, accent] = THEMES[theme];
  const t = new Toys();
  t.block(trim, [0, 2.339, -17.57], [3.77, 2.16, 0.113], 0.055);
  t.block(cover, [0, 2.329, -17.494], [3.605, 2.035, 0.083], 0.04);
  for (const d of [-1, 1]) {
    t.block(milk, [1.788 * d, 2.507, -17.42], [0.09, 1.93, 0.13], 0.045);
    t.block(accent, [1.512 * d, 2.11, -17.205], [0.24, 0.338, 0.52], 0.07);
  }
  t.block(trim, [0, 2.246, -17.147], [3.622, 0.171, 0.754], 0.081);
  t.block(milk, [0, 2.334, -17.12], [3.695, 0.098, 0.8], 0.045);
  for (const side of [-1, 1]) {
    const x = side * 1.217;
    if (theme === 0) t.star([x, 3.019, -17.43], 0.217, accent);
    else if (theme === 1) t.ring(accent, [x, 3.018, -17.436], 0.194, 0.036);
    else if (theme === 2) {
      for (let i = 0; i < 5; i++) {
        const a = i * 0.4 * Math.PI;
        t.egg(milk, [x + Math.sin(a) * 0.147, 3.013 + Math.cos(a) * 0.147, -17.407], [0.078, 0.122, 0.042], [0, 0, -a]);
      }
      t.egg(honey, [x, 3.013, -17.377], [0.1, 0.1, 0.04]);
    } else for (let i = -1; i <= 1; i++) t.block(accent, [x + i * 0.141, 3.006, -17.417], [0.076, 0.463, 0.053], 0.023, [0, 0, -0.32]);
  }
  for (const [index, kind] of toys.entries()) toy(t, kind, 0.847 * (index - (toys.length - 1) * 0.5));
  return t.finish();
}
