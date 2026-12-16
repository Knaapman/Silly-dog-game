import { bedX, pen, ribbons } from './farm-herding';
import * as T from 'three';
import { Model } from '../village/market-models';
import { bales, gates, loft, pools, ramp, stones, type Resident } from './farm-fields';

const wood = '#93553b',
  butter = '#ffca35',
  white = '#fff6d8',
  leaf = '#398f55',
  teal = '#227478',
  ink = '#3a2742';
const red = '#ef4840',
  peach = '#ff968c',
  tau = Math.PI * 2;
const up: [number, number, number] = [0, 0, 0];

export function apple() {
  const m = new Model();
  for (const d of [-1, 1]) m.oval('#ff3d38', [d * 0.115, 0, 0], [0.265, 0.32, 0.335]);
  m.rod(wood, [0, 0.15, 0], [0.04, 0.47, 0], 0.039);
  m.oval('#7cd83b', [-0.14, 0.36, 0], [0.216, 0.1, 0.091], [0, 0, -0.45]);
  m.oval('#ffe8a5', [-0.15, 0.135, 0.296], [0.08, 0.06, 0.025]);
  return m.finish();
}

export function tree() {
  const m = new Model();
  m.oval('#7cbf4a', [0, 0, 0], [2.65, 0.037, 2.38]);
  m.add(wood, new T.CylinderGeometry(0.28, 0.53, 3.8, 9), [0, 1.9, 0], up);
  for (const d of [-1, 1]) m.rod(wood, [0, 1.6, 0], [d * 1.3, 3.6, 0.1], 0.17);
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5,
      x = Math.sin(a),
      z = Math.cos(a);
    m.oval(['#63be3e', '#87cd3c', '#57b455'][i % 3], [1.13 * x, 3.78 + 0.22 * Math.sin(5 * i), z], [1.62, 1.39, 1.66]);
    m.oval(red, [2.45 * x, 3.15, 2.4 * z], [0.34, 0.36, 0.33], up, 7);
    m.oval('#fff297', [2.45 * x - 0.09, 3.27, 2.4 * z + 0.28], [0.073, 0.078, 0.057], up, 6);
  }
  m.oval('#97d648', [0, 5, 0], [1.84, 1.33, 1.75]);
  return m.finish();
}

export function resident(kind: Resident) {
  const m = new Model(),
    cow = kind === 'calf',
    pig = kind === 'pig';
  const skin = pig ? '#ff949a' : cow ? '#fff9e6' : '#fff4d5',
    face = pig ? skin : cow ? white : '#ad7256';
  m.oval(skin, [0, 0.86, -0.18], [0.79, 0.74, 1.01], up, 14);
  if (!cow && !pig)
    for (let j = 0; j < 9; j++) {
      const a = (tau * j) / 9;
      m.oval(white, [0.6 * Math.sin(a), 1, 0.8 * Math.cos(a) - 0.17], [0.37, 0.43, 0.4]);
    }
  m.oval(face, [0, 1.38, 0.55], [0.83, 0.77, 0.71], up, 15);
  for (const d of [-1, 1]) {
    for (const z of [-0.7, 0.3]) {
      m.oval(face, [d * 0.45, 0.37, z], [0.2, 0.39, 0.2]);
      m.oval(ink, [d * 0.45, 0.13, z], [0.204, 0.133, 0.206]);
    }
    const a: [number, number, number] = [0, 0, (pig ? -0.6 : 1.04) * d];
    m.oval(pig ? '#ee6574' : cow ? '#643b3e' : '#8c624c', [d * 0.76, 1.81, 0.49], [0.23, 0.42, 0.18], a);
    m.oval(peach, [d * 0.76, 1.81, 0.6], [0.14, 0.29, 0.12], a);
    if (cow) {
      m.oval('#ffe185', [d * 0.45, 2, 0.52], [0.112, 0.3, 0.11], [0, 0, -d * 0.28]);
      m.oval(ink, [d * 0.66, 1, -0.38], [0.166, 0.366, 0.45]);
    }
    if (!cow && !pig) m.oval(white, [d * 0.25, 1.96, 0.81], [0.36, 0.27, 0.25]);
    m.oval(ink, [d * 0.326, 1.48, 1.2], [0.087, 0.133, 0.062]);
    m.oval('#ffffff', [d * 0.326 - 0.014, 1.53, 1.25], [0.032, 0.04, 0.027], up, 6);
    m.oval('#ff7279', [d * 0.524, 1.295, 1.09], [0.13, 0.061, 0.065]);
  }
  m.oval(pig ? '#f46576' : cow ? '#ff9b94' : '#f2ca99', [0, 1.164, 1.238], [0.43, 0.26, 0.23]);
  for (const d of [-1, 1]) m.oval(ink, [d * 0.14, 1.194, 1.456], [0.05, 0.08, 0.037]);
  m.oval(butter, [0, 0.71, 0.9], [0.16, 0.19, 0.16]);
  m.oval(skin, [0, 1.13, -1.13], [0.19, 0.18, 0.27]);
  return m.finish();
}

export function sunflower() {
  const m = new Model();
  m.rod(leaf, [0, 0, 0], [0, 2.38, 0], 0.086);
  for (const d of [-1, 1]) m.oval('#6ecd49', [d * 0.444, 1.05 + d * 0.219, 0], [0.57, 0.246, 0.13], [0, 0, d * 0.55], 7);
  for (let i = 0; i < 10; i++) {
    const a = (tau * i) / 10;
    m.oval(i % 2 ? butter : '#ff9821', [0.636 * Math.sin(a), 2.38 + 0.636 * Math.cos(a), 0], [0.247, 0.42, 0.154], [0, 0, -a], 7);
  }
  m.oval(wood, [0, 2.38, 0.085], [0.56, 0.566, 0.268]);
  for (const d of [-1, 1]) m.oval(ink, [d * 0.21, 2.45, 0.337], [0.067, 0.105, 0.05], up, 6);
  m.oval('#ff8c77', [0, 2.24, 0.354], [0.095, 0.072, 0.052], up, 6);
  return m.finish();
}
export function paths() {
  const m = new Model();
  for (const [x, z, w, d] of pools) {
    m.oval('#e59854', [x, 0.025, z], [w + 0.68, 0.049, d + 0.68], up, 20);
    m.oval('#8d523d', [x, 0.061, z], [w, 0.043, d], up, 20);
    for (let i = 0; i < 10; i++) {
      const a = (i * tau) / 10;
      m.oval('#b46b47', [x + w * 0.74 * Math.cos(a), 0.106, z + d * 0.68 * Math.sin(a)], [0.68, 0.016, 0.27], up, 7);
    }
  }
  for (const [x, z, w, d] of [
    [-34, 18, 11, 7],
    [-34, -14, 10, 7],
    [37, -11, 9, 6],
    [-14, 34, 8, 6],
    [-17, 22, 10, 3]
  ]) {
    m.oval('#90cf54', [x, 0.005, z], [w * 0.43, 0.014, d * 0.54], up, 12);
  }
  return m.finish();
}

export function barn() {
  const m = new Model(),
    [x, z, h] = loft;
  m.box('#c13c36', [x, h / 2, z], [12, h, 8], 0.12);
  for (let i = 0; i < 15; i++) m.box(i % 2 ? red : '#fd6150', [x - 5.6 + i * 0.8, h / 2, z + 4], [0.773, h, 0.18]);
  m.box('#652f3b', [x, 1.73, z + 4.15], [4, 3.46, 0.17]);
  for (const d of [-1, 1]) {
    m.box(white, [x + d * 2, 1.7, z + 4.27], [0.27, 3.49, 0.18]);
    m.box(white, [x + d * 5.81, 2.2, z + 4.12], [0.27, 4.4, 0.15]);
    m.box(white, [x, 1.74, z + 4.26], [4.99, 0.18, 0.1], 0, [0, 0, 0.68 * d]);
    m.box(white, [x + d * 4.02, 2.52, z + 4.16], [1.45, 1.5, 0.15]);
    for (const a of [-1, 1])
      for (const b of [-1, 1]) m.box('#8ee4f6', [x + d * 4.02 + a * 0.31, 2.52 + b * 0.31, z + 4.258], [0.49, 0.49, 0.088]);
  }
  m.box(white, [x, 3.49, z + 4.23], [4.7, 0.25, 0.18]);
  m.box(teal, [x, h - 0.18, z], [12.52, 0.36, 8.52], 0.108);
  for (let i = 0; i < 12; i++) m.box(i % 2 ? '#f7b058' : '#f4c278', [x - 5.5 + i, h, z], [0.96, 0.08, 8]);
  m.box(wood, [ramp.x, 2, z], [ramp.length, 0.46, 3.66], 0, [0, 0, -ramp.angle]);
  for (let i = 0; i < 13; i++)
    m.box('#ffd189', [ramp.x + (i - 6) * 0.96, 2.25 - (i - 6) * 0.36, z], [0.34, 0.066, 3.51], 0, [0, 0, -ramp.angle]);
  for (const [a, b, y] of bales) {
    m.box('#f7b53c', [a, y / 2, b], [2.58, y, 2.58], 0.145);
    for (const d of [-0.74, 0.74]) m.box('#bc6f2c', [a + d, y / 2, b], [0.144, y + 0.05, 2.62]);
  }
  for (const [a, b, y] of stones) m.oval('#e5bfa2', [a, 0, b], [1.19, y, 1.13]);
  for (const d of [-1, 1]) {
    m.rod(teal, [x + d * 1.18, h, z], [x + d * 1.18, h + 3.45, z], 0.129);
    m.oval(butter, [x + d * 1.18, h + 3.47, z], [0.26, 0.26, 0.26]);
  }
  m.box(teal, [x, h + 3.27, z], [2.4, 0.29, 0.24]);
  return m.finish();
}
export function bell() {
  const m = new Model();
  m.oval(butter, [0, -0.7, 0], [0.65, 0.74, 0.65]);
  m.add('#ffac1d', new T.CylinderGeometry(0.64, 0.9, 0.42, 14), [0, -1.19, 0], up);
  m.oval('#bd6542', [0, -1.42, 0], [0.22, 0.25, 0.22]);
  return m.finish();
}

export function meadows() {
  const m = new Model();
  for (const [x, z, a] of gates) {
    for (const d of [-1, 1]) {
      const u = x + d * 2.88 * Math.cos(a),
        v = z - d * 2.88 * Math.sin(a);
      m.rod(teal, [u, 0, v], [u, 3.95, v], 0.132);
      m.oval(butter, [u, 4, v], [0.32, 0.32, 0.32]);
    }
    m.box(white, [x, 3.77, z], [6, 0.19, 0.22], 0, [0, a, 0]);
    for (let i = -3; i <= 3; i++) {
      m.add(
        [red, butter, '#63dee6'][(i + 3) % 3],
        new T.ConeGeometry(0.31, 0.53, 4),
        [x + i * 0.73 * Math.cos(a), 3.45, z - i * 0.73 * Math.sin(a)],
        [Math.PI, a, 0]
      );
    }
  }
  for (const [x, z] of [
    [-44, -19],
    [-26, -20],
    [-44, 11],
    [-26, 11],
    [-44, 36],
    [30, 38],
    [13, -24],
    [35, -17],
    [-17, -24],
    [-44, 30],
    [-25, 38],
    [30, -39]
  ]) {
    for (let i = 0; i < 4; i++) m.box(white, [x + i * 2.12, 0.66, z], [0.29, 1.32, 0.29]);
    for (const y of [0.42, 0.97]) m.box('#ffca8a', [x + 3.18, y, z], [6.36, 0.18, 0.17]);
  }
  for (let i = 0; i < 58; i++) {
    const x = 6 + ((i * 10.77) % 38),
      z = 6 + ((i * 6.37) % 32),
      u = i % 2 ? x : -x,
      v = i % 3 ? z : -z;
    if (
      (x < 21 && z < 21) ||
      (v < -25 && u < 0) ||
      (v > 19 && u < 0) ||
      Math.abs(x - 31) < 3 ||
      Math.abs(z - 28) < 3 ||
      (u > 0 && v > 9)
    )
      continue;
    for (const k of [-1, 0, 1]) {
      const h = 0.68 + 0.48 * Math.sin(i + k),
        a = u + k * 0.52;
      m.box(leaf, [a, h / 2, v], [0.061, h, 0.062]);
      m.oval(i % 3 ? butter : '#ff877c', [a, h, v], [0.27, 0.28, 0.139], up, 6);
      m.oval('#9c5330', [a, h, v + 0.088], [0.16, 0.16, 0.098], up, 6);
    }
  }
  return m.finish();
}

export function sheepPen() {
  const m = new Model();
  const { x, gate, width, bed } = pen;
  const depth = bed + 2.6 - gate;
  m.oval('#a2da65', [x, 0.02, bed - 0.8], [5.82, 0.07, 4.41], up, 18);
  for (const [i, tint] of ribbons.entries()) {
    m.oval('#dc963b', [bedX(i), 0.07, bed], [1.42, 0.16, 1.52]);
    m.oval('#ffdb77', [bedX(i), 0.14, bed], [1.28, 0.18, 1.44]);
    m.box(tint, [bedX(i), 0.31, bed], [1.87, 0.11, 1.7], 0.05);
    for (const d of [-1, 1]) m.box(white, [bedX(i) + d * 0.78, 0.37, bed], [0.12, 0.035, 1.6]);
  }
  for (const side of [-1, 1]) {
    const a = x + side * 5;
    for (let i = 0; i < 4; i++) {
      m.box(white, [a, 0.65, gate + (i * depth) / 3], [0.32, 1.32, 0.32]);
      if (i > 0) m.box(white, [x + side * (5 - i * 1.43), 0.65, gate + depth], [0.31, 1.32, 0.31]);
    }
    for (const y of [0.46, 0.97]) {
      m.box('#e89e61', [a, y, gate + depth / 2], [0.18, 0.21, depth]);
      m.box('#e89e61', [x + (side * (5 + width)) / 2, y, gate], [5 - width, 0.21, 0.18]);
      m.box('#e89e61', [x + side * 2.5, y, gate + depth], [5, 0.21, 0.18]);
    }
    const post = x + side * width;
    m.box(teal, [post, 1.84, gate], [0.4, 3.68, 0.4], 0.08);
    for (const y of [0.31, 3.29]) m.box(white, [post, y, gate], [0.51, 0.49, 0.51], 0.07);
    m.oval(butter, [post, 3.96, gate], [0.35, 0.38, 0.35]);
    m.rod(teal, [post, 3.62, gate], [x, 4.61, gate], 0.18);
  }
  m.box(teal, [x, 3.59, gate], [width * 2, 0.31, 0.25]);
  // Sheep face looking over the gate in both directions.
  m.oval('#fff8dc', [x, 4.34, gate], [1.12, 0.99, 0.28]);
  m.oval('#995139', [x, 4.19, gate], [0.67, 0.68, 0.43]);
  for (const side of [-1, 1]) {
    m.oval('#995139', [x + side * 0.77, 4.46, gate], [0.36, 0.22, 0.2], [0, 0, -0.36 * side]);
    m.oval('#fffceb', [x + side * 0.33, 4.76, gate], [0.35, 0.3, 0.35]);
    for (const d of [-1, 1]) m.oval(ink, [x + side * 0.24, 4.22, gate + d * 0.41], [0.068, 0.115, 0.061]);
  }
  m.oval('#fffceb', [x, 4.72, gate], [0.32, 0.38, 0.51]);
  m.oval(peach, [x, 3.98, gate], [0.127, 0.097, 0.46]);
  return m.finish();
}

export function bow(tint: string) {
  const m = new Model();
  for (const d of [-1, 1]) {
    m.oval(tint, [d * 0.21, 2.25, 0.54], [0.24, 0.197, 0.141], [0, 0, 0.51 * d]);
    m.oval(tint, [d * 0.146, 2.15, 0.39], [0.094, 0.277, 0.09], [0.55, 0, 0.38 * d]);
  }
  m.oval(butter, [0, 2.21, 0.57], [0.137, 0.137, 0.143]);
  return m.finish();
}

export function arrow() {
  const m = new Model();
  for (const d of [-1, 1]) {
    m.box(teal, [d * 0.25, 0, 0], [0.34, 0.063, 0.99], 0.03, [0, -d * 0.73, 0]);
    m.box('#fffaac', [d * 0.25, 0.05, 0], [0.21, 0.061, 0.89], 0.03, [0, -d * 0.73, 0]);
  }
  return m.finish();
}
