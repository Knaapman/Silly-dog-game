import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Vec3 } from '../layout';

// Each moving part is a single mesh. These chunky plastic toys have contrasting
// inset faces, over-sized handles and wheels, and cast shadows on the play mat.
export const gold = '#ffbd24',
  amber = '#ff800d',
  cherry = '#f94846',
  sky = '#39b9f4',
  ink = '#2c3554',
  sea = '#14baa2',
  milk = '#fff3cf';
export const shades = [cherry, sky, gold, sea, '#aa68ee', '#fd72a8'];
const right = Math.PI / 2,
  zRotation: Vec3 = [0, 0, right];

class Parts {
  parts: T.BufferGeometry[] = [];
  add(g: T.BufferGeometry, color: string, pos: Vec3, rotation: Vec3 = [0, 0, 0]) {
    const count = g.attributes.position.count;
    if (!g.index) g.setIndex(Array.from({ length: count }, (_, i) => i));
    const tint = new T.Color(color);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) tint.toArray(colors, 3 * i);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rotation)));
    g.translate(...pos);
    this.parts.push(g);
  }
  box(c: string, p: Vec3, size: Vec3, r = 0, rot?: Vec3) {
    this.add(r ? new RoundedBoxGeometry(...size, 1, r) : new T.BoxGeometry(...size), c, p, rot);
  }
  oval(c: string, p: Vec3, size: Vec3, n = 12) {
    this.add(new T.SphereGeometry(1, n, Math.max(5, (n * 0.6) | 0)).scale(...size), c, p);
  }
  disc(c: string, p: Vec3, r: number, height: number, rot?: Vec3) {
    this.add(new T.CylinderGeometry(r, r, height, 18), c, p, rot);
  }
  rod(c: string, a: Vec3, b: Vec3, r: number) {
    const from = new T.Vector3(...a),
      to = new T.Vector3(...b);
    const g = new T.CylinderGeometry(r, r, from.distanceTo(to), 7);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(T.Object3D.DEFAULT_UP, to.clone().sub(from).normalize()));
    this.add(g, c, from.lerp(to, 0.5).toArray());
  }
  smile(y: number, z: number, r = 1) {
    for (const side of [-1, 1]) {
      const x = side * r * 0.35;
      this.oval(ink, [x, y, z], [r * 0.11, r * 0.149, r * 0.07]);
      this.oval('#ffffff', [x - 0.03 * r, y + 0.05 * r, z + 0.067 * r], [r * 0.042, r * 0.045, r * 0.024], 7);
      this.oval('#ff8173', [side * 0.53 * r, y - 0.16 * r, z], [r * 0.119, r * 0.065, r * 0.038], 8);
      this.rod(ink, [0, y - 0.206 * r, z], [0.12 * side * r, y - 0.136 * r, z], r * 0.026);
    }
  }
  merge() {
    const geo = mergeGeometries(this.parts);
    this.parts.forEach((g) => g.dispose());
    return geo;
  }
}
export function engine() {
  const m = new Parts();
  m.box(ink, [0, 0.55, 0], [1.77, 0.55, 3.32], 0.15);
  m.box(amber, [0, 0.91, 0], [1.94, 0.39, 3.36], 0.106);
  m.box(gold, [0, 1.24, 1.14], [1.89, 0.94, 1.27], 0.215);
  m.box(milk, [0, 1.73, 1.305], [1.82, 0.81, 0.76], 0.2);
  m.box('#8ee6ed', [0, 1.72, 1.63], [1.59, 0.66, 0.23], 0.113);
  m.smile(1.81, 1.745, 0.98);
  m.box(gold, [0, 2.139, 1.31], [2.015, 0.18, 1], 0.08);
  m.disc(cherry, [0, 2.293, 1.35], 0.15, 0.18);
  m.oval('#ff6d48', [0, 2.38, 1.35], [0.148, 0.111, 0.148]);
  m.box('#38758a', [0, 0.634, 1.726], [2.17, 0.296, 0.428], 0.127);
  m.box(ink, [0, 1.02, 1.78], [0.84, 0.32, 0.073], 0.03);
  for (let i = -1; i < 2; i++) m.box('#89cdda', [0, 1.023 + 0.085 * i, 1.838], [0.7, 0.032, 0.066]);
  for (const s of [-1, 1]) {
    m.disc('#ff9624', [s * 0.652, 1.094, 1.775], 0.246, 0.112, [right, 0, 0]);
    m.disc('#fffbd4', [s * 0.652, 1.094, 1.848], 0.185, 0.08, [right, 0, 0]);
    m.box('#14a4bc', [s * 0.86, 1.37, 0.29], [0.2, 0.71, 1.287], 0.094);
    m.box(ink, [s * 0.98, 1.562, 0.85], [0.166, 0.366, 0.16], 0.07);
    m.disc('#ec622f', [s * 0.77, 1.08, -1.62], 0.1, 0.12, [right, 0, 0]);
  }
  return m.merge();
}
export function bed() {
  const m = new Parts();
  m.box('#17afab', [0, 0, 0.736], [1.99, 0.16, 1.55], 0.073);
  for (const s of [-1, 1]) {
    m.box(sea, [0.91 * s, 0.31, 0.743], [0.218, 0.61, 1.67], 0.089);
    m.box('#75efc3', [0.91 * s, 0.624, 0.743], [0.257, 0.118, 1.72], 0.045);
    for (let j = 0; j < 3; j++) m.box(milk, [1.026 * s, 0.318, 0.298 + 0.387 * j], [0.054, 0.441, 0.16], 0, [0.44, 0, 0]);
  }
  m.box(sea, [0, 0.251, 1.43], [1.88, 0.587, 0.17], 0.077);
  m.box(sea, [0, 0.174, 0], [1.88, 0.42, 0.18], 0.07);
  return m.merge();
}
export function wheel() {
  const m = new Parts();
  m.disc(ink, [0, 0, 0], 0.505, 0.49, zRotation);
  for (let j = 0; j < 10; j++) {
    const a = (j * Math.PI) / 5;
    m.box('#3d4463', [0, 0.5 * Math.cos(a), 0.5 * Math.sin(a)], [0.49, 0.065, 0.167], 0.032, [a, 0, 0]);
  }
  for (const s of [-1, 1]) {
    m.disc(milk, [s * 0.25, 0, 0], 0.329, 0.082, zRotation);
    m.disc(cherry, [s * 0.31, 0, 0], 0.227, 0.079, zRotation);
    m.disc('#ffd849', [s * 0.35, 0, 0], 0.104, 0.063, zRotation);
  }
  return m.merge();
}
export function brick(c: string) {
  const m = new Parts();
  m.box(c, [0, 0, 0], [1.566, 0.922, 1.566], 0.106);
  for (const x of [-0.38, 0.38]) for (const z of [-0.38, 0.38]) m.disc(c, [x, 0.495, z], 0.234, 0.163);
  m.box(milk, [0, 0, 0.766], [1.016, 0.677, 0.067], 0.031);
  m.smile(0.058, 0.807, 0.669);
  return m.merge();
}
export function base() {
  const m = new Parts();
  m.box('#167d8d', [0, 0.33, 0], [2.62, 0.69, 2.62], 0.24);
  m.box(sea, [0, 0.71, 0], [2.38, 0.3, 2.38], 0.113);
  for (const d of [-1, 1]) {
    for (const e of [-1, 1]) {
      m.box(gold, [0.57 * d, 3.43, 0.57 * e], [0.23, 5.51, 0.23], 0.064);
      m.disc(ink, [0.917 * d, 0.89, 0.917 * e], 0.108, 0.102);
    }
    for (let k = 0; k < 4; k++) {
      const n = k % 2 ? 1 : -1,
        y = 0.964 + 1.24 * k;
      m.rod(amber, [0.563 * d, y, 0.564 * n], [0.563 * d, y + 1.24, -0.564 * n], 0.109);
      m.rod(amber, [0.564 * n, y, 0.563 * d], [-0.564 * n, y + 1.24, 0.563 * d], 0.109);
    }
  }
  for (let k = 0; k <= 4; k++) m.box(gold, [0, 0.964 + k * 1.24, 0], [1.355, 0.129, 1.355]);
  m.disc(ink, [0, 6.086, 0], 1.005, 0.34);
  // A tiny bear foreman in a hard hat, waving towards the switch.
  m.box('#ee7254', [0, 1.47, 0.655], [1.95, 0.813, 1.23], 0.21);
  for (const s of [-1, 1]) {
    m.oval('#a35837', [s * 0.514, 2.759, 0.873], [0.243, 0.253, 0.189]);
    m.oval('#f0925b', [s * 0.519, 2.753, 1.012], [0.139, 0.145, 0.081]);
    m.oval('#c97638', [s * 0.545, 1.88, 1.295], [0.212, 0.164, 0.189]);
  }
  m.oval('#cc7940', [0, 2.35, 0.917], [0.636, 0.566, 0.51], 16);
  m.oval('#ffdda4', [0, 2.22, 1.384], [0.311, 0.204, 0.13]);
  m.oval(ink, [0, 2.271, 1.49], [0.123, 0.082, 0.062]);
  for (const s of [-1, 1]) {
    m.oval(ink, [s * 0.265, 2.422, 1.381], [0.079, 0.106, 0.064]);
    m.oval(milk, [s * 0.265 - 0.024, 2.454, 1.436], [0.032, 0.032, 0.017], 7);
  }
  m.oval(gold, [0, 2.759, 0.93], [0.605, 0.367, 0.563], 16);
  m.oval(gold, [0, 2.713, 1.087], [0.68, 0.084, 0.625], 18);
  m.box(amber, [0, 2.991, 1], [0.109, 0.334, 0.643], 0.056);
  return m.merge();
}
export const reach = Math.hypot(3, 5);
export const sweepAngle = Math.atan2(5, 3);
export function arm() {
  const m = new Parts();
  m.box(gold, [0, 0.16, 1.71], [0.925, 0.28, 9.23], 0.074);
  m.box(gold, [0, 0.925, 1.71], [0.22, 0.19, 9.23], 0.046);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const z = -2.793 + i;
      m.rod(amber, [s * 0.31, 0.22, z], [s * 0.022, 0.88, z + 0.49], 0.076);
      m.rod(amber, [s * 0.022, 0.88, z + 0.49], [s * 0.31, 0.22, z + 1], 0.076);
    }
    m.rod(ink, [s * 0.312, 0.95, 0], [s * 0.109, 2.116, 0], 0.069);
    m.rod(ink, [s * 0.109, 2.116, 0], [s * 0.052, 0.937, 4.62], 0.05);
    m.rod(ink, [s * 0.109, 2.116, 0], [s * 0.052, 0.937, -2.62], 0.05);
  }
  m.box('#1c9a99', [0, 0.163, -2.41], [1.693, 1.134, 1.332], 0.18);
  m.box(milk, [0, 0.19, -2.41], [1.71, 0.222, 1.372], 0.08);
  m.disc(cherry, [0, 2.166, 0], 0.192, 0.264);
  m.oval('#ff664d', [0, 2.301, 0], [0.195, 0.172, 0.195]);
  m.disc(ink, [0, 0.196, reach], 0.346, 1.02, zRotation);
  return m.merge();
}
export function magnet() {
  const m = new Parts();
  m.disc(cherry, [0, 0, 0], 0.541, 0.431);
  m.disc('#ff9683', [0, 0.21, 0], 0.392, 0.127);
  m.disc(ink, [0, -0.224, 0], 0.563, 0.115);
  m.disc(ink, [0, 0.299, 0], 0.164, 0.124);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    m.box(i % 2 ? ink : gold, [0.528 * Math.sin(a), -0.061, 0.528 * Math.cos(a)], [0.278, 0.16, 0.048], 0, [0, a, 0.0]);
  }
  return m.merge();
}
export function stepButton() {
  const m = new Parts();
  m.disc(amber, [0, 0.132, 0], 1.369, 0.221);
  m.disc(gold, [0, 0.228, 0], 1.298, 0.162);
  for (const s of [-1, 1]) {
    m.box(milk, [s * 0.311, 0.322, -0.354], [0.836, 0.039, 0.249], 0.014, [0, -s * 0.672, 0]);
  }
  m.box(milk, [0, 0.324, 0.202], [0.356, 0.039, 0.95]);
  return m.merge();
}

export function backdrop() {
  const m = new Parts();
  for (let i = 0; i < 36; i++) {
    const a = (2 * Math.PI * i) / 36,
      x = Math.sin(a) * 44,
      z = Math.cos(a) * 44,
      h = 5 + ((i * 7) % 11);
    m.box(['#8acecc', '#f6a880', '#ffa2a9', '#6fbce1', '#f0b879'][i % 5], [x, h / 2, z], [6.5, h, 7], 0.45);
    m.box('#fcdfc2', [x, h, z], [6.65, 0.46, 7.23], 0.13);
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < Math.floor(h / 2.5); k++) {
        const side = Math.abs(x) > Math.abs(z);
        m.box(
          i % 2 ? '#fff1c8' : '#c6f4f4',
          [x + (side ? -Math.sign(x) * 3.25 : 1.75 * (j - 1)), h - 1.6 - 2.45 * k, z + (side ? 1.77 * (j - 1) : -Math.sign(z) * 3.49)],
          side ? [0.16, 1.52, 1.11] : [1.11, 1.52, 0.16]
        );
      }
  }
  for (const s of [-1, 1]) {
    for (let i = -5; i <= 5; i++) {
      const h = 3 + Math.sin(7 * i + s);
      for (const [x, z] of [
        [i * 4.8, 27 * s],
        [27 * s, i * 4.8]
      ]) {
        m.oval(i % 2 ? '#60b566' : '#80c14f', [x, h * 0.3, z], [3.3, h, 3.8], 10);
        if (i % 3 === 0) {
          m.box('#c98552', [x, 3, z], [0.62, 5.9, 0.63]);
          m.oval('#31a660', [x, 5.9, z], [2.2, 3.25, 2.25]);
          m.oval('#7bcb42', [x + 0.87, 5.4, z + 0.4], [1.84, 2.6, 1.98]);
        }
      }
    }
    for (let i = -5; i <= 5; i++) {
      for (const a of [0, right]) {
        const x = a ? 23.36 * s : i * 4.2,
          z = a ? i * 4.2 : 23.36 * s;
        m.box('#458598', [x, 0.62, z], [4.19, 1.24, 0.55], 0.124, [0, a, 0]);
        m.box('#ffd569', [x, 1.239, z], [4.23, 0.154, 0.67], 0, [0, a, 0]);
        for (let j = -1; j < 2; j++) {
          const d = j * 1.1;
          m.box(milk, [x + (a ? -s * 0.301 : d), 0.741, z + (a ? d : -s * 0.301)], [0.97, 0.45, 0.08], 0, [0, a, 0]);
          m.box('#ff6e39', [x + (a ? -s * 0.345 : d), 0.741, z + (a ? d : -s * 0.345)], [0.438, 0.47, 0.093], 0, [0, a, 0.3]);
        }
      }
    }
  }
  // Scaffold village with a toy house still open to the sky.
  for (const x of [-15, -5, 5, 15]) {
    const h = x === -5 ? 6 : 4,
      c = shades[(x + 15) / 10];
    m.box('#6d6171', [x, 0.4, -25.5], [8.9, 0.8, 4.2], 0.12);
    for (let i = -2; i <= 2; i++) {
      m.box('#f5b879', [x + 2 * i, h * 0.5, -24.18], [0.24, h, 0.28]);
      for (let j = 1; j < h; j += 2) {
        if ((i + j) % 3 !== 0) m.box(c, [x + i * 2, j, -24.5], [1.88, 1.78, 0.344], 0.05);
      }
    }
    for (let y = 2; y <= h; y += 2) m.box('#f6cb83', [x, y, -24.18], [9, 0.19, 0.3]);
    for (const s of [-1, 1]) m.rod(amber, [x + s * 4.674, h, -24], [x, h + 2.42, -24], 0.187);
    if (x > 0) for (const s of [-1, 1]) m.box(c, [x + 2.28 * s, h + 1.27, -25], [5.41, 0.4, 3.85], 0.14, [0, 0, -s * 0.48]);
  }
  return m.merge();
}

export function pad() {
  const m = new Parts();
  m.disc('#395e72', [0, 0.046, 0], 1.649, 0.15);
  for (let j = 0; j < 18; j++) {
    const a = (j * Math.PI) / 9;
    m.box(j % 2 ? gold : ink, [1.488 * Math.sin(a), 0.128, 1.488 * Math.cos(a)], [0.499, 0.066, 0.275], 0, [0, a, 0]);
  }
  return m.merge();
}
export function supply() {
  const m = new Parts();
  m.box(ink, [0, 0.15, 0], [2.322, 0.3, 2.608], 0.127);
  for (let j = 0; j < 5; j++) m.disc('#86bace', [0, 0.32, 0.955 - j * 0.487], 0.157, 2.052, zRotation);
  for (const s of [-1, 1]) {
    m.box(sea, [s * 1.137, 0.32, 0], [0.232, 0.4, 2.711], 0.079);
    for (let j = 0; j < 3; j++) m.box(milk, [s * 1.137, 0.531, -0.72 + j * 0.72], [0.19, 0.02, 0.317]);
  }
  return m.merge();
}
export function towerBase() {
  const m = new Parts();
  m.disc('#18486f', [0, 0.08, 0], 1.642, 0.195);
  m.disc(sea, [0, 0.191, 0], 1.496, 0.078);
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      m.box(milk, [s * 0.956, 0.245, t * 0.694], [0.131, 0.046, 0.64]);
      m.box(milk, [s * 0.694, 0.248, t * 0.956], [0.64, 0.046, 0.131]);
    }
  return m.merge();
}
export function gate() {
  const m = new Parts();
  for (const s of [-1, 1]) {
    const x = s * 2.997;
    m.box(ink, [x, 0.244, 0], [0.857, 0.488, 1.017], 0.109);
    for (let i = 0; i < 6; i++) m.disc(i % 2 ? milk : cherry, [x, 0.801 + i * 0.602, 0], 0.272, 0.615);
    m.disc(gold, [x, 4.036, 0], 0.353, 0.22);
    m.oval(gold, [x, 4.226, 0], [0.29, 0.333, 0.29]);
  }
  m.box(sea, [0, 3.782, 0], [6, 0.56, 0.45], 0.11);
  for (let j = 0; j < 18; j++)
    for (let k = 0; k < 2; k++) {
      m.box((j + k) % 2 ? ink : milk, [(j - 8.5) * 0.302, 3.655 + k * 0.26, 0], [0.303, 0.261, 0.456]);
    }
  m.oval('#ff8c35', [0, 4.097, 0], [0.951, 0.951, 0.318]);
  m.oval(gold, [0, 4.113, 0.132], [0.791, 0.782, 0.249]);
  m.smile(4.21, 0.368, 0.864);
  return m.merge();
}

// A small, rounded rocket floats above the two missing bricks, then rides
// on the tower. It never has a collider and cannot block the magnet.
export function rocket() {
  const m = new Parts();
  m.oval(milk, [0, 0, 0], [0.395, 0.614, 0.395]);
  m.oval(cherry, [0, 0.39, 0], [0.366, 0.388, 0.366]);
  m.oval(ink, [0, 0.028, 0.345], [0.199, 0.199, 0.073]);
  m.oval(sky, [0, 0.028, 0.38], [0.148, 0.148, 0.057]);
  m.oval('#ffffff', [-0.043, 0.089, 0.433], [0.043, 0.043, 0.012]);
  for (const k of [-1, 1]) m.box(cherry, [0.31 * k, -0.324, 0], [0.276, 0.465, 0.144], 0.061, [0, 0, 0.61 * k]);
  m.oval(amber, [0, -0.58, 0], [0.224, 0.33, 0.213]);
  m.oval(gold, [0, -0.572, 0.108], [0.128, 0.223, 0.142]);
  return m.merge();
}
