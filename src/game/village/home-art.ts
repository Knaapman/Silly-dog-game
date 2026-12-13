import { Toys } from './house-art';
import { PLAYER_COLORS } from '../config';

const cream = '#fff5d9',
  wood = '#a35a35',
  gold = '#ffc047',
  red = '#fc5470',
  jade = '#0ab5a8',
  ink = '#442535';
const flat: [number, number, number] = [0, 0, 0];
const down: [number, number, number] = [-Math.PI / 2, 0, 0];

export function friend(kind: number, slot: number) {
  const t = new Toys();
  const fur = [cream, '#df9356', '#ff96bc'][kind - 1];
  for (const side of [-1, 1]) {
    if (kind === 1) {
      t.egg(fur, [side * 0.19, 0.92, -0.05], [0.117, 0.35, 0.114], [0.1, 0, side * -0.24]);
      t.egg('#ffa9b7', [side * 0.19, 0.94, 0.01], [0.074, 0.26, 0.073], [0.1, 0, side * -0.24]);
    } else if (kind === 2) {
      t.egg(wood, [side * 0.285, 0.774, 0], [0.159, 0.162, 0.126]);
      t.egg('#ffb491', [side * 0.285, 0.774, 0.064], [0.112, 0.105, 0.094]);
    } else {
      for (let i = -1; i < 2; i++) t.egg(red, [side * 0.39, 0.56 + i * 0.16, 0], [0.194, 0.073, 0.063], [0, 0, side * i * 0.62]);
    }
    t.egg(fur, [side * 0.147, 0.115, 0.139], [0.129, 0.097, 0.14]);
    t.egg(cream, [side * 0.302, 0.27, -0.064], [0.154, 0.076, 0.085], [0, 0, 0.49 * side]);
  }
  t.egg(fur, [0, 0.25, 0], [0.274, 0.25, 0.23]);
  t.egg(fur, [0, 0.54, 0], [0.393, 0.34, 0.354]);
  t.egg(PLAYER_COLORS[slot], [0, 0.228, 0.064], [0.302, 0.067, 0.211]);
  t.star([0, 0.223, 0.275], 0.066, gold);
  t.egg(cream, [0, 0.47, 0.288], [0.152, 0.107, 0.079]);
  t.egg(ink, [0, 0.5, 0.361], [0.055, 0.035, 0.035]);
  for (const d of [-1, 1]) {
    t.egg(ink, [d * 0.15, 0.588, 0.321], [0.047, 0.062, 0.032]);
    t.egg('#fff', [d * 0.15 - 0.01, 0.605, 0.35], [0.016, 0.016, 0.009]);
    t.egg('#ff7b82', [d * 0.229, 0.488, 0.278], [0.063, 0.033, 0.031]);
  }
  return t.finish();
}

export function pad(kind: number) {
  const t = new Toys();
  t.disc(wood, [0, 0.108, 0], 1.09, 0.09, flat);
  t.disc(cream, [0, 0.16, 0], 1.057, 0.05, flat);
  t.disc(kind === 1 ? '#ffdee6' : gold, [0, 0.198, 0], 0.965, 0.051, flat);
  if (kind === 1) {
    t.ring(red, [0, 0.243, 0], 0.87, 0.076, down);
    for (const side of [-1, 1]) t.egg(red, [side * 0.214, 0.224, 0], [0.285, 0.053, 0.54], [0, side * -0.65, 0]);
  } else if (kind === 2) {
    t.block(wood, [-0.1, 0.244, 0.145], [0.239, 0.084, 1.08], 0.04, [0, -0.52, 0]);
    t.block('#364864', [0.175, 0.251, -0.341], [1.08, 0.094, 0.418], 0.05, [0, -0.52, 0]);
  } else t.star([0, 0.229, 0], 0.638, cream, down);
  return t.finish();
}

// Each furnishing is low and soft. Children can move through the play rug.
export function furnishing(piece: number) {
  const t = new Toys();
  if (piece === 1) {
    t.block('#2882b1', [0, 0.47, 0], [1.79, 0.462, 1.09], 0.169);
    t.block('#58d8d2', [0, 0.801, -0.424], [1.783, 0.933, 0.385], 0.169);
    for (const side of [-1, 1]) {
      t.block('#a2efda', [side * 0.334, 0.708, 0.082], [0.675, 0.198, 0.835], 0.089);
      t.block(jade, [side * 0.777, 0.74, 0.02], [0.314, 0.464, 1.017], 0.133);
      t.block(side === 1 ? gold : red, [side * 0.414, 0.978, -0.037], [0.454, 0.398, 0.215], 0.093, [-0.244, 0, side * -0.252]);
    }
  } else if (piece === 2) {
    t.disc(wood, [0, 0.51, 0], 0.196, 0.55, flat);
    t.disc(cream, [0, 0.816, 0], 0.879, 0.14, flat);
    t.disc(gold, [0, 0.938, 0], 0.853, 0.123, flat);
    for (const side of [-1, 1]) {
      t.disc(cream, [side * 0.45, 1.024, 0.188], 0.257, 0.05, flat);
      t.disc(red, [side * 0.45, 1.161, 0.188], 0.169, 0.234, flat);
      t.ring(red, [side * 0.633, 1.16, 0.188], 0.094, 0.036);
      t.disc(wood, [side * 0.45, 1.282, 0.188], 0.128, 0.014, flat);
    }
    t.egg(jade, [0, 1.213, -0.33], [0.269, 0.229, 0.264]);
    t.egg(cream, [0, 1.425, -0.33], [0.19, 0.068, 0.19]);
    t.ring(jade, [0.224, 1.27, -0.33], 0.132, 0.055);
    t.block(jade, [-0.268, 1.277, -0.33], [0.149, 0.351, 0.153], 0.053, [0, 0, 0.787]);
  } else if (piece === 3) {
    t.disc('#ff8250', [0, 0.5, 0], 0.42, 0.51, flat);
    t.disc(cream, [0, 0.749, 0], 0.491, 0.131, flat);
    t.disc('#56a843', [0, 1.054, 0], 0.052, 0.68, flat);
    for (const side of [-1, 1]) t.egg('#92d245', [side * 0.214, 0.97, 0.061], [0.279, 0.104, 0.104], [0, 0, side * 0.5]);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      t.egg(gold, [0.399 * Math.sin(a), 1.48 + 0.399 * Math.cos(a), 0], [0.159, 0.218, 0.14], [0, 0, -a]);
    }
    t.egg(wood, [0, 1.48, 0.071], [0.339, 0.339, 0.146]);
    for (const side of [-1, 1]) t.egg(ink, [side * 0.12, 1.51, 0.205], [0.048, 0.057, 0.032]);
    t.egg(cream, [0, 1.397, 0.208], [0.063, 0.039, 0.037]);
  } else {
    t.block('#a23346', [0, 0.517, 0], [1.598, 0.433, 0.72], 0.107);
    t.block(red, [-0.436, 1.01, 0], [0.645, 0.647, 0.644], 0.074);
    t.block('#97ebff', [-0.434, 1.113, 0.318], [0.455, 0.29, 0.041], 0.022);
    t.block(jade, [-0.431, 1.382, 0], [0.821, 0.135, 0.833], 0.058);
    t.disc(gold, [0.336, 0.89, 0], 0.344, 0.85, [0, Math.PI / 2, 0]);
    t.disc(ink, [0.53, 1.368, 0], 0.102, 0.368, flat);
    for (const x of [-0.531, 0, 0.531])
      for (const d of [-1, 1]) {
        t.disc(ink, [x, 0.495, d * 0.362], 0.237, 0.119);
        t.disc(cream, [x, 0.495, d * 0.422], 0.124, 0.039);
      }
  }
  return t.finish();
}

export function hut(stage: number) {
  const t = new Toys();
  // Workbench with three planed boards. Each build action uses one.
  for (let i = stage; i < 3; i++)
    t.block(i % 2 ? wood : '#eaa855', [-2.08, 0.134 + (i - stage) * 0.232, 2.38], [1.485, 0.22, 0.711], 0.05, [
      0,
      -0.18 + i * 0.105,
      0
    ]);
  if (stage > 0) {
    for (const d of [-1, 1]) {
      for (const z of [-1.23, 1.19]) t.block(wood, [d * 1.988, 1.251, z], [0.323, 2.511, 0.323], 0.05);
      t.block('#d98547', [d * 1.985, 2.354, 0], [0.361, 0.304, 3.535], 0.049);
      t.block('#cb7841', [d * 1.36, 1.8, 1.181], [0.254, 1.783, 0.229], 0.031, [0, 0, -d * 0.85]);
    }
  }
  if (stage >= 2) {
    for (let i = -5; i <= 5; i++) t.block(i % 2 ? '#fbb357' : '#ffd489', [i * 0.456, 2.586, 0], [0.451, 0.27, 3.564], 0.037);
    t.block(wood, [0, 2.488, 1.76], [5.152, 0.35, 0.191], 0.039);
    for (const d of [-1, 1]) {
      for (const z of [-1.49, 0, 1.49]) t.block(cream, [d * 2.345, 3.085, z], [0.151, 0.818, 0.151], 0.041);
      t.block(jade, [d * 2.345, 3.491, 0], [0.224, 0.199, 3.519], 0.064);
      t.block(jade, [d * 0.622, 1.421, 1.853], [0.169, 2.842, 0.163], 0.028);
    }
    for (let i = 0; i < 6; i++) t.block(cream, [0, 0.28 + 0.427 * i, 1.874], [1.369, 0.119, 0.149], 0.042);
  }
  if (stage >= 3) {
    for (const d of [-1, 1]) {
      t.block(jade, [d * 2.33, 4.087, -1.451], [0.228, 2.91, 0.222], 0.039);
      t.block(cream, [d * 1.489, 4.021, -1.518], [1.544, 2.605, 0.147], 0.074);
      t.block('#6cc6f7', [d * 1.489, 4.282, -1.439], [1.143, 1.349, 0.109], 0.071);
      t.block(cream, [d * 1.489, 4.282, -1.365], [1.209, 0.106, 0.105]);
      t.block(cream, [d * 1.489, 4.282, -1.365], [0.106, 1.402, 0.105]);
      t.egg(d < 0 ? red : gold, [d * 1.46, 2.851, -0.807], [0.758, 0.204, 0.531]);
    }
    for (let i = -5; i <= 5; i++) {
      t.block(i % 2 ? red : cream, [i * 0.484, 5.627, -1.017], [0.487, 0.228, 1.617], 0.034, [0.241, 0, 0]);
      t.egg(i % 2 ? red : cream, [i * 0.484, 5.389, -0.244], [0.245, 0.24, 0.093]);
    }
    t.star([0, 5.813, -0.197], 0.526, gold);
  }
  return t.finish();
}

// Same little megaphone as the yellow call button, for children who cannot read.
export function callSign() {
  const t = new Toys();
  t.disc(cream, [0, 0, 0], 0.384, 0.081);
  t.disc(gold, [0, 0, 0.045], 0.348, 0.046);
  t.block('#41b7e9', [-0.118, -0.082, 0.088], [0.074, 0.243, 0.058], 0.018, [0, 0, 0.212]);
  t.block('#41b7e9', [-0.148, 0.033, 0.098], [0.155, 0.145, 0.081], 0.028);
  t.block(cream, [0.011, 0.033, 0.091], [0.164, 0.165, 0.058]);
  t.block(cream, [0.081, 0.033, 0.091], [0.109, 0.25, 0.06]);
  t.block(red, [0.143, 0.033, 0.093], [0.071, 0.348, 0.066], 0.021);
  for (let i = -1; i < 2; i++) t.block(ink, [0.237, 0.027 + i * 0.104, 0.082], [0.068, 0.022, 0.023], 0, [0, 0, i * 0.567]);
  return t.finish();
}
