import * as T from 'three';
import { seededRandom } from '../clock';
import { hedges, lamps, mailboxes } from './streets-ground';

// Reuse primitive vertices when drawing hundreds of tiny props. Each section
// of the village compiles to one indexed mesh, including all its paint.
const sphere = new T.SphereGeometry(1, 12, 8),
  bud = new T.SphereGeometry(1, 5, 4),
  shrub = new T.SphereGeometry(1, 8, 5),
  stem = new T.CylinderGeometry(1, 1, 1, 4);
const box = new T.BoxGeometry(),
  post = new T.CylinderGeometry(1, 1, 1, 10);
const taper = new T.CylinderGeometry(0.68, 1, 1, 10);
const rotation = new T.Euler(),
  matrix = new T.Matrix4(),
  normal = new T.Matrix3();
const point = new T.Vector3(),
  paint = new T.Color();
const tau = Math.PI * 2;
class Assembly {
  xyz: number[] = [];
  normals: number[] = [];
  rgb: number[] = [];
  ids: number[] = [];
  add(g: T.BufferGeometry, color: string, x: number, y: number, z: number, w: number, h: number, d: number, rz = 0, rx = 0, ry = 0) {
    matrix
      .makeRotationFromEuler(rotation.set(rx, ry, rz, 'YXZ'))
      .scale(point.set(w, h, d))
      .setPosition(x, y, z);
    normal.getNormalMatrix(matrix);
    paint.set(color);
    const first = this.xyz.length / 3,
      p = g.getAttribute('position'),
      n = g.getAttribute('normal');
    for (let i = 0; i < p.count; i++) {
      point.fromBufferAttribute(p, i).applyMatrix4(matrix);
      this.xyz.push(point.x, point.y, point.z);
      point.fromBufferAttribute(n, i).applyNormalMatrix(normal);
      this.normals.push(point.x, point.y, point.z);
      // A hint of warm bounce at the top, cooler in the shade.
      const a = 0.92 + 0.1 * point.y;
      this.rgb.push(paint.r * a, paint.g * a, paint.b);
    }
    const idx = g.index!.array;
    for (let i = 0; i < idx.length; i++) this.ids.push(idx[i] + first);
  }
  finish() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3));
    g.setIndex(this.ids);
    return g;
  }
}
const cream = '#fff7d9',
  ink = '#245160',
  amber = '#ffb425',
  red = '#f05237',
  mint = '#49c9ad';
const shades = ['#3c9c69', '#6cc454', '#78be52', '#4ca964', '#79c939'];
const petals = ['#ff756b', '#ffe35b', cream, '#f594bd', '#ac86fb'];

export function skyline() {
  const b = new Assembly();
  const random = seededRandom(321);
  b.add(box, '#87cb68', 0, -0.7, 0, 180, 1.3, 180);
  for (let i = 0; i < 17; i++) {
    // Layer hills so there are always some visible from a high launch.
    const x = i * 7 - 56;
    if(Math.abs(x+5)<17)continue;
    b.add(shrub, i % 2 ? '#6cbb97' : '#81cdb4', x, -0.4, -45 - random() * 6, 9, 7 + random() * 11, 11);
    b.add(shrub, i % 2 ? '#80bf6b' : '#98d572', x, -2, -37 - random() * 2, 10, 6 + random() * 4, 7);
    if (i % 2 === 0) {
      const z = -32 - random() * 10,
        y = 9 + random() * 6;
      for (let j = 0; j < 4; j++) b.add(shrub, '#fffdf9', x + (j - 2) * 1.6, y + (j === 2 ? 1 : 0), z, 2.2, 1.25 + random(), 2);
    }
  }
  // Home streets carry on outside the playable hedges.
  for (let i = 0; i < 13; i++) {
    const x = i * 6.6 - 39.4,
      z = -28 - random() * 3,
      y = 2.8 + random() * 2;
    if(Math.abs(x+5)<8||Math.abs(x)>32)continue;
    const roof = [red, '#5994aa', '#f79556', '#31a99e'][i % 4];
    b.add(box, ['#ffdb8d', cream, '#ffb19a'][i % 3], x, y * 0.5, z, 5, y, 4.7);
    b.add(box, cream, x, y - 0.12, z, 5.6, 0.24, 5.04);
    b.add(box, '#e58055', x + 1.6, y + 1, z - 0.4, 0.64, 2.56, 0.64);
    b.add(box, cream, x + 1.6, y + 2.16, z - 0.4, 0.77, 0.24, 0.77);
    for (const s of [-1, 1]) {
      b.add(box, roof, x, y + 0.74, z + s * 1.25, 5.8, 0.34, 3.32, 0, s * 0.61);
    }
    for (let j = -1; j < 2; j++) {
      const wx = x + j * 1.6;
      b.add(box, cream, wx, y - 1.1, z + 2.36, 0.98, 1.1, 0.12);
      b.add(box, '#699bb3', wx, y - 1.1, z + 2.44, 0.75, 0.9, 0.09);
      b.add(box, '#fff6dc', wx, y - 1.1, z + 2.5, 0.07, 0.95, 0.07);
      b.add(box, roof, wx, y - 1.73, z + 2.46, 1.2, 0.26, 0.38);
    }
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) if(Math.abs(i*7-38)>14) b.add(shrub, shades[(i + 2) % 5], s * (40 + random() * 4), -1, i * 7 - 29, 9, 5 + random() * 6, 8);
    for (let i = 0; i < 33; i++) {
      const x = -31 + i * 1.94;
      if(Math.abs(x+(s<0?5:0))<6)continue;
      b.add(shrub, shades[i % 5], x, 0.06, s * 23.9, 1.5, (s > 0 ? 0.56 : 0.95) + random() * 0.42, 1.26);
      b.add(bud, shades[(i + 3) % 5], x + 1, 0.04, s * 23.35, 1, 0.48 + random() * 0.29, 0.75);
      if (s === -1 && i % 3 !== 0) b.add(shrub, shades[(i + 3) % 5], x + 1, 0.4, s * 25.8, 1.7, 1.3 + random() * 2.9, 1.55);
    }
    for (let i = 0; i < 25; i++) {
      const z = i * 2 - 24;
      if(Math.abs(z-9)<6)continue;
      b.add(shrub, shades[(i + 1) % 5], s * 29.84, 0.06, z, 1.28, 1 + random() * 0.9, 1.7);
      b.add(bud, shades[(i + 3) % 5], s * 29.23, 0.04, z + 0.55, 0.76, 0.35 + random() * 0.46, 1);
      if (i % 3 !== 1) b.add(shrub, shades[(i + 2) % 5], s * 32, 0.36, z + 1, 2.1, 1.7 + random() * 3.7, 1.9);
    }
  }
  return b.finish();
}

export function tree(style: number) {
  const b = new Assembly();
  const leaves =
    style === 0
      ? ['#ea73a5', '#ff97b2', '#ffadb9']
      : style === 1
        ? ['#308457', '#38ae51', '#79c946']
        : ['#28835f', '#43ac7d', '#6ecc73'];
  b.add(taper, '#906044', 0, 1.15, 0, 0.4, 2.3, 0.4);
  for (const s of [-1, 1]) {
    b.add(taper, '#906044', s * 0.44, 1.7, 0, 0.195, 1.26, 0.2, -0.75 * s);
    b.add(bud, '#755136', s * 0.3, 0.1, 0, 0.32, 0.16, 0.28);
  }
  b.add(sphere, leaves[0], 0, 2.57, 0, 1.65, 1.14, 1.54);
  b.add(sphere, leaves[1], 0, 3.56, 0, 1.49, 1.58, 1.43);
  b.add(sphere, leaves[2], 0.24, 4.17, -0.25, 1.25, 0.98, 1.12);
  for (const s of [-1, 1]) b.add(sphere, leaves[1], s * 0.97, 2.98, 0.08, 1.0, 1.04, 1.29);
  // Keep the fruit and the petals at the front of the treetop where children
  // can actually spot them from the camera, alternating low and high branches.
  for (const [x, y, z] of [
    [-0.94, 2.77, 1.335],
    [0.56, 3.82, 1.273],
    [0.23, 2.34, 1.48],
    [-0.68, 4.26, 1.094],
    [1.53, 3.06, 1.14]
  ]) {
    if (style === 1) {
      b.add(shrub, '#ff912a', x, y, z, 0.218, 0.204, 0.211);
      b.add(bud, '#b1da51', x + 0.08, y + 0.204, z, 0.135, 0.06, 0.098, 0.5);
    } else if (style === 0) {
      for (let j = 0; j < 5; j++) {
        const a = (tau * j) / 5;
        b.add(bud, '#ffe7e6', x + Math.sin(a) * 0.126, y + Math.cos(a) * 0.126, z, 0.105, 0.11, 0.08);
      }
      b.add(bud, amber, x, y, z + 0.055, 0.087, 0.087, 0.083);
    } else {
      b.add(bud, '#a3db6b', x, y, z, 0.173, 0.07, 0.092, 0.62);
      b.add(bud, '#b7e96b', x - 0.19, y - 0.02, z, 0.11, 0.055, 0.064, -0.87);
    }
  }
  return b.finish();
}

function flower(b: Assembly, x: number, y: number, z: number, s: number, color: string) {
  b.add(stem, '#48a452', x, y + s * 0.18, z, 0.02 * s, 0.36 * s, 0.02 * s);
  for (const side of [-1, 1])
    b.add(bud, '#80c940', x + side * 0.085 * s, y + 0.096 * s, z, 0.145 * s, 0.061 * s, 0.066 * s, 0.54 * side);
  for (let j = 0; j < 5; j++) {
    const a = (tau * j) / 5;
    b.add(
      bud,
      color,
      x + Math.sin(a) * s * 0.112,
      y + (0.355 + 0.08 * Math.cos(a)) * s,
      z - Math.cos(a) * 0.075 * s,
      0.104 * s,
      0.083 * s,
      0.095 * s
    );
  }
  b.add(bud, '#ffb120', x, y + 0.39 * s, z + 0.047 * s, 0.084 * s, 0.087 * s, 0.084 * s);
}

export function garden() {
  const b = new Assembly();
  const random = seededRandom(934);
  for (const [x, z, width] of hedges) {
    for (let i = 0; i < Math.ceil(width); i++) {
      const a = x + 0.35 + i * 0.86 - width * 0.5;
      b.add(shrub, shades[i % 4], a, 0.066, z, 0.86, 0.54 + 0.22 * random(), 0.62);
      b.add(bud, shades[4 - (i % 3)], a - 0.24, 0.066, z + 0.34, 0.5, 0.38, 0.45);
      flower(b, a, 0.01, z + 0.75, 0.7 + 0.3 * random(), petals[i % 5]);
    }
  }
  // Hand-painted white pickets with a gap at the garden path.
  for (const [x, z, n] of [
    [-19.8, 3.52, 10],
    [-8.37, 3.7, 5],
    [-17.85, -2.25, 7],
    [-26.5, -8.4, 7],
    [20.7, -6.7, 7]
  ]) {
    for (const y of [0.24, 0.54]) b.add(box, '#e8c591', x + 0.226 * (n - 1), y, z - 0.11, 0.45 * n, 0.105, 0.14);
    for (let i = 0; i < n; i++) {
      const h = 0.68 + 0.14 * Math.cos(i * 0.75);
      b.add(box, cream, x + i * 0.45, h * 0.5, z, 0.31, h, 0.105);
      b.add(box, cream, x + i * 0.45, h, z, 0.219, 0.219, 0.105, Math.PI * 0.25);
      b.add(bud, '#bc8558', x + i * 0.45, 0.45, z + 0.052, 0.034, 0.034, 0.016);
    }
  }
  // Tufts, scattered daisies and the low beds framing the paw.
  for (const [x, z, n] of [
    [-15.8, -1.7, 6],
    [-15, 1, 5],
    [-3.4, 4.43, 3],
    [2.98, 3.85, 4],
    [4.4, -7.3, 3],
    [22.4, -3.3, 4],
    [-22, 16.9, 5],
    [19.9, 19.7, 3],
    [-25, 3, 4],
    [25, -10, 5],
    [-27, -15, 4],
    [24, 14.3, 3],
    [-20.2, -2.9, 4],
    [2.8, 13.4, 2]
  ]) {
    for (let i = 0; i < n; i++) {
      const fx = x + (i - 0.5 * n) * 0.51,
        fz = z + random() * 0.55;
      if (i % 2 === 0) b.add(bud, '#54b84c', fx, 0.012, fz - 0.22, 0.39, 0.2, 0.26);
      flower(b, fx, 0, fz, 0.67 + random() * 0.72, petals[(i + n) % 5]);
    }
  }
  return b.finish();
}

export function furniture() {
  const b = new Assembly();
  for (const [x, z] of lamps) {
    b.add(taper, ink, x, 0.3, z, 0.184, 0.6, 0.184);
    b.add(post, ink, x, 1.58, z, 0.079, 2.67, 0.079);
    b.add(post, mint, x, 0.57, z, 0.152, 0.11, 0.152);
    b.add(post, amber, x, 2.35, z, 0.12, 0.17, 0.12);
    b.add(post, ink, x, 2.55, z, 0.26, 0.12, 0.26);
    b.add(sphere, '#ffe395', x, 2.88, z, 0.29, 0.395, 0.29);
    b.add(taper, ink, x, 3.25, z, 0.395, 0.24, 0.395);
    b.add(shrub, amber, x, 3.42, z, 0.108, 0.107, 0.108);
    for (const d of [-1, 1]) b.add(post, ink, x + d * 0.245, 2.87, z, 0.036, 0.56, 0.035, -d * 0.145);
  }
  for (const [x, z] of mailboxes) {
    b.add(post, '#a45a39', x, 0.53, z, 0.103, 1.06, 0.103);
    b.add(box, '#824737', x, 0.88, z, 0.79, 0.124, 0.72);
    b.add(box, red, x, 1.12, z, 0.68, 0.38, 0.78);
    b.add(post, red, x, 1.31, z, 0.34, 0.78, 0.34, 0, Math.PI * 0.5);
    b.add(box, '#922f31', x, 1.24, z + 0.4, 0.49, 0.109, 0.04);
    b.add(box, cream, x, 1.19, z + 0.453, 0.374, 0.219, 0.024, -0.158, -0.198);
    b.add(box, cream, x, 1.42, z + 0.397, 0.23, 0.093, 0.074);
    b.add(box, amber, x + 0.357, 1.53, z + 0.17, 0.067, 0.63, 0.089);
    b.add(box, amber, x + 0.443, 1.77, z + 0.17, 0.22, 0.174, 0.059);
  }
  return b.finish();
}

export function flowerPot(index: number) {
  const b = new Assembly();
  b.add(taper, '#cd613e', 0, -0.03, 0, 0.366, 0.547, 0.366, 0, Math.PI);
  b.add(post, '#f28655', 0, 0.19, 0, 0.415, 0.145, 0.415);
  b.add(post, cream, 0, 0.12, 0, 0.386, 0.034, 0.386);
  b.add(post, '#784637', 0, 0.256, 0, 0.359, 0.04, 0.359);
  b.add(bud, '#4ba849', 0, 0.319, 0, 0.42, 0.184, 0.41);
  for (let i = -1; i < 2; i++)
    flower(b, i * 0.234, 0.333, i === 0 ? -0.065 : 0.097, i === 0 ? 1.26 : 0.87, petals[(i + index + 1) % 5]);
  return b.finish();
}
