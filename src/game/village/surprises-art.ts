import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as T from 'three';
import { Sculpt, type Point } from '../player/sculpt';

const vanilla = '#fff5d5',
  berry = '#ff5889',
  mint = '#35dbc1',
  sky = '#9ff5fc',
  navy = '#222748',
  mango = '#ffb42c',
  cherry = '#e52c4e';
export const flavours = [berry, '#fff1c7', '#60e9cf', '#bb8df5'];

function cherryOnTop(s: Sculpt, x: number, y: number, z: number) {
  s.oval(cherry, [x, y, z], [0.126, 0.123, 0.119]);
  s.oval('#ffdbb6', [x - 0.046, y + 0.047, z + 0.098], [0.026, 0.03, 0.017]);
  s.sweep(
    '#844332',
    [
      [x, y + 0.082, z],
      [x + 0.009, y + 0.176, z],
      [x + 0.087, y + 0.244, z]
    ],
    [0.018, 0.015, 0.011],
    1,
    [0, 0, 1],
    6
  );
  s.oval('#429c45', [x + 0.082, y + 0.163, z], [0.08, 0.031, 0.048], [0, 0, 0.36], 8);
}

function waffle(s: Sculpt, x: number, y: number, z: number) {
  s.sweep(
    '#dfa059',
    [
      [x, y, z],
      [x, y + 0.32, z],
      [x, y + 0.68, z]
    ],
    [0.04, 0.157, 0.277]
  );
  for (let i = 0; i < 5; i++) {
    const h = 0.19 + 0.109 * i,
      r = 0.048 + 0.353 * h;
    s.oval('#ffca74', [x, y + h, z], [r, 0.024, r], undefined, 12);
  }
  s.oval('#ffe3a2', [x, y + 0.661, z], [0.297, 0.066, 0.297]);
}

function scoop(s: Sculpt, x: number, y: number, z: number, color: string) {
  s.oval(color, [x, y, z], [0.34, 0.329, 0.34]);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI * 0.25;
    s.oval(color, [x + Math.sin(a) * 0.247, y - 0.112, z + Math.cos(a) * 0.247], [0.121, 0.105, 0.115], undefined, 8);
  }
  s.oval('#fff8dc', [x - 0.144, y + 0.176, z + 0.219], [0.042, 0.058, 0.044], [0, 0, -0.55], 8);
  s.oval('#fff8dc', [x - 0.088, y + 0.224, z + 0.207], [0.021, 0.021, 0.022], undefined, 8);
  for (let i = 0; i < 8; ++i) {
    const a = i * 2.4,
      h = i % 2 ? 0.064 : 0.164,
      r = Math.sqrt(0.34 ** 2 - h ** 2);
    s.oval(
      [mango, vanilla, cherry, '#49377e'][i % 4],
      [x + r * Math.cos(a), y + h, z + r * Math.sin(a)],
      [0.018, 0.045, 0.02],
      [0, 0, i * 1.54],
      8
    );
  }
}

function dessert() {
  const s = new Sculpt();
  waffle(s, 0, 0, 0);
  scoop(s, 0, 0.842, 0, berry);
  cherryOnTop(s, 0, 1.219, 0);
  return s.finish();
}

function truck() {
  const s = new Sculpt(),
    parts: T.BufferGeometry[] = [];
  const block = (color: string, pos: Point, size: Point, r: number, tilt = 0) => {
    const g = new RoundedBoxGeometry(...size, 1, r).rotateX(tilt).translate(...pos);
    if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
    const colors = new Float32Array(g.attributes.position.count * 3),
      c = new T.Color(color);
    for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    parts.push(g);
  };
  block('#207c89', [0, 0.56, 0], [4.05, 0.53, 1.9], 0.229);
  block(mint, [0, 0.991, 0], [4.21, 0.926, 1.989], 0.253);
  block(vanilla, [-0.62, 1.787, 0], [2.935, 1.307, 1.91], 0.22);
  block('#2fbcb3', [1.305, 1.555, 0], [1.339, 1.347, 1.85], 0.314);
  block('#2e6987', [1.358, 1.645, 0], [1.16, 0.981, 1.902], 0.224);
  block(sky, [1.382, 1.657, 0], [1.012, 0.817, 1.932], 0.209);
  block(vanilla, [1.226, 2.185, 0], [1.43, 0.199, 1.978], 0.099);
  block(vanilla, [0, 0.499, 0], [4.34, 0.208, 1.931], 0.1);
  block('#2b6276', [-0.599, 1.751, 0], [2.448, 1.024, 1.948], 0.133);
  for (const d of [-1, 1]) {
    for (const x of [-1.355, 1.317]) {
      s.oval(navy, [x, 0.445, d * 0.913], [0.456, 0.456, 0.192]);
      s.oval(vanilla, [x, 0.445, d * 1.041], [0.296, 0.296, 0.092]);
      s.oval(berry, [x, 0.445, d * 1.101], [0.156, 0.156, 0.056]);
      s.oval('#ffc98a', [x - 0.036, 0.493, d * 1.152], [0.041, 0.043, 0.012], undefined, 8);
    }
    block('#e17654', [-0.589, 1.259, d * 1.046], [2.716, 0.136, 0.657], 0.054);
    block(vanilla, [-0.589, 1.327, d * 1.046], [2.716, 0.079, 0.651], 0.036);
    for (let i = 0; i < 9; i++) {
      const x = -1.786 + i * 0.3,
        color = i % 2 ? vanilla : berry;
      block(color, [x, 2.27, d * 1.024], [0.318, 0.105, 0.911], 0.043, d * 0.335);
      s.oval(color, [x, 2.079, d * 1.439], [0.155, 0.162, 0.065], undefined, 8);
    }
    for (let i = 0; i < 4; i++) {
      const x = -1.428 + i * 0.54;
      s.oval(flavours[i], [x, 1.372, d * 1.088], [0.209, 0.204, 0.188], undefined, 10);
      s.oval(vanilla, [x, 1.353, d * 1.088], [0.239, 0.071, 0.203], undefined, 10);
    }
    s.oval(mango, [2.059, 0.989, 0.629 * d], [0.084, 0.18, 0.181]);
    s.oval(vanilla, [2.131, 1.011, 0.623 * d], [0.048, 0.108, 0.122]);
    block('#de295b', [-2.08, 0.952, 0.51 * d], [0.113, 0.304, 0.191], 0.046);
    s.oval('#fff5d5', [1.135, 1.739, d * 0.963], [0.052, 0.199, 0.027], [0, 0, -0.489], 8);
  }
  // Serve ice cream from both sides of the little van.
  block(berry, [-0.643, 2.443, 0], [3.082, 0.164, 2.039], 0.079);
  s.star([-0.54, 0.883, 1.004], 0.296);
  s.oval('#ff7093', [-0.654, 2.535, 0], [0.584, 0.098, 0.437]);
  parts.push(s.finish());
  const model = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  return model;
}

function penguin() {
  const s = new Sculpt();
  const blue = '#28427c',
    red = '#f44354',
    snow = '#fff8e4';
  s.oval(blue, [0, 0.588, 0], [0.56, 0.64, 0.454], undefined, 18, 0.27);
  s.oval(snow, [0, 0.55, 0.211], [0.46, 0.501, 0.307]);
  s.oval(blue, [0, 1.252, 0], [0.713, 0.644, 0.604], undefined, 20, 0.22);
  for (const d of [-1, 1]) {
    s.oval(mango, [0.255 * d, 0.092, 0.13], [0.242, 0.108, 0.326], [0, d * 0.296, 0], 12);
    s.oval(snow, [d * 0.219, 1.247, 0.289], [0.408, 0.46, 0.318], [0, 0, d * 0.13]);
    s.oval(navy, [d * 0.228, 1.307, 0.574], [0.088, 0.123, 0.067]);
    s.oval('#fff', [d * 0.228 - 0.021, 1.351, 0.632], [0.032, 0.038, 0.019], undefined, 8);
    s.oval('#ff98aa', [d * 0.359, 1.153, 0.575], [0.116, 0.056, 0.029], undefined, 10);
    s.oval(vanilla, [d * 0.663, 1.351, 0.033], [0.131, 0.273, 0.214], undefined, 12);
    s.oval(red, [d * 0.724, 1.351, 0.046], [0.161, 0.259, 0.238], undefined, 14);
  }
  s.oval('#f28a20', [0, 1.115, 0.614], [0.117, 0.06, 0.113]);
  s.oval(mango, [0, 1.17, 0.629], [0.146, 0.083, 0.15]);
  s.sweep(
    red,
    [
      [-0.716, 1.396, 0],
      [-0.541, 1.717, 0],
      [0, 1.893, 0],
      [0.541, 1.717, 0],
      [0.716, 1.396, 0]
    ],
    [0.068, 0.071],
    1.54
  );
  s.oval('#e12d59', [0, 0.898, 0.017], [0.579, 0.128, 0.518]);
  s.oval(red, [0.245, 0.694, 0.49], [0.107, 0.249, 0.06], [0, 0, 0.45]);
  s.oval(vanilla, [0.315, 0.517, 0.49], [0.098, 0.089, 0.083], undefined, 10);
  return s.finish();
}

export function makeSurprises() {
  const s = new Sculpt();
  s.oval('#28427c', [0.252, 0, 0], [0.317, 0.124, 0.138], undefined, 12);
  const marker = new Sculpt();
  marker.oval('#118faf', [0, 0, 0], [0.492, 0.492, 0.033]);
  marker.oval('#e8fcff', [0, 0, 0.027], [0.433, 0.433, 0.034]);
  marker.star([0, 0, 0.069], 0.367);
  const extras = flavours.slice(1).map((color) => {
    const filling = new Sculpt();
    scoop(filling, 0, 0, 0, color);
    return filling.finish();
  });
  return {
    truck: truck(),
    penguin: penguin(),
    arm: s.finish(),
    sundae: dessert(),
    extras,
    marker: marker.finish().rotateX(-Math.PI / 2)
  };
}
